"use client";

import { Activity, Bug, Swords, Wrench } from "lucide-react";
import { Badge, MotionCard } from "@/components/ui/primitives";
import { useSecState } from "@/lib/api";
import { PHASE_LABEL, dur, elapsedSince } from "@/lib/format";

export function StatCards() {
  const { data: state } = useSecState();

  const cards = [
    {
      icon: Activity,
      tone: "neutral" as const,
      label: "Фаза цикла",
      value: state ? PHASE_LABEL[state.phase] : "…",
      sub: state ? `цикл ${state.cycle}/${state.cycles_total} · идёт ${dur(elapsedSince(state.started_at))}` : "…",
    },
    {
      icon: Swords,
      tone: "red" as const,
      label: "Счёт RED",
      value: state ? state.score.red : "…",
      sub: state ? `${state.red.model} · эксплуатаций ${state.red.exploits}` : "…",
    },
    {
      icon: Wrench,
      tone: "blue" as const,
      label: "Счёт BLUE",
      value: state ? state.score.blue : "…",
      sub: state ? `${state.blue.model} · применено ${state.blue.applied}/${state.blue.patches}` : "…",
    },
    {
      icon: Bug,
      tone: "warn" as const,
      label: "Находки RED",
      value: state ? state.red.findings : "…",
      sub: state ? `регрессий BLUE: ${state.blue.regressions}` : "…",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map((c, i) => (
        <MotionCard key={c.label} delay={i * 0.05} className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{c.label}</span>
            <c.icon className={c.tone === "neutral" ? "size-4 text-muted-foreground" : c.tone === "red" ? "size-4 text-redteam" : c.tone === "blue" ? "size-4 text-blueteam" : "size-4 text-warn"} />
          </div>
          {/* key перемонтирует элемент при смене значения — CSS-анимация проигрывается заново */}
          <div key={String(c.value)} className="sec-enter tabular mt-1.5 text-2xl font-semibold tracking-tight">
            {c.value}
          </div>
          <div className="mt-1 truncate text-[11px] text-muted-foreground">{c.sub}</div>
        </MotionCard>
      ))}
    </div>
  );
}

/* Полоса счёта RED/BLUE: два плеча, ширины меняются CSS-транзишеном transform. */
export function ScoreBar() {
  const { data: state } = useSecState();
  if (!state) return null;
  const total = state.score.red + state.score.blue || 1;
  return (
    <div className="flex items-center gap-3">
      <Badge tone="red" className="tabular">RED {state.score.red}</Badge>
      <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-card-muted">
        <span
          style={{ flexGrow: state.score.red }}
          className="origin-left bg-redteam transition-[flex-grow] duration-700 ease-out"
        />
        <span
          style={{ flexGrow: state.score.blue }}
          className="origin-right bg-blueteam transition-[flex-grow] duration-700 ease-out"
        />
      </div>
      <Badge tone="blue" className="tabular">BLUE {state.score.blue}</Badge>
    </div>
  );
}
