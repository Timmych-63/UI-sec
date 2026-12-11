import {NextResponse} from 'next/server';
import {loopbackHost} from '@/lib/qa-local';
import {brainCoreStatus} from '@/lib/qa-brain-core';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export function GET(request:Request){
 if(!loopbackHost(request.headers.get('host')))return NextResponse.json({error:'Local only'},{status:403});
 const data=brainCoreStatus(process.env.SEC_QA_BRAIN_VIEW);
 return NextResponse.json(data,{headers:{'Cache-Control':'no-store'}});
}
