"use client";

/* График активности прогонов (Recharts, данные /api/metrics с диска
   <SEC_ROOT>/runs): находки и патчи по последним 20 прогонам. */
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { MotionCard } from "@/components/ui/primitives";
import { useMetrics } from "@/lib/api";

const shortId = (id: string) => (id.length > 14 ? `${id.slice(0, 13)}…` : id);

export function ScoreChart() {
  const { data } = useMetrics();
  const points = (data ?? []).map((p) => ({ ...p, label: shortId(p.label) }));

  return (
    <MotionCard delay={0.2} className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Активность прогонов</span>
        <span className="text-[11px] text-muted-foreground">/api/metrics · последние 20 прогонов</span>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={{ stroke: "var(--border)" }}
              interval={0}
              angle={-35}
              height={46}
              textAnchor="end"
            />
            <YAxis
              allowDecimals={false}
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
              labelFormatter={(l) => `прогон ${l}`}
            />
            <Bar
              dataKey="findings"
              name="Находки"
              fill="var(--redteam)"
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
            <Bar
              dataKey="patches"
              name="Патчи"
              fill="var(--blueteam)"
              radius={[3, 3, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {points.length === 0 && (
        <div className="mt-2 text-center text-xs text-muted-foreground">
          нет данных: прогонов не найдено или SEC_ROOT не задан
        </div>
      )}
    </MotionCard>
  );
}
