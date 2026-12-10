"use client";

/* Отчёты: выбор прогона с диска (<SEC_ROOT>/runs), список файлов reports/ и
   превью (HTML — в изолированном iframe, текст — в pre) через /api/report.
   Импорт BRAIN_RUN.json / SUMMARY.json остаётся на странице /qa. */
import { useState } from "react";
import { Badge, Select } from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { ReportPreview } from "@/components/runs/report-preview";
import { useRunDetail, useRuns } from "@/lib/api";
import { STATUS_LABEL, STATUS_TONE, formatBytes } from "@/lib/format";

export default function ReportsPage() {
  const { data: runs, isLoading, isError, error } = useRuns();
  const [pickedRun, setPickedRun] = useState<string | null>(null);
  // активный прогон: выбор пользователя, иначе самый свежий (подстройка на рендере)
  const runId =
    pickedRun && runs?.some((r) => r.id === pickedRun) ? pickedRun : runs?.[0]?.id ?? "";

  const { data: detail, isLoading: detailLoading } = useRunDetail(runId);
  const [pickedFile, setPickedFile] = useState<string | null>(null);
  // активный файл отчёта: выбор пользователя, иначе первый в reports/
  const file =
    pickedFile && detail?.reports.some((r) => r.file === pickedFile)
      ? pickedFile
      : detail?.reports[0]?.file ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Отчёты</h1>
          <p className="text-xs text-muted-foreground">
            Артефакты прогона из &lt;SEC_ROOT&gt;/runs/&lt;id&gt;/reports/ · GET /api/report
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">прогон:</span>
          <Select
            className="w-56 font-mono text-xs"
            value={runId}
            onChange={(e) => setPickedRun(e.target.value)}
          >
            {(runs ?? []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.id}
                {r.status === "running" ? " (идёт)" : ""}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isError && (
        <Banner tone="err" title="Список прогонов недоступен">
          {error instanceof Error ? error.message : "запрос /api/runs не выполнен"}
        </Banner>
      )}
      {!isError && isLoading && (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
          загрузка /api/runs…
        </div>
      )}
      {!isError && !isLoading && runs && runs.length === 0 && (
        <Banner tone="info" title="Прогонов пока нет">
          Запустите первый прогон на странице «Обзор» — после него здесь появятся отчёты.
        </Banner>
      )}

      {runId && (
        <div className="grid items-start gap-3 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="rounded-lg border border-border bg-card">
            <div className="border-b border-border bg-card-muted px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground">
              файлы reports/
            </div>
            {detailLoading && (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">загрузка…</div>
            )}
            {detail && detail.reports.length === 0 && (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                в reports/ этого прогона нет файлов
              </div>
            )}
            {detail?.reports.map((r) => (
              <button
                key={r.file}
                onClick={() => setPickedFile(r.file)}
                className={`flex w-full items-center gap-2 border-b border-border/60 px-3 py-2 text-left text-xs transition-colors last:border-0 cursor-pointer ${
                  r.file === file ? "bg-card-muted" : "hover:bg-card-muted/60"
                }`}
              >
                <span className="min-w-0 flex-1 truncate font-mono">{r.file}</span>
                {r.file.endsWith(".html") ? (
                  <Badge tone="blue">html</Badge>
                ) : (
                  <Badge tone="neutral">{formatBytes(r.size)}</Badge>
                )}
              </button>
            ))}
          </div>
          <div className="min-w-0">
            {file && detail ? (
              <>
                <div className="mb-2 flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{file}</span>
                  <Badge tone={STATUS_TONE[detail.state?.status as string] ?? "neutral"}>
                    {STATUS_LABEL[detail.state?.status as string] ?? "—"}
                  </Badge>
                </div>
                <ReportPreview id={runId} file={file} />
              </>
            ) : (
              <div className="flex h-40 items-center justify-center rounded-lg border border-border bg-card text-xs text-muted-foreground">
                выберите файл отчёта слева
              </div>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Импорт локальных файлов BRAIN_RUN.json и SUMMARY.json остаётся на странице{" "}
        <span className="font-mono">/qa</span> — здесь показываются только отчёты прогонов ядра.
      </p>
    </div>
  );
}
