"use client";
import { useState,useEffect,type FormEvent } from 'react';
import { FolderOpen, RefreshCw, Play } from 'lucide-react';
import { Badge,Button,Card,CardHeader,CardTitle,CardDescription,CardContent } from '@/components/ui/primitives';
import type { Project,RunSummary } from '@/lib/qa-workspace';
const input='w-full rounded-md border border-border bg-background px-3 py-2 text-sm';
const labels={local:'Локальная папка',git:'Git (HTTPS)',zip:'ZIP-архив'};
export function ProjectWorkspace({onShop50}:{onShop50:()=>void}){
  const [data,setData]=useState<{projects:Project[];runs:RunSummary[]}|null>(null),[error,setError]=useState(''),[name,setName]=useState(''),[kind,setKind]=useState<Project['kind']>('local'),[reference,setReference]=useState(''),[revision,setRevision]=useState(''),[busy,setBusy]=useState(false);
  async function refresh(){try{const r=await fetch('/api/qa-workspace',{cache:'no-store'});if(!r.ok)throw new Error();setData(await r.json());setError('');}catch{setError('Не удалось прочитать локальный реестр и журнал');}}
  useEffect(()=>{void refresh()},[]);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);try{const r=await fetch('/api/qa-workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,kind,reference,revision:kind==='git'?revision:''})});const result=await r.json();if(!r.ok)throw new Error(result.error??'Не сохранено');setName('');setReference('');setRevision('');await refresh();}catch(e){setError(e instanceof Error?e.message:'Не сохранено');}finally{setBusy(false)}}
  return <div className="space-y-4 sec-enter">
    <Card><CardHeader><div className="flex items-center justify-between gap-2"><CardTitle>Рабочее пространство проектов</CardTitle><Button size="sm" variant="outline" onClick={()=>void refresh()}><RefreshCw/>Обновить</Button></div><CardDescription>Реестр хранится локально. Регистрация ссылки или пути не скачивает, не распаковывает и не запускает код.</CardDescription></CardHeader><CardContent className="space-y-3">
      {error&&<p role="alert" className="text-sm text-err">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"><div><div className="font-medium">Shop50 <Badge tone="ok">Контрольный набор</Badge></div><div className="text-xs text-muted-foreground">10 обычных функциональных проверок · фиксированная версия</div></div><Button onClick={onShop50}><Play/>Проверки Shop50</Button></div>
      {data?.projects.map(p=><div key={p.id} className="rounded-md border border-border p-3"><div className="flex flex-wrap items-center gap-2 text-sm font-medium"><FolderOpen size={16}/>{p.name}<Badge>{labels[p.kind]}</Badge><Badge tone="warn">Только запись</Badge></div><div className="mt-1 break-all text-xs text-muted-foreground">{p.reference}{p.revision?' · '+p.revision:''}</div></div>)}
      <form onSubmit={submit} className="grid gap-3 rounded-md border border-border p-3 md:grid-cols-2">
        <label className="space-y-1 text-xs">Название<input className={input} value={name} onChange={e=>setName(e.target.value)} maxLength={100} required/></label>
        <label className="space-y-1 text-xs">Тип источника<select className={input} value={kind} onChange={e=>{setKind(e.target.value as Project['kind']);setReference('');setRevision('')}}>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
        <label className="space-y-1 text-xs">{kind==='git'?'URL репозитория':kind==='zip'?'Путь к архиву':'Путь к папке'}<input className={input} value={reference} onChange={e=>setReference(e.target.value)} maxLength={500} required/></label>
        {kind==='git'&&<label className="space-y-1 text-xs">Версия (необязательно)<input className={input} value={revision} onChange={e=>setRevision(e.target.value)} maxLength={100}/></label>}
        <div className="md:col-span-2"><Button disabled={busy} type="submit">Зарегистрировать проект</Button></div>
      </form>
    </CardContent></Card>
    <Card><CardHeader><CardTitle>Журнал функциональных прогонов</CardTitle><CardDescription>Только фактические завершённые запуски фиксированного набора Shop50. Исторические демонстрационные цифры не импортируются автоматически.</CardDescription></CardHeader><CardContent className="space-y-2">{!data?<p className="text-sm text-muted-foreground">Загрузка…</p>:data.runs.length===0?<p className="text-sm text-muted-foreground">Запусков пока нет.</p>:data.runs.map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-0"><div><Badge tone={r.status==='PASS'?'ok':r.status==='FAIL'?'err':'neutral'}>{r.status}</Badge> <span className="text-sm">{r.passed===null?'Не измерено':r.passed+'/10'} · {r.elapsedSeconds.toFixed(1)} с · очистка {r.cleanup}</span><div className="font-mono text-xs text-muted-foreground">{r.id}</div>{r.mode&&<div className="text-xs text-muted-foreground">Режим: {r.mode}</div>}{r.message&&<div className="text-xs">{r.message}</div>}{r.steps&&<div className="mt-1 flex flex-wrap gap-1">{r.steps.map(s=><Badge key={s.phase} tone={s.status==='PASS'?'ok':s.status==='FAIL'?'err':'neutral'}>{s.phase}: {s.status}</Badge>)}</div>}</div><span className="text-xs text-muted-foreground">{new Date(r.finishedAt).toLocaleString('ru-RU')}</span></div>)}</CardContent></Card>
  </div>
}
