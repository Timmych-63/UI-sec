"use client";
import {useEffect,useState} from 'react';
import {Badge,Button,Card,CardHeader,CardTitle,CardDescription,CardContent} from '@/components/ui/primitives';
import type {brainCoreStatus} from '@/lib/qa-brain-core';
type State=ReturnType<typeof brainCoreStatus>;
export function CoreBrain({compact=false}:{compact?:boolean}){
 const [state,setState]=useState<State|null>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true;fetch('/api/qa-brain-core',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();const v=await r.json();if(active)setState(v)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[]);
 const ready=state?.status==='VERIFIED_AT_STARTUP'?state:null;
 return <Card><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle>Project Brain · ядро SEC</CardTitle><Badge tone={error?'err':ready?'ok':'neutral'}>{error?'Нет связи':ready?'Проверен при запуске':state?.status==='INVALID_EXPORT'?'Некорректный экспорт':state?'Не подключён':'Ожидание'}</Badge></div><CardDescription>Данные штатного read-only viewer ядра. Снимок проверяется при запуске, не непрерывно. Исполнение приложения и безопасность не оцениваются.</CardDescription></CardHeader><CardContent className="space-y-3">
 {!ready&&<p className="text-sm text-muted-foreground">Для подключения используйте Start-IntegratedQA.ps1. Сохранённые исторические отчёты остаются отдельными.</p>}
 {ready&&<><div className="grid gap-2 sm:grid-cols-4">{[['Файлов',ready.view.files],['Индексировано',ready.view.indexed],['Исключено',ready.view.excluded],['Групп',ready.view.component_count]].map(([k,v])=><div key={k} className="rounded border border-border p-3"><div className="text-xs text-muted-foreground">{k}</div><div className="text-lg font-semibold tabular">{v}</div></div>)}</div><div className="break-all text-xs text-muted-foreground">Проверено: {new Date(ready.verifiedAt).toLocaleString('ru-RU')} · ошибки разбора: {ready.view.parse_errors} · частичный индекс: {ready.view.partial?'да':'нет'}</div>{!compact&&<><div className="break-all text-xs text-muted-foreground">SEC: {ready.coreCommit}<br/>Shop50: {ready.view.commit}<br/>Snapshot: {ready.view.snapshot}</div><div className="overflow-auto rounded border border-border"><table className="w-full text-left text-xs"><thead><tr><th className="p-2">Компонент</th><th className="p-2">Тип</th><th className="p-2">Файлов</th></tr></thead><tbody>{ready.view.components.map(c=><tr key={c.id} className="border-t border-border"><td className="p-2 break-all">{c.id}</td><td className="p-2">{c.kind}</td><td className="p-2 tabular">{c.file_count}</td></tr>)}</tbody></table></div></>}</>}
 </CardContent></Card>
}
