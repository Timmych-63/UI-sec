"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { RunDetailTabs } from "@/components/runs/run-detail-tabs";
import { useRunDetail } from "@/lib/api";
import { VERDICT_LABEL, dateShort, dur } from "@/lib/format";

export default function RunDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: detail, isLoading, error } = useRunDetail(params.id);

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
        загрузка /api/runs/{params.id}…
      </div>
    );
  }
  if (error || !detail) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center">
        <div className="text-sm font-medium">Прогон не найден: {params.id}</div>
        <Link href="/runs" className="mt-2 inline-block text-xs text-blueteam hover:underline">
          ← к истории запусков
        </Link>
      </div>
    );
  }

  const run = detail.run;
  const v = VERDICT_LABEL[run.verdict];

  return (
    <div className="flex flex-col gap-4">
      {/* шапка прогона */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-sm font-semibold">{run.id}</h1>
          <Badge tone={v.tone === "ok" ? "ok" : v.tone === "err" ? "err" : v.tone === "warn" ? "warn" : "blue"}>
            {v.text}
          </Badge>
          <span className="text-xs text-muted-foreground">{dateShort(run.started_at)}</span>
          <Link
            href="/reports"
            className="ml-auto inline-flex items-center gap-1 text-xs text-blueteam hover:underline"
          >
            отчёты <ArrowUpRight className="size-3" />
          </Link>
        </div>
        <div className="tabular mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4 lg:grid-cols-7">
          {[
            ["Циклов", String(run.cycles)],
            ["RED", String(run.red_score)],
            ["BLUE", String(run.blue_score)],
            ["Находок", String(run.findings)],
            ["Патчей", String(run.patches)],
            ["Регрессий", String(run.regressions)],
            ["Длительность", dur(run.duration_s)],
          ].map(([k, val]) => (
            <div key={k} className="rounded-md bg-card-muted px-2.5 py-1.5">
              <div className="text-[10px] text-muted-foreground">{k}</div>
              <div className="font-medium">{val}</div>
            </div>
          ))}
        </div>
      </div>

      <RunDetailTabs detail={detail} />
    </div>
  );
}
