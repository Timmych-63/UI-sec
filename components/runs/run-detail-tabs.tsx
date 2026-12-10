"use client";

/* Вкладки карточки прогона: Обзор (снимок state.json), Отчёты (reports/ c
   превью через /api/report), Патчи (раунды + diff через /api/diff). */
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiffView } from "./diff-view";
import { ReportPreview } from "./report-preview";
import type { RunDetail, RunStateSnapshot } from "@/lib/types";
import { formatBytes } from "@/lib/format";

/* --- Обзор: защитная таблица скалярных полей state.json + полный JSON --- */
function StateView({ state }: { state: RunStateSnapshot | null }) {
  if (!state) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        state.json отсутствует в каталоге прогона.
      </div>
    );
  }
  const scalars = Object.entries(state).filter(
    ([, v]) => ["string", "number", "boolean"].includes(typeof v) || v === null,
  );
  const nested = Object.entries(state).filter(
    ([, v]) => v !== null && typeof v === "object",
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {scalars.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 border-b border-border/60 px-3 py-2 last:border-0">
            <span className="text-xs text-muted-foreground">{k}</span>
            <span className="tabular max-w-[60%] truncate font-mono text-xs" title={String(v)}>
              {v === null ? "—" : String(v)}
            </span>
          </div>
        ))}
        {scalars.length === 0 && (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            в state.json нет скалярных полей
          </div>
        )}
      </div>
      {nested.length > 0 && (
        <details className="rounded-lg border border-border bg-card p-3">
          <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
            вложенные объекты state.json ({nested.length})
          </summary>
          <pre className="mt-2 max-h-[360px] overflow-auto font-mono text-[11px] leading-5 text-foreground/85">
            {JSON.stringify(Object.fromEntries(nested), null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}

/* --- Отчёты: список файлов reports/ + превью выбранного --- */
function ReportsView({ detail }: { detail: RunDetail }) {
  const [picked, setPicked] = useState<string | null>(null);
  // выбор пользователя, иначе первый файл (подстройка на рендере)
  const selected =
    picked && detail.reports.some((r) => r.file === picked)
      ? picked
      : detail.reports[0]?.file ?? null;

  if (detail.reports.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        В каталоге reports/ этого прогона нет файлов.
      </div>
    );
  }
  return (
    <div className="grid gap-3 md:grid-cols-[280px_1fr]">
      <div className="rounded-lg border border-border bg-card">
        {detail.reports.map((r) => (
          <button
            key={r.file}
            onClick={() => setPicked(r.file)}
            className={`flex w-full items-center gap-2 border-b border-border/60 px-3 py-2 text-left text-xs transition-colors last:border-0 cursor-pointer ${
              r.file === selected ? "bg-card-muted" : "hover:bg-card-muted/60"
            }`}
          >
            <span className="min-w-0 flex-1 truncate font-mono">{r.file}</span>
            <span className="shrink-0 text-[10px] text-muted-foreground">{formatBytes(r.size)}</span>
          </button>
        ))}
      </div>
      <div className="min-w-0">
        {selected && <ReportPreview id={detail.id} file={selected} />}
      </div>
    </div>
  );
}

/* --- Патчи: раунды из backup/patches, список файлов, diff выбранного --- */
function DiffSection({ detail }: { detail: RunDetail }) {
  const [pickedRound, setPickedRound] = useState<number | null>(null);
  const round =
    pickedRound !== null && detail.rounds_available.includes(pickedRound)
      ? pickedRound
      : detail.rounds_available[0] ?? null;
  const files = useMemo(
    () => (round === null ? [] : detail.patches.find((p) => p.round === round)?.files ?? []),
    [detail, round],
  );
  const [pickedFile, setPickedFile] = useState<string | null>(null);
  const file = pickedFile !== null && files.includes(pickedFile) ? pickedFile : files[0] ?? null;

  return (
    <div className="flex flex-col gap-3">
      {detail.rounds_available.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
          В этом прогоне нет каталогов backup/round_N или patches/round_N — патчи не применялись.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">раунд:</span>
            {detail.rounds_available.map((n) => (
              <button
                key={n}
                onClick={() => setPickedRound(n)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  n === round
                    ? "border-blueteam/40 bg-blueteam-soft text-blueteam"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                round {n}
              </button>
            ))}
            <Badge tone="neutral" className="ml-auto">
              {round !== null ? `файлов: ${files.length}` : "—"}
            </Badge>
          </div>
          {files.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {files.map((f) => (
                <button
                  key={f}
                  onClick={() => setPickedFile(f)}
                  className={`max-w-full truncate rounded-md border px-2 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                    f === file
                      ? "border-blueteam/40 bg-blueteam-soft text-foreground"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                  title={f}
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          <DiffView runId={detail.id} round={round} file={file} />
        </>
      )}
    </div>
  );
}

export function RunDetailTabs({ detail }: { detail: RunDetail }) {
  return (
    <Tabs defaultValue="state">
      <TabsList>
        <TabsTrigger value="state">Обзор</TabsTrigger>
        <TabsTrigger value="reports">Отчёты</TabsTrigger>
        <TabsTrigger value="diff">Патчи</TabsTrigger>
      </TabsList>
      <TabsContent value="state">
        <StateView state={detail.state} />
      </TabsContent>
      <TabsContent value="reports">
        <ReportsView detail={detail} />
      </TabsContent>
      <TabsContent value="diff">
        <DiffSection detail={detail} />
      </TabsContent>
    </Tabs>
  );
}
