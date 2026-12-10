"use client";

import { Activity, Layers, RefreshCw, Wrench } from "lucide-react";
import { Badge, MotionCard } from "@/components/ui/primitives";
import { useSecState } from "@/lib/api";
import { PHASE_LABEL, STATUS_LABEL } from "@/lib/format";

export function StatCards() {
  const { data: state, isPending, isError } = useSecState();
  const cfg = state?.config ?? null;

  const cards = [
    {
      icon: Activity,
      label: "Статус прогона",
      value: state ? (STATUS_LABEL[state.status] ?? state.status) : "…",
      sub: state
        ? state.running
          ? `фаза: ${PHASE_LABEL[state.phase ?? ""] ?? state.phase ?? "—"}`
          : state.can_resume
            ? "доступно продолжение"
            : "прогон не выполняется"
        : isPending
          ? "…"
          : "ядро недоступно",
    },
    {
      icon: Layers,
      label: "Профиль цели",
      value: cfg ? (state?.profiles[cfg.profile] ?? cfg.profile) : "…",
      sub: cfg
        ? `провайдер: ${cfg.provider === "ollama" ? "ollama (локальные модели)" : "mock (без LLM)"}`
        : "…",
    },
    {
      icon: RefreshCw,
      label: "Круг red/blue",
      value: state ? String(state.round) : "…",
      sub: cfg ? `из ${cfg.rounds} · лимиты ${cfg.max_findings_per_round}/${cfg.max_patches_per_round}` : "…",
    },
    {
      icon: Wrench,
      label: "Модели RED / BLUE",
      value: cfg ? `${cfg.models.red || "—"} / ${cfg.models.blue || "—"}` : "…",
      sub: cfg
        ? `архитектор: ${cfg.architect_enabled ? cfg.models.architect : "выключен"}`
        : "…",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map((c, i) => (
        <MotionCard key={c.label} delay={i * 0.05} className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{c.label}</span>
            <c.icon
              className={
                isError ? "size-4 text-warn" : "size-4 text-muted-foreground"
              }
            />
          </div>
          {/* key перемонтирует элемент при смене значения — CSS-анимация проигрывается заново */}
          <div key={String(c.value)} className="sec-enter tabular mt-1.5 truncate text-2xl font-semibold tracking-tight">
            {c.value}
          </div>
          <div className="mt-1 truncate text-[11px] text-muted-foreground">{c.sub}</div>
        </MotionCard>
      ))}
    </div>
  );
}

/* Полоса прогресса по кругам: заполнение меняется CSS-транзишеном transform. */
export function ScoreBar() {
  const { data: state } = useSecState();
  if (!state) return null;
  const total = state.config?.rounds ?? 0;
  const pct = total > 0 ? Math.min(100, (state.round / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <Badge tone="blue" className="tabular">круг {state.round}</Badge>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-card-muted">
        <span
          style={{ width: `${pct}%` }}
          className="block h-full origin-left rounded-full bg-blueteam transition-[width] duration-700 ease-out"
        />
      </div>
      <Badge tone="outline" className="tabular">из {total || "—"}</Badge>
    </div>
  );
}
