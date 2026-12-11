import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateModel,isModel,QUESTIONS} from '../lib/qa-model.ts';
import {parseGpu,cpuBetween} from '../lib/qa-host.ts';
import {summarizeInventory,inspectZip} from '../lib/qa-inventory.ts';
test('fixed model tasks: exact scoring and real counters only',async()=>{
 let i=0;const out=await evaluateModel('qwen3:4b-instruct-2507-q4_K_M',async(url,opt)=>{assert.equal(url,'http://127.0.0.1:11434/api/chat');const body=JSON.parse(opt.body);assert.equal(body.messages[1].content,QUESTIONS[i].prompt);assert.equal(body.tools,undefined);return Response.json({done:true,message:{content:JSON.stringify({answer:QUESTIONS[i++].expected})},prompt_eval_count:20,eval_count:3})});
 assert.equal(out.length,4);assert.ok(out.every(r=>r.correct&&r.promptTokens===20));
 assert.ok(!isModel('arbitrary-model'));
});
test('failed or truncated local inference is not counted as incorrect',async()=>{const out=await evaluateModel('qwen3:4b-instruct-2507-q4_K_M',async()=>Response.json({done:true,done_reason:'length'}));assert.equal(out.length,1);assert.equal(out[0].status,'ERROR');assert.equal(out[0].correct,null)});
test('actual metrics distinguish unavailable and measured',()=>{assert.equal(cpuBetween({idle:5,total:10},{idle:10,total:20}),50);assert.equal(cpuBetween({idle:5,total:10},{idle:5,total:10}),null);assert.deepEqual(parseGpu('RTX 5060, 1000, 8151, 25'),[{name:'RTX 5060',usedMiB:1000,totalMiB:8151,utilPercent:25}]);assert.deepEqual(parseGpu('GPU, N/A, 123, 0'),[])});
test('inventory excludes generated/sensitive entries and rejects unsafe paths',()=>{const r=summarizeInventory([{path:'proj/a.ts',size:10},{path:'proj/.env',size:5},{path:'proj/node_modules/b.js',size:9}]);assert.equal(r.files,3);assert.equal(r.excluded,2);assert.equal(r.totalBytes,10);assert.throws(()=>summarizeInventory([{path:'../x',size:1}]));assert.throws(()=>summarizeInventory([{path:'a',size:1},{path:'a',size:1}]))});
test('ZIP inventory reads directory only and rejects malformed archive',async()=>{const name=Buffer.from('a.txt');const dir=Buffer.alloc(46+name.length);dir.writeUInt32LE(0x02014b50);dir.writeUInt32LE(7,24);dir.writeUInt16LE(name.length,28);name.copy(dir,46);const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(dir.length,12);assert.deepEqual(await inspectZip(new Blob([dir,end])),[{path:'a.txt',size:7}]);await assert.rejects(inspectZip(new Blob(['bad'])))});
import {needsApproval} from '../lib/qa-functional.ts';
test('approval gates apply only to fixed functional phases, never cleanup',()=>{
 assert.equal(needsApproval('manual','snapshot'),true);assert.equal(needsApproval('manual','cleanup'),false);assert.equal(needsApproval('assisted','startup'),false);assert.equal(needsApproval('assisted','tests'),true);assert.equal(needsApproval('automatic','tests'),false);
});
import {startFunctionalJob,stopFunctionalJob,getFunctionalJob} from '../lib/qa-functional.ts';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('operator can stop while waiting before snapshot; no repository accessed',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sec-gate-'));const old=process.env.SEC_SHOP50_REPO,oldData=process.env.SEC_QA_DATA_DIR;process.env.SEC_QA_DATA_DIR=dir;process.env.SEC_SHOP50_REPO='missing-repository-must-not-be-accessed';
 try{const job=startFunctionalJob('manual');assert.equal(job.waitingFor,'snapshot');assert.equal(job.steps.length,0);stopFunctionalJob();for(let i=0;i<20&&getFunctionalJob().status==='STOPPING';i++)await new Promise(r=>setTimeout(r,5));assert.equal(getFunctionalJob().status,'STOPPED');assert.equal(getFunctionalJob().waitingFor,null);assert.equal(getFunctionalJob().cleanup,'NOT_RUN');}
 finally{if(old===undefined)delete process.env.SEC_SHOP50_REPO;else process.env.SEC_SHOP50_REPO=old;if(oldData===undefined)delete process.env.SEC_QA_DATA_DIR;else process.env.SEC_QA_DATA_DIR=oldData;rmSync(dir,{recursive:true,force:true});}
});
import {scoreAnswer} from '../lib/qa-model.ts';
test('observed decimal five is mathematically correct; exact formatting is reported independently',()=>{
 assert.deepEqual(scoreAnswer('A1','5.0','5'),{correct:true,formatExact:false});
 assert.deepEqual(scoreAnswer('A1','5','5'),{correct:true,formatExact:true});
 assert.equal(scoreAnswer('A1','5.0000000000000001','5').correct,false);
 assert.equal(scoreAnswer('A1','5 things','5').correct,false);
 assert.equal(scoreAnswer('B1','apply','Apply').correct,false);
});
test('observed live answer 5.0 is qualified by the evaluator without relaxing other tasks',async()=>{
 let i=0;const out=await evaluateModel('qwen3:4b-instruct-2507-q4_K_M',async()=>Response.json({done:true,message:{content:JSON.stringify({answer:i===0?(i++,'5.0'):QUESTIONS[i++].expected})},prompt_eval_count:20,eval_count:3}));
 assert.equal(out.length,4);assert.ok(out.every(r=>r.correct));assert.equal(out[0].formatExact,false);
});
