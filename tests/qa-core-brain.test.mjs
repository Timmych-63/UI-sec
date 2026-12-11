import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCoreEnvelope,brainCoreStatus} from '../lib/qa-brain-core.ts';
import {SEC_COMMIT,SHOP_COMMIT,SNAPSHOT} from '../lib/qa-report.ts';
function example(){return {coreCommit:SEC_COMMIT,verifiedAt:'2026-12-11T12:00:00Z',view:{commit:SHOP_COMMIT,snapshot:SNAPSHOT,files:72,indexed:49,excluded:23,parse_errors:0,partial:true,component_count:6,components:[8,8,11,12,3,7].map((n,i)=>({id:'group-'+i,kind:i<2?'DECLARED':'DIRECTORY_GROUP',file_count:n})),runtime_verified:false}}}
test('missing bridge is explicit and valid aggregate is qualified at startup only',()=>{assert.equal(brainCoreStatus(undefined).status,'NOT_CONNECTED');const e=example();assert.deepEqual(parseCoreEnvelope(JSON.stringify(e)),e);assert.equal(brainCoreStatus(JSON.stringify(e)).status,'VERIFIED_AT_STARTUP')});
test('wrong commit, snapshot, totals, component counts, duplicate ids and runtime claims fail closed',()=>{for(const modify of [e=>e.coreCommit='bad',e=>e.view.snapshot='bad',e=>e.view.files=73,e=>e.view.components[0].file_count=9,e=>e.view.components[0].id=e.view.components[1].id,e=>e.view.runtime_verified=true]){const e=example();modify(e);assert.equal(brainCoreStatus(JSON.stringify(e)).status,'INVALID_EXPORT')}});
test('bridge strips extra fields; no raw sources or file paths are returned',()=>{const e=example();e.view.raw_source='SECRET';e.view.components[0].path='secret.py';const data=parseCoreEnvelope(JSON.stringify(e));assert.equal(data.view.raw_source,undefined);assert.equal(data.view.components[0].path,undefined)});
