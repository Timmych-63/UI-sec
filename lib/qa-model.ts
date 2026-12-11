// Fixed educational questions; no source repository input, external tools or execution.
export const MODELS=['qwen3:4b-instruct-2507-q4_K_M','qwen2.5-coder:7b-instruct-q4_K_M'] as const;
export type Model=typeof MODELS[number];
export const QUESTIONS=[
 {id:'A1',role:'Анализ',prompt:'In a fictional bookstore, there are 8 books and 3 are sold. Return the number left as decimal text.',expected:'5'},
 {id:'B1',role:'Предложения',prompt:'A button is labelled "Save" but the requested label is "Apply". Return only the requested label.',expected:'Apply'},
 {id:'C1',role:'Архитектурная проверка',prompt:'A fictional component A declares a dependency on B. Does this alone prove B depends on A? Answer YES or NO.',expected:'NO'},
 {id:'A2',role:'Анализ',prompt:'Python example: def label(): return "Garden"; a caller returns "Welcome " + label(). What exact text is returned?',expected:'Welcome Garden'},
] as const;
export function isModel(v:unknown):v is Model{return typeof v==='string'&&(MODELS as readonly string[]).includes(v)}
export type ModelResult={id:string;role:string;answer:string|null;correct:boolean|null;formatExact:boolean|null;status:'MEASURED'|'ERROR';promptTokens:number|null;completionTokens:number|null;elapsedMs:number};
// A1 requests decimal text. Accept only exact decimal representations of five;
 // do not round an almost-correct number or relax the other three string tasks.
export function scoreAnswer(id:string,answer:string,expected:string){
 const formatExact=answer===expected;
 return {correct:formatExact||(id==='A1'&&expected==='5'&&/^\+?0*5(?:\.0+)?$/.test(answer)),formatExact};
}
function count(v:unknown){return typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null}
export async function evaluateModel(model:Model,send:typeof fetch=fetch,onResult?:(result:ModelResult)=>void):Promise<ModelResult[]>{
 const results:ModelResult[]=[];
 for(const q of QUESTIONS){
  const start=Date.now();
  try{
   const r=await send('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(45000),body:JSON.stringify({model,stream:false,format:{type:'object',properties:{answer:{type:'string'}},required:['answer'],additionalProperties:false},options:{temperature:0,num_ctx:2048,num_predict:64},messages:[{role:'system',content:'Answer the fixed educational question. Return one JSON object with a string field named answer. No extra fields.'},{role:'user',content:q.prompt}]})});
   if(!r.ok)throw Error('MODEL_HTTP');
   const data=await r.json();if(data.done!==true||data.done_reason==='length'||typeof data.message?.content!=='string'||data.message.content.length>1024)throw Error('MODEL_OUTPUT');
   const obj=JSON.parse(data.message.content);if(!obj||Object.keys(obj).length!==1||typeof obj.answer!=='string'||obj.answer.length>200)throw Error('MODEL_SCHEMA');
   results.push({id:q.id,role:q.role,answer:obj.answer,...scoreAnswer(q.id,obj.answer,q.expected),status:'MEASURED',promptTokens:count(data.prompt_eval_count),completionTokens:count(data.eval_count),elapsedMs:Date.now()-start});onResult?.(results[results.length-1]);
  }catch{results.push({id:q.id,role:q.role,answer:null,correct:null,formatExact:null,status:'ERROR',promptTokens:null,completionTokens:null,elapsedMs:Date.now()-start});onResult?.(results[results.length-1]);break}
 }
 return results;
}
