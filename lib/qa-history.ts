import type { ModelRunSummary, RunSummary } from './qa-workspace';

// Only recorded observations. Missing counters have no inferred value.
export function modelMetrics(run: ModelRunSummary) {
  const measured=run.results.filter(r=>r.status==='MEASURED'&&r.correct!==null);
  const sum=(key:'promptTokens'|'completionTokens')=>
    measured.length>0&&measured.every(r=>typeof r[key]==='number'&&Number.isSafeInteger(r[key])&&r[key]!>=0)
      ? measured.reduce((n,r)=>n+r[key]!,0):null;
  const start=Date.parse(run.startedAt),end=Date.parse(run.finishedAt);
  return {measured:measured.length,correct:measured.filter(r=>r.correct===true).length,
    exact:measured.filter(r=>r.formatExact===true).length,
    promptTokens:sum('promptTokens'),completionTokens:sum('completionTokens'),
    elapsedMs:Number.isFinite(start)&&Number.isFinite(end)&&end>=start?end-start:null};
}
export function functionalComparison(a:RunSummary,b:RunSummary){
  // Operator waiting time is included; compare only matching execution modes and fully successful runs.
  return a.status==='PASS'&&b.status==='PASS'&&a.cleanup==='PASS'&&b.cleanup==='PASS'&&
    a.passed===10&&b.passed===10&&!!a.mode&&a.mode===b.mode&&
    Number.isFinite(a.elapsedSeconds)&&a.elapsedSeconds>=0&&Number.isFinite(b.elapsedSeconds)&&b.elapsedSeconds>=0
    ? b.elapsedSeconds-a.elapsedSeconds:null;
}
export function displayDuration(ms:number|null|undefined){
 return typeof ms==='number'&&Number.isFinite(ms)&&ms>=0? (ms/1000).toFixed(3)+' с':'—';
}
