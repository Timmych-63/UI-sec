"use client";

import { useState } from "react";
import { FileText, Database, Bug, ScrollText, HardDrive, Copy, Check } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiffView } from "./diff-view";
import type { LogLine, RunDetail } from "@/lib/types";
import { SOURCE_LABEL, hhmmss } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND_ICON = {
  evidence: Bug,
  report: FileText,
  log: ScrollText,
  data: Database,
} as const;

const SOURCE_TONE = { system: "neutral", ollama: "neutral", red: "red", blue: "blue" } as const;
const LEVEL_TEXT = { DEBUG: "text-muted-foreground", INFO: "text-foreground", WARN: "text-warn", ERROR: "text-err" } as const;

function RunLogView({ logs }: { logs: LogLine[] }) {
  const [level, setLevel] = useState<"ALL" | LogLine["level"]>("ALL");
  const filtered = level === "ALL" ? logs : logs.filter((l) => l.level === level);

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {(["ALL", "INFO", "WARN", "ERROR", "DEBUG"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLevel(l)}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
              level === l
                ? "bg-card-muted text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-muted-foreground">строк: {filtered.length}</span>
      </div>
      <div className="max-h-[420px] overflow-y-auto rounded-lg border border-border bg-card font-mono text-[11.5px] leading-5">
        {filtered.map((l, i) => (
          <div key={i} className="flex min-w-max items-start gap-2 border-b border-border/40 px-3 py-1 last:border-0">
            <span className="tabular shrink-0 text-muted-foreground/70">{hhmmss(l.ts)}</span>
            <Badge tone={SOURCE_TONE[l.source]} className="shrink-0">{SOURCE_LABEL[l.source]}</Badge>
            <span className={cn("shrink-0 w-10", LEVEL_TEXT[l.level])}>{l.level}</span>
            <span className={LEVEL_TEXT[l.level]}>{l.msg}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="p-6 text-center text-muted-foreground">нет строк уровня {level}</div>
        )}
      </div>
    </div>
  );
}

function ArtifactsView({ detail }: { detail: RunDetail }) {
  const [selected, setSelected] = useState(0);
  const file = detail.artifacts[selected];

  return (
    <div className="grid gap-3 md:grid-cols-[260px_1fr]">
      <div className="rounded-lg border border-border bg-card">
        {detail.artifacts.map((a, i) => {
          const Icon = KIND_ICON[a.kind];
          return (
            <button
              key={a.path}
              onClick={() => setSelected(i)}
              className={cn(
                "flex w-full items-center gap-2 border-b border-border/60 px-3 py-2 text-left text-xs transition-colors last:border-0 cursor-pointer",
                i === selected ? "bg-card-muted" : "hover:bg-card-muted/60",
              )}
            >
              <Icon className={cn("size-3.5 shrink-0", a.kind === "evidence" ? "text-warn" : "text-muted-foreground")} />
              <span className="min-w-0 flex-1 truncate font-mono">{a.path}</span>
              <span className="shrink-0 text-[10px] text-muted-foreground">{a.size}</span>
            </button>
          );
        })}
      </div>
      <div className="min-h-[300px] rounded-lg border border-border bg-card p-3">
        <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
          <HardDrive className="size-3.5" />
          <span className="font-mono">{file?.path}</span>
          <Badge tone="neutral">{file?.kind}</Badge>
        </div>
        {file?.kind === "report" && file.path.endsWith("summary.md") ? (
          <div className="md max-w-none text-sm">
            <MarkdownLite md={detail.summary_md} />
          </div>
        ) : (
          <pre className="overflow-x-auto font-mono text-[11.5px] leading-5 text-muted-foreground">
{`# содержимое ${file?.path}

${file?.kind === "evidence"
  ? "19:42:03 GET /api/report/..%2f..%2f..%2fetc/passwd -> 403 (safe_join)\n19:44:11 POST /login x512 -> 401 (перебор, до патча без ограничений)\n19:46:27 POST /login token reuse -> 200 -> fix: jti revoked"
  : file?.kind === "data"
  ? "cycle,red,blue,findings,patches,tokens,latency_ms\n" +
    detail.metrics.map((m) => `${m.cycle},${m.red},${m.blue},${m.findings},${m.patches},${m.tokens},${m.latency_ms}`).join("\n")
  : "# полные логи прогона лежат в runs/<id>/logs/\n# в демо-фикстурах приведён фрагмент — см. вкладку «Лог»"}`}
          </pre>
        )}
      </div>
    </div>
  );
}

function DiagnosticsView({ detail }: { detail: RunDetail }) {
  const d = detail.diagnostics;
  const stats = [
    { label: "latency p50", value: `${d.latency_p50_ms} мс` },
    { label: "latency p95", value: `${d.latency_p95_ms} мс` },
    { label: "скорость генерации", value: `${d.tokens_per_s} tok/s` },
    { label: "запросов к LLM", value: String(d.llm_requests) },
    { label: "ошибок LLM", value: String(d.llm_errors) },
    { label: "vRAM", value: `${d.vram_used_gb} / ${d.vram_total_gb} ГБ` },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-card p-3">
            <div className="text-[11px] text-muted-foreground">{s.label}</div>
            <div className="tabular mt-1 text-sm font-semibold">{s.value}</div>
          </div>
        ))}
      </div>
      <div className="rounded-lg border border-border bg-card">
        <div className="border-b border-border px-3 py-2 text-xs font-medium text-muted-foreground">
          Последние ошибки / события диагностики (/api/diagnostics)
        </div>
        {d.errors.map((e, i) => (
          <div key={i} className="flex items-start gap-2 border-b border-border/60 px-3 py-2 text-xs last:border-0">
            <span className="tabular shrink-0 font-mono text-[11px] text-muted-foreground">
              {hhmmss(e.ts)}
            </span>
            <Badge tone="err" className="shrink-0">{e.where}</Badge>
            <span className="text-foreground/85">{e.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Лёгкий markdown: react-markdown на уровне страницы отчётов; здесь — минимальный
   рендер без внешних зависимостей, чтобы карточка оставалась лёгкой. */
function MarkdownLite({ md }: { md: string }) {
  const lines = md.split("\n");
  return (
    <div className="font-mono text-[11.5px] leading-5 text-foreground/85">
      {lines.map((l, i) => {
        if (l.startsWith("# ")) return <div key={i} className="mt-2 text-sm font-semibold text-foreground">{l.slice(2)}</div>;
        if (l.startsWith("## ")) return <div key={i} className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{l.slice(3)}</div>;
        if (l.startsWith("|")) return <div key={i} className="whitespace-pre">{l}</div>;
        if (/^\d+\./.test(l) || l.startsWith("- ")) return <div key={i} className="pl-3">{l}</div>;
        if (l.trim() === "") return <div key={i} className="h-2" />;
        return <div key={i}>{l}</div>;
      })}
    </div>
  );
}

export function RunDetailTabs({ detail }: { detail: RunDetail }) {
  return (
    <Tabs defaultValue="log">
      <TabsList>
        <TabsTrigger value="log">Лог</TabsTrigger>
        <TabsTrigger value="diff">Diff патчей</TabsTrigger>
        <TabsTrigger value="artifacts">Артефакты</TabsTrigger>
        <TabsTrigger value="diag">Диагностика</TabsTrigger>
      </TabsList>
      <TabsContent value="log">
        <RunLogView logs={detail.logs} />
      </TabsContent>
      <TabsContent value="diff">
        <DiffView files={detail.diffs} />
      </TabsContent>
      <TabsContent value="artifacts">
        <ArtifactsView detail={detail} />
      </TabsContent>
      <TabsContent value="diag">
        <DiagnosticsView detail={detail} />
      </TabsContent>
    </Tabs>
  );
}
