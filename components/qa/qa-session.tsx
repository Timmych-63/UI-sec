"use client";
import {useState} from 'react';
import {Card,CardHeader,CardTitle,CardDescription,CardContent,Button} from '@/components/ui/primitives';
import {CoreBrain} from './core-brain';
import {ModelCheck} from './model-check';
import {FunctionalRun} from './functional-run';
import {SHOP_COMMIT} from '@/lib/qa-report';

export function QaSession(){
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 async function exportEvidence(){
  setBusy(true);setNotice('');
  try{
   const responses=await Promise.all(['/api/qa-brain-core','/api/qa-model','/api/qa-functional'].map(url=>fetch(url,{cache:'no-store'})));
   if(responses.some(r=>!r.ok))throw Error('Один из источников недоступен');
   const [brain,model,functional]=await Promise.all(responses.map(r=>r.json()));
   const {history,models,...currentModel}=model;void history;void models;
   const report={schema:'SEC_QA_INDEPENDENT_EVIDENCE_V1',collectedAt:new Date().toISOString(),shopCommit:SHOP_COMMIT,scope:'Independent observations, not a single run or security verdict',brainAtStartup:brain,modelCurrentProcess:currentModel,functionalCurrentProcess:functional};
   const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='SEC-QA-evidence.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   setNotice('Сводка текущих наблюдений сформирована. Исторические результаты не подставляются.');
  }catch(e){setNotice(e instanceof Error?e.message:'Не удалось сформировать сводку')}finally{setBusy(false)}
 }
 return <div className="space-y-4">
  <Card><CardHeader><CardTitle>Shop50 · рабочий QA-прогон</CardTitle><CardDescription>Одна страница для трёх независимых проверок. Каждый этап запускается вручную; оценка модели не управляет тестами.</CardDescription></CardHeader><CardContent className="space-y-2"><p className="break-all text-xs text-muted-foreground">Закреплённая версия: {SHOP_COMMIT}</p><Button variant="outline" disabled={busy} onClick={()=>void exportEvidence()}>Сохранить текущие наблюдения (JSON)</Button><p role="status" className="text-xs text-muted-foreground">{notice}</p></CardContent></Card>
  <h2 className="text-sm font-semibold">1. Проверенный при запуске снимок</h2><CoreBrain compact/>
  <h2 className="text-sm font-semibold">2. Независимая оценка выбранной модели</h2><ModelCheck/>
  <h2 className="text-sm font-semibold">3. Обычные функциональные тесты Shop50</h2><FunctionalRun/>
 </div>;
}
