"use client";

/* Таблица истории запусков — данные с диска <SEC_ROOT>/runs; строки появляются
   со stagger (time-based CSS). Статусы — protective: неизвестные показываются как есть. */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { useRuns } from "@/lib/api";
import { STATUS_LABEL, STATUS_TONE, dateShort } from "@/lib/format";

export function RunsTable() {
  const { data: runs, isLoading, isError, error } = useRuns();

  if (isError) {
    return (
      <Banner tone="err" title="История прогонов недоступна">
        {error instanceof Error ? error.message : "запрос /api/runs не выполнен"}
      </Banner>
    );
  }

  if (isLoading || !runs) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
        загрузка /api/runs…
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-card-muted text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2 font-medium">ID прогона</th>
              <th className="px-3 py-2 font-medium">Профиль</th>
              <th className="px-3 py-2 font-medium">Статус</th>
              <th className="px-3 py-2 font-medium">Фаза</th>
              <th className="px-3 py-2 text-right font-medium">Кругов</th>
              <th className="px-3 py-2 text-right font-medium">Заявлено</th>
              <th className="px-3 py-2 font-medium">Обновлён</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {runs.map((r, i) => {
              const rounds =
                r.rounds_requested !== null ? `${r.rounds_done}/${r.rounds_requested}` : String(r.rounds_done);
              return (
                <tr
                  key={r.id}
                  style={{ animationDelay: `${Math.min(i * 0.03, 0.3)}s` }}
                  className="sec-enter group border-b border-border/60 transition-colors last:border-0 hover:bg-card-muted"
                >
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/runs/${r.id}`}
                      className="font-mono text-xs text-foreground underline-offset-4 hover:underline"
                    >
                      {r.id}
                    </Link>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.profile}</td>
                  <td className="px-3 py-2.5">
                    <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>
                      {STATUS_LABEL[r.status] ?? r.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.phase ?? "—"}</td>
                  <td className="tabular px-3 py-2.5 text-right text-xs">{rounds}</td>
                  <td className="tabular px-3 py-2.5 text-right text-xs text-muted-foreground">
                    {r.rounds_requested ?? "—"}
                  </td>
                  <td className="tabular px-3 py-2.5 text-xs text-muted-foreground">
                    {dateShort(r.updated_at)}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <ChevronRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
                  </td>
                </tr>
              );
            })}
            {runs.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-xs text-muted-foreground">
                  Прогонов не найдено — запустите первый прогон на странице «Обзор».
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
