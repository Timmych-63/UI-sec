"use client";
import {useEffect,useState} from 'react';
import {Badge,Card,CardHeader,CardTitle,CardDescription,CardContent} from '@/components/ui/primitives';
import type {hostMetrics} from '@/lib/qa-host';
type Metrics=Awaited<ReturnType<typeof hostMetrics>>;
const gib=(n:number)=>(n/1073741824).toFixed(2)+' GiB';
export function HostLive(){const [data,setData]=useState<Metrics|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;let timer:ReturnType<typeof setTimeout>;async function poll(){try{const r=await fetch('/api/qa-host',{cache:'no-store'});if(!r.ok)throw Error();const v=await r.json();if(active){setData(v);setError(false)}}catch{if(active)setError(true)}finally{if(active)timer=setTimeout(poll,2000)}}void poll();return()=>{active=false;clearTimeout(timer)}},[]);
 return <Card><CardHeader><CardTitle>Живые показатели компьютера <Badge tone={error?'err':data?'ok':'neutral'}>{error?'Нет связи':data?'Измерено':'Ожидание'}</Badge></CardTitle><CardDescription>{data?'Замер: '+new Date(data.sampledAt).toLocaleTimeString():'Получение данных'} · RAM всей ОС; RSS процесса UI. GPU — при доступном nvidia-smi.</CardDescription></CardHeader><CardContent className="space-y-2">{data&&<><div className="grid gap-3 md:grid-cols-3">{[['CPU',data.cpuPercent===null?'—':data.cpuPercent.toFixed(1)+'%'],['RAM',gib(data.ramTotalBytes-data.ramFreeBytes)+' / '+gib(data.ramTotalBytes)],['UI RSS',gib(data.uiRssBytes)]].map(([k,v])=><div key={k} className="rounded-md border border-border p-3"><div className="text-xs text-muted-foreground">{k}</div><div className="tabular text-lg font-semibold">{v}</div></div>)}</div>{data.gpu?.map((g,i)=><div key={i} className="rounded-md border border-border p-3 text-sm">{g.name} · VRAM {g.usedMiB}/{g.totalMiB} MiB · GPU {g.utilPercent}%</div>)??<p className="text-sm text-muted-foreground">GPU: не измерено</p>}</>}</CardContent></Card>
}
