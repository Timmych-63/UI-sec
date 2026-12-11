import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerProject,workspace,recordFunctionalRun } from '../lib/qa-workspace.ts';
test('three source kinds are persisted as metadata without accessing their source',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sec-workspace-test-'));process.env.SEC_QA_DATA_DIR=dir;
 try{
  for(const [kind,reference] of [['local','C:\\not-present'],['git','https://github.com/example/repo'],['zip','missing.zip']])registerProject({name:kind,kind,reference,revision:''});
  assert.equal(workspace().projects.length,3);
  assert.throws(()=>registerProject({name:'bad',kind:'git',reference:'file:///etc/passwd',revision:''}),/INVALID_PROJECT/);
  assert.throws(()=>registerProject({name:'again',kind:'zip',reference:'missing.zip',revision:''}),/DUPLICATE_PROJECT/);
  assert.throws(()=>registerProject({name:'bad',kind:'local',reference:'x',revision:'',extra:true}),/INVALID_PROJECT/);
  const run={id:'test',status:'FAIL',passed:null,cleanup:'NOT_RUN',elapsedSeconds:0,finishedAt:new Date().toISOString()};
  recordFunctionalRun(run);recordFunctionalRun(run);assert.deepEqual(workspace().runs,[run]);
 }finally{delete process.env.SEC_QA_DATA_DIR;rmSync(dir,{recursive:true,force:true});}
});

test('model journal preserves independent functional history and deduplicates entries',async()=>{
 const {recordModelRun,modelHistory}=await import('../lib/qa-workspace.ts');
 const dir=mkdtempSync(join(tmpdir(),'sec-model-journal-'));process.env.SEC_QA_DATA_DIR=dir;
 try {
  assert.deepEqual(modelHistory(),[]);
  const time=new Date().toISOString();
  const run={id:'model-test',model:'qwen3:4b-instruct-2507-q4_K_M',status:'INCOMPLETE',startedAt:time,finishedAt:time,results:[]};
  const functional={id:'functional-test',status:'PASS',passed:10,cleanup:'PASS',elapsedSeconds:1,finishedAt:time};
  recordFunctionalRun(functional);recordModelRun(run);recordModelRun(run);
  assert.deepEqual(modelHistory(),[run]);assert.deepEqual(workspace().runs,[functional]);
 }finally{delete process.env.SEC_QA_DATA_DIR;rmSync(dir,{recursive:true,force:true});}
});
