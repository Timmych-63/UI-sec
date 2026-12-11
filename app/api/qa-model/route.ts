import { NextResponse } from 'next/server';
import {randomUUID} from 'node:crypto';
import {recordModelRun,modelHistory} from '@/lib/qa-workspace';
import { isModel,evaluateModel,MODELS,type ModelResult,type Model } from '@/lib/qa-model';
import { localJson,loopbackHost } from '@/lib/qa-local';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type State={status:'IDLE'|'RUNNING'|'COMPLETE'|'INCOMPLETE';model:Model|null;results:ModelResult[];id:string|null;startedAt:string|null;finishedAt:string|null;journal:string};
const g=globalThis as typeof globalThis & {qaModel?:State};
const state=g.qaModel??(g.qaModel={status:'IDLE',model:null,results:[],id:null,startedAt:null,finishedAt:null,journal:'NOT_RUN'});
const headers={'Cache-Control':'no-store'};
export function GET(req:Request){if(!loopbackHost(req.headers.get('host')))return NextResponse.json({error:'Local only'},{status:403});let history;try{history=modelHistory()}catch{return NextResponse.json({error:'Журнал недоступен'},{status:503,headers})}return NextResponse.json({...state,models:MODELS,history},{headers});}
export async function POST(req:Request){
 if(!localJson(req))return NextResponse.json({error:'Local only'},{status:403});
 let model:unknown;
 try{const t=await req.text();if(t.length>200)throw Error();const v=JSON.parse(t);if(!v||Object.keys(v).join()!=='model')throw Error();model=v.model;if(!isModel(model))throw Error();}catch{return NextResponse.json({error:'Выберите модель из списка'},{status:400});}
 if(state.status==='RUNNING')return NextResponse.json({error:'Оценка уже выполняется'},{status:409});
 state.status='RUNNING';state.model=model as Model;state.results=[];state.id=randomUUID();state.startedAt=new Date().toISOString();state.finishedAt=null;state.journal='PENDING';
 void evaluateModel(state.model,fetch,result=>{state.results=[...state.results,result]}).then(results=>{state.results=results;state.status=results.length===4&&results.every(r=>r.status==='MEASURED')?'COMPLETE':'INCOMPLETE'}).catch(()=>{state.status='INCOMPLETE'}).finally(()=>{state.finishedAt=new Date().toISOString();try{recordModelRun({id:state.id!,model:state.model!,status:state.status==='COMPLETE'?'COMPLETE':'INCOMPLETE',startedAt:state.startedAt!,finishedAt:state.finishedAt,results:state.results});state.journal='SAVED'}catch{state.journal='FAIL'}});
 return NextResponse.json(state,{status:202,headers});
}
