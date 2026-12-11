import { cpus,totalmem,freemem } from 'node:os';
import { execFile } from 'node:child_process';
export function cpuCounters(){return cpus().reduce((s,c)=>({idle:s.idle+c.times.idle,total:s.total+Object.values(c.times).reduce((a,b)=>a+b,0)}),{idle:0,total:0})}
export function cpuBetween(a:{idle:number;total:number},b:{idle:number;total:number}){const elapsed=b.total-a.total;return elapsed>0?Math.max(0,Math.min(100,100*(1-(b.idle-a.idle)/elapsed))):null;}
export function parseGpu(text:string){return text.trim().split(/\r?\n/).flatMap(row=>{const parts=row.split(',').map(s=>s.trim());if(parts.length!==4||!parts[0])return [];const [used,total,util]=parts.slice(1).map(s=>/^\d+$/.test(s)?Number(s):NaN);return Number.isFinite(used)&&Number.isFinite(total)&&total>0&&used<=total&&util>=0&&util<=100?[{name:parts[0],usedMiB:used,totalMiB:total,utilPercent:util}]:[]});}
export async function hostMetrics(){
 const before=cpuCounters();
 const gpu=new Promise<ReturnType<typeof parseGpu>|null>(resolve=>execFile('nvidia-smi',['--query-gpu=name,memory.used,memory.total,utilization.gpu','--format=csv,noheader,nounits'],{timeout:2500,maxBuffer:16384,windowsHide:true},(error,stdout)=>{if(error)resolve(null);else{const rows=parseGpu(stdout);resolve(rows.length?rows:null)}}));
 await new Promise(r=>setTimeout(r,200));
 return {sampledAt:new Date().toISOString(),cpuPercent:cpuBetween(before,cpuCounters()),ramTotalBytes:totalmem(),ramFreeBytes:freemem(),uiRssBytes:process.memoryUsage().rss,gpu:await gpu};
}
