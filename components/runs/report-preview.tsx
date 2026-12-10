"use client";

/* Превью отчёта прогона: HTML рендерится в изолированном iframe (sandbox без
   скриптов), текст — в pre. Контент приходит из /api/report?id=&file=. */
import { Banner } from "@/components/ui/banner";
import { useReport } from "@/lib/api";

export function ReportPreview({ id, file }: { id: string; file: string }) {
  const { data, isLoading, isError, error } = useReport(id, file);

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center rounded-lg border border-border bg-card text-xs text-muted-foreground">
        загрузка {file}…
      </div>
    );
  }
  if (isError) {
    return <Banner tone="err" title="Отчёт не загружен">{error instanceof Error ? error.message : "—"}</Banner>;
  }
  if (!data) return null;

  if (data.mime === "text/html") {
    // sandbox="" — без скриптов и форм: снимок отчёта показывается только для чтения
    return (
      <iframe
        sandbox=""
        srcDoc={data.content}
        title={data.file}
        className="h-[560px] w-full rounded-lg border border-border bg-white"
      />
    );
  }
  return (
    <pre className="max-h-[560px] overflow-auto rounded-lg border border-border bg-card p-3 font-mono text-[11.5px] leading-5 text-foreground/85">
      {data.content}
    </pre>
  );
}
