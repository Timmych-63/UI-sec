"use client";
import {useEffect,useState} from 'react';
import {Badge,Card,CardHeader,CardTitle,CardDescription,CardContent} from '@/components/ui/primitives';
import type {Job} from '@/lib/qa-functional';
import type {RunSummary} from '@/lib/qa-workspace';
export function LiveOverview(){
 const [job,setJob]=useState<Job|null>(null),[latest,setLatest]=useState<RunSummary|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;let timer:ReturnType<typeof setTimeout>;
 async function refresh(){try{const [current,history]=await Promise.all([fetch('/api/qa-functional',{cache:'no-store'}),fetch('/api/qa-workspace',{cache:'no-store'})]);if(!current.ok||!history.ok)throw Error();const j=await current.json(),h=await history.json();if(active){setJob(j);setLatest(h.runs[0]??null);setError(false)}}catch{if(active)setError(true)}finally{if(active)timer=setTimeout(refresh,2000)}}void refresh();return()=>{active=false;clearTimeout(timer)}},[]);
 return <Card><CardHeader><CardTitle>Текущий функциональный QA <Badge tone={error?'err':job?.status==='PASS'?'ok':'neutral'}>{error?'Нет связи':job?.status??'CONNECTING'}</Badge></CardTitle><CardDescription>Данные текущего исполнителя и последняя запись локального журнала</CardDescription></CardHeader><CardContent className="space-y-2 text-sm">{!error&&job&&<p>{job.message} · этап {job.phase??'—'} · тесты {job.passed??'—'}/10{job.elapsedSeconds!==null?' · '+job.elapsedSeconds.toFixed(1)+' с':''}</p>}{!error&&latest&&<p>Последняя сохранённая запись: {latest.status} · {latest.passed??'—'}/10 · {latest.elapsedSeconds.toFixed(1)} с · очистка {latest.cleanup} · {new Date(latest.finishedAt).toLocaleString('ru-RU')}</p>}{!error&&job&&!latest&&<p className="text-muted-foreground">Завершённых записей пока нет.</p>}</CardContent></Card>
}
