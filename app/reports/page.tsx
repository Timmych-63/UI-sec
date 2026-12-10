"use client";

/* Отчёты: сводка прогона (summary.md через react-markdown) + график метрик
   (metrics.csv). В перспективе этот блок заменяет конвертер Allure (шаг 4). */
import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Badge, Select } from "@/components/ui/primitives";
import { useReport, useRuns } from "@/lib/api";

export default function ReportsPage() {
  const { data: runs } = useRuns();
  const [runId, setRunId] = useState<string>("");

  useEffect(() => {
    if (!runId && runs && runs.length > 0) {
      const firstDone = runs.find((r) => r.status === "done") ?? runs[0];
      setRunId(firstDone.id);
    }
  }, [runs, runId]);

  const { data: report, isLoading } = useReport(runId);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Отчёты</h1>
          <p className="text-xs text-muted-foreground">
            Итоговая сводка прогона · reports/summary.md + reports/metrics.csv
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground">прогон:</span>
          <Select
            className="w-56 font-mono text-xs"
            value={runId}
            onChange={(e) => setRunId(e.target.value)}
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

      <div className="grid gap-3 xl:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="text-sm font-semibold tracking-tight">Сводка</span>
            <Badge tone="neutral">summary.md</Badge>
          </div>
          {isLoading || !report ? (
            <div className="py-16 text-center text-xs text-muted-foreground">загрузка /api/report…</div>
          ) : (
            <div className="md">
              <Markdown remarkPlugins={[remarkGfm]}>{report.summary_md}</Markdown>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight">Динамика счёта</span>
              <Badge tone="neutral">metrics.csv</Badge>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report?.metrics ?? []} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="cycle"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={{ stroke: "var(--border)" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 8,
                      fontSize: 12,
                      color: "var(--foreground)",
                    }}
                    labelFormatter={(c) => `цикл ${c}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="red"
                    name="RED"
                    stroke="var(--redteam)"
                    strokeWidth={1.8}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="blue"
                    name="BLUE"
                    stroke="var(--blueteam)"
                    strokeWidth={1.8}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border bg-card-muted text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Цикл</th>
                  <th className="px-3 py-2 font-medium text-right">RED</th>
                  <th className="px-3 py-2 font-medium text-right">BLUE</th>
                  <th className="px-3 py-2 font-medium text-right">Находок</th>
                  <th className="px-3 py-2 font-medium text-right">Патчей</th>
                  <th className="px-3 py-2 font-medium text-right">Токенов</th>
                  <th className="px-3 py-2 font-medium text-right">Задержка</th>
                </tr>
              </thead>
              <tbody>
                {(report?.metrics ?? []).map((m) => (
                  <tr key={m.cycle} className="border-b border-border/60 last:border-0 hover:bg-card-muted">
                    <td className="tabular px-3 py-1.5">{m.cycle}</td>
                    <td className="tabular px-3 py-1.5 text-right text-redteam">{m.red}</td>
                    <td className="tabular px-3 py-1.5 text-right text-blueteam">{m.blue}</td>
                    <td className="tabular px-3 py-1.5 text-right">{m.findings}</td>
                    <td className="tabular px-3 py-1.5 text-right">{m.patches}</td>
                    <td className="tabular px-3 py-1.5 text-right">{m.tokens}</td>
                    <td className="tabular px-3 py-1.5 text-right text-muted-foreground">{m.latency_ms} мс</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
