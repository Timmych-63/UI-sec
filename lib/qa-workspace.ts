import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Model, ModelResult } from './qa-model';

export type Project = { id:string; name:string; kind:'local'|'git'|'zip'; reference:string; revision:string; registeredAt:string };
export type RunSummary = { id:string; status:'PASS'|'FAIL'|'STOPPED'; passed:number|null; cleanup:'PASS'|'FAIL'|'NOT_RUN'; elapsedSeconds:number; finishedAt:string; mode?:'manual'|'assisted'|'automatic';steps?:{phase:string;status:string;startedAt?:string;finishedAt?:string;elapsedMs?:number;errorCode?:string}[];message?:string };
export type ModelRunSummary = { id:string; model:Model; status:'COMPLETE'|'INCOMPLETE'; startedAt:string; finishedAt:string; results:ModelResult[] };
type Store = { projects:Project[]; runs:RunSummary[]; modelRuns?:ModelRunSummary[] };
const directory = () => process.env.SEC_QA_DATA_DIR || join(homedir(), '.sec-qa');
function read():Store {
  const file=join(directory(),'workspace.json');
  if(!existsSync(file)) return {projects:[],runs:[]};
  const data=JSON.parse(readFileSync(file,'utf8'));
  if(!Array.isArray(data.projects)||!Array.isArray(data.runs)||(data.modelRuns!==undefined&&!Array.isArray(data.modelRuns))) throw new Error('INVALID_STORE');
  return data;
}
function write(data:Store) {
  const dir=directory(); mkdirSync(dir,{recursive:true});
  const temp=join(dir,randomUUID()+'.tmp');
  writeFileSync(temp,JSON.stringify(data,null,2),{encoding:'utf8',mode:0o600,flag:'wx'});
  renameSync(temp,join(dir,'workspace.json'));
}
export function workspace():Store {return read();}
export function registerProject(value:unknown):Project {
  if(!value||typeof value!=='object'||Array.isArray(value)) throw new Error('INVALID_PROJECT');
  const v=value as Record<string,unknown>;
  if(Object.keys(v).sort().join(',')!=='kind,name,reference,revision') throw new Error('INVALID_PROJECT');
  const clean=(x:unknown,max:number,empty=false)=>{if(typeof x!=='string'||x.length>max||/[\x00-\x1f\x7f]/.test(x)||(!empty&&!x.trim()))throw new Error('INVALID_PROJECT');return x.trim();};
  const name=clean(v.name,100),reference=clean(v.reference,500),revision=clean(v.revision,100,true);
  const kind=v.kind;
  if(kind!=='local'&&kind!=='git'&&kind!=='zip')throw new Error('INVALID_PROJECT');
  if(kind==='git'){let url:URL;try{url=new URL(reference);}catch{throw new Error('INVALID_PROJECT');}if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw new Error('INVALID_PROJECT');}
  else if(revision||(kind==='zip'&&!reference.toLowerCase().endsWith('.zip')))throw new Error('INVALID_PROJECT');
  const data=read();
  if(data.projects.length>=100)throw new Error('PROJECT_LIMIT');
  if(data.projects.some(x=>x.kind===kind&&x.reference===reference&&x.revision===revision))throw new Error('DUPLICATE_PROJECT');
  const project:Project={id:randomUUID(),name,kind,reference,revision,registeredAt:new Date().toISOString()};
  data.projects.push(project);write(data);return project;
}
export function recordFunctionalRun(run:RunSummary){
  const data=read();
  if(!data.runs.some(x=>x.id===run.id)){data.runs.unshift(run);data.runs=data.runs.slice(0,200);write(data);}
}

export function recordModelRun(run:ModelRunSummary){
  const data=read(), history=data.modelRuns??[];
  if(!history.some(x=>x.id===run.id)){data.modelRuns=[run,...history].slice(0,100);write(data);}
}
export function modelHistory():ModelRunSummary[]{return read().modelRuns??[];}
