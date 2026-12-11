import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modelMetrics,functionalComparison,displayDuration} from '../lib/qa-history.ts';
const measured={status:'MEASURED',correct:true,formatExact:false,promptTokens:58,completionTokens:9};
const run={startedAt:'2026-12-11T16:05:57.189Z',finishedAt:'2026-12-11T16:05:57.688Z',results:[measured]};
test('history reports observed counts and duration without rounding to whole seconds',()=>{
 assert.deepEqual(modelMetrics(run),{measured:1,correct:1,exact:0,promptTokens:58,completionTokens:9,elapsedMs:499});
 assert.equal(displayDuration(499),'0.499 с');
});
test('unknown counters and dates remain unavailable',()=>{
 const result=modelMetrics({...run,finishedAt:'bad',results:[{...measured,completionTokens:null},{status:'ERROR',correct:null}]});
 assert.equal(result.measured,1);assert.equal(result.completionTokens,null);assert.equal(result.elapsedMs,null);
 assert.equal(modelMetrics({...run,results:[]}).promptTokens,null);
 assert.equal(displayDuration(undefined),'—');
});
test('comparison only for matched successful functional executions',()=>{
 const a={status:'PASS',cleanup:'PASS',passed:10,mode:'automatic',elapsedSeconds:24};
 const b={...a,elapsedSeconds:23};
 assert.equal(functionalComparison(a,b),-1);
 for(const change of [{mode:'assisted'},{mode:undefined},{cleanup:'FAIL'},{passed:9},{status:'STOPPED'}])assert.equal(functionalComparison(a,{...b,...change}),null);
});
