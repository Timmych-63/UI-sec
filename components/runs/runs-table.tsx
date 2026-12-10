"use client";

/* Таблица истории запусков — строки появляются со stagger (time-based CSS). */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import { useRuns } from "@/lib/api";
import { VERDICT_LABEL, dateShort, dur } from "@/lib/format";
import { cn } from "@/lib/utils";

export function RunsTable() {
  const { data: runs, isLoading } = useRuns();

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
              <th className="px-3 py-2 font-medium">Начало</th>
              <th className="px-3 py-2 font-medium text-right">Циклов</th>
              <th className="px-3 py-2 font-medium text-right">RED</th>
              <th className="px-3 py-2 font-medium text-right">BLUE</th>
              <th className="px-3 py-2 font-medium text-right">Находок</th>
              <th className="px-3 py-2 font-medium text-right">Патчей</th>
              <th className="px-3 py-2 font-medium text-right">Регрессий</th>
              <th className="px-3 py-2 font-medium">Вердикт</th>
              <th className="px-3 py-2 font-medium text-right">Длительность</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {runs.map((r, i) => {
              const v = VERDICT_LABEL[r.verdict];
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
                    {r.status === "running" && (
                      <Badge tone="ok" className="ml-2">идёт</Badge>
                    )}
                  </td>
                  <td className="tabular px-3 py-2.5 text-xs text-muted-foreground">
                    {dateShort(r.started_at)}
                  </td>
                  <td className="tabular px-3 py-2.5 text-right text-xs">{r.cycles}</td>
                  <td className="tabular px-3 py-2.5 text-right text-xs font-medium text-redteam">
                    {r.red_score}
                  </td>
                  <td className="tabular px-3 py-2.5 text-right text-xs font-medium text-blueteam">
                    {r.blue_score}
                  </td>
                  <td className="tabular px-3 py-2.5 text-right text-xs">{r.findings}</td>
                  <td className="tabular px-3 py-2.5 text-right text-xs">{r.patches}</td>
                  <td
                    className={cn(
                      "tabular px-3 py-2.5 text-right text-xs",
                      r.regressions > 0 ? "text-warn" : "text-muted-foreground",
                    )}
                  >
                    {r.regressions}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge
                      tone={
                        v.tone === "ok" ? "ok" : v.tone === "err" ? "err" : v.tone === "warn" ? "warn" : "blue"
                      }
                    >
                      {v.text}
                    </Badge>
                  </td>
                  <td className="tabular px-3 py-2.5 text-right text-xs text-muted-foreground">
                    {dur(r.duration_s)}
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <ChevronRight className="size-4 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
