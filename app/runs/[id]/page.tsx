"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { RunDetailTabs } from "@/components/runs/run-detail-tabs";
import { useRunDetail } from "@/lib/api";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/format";

export default function RunDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { data: detail, isLoading, error } = useRunDetail(id);

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
        загрузка /api/runs/{id}…
      </div>
    );
  }
  if (error || !detail) {
    return (
      <div className="flex flex-col gap-3">
        <Banner tone="err" title={error ? "Прогон недоступен" : `Прогон не найден: ${id}`}>
          {error instanceof Error ? error.message : "каталог прогона отсутствует в SEC_ROOT/runs"}
        </Banner>
        <Link href="/runs" className="inline-flex items-center gap-1 text-xs text-blueteam hover:underline">
          <ArrowLeft className="size-3" /> к истории запусков
        </Link>
      </div>
    );
  }

  const st = detail.state;
  const status = typeof st?.status === "string" ? st.status : "unknown";
  const phase = typeof st?.phase === "string" ? st.phase : null;
  const round = typeof st?.round === "number" ? st.round : null;
  const workdir = typeof st?.workdir === "string" ? st.workdir : null;

  const stats: [string, React.ReactNode][] = [
    ["Профиль", detail.profile],
    ["Кругов выполнено", round === null ? "—" : String(round)],
    ["Раунды с артефактами", detail.rounds_available.length ? detail.rounds_available.join(", ") : "—"],
    ["Отчётов", String(detail.reports.length)],
    ["Наборов патчей", String(detail.patches.length)],
    [
      "Workdir",
      <span key="wd" className="block max-w-[220px] truncate font-mono text-[11px]" title={workdir ?? ""}>
        {workdir ?? "—"}
      </span>,
    ],
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* шапка прогона */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-mono text-sm font-semibold">{detail.id}</h1>
          <Badge tone={STATUS_TONE[status] ?? "neutral"}>
            {STATUS_LABEL[status] ?? status}
          </Badge>
          {phase && <Badge tone="outline">{phase}</Badge>}
          <Link
            href="/reports"
            className="ml-auto inline-flex items-center gap-1 text-xs text-blueteam hover:underline"
          >
            отчёты <ArrowUpRight className="size-3" />
          </Link>
        </div>
        <div className="tabular mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(([k, val]) => (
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
