// The bridge accepts only the aggregate read-only view exported by the pinned core.
// No browser-controlled paths, commands, source excerpts, model or agent dispatch.
import {SHOP_COMMIT,SNAPSHOT,SEC_COMMIT} from './qa-report.ts';
export type CoreView={commit:string;snapshot:string;files:number;indexed:number;excluded:number;parse_errors:number;partial:boolean;component_count:number;components:{id:string;kind:'DECLARED'|'DIRECTORY_GROUP';file_count:number}[];runtime_verified:false};
export type CoreEnvelope={coreCommit:string;verifiedAt:string;view:CoreView};
const record=(v:unknown):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error('INVALID_VIEW');return v as Record<string,unknown>};
const number=(v:unknown):number=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>10000)throw Error('INVALID_COUNT');return v};
export function parseCoreEnvelope(text:string):CoreEnvelope{
 if(text.length>16384)throw Error('VIEW_LIMIT');
 const input=record(JSON.parse(text));
 if(input.coreCommit!==SEC_COMMIT||typeof input.verifiedAt!=='string'||!Number.isFinite(Date.parse(input.verifiedAt)))throw Error('INVALID_CORE');
 const v=record(input.view);
 if(v.commit!==SHOP_COMMIT||v.snapshot!==SNAPSHOT||v.runtime_verified!==false||typeof v.partial!=='boolean'||!Array.isArray(v.components))throw Error('INVALID_BINDING');
 const files=number(v.files),indexed=number(v.indexed),excluded=number(v.excluded),parse_errors=number(v.parse_errors),component_count=number(v.component_count);
 if(files!==indexed+excluded||v.partial!==(excluded>0)||component_count!==v.components.length||component_count>100)throw Error('INCONSISTENT_VIEW');
 const ids=new Set<string>();
 const components=v.components.map(raw=>{const c=record(raw);if(typeof c.id!=='string'||!(/^[a-zA-Z0-9._-]{1,100}$/).test(c.id)||ids.has(c.id)||!(c.kind==='DECLARED'||c.kind==='DIRECTORY_GROUP'))throw Error('INVALID_COMPONENT');ids.add(c.id);return {id:c.id,kind:c.kind as CoreView['components'][number]['kind'],file_count:number(c.file_count)}});
 if(components.reduce((s,c)=>s+c.file_count,0)!==indexed)throw Error('INCONSISTENT_COMPONENTS');
 return {coreCommit:SEC_COMMIT,verifiedAt:input.verifiedAt,view:{commit:SHOP_COMMIT,snapshot:SNAPSHOT,files,indexed,excluded,parse_errors,partial:v.partial,component_count,components,runtime_verified:false}};
}
export function brainCoreStatus(text:string|undefined){
 if(!text)return {status:'NOT_CONNECTED' as const};
 try{return {status:'VERIFIED_AT_STARTUP' as const,...parseCoreEnvelope(text)}}catch{return {status:'INVALID_EXPORT' as const}}
}
