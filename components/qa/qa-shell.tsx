"use client";
import { Moon, Shield, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
export function QaShell({children}:{children:React.ReactNode}) {
  function toggleTheme(){const dark=document.documentElement.classList.toggle('dark');try{localStorage.setItem('sec-theme',dark?'dark':'light')}catch{/* unavailable */}}
  return <div className="flex h-dvh flex-col overflow-hidden bg-background"><header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 md:px-6"><span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground"><Shield className="size-4"/></span><div className="leading-tight"><div className="text-sm font-semibold tracking-tight">SEC</div><div className="text-[11px] text-muted-foreground">Отчётность · QA</div></div><div className="ml-auto flex items-center gap-2"><Badge tone="outline">Только чтение</Badge><button onClick={toggleTheme} aria-label="Сменить тему" className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-card-muted"><Sun className="size-4 dark:hidden"/><Moon className="hidden size-4 dark:block"/></button></div></header><main className="flex-1 overflow-y-auto"><div className="mx-auto w-full max-w-[1400px] p-4 md:p-6">{children}</div></main></div>;
}
