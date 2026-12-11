import { NextResponse } from 'next/server';
import { registerProject, workspace } from '@/lib/qa-workspace';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store'};
const local=(host:string|null)=>!!host&&/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(host);
export function GET(request:Request){
  if(!local(request.headers.get('host')))return NextResponse.json({error:'Только локальный интерфейс'},{status:403,headers});
  try{return NextResponse.json(workspace(),{headers});}catch{return NextResponse.json({error:'Не удалось прочитать журнал'},{status:500,headers});}
}
export async function POST(request:Request){
  const host=request.headers.get('host');
  if(!local(host)||request.headers.get('origin')!==`http://${host}`||!request.headers.get('content-type')?.startsWith('application/json'))return NextResponse.json({error:'Только локальный интерфейс'},{status:403,headers});
  let value:unknown;try{const body=await request.text();if(body.length>3000)throw new Error();value=JSON.parse(body);}catch{return NextResponse.json({error:'Некорректный запрос'},{status:400,headers});}
  try{return NextResponse.json(registerProject(value),{status:201,headers});}catch(e){const code=e instanceof Error?e.message:'';const known=['INVALID_PROJECT','PROJECT_LIMIT','DUPLICATE_PROJECT'].includes(code);return NextResponse.json({error:code==='DUPLICATE_PROJECT'?'Проект уже зарегистрирован':code==='PROJECT_LIMIT'?'Лимит 100 проектов':code==='INVALID_PROJECT'?'Проверьте поля проекта':'Не удалось сохранить проект'},{status:known?400:500,headers});}
}
