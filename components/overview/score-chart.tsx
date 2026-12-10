"use client";

/* График счёта по циклам (Recharts, данные из metrics.csv SEC). */
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { MotionCard } from "@/components/ui/primitives";
import { useMetrics } from "@/lib/api";

export function ScoreChart() {
  const { data } = useMetrics();

  return (
    <MotionCard delay={0.2} className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Счёт по циклам</span>
        <span className="text-[11px] text-muted-foreground">metrics.csv · текущий прогон</span>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data ?? []} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="gRed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--redteam)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--redteam)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--blueteam)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--blueteam)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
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
            <Area
              type="monotone"
              dataKey="red"
              name="RED"
              stroke="var(--redteam)"
              strokeWidth={1.8}
              fill="url(#gRed)"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="blue"
              name="BLUE"
              stroke="var(--blueteam)"
              strokeWidth={1.8}
              fill="url(#gBlue)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </MotionCard>
  );
}
