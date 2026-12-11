import { NextResponse } from 'next/server';
import { hostMetrics } from '@/lib/qa-host';
import { loopbackHost } from '@/lib/qa-local';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){if(!loopbackHost(req.headers.get('host')))return NextResponse.json({error:'Local only'},{status:403});return NextResponse.json(await hostMetrics(),{headers:{'Cache-Control':'no-store'}});}
