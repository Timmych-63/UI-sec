"use client";

/* Степпер фаз круга. Активная фаза подчёркивается shared-layout индикатором
   (layoutId) и пульсирующей точкой. Переходы — transform/opacity. */
import { motion } from "framer-motion";
import { Brain, Crosshair, ShieldCheck, Swords, Wrench } from "lucide-react";
import { MotionCard } from "@/components/ui/primitives";
import { useSecEvents, useSecState } from "@/lib/api";
import { PHASES } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Crosshair> = {
  red_recon: Crosshair,
  red_attack: Swords,
  blue_analyze: Brain,
  blue_patch: Wrench,
  blue_verify: ShieldCheck,
};

export function PhaseStepper() {
  const { data: state } = useSecState();
  const { events } = useSecEvents(50);

  // активная фаза: сначала живая (SSE), затем state ядра
  const lastPhaseEv = [...events].reverse().find((e) => e.type === "phase");
  const evPhase = lastPhaseEv && typeof lastPhaseEv.phase === "string" ? lastPhaseEv.phase : undefined;
  const evRound = lastPhaseEv && typeof lastPhaseEv.round === "number" ? lastPhaseEv.round : undefined;
  const active: string | undefined = evPhase ?? state?.phase ?? undefined;
  const round = evRound ?? state?.round ?? 0;
  const order = PHASES.findIndex((p) => p.key === active);
  const teamOf = (team: string) =>
    team === "red" ? "text-redteam" : team === "blue" ? "text-blueteam" : "text-muted-foreground";

  return (
    <MotionCard delay={0.15} className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Круг {round} · конвейер фаз</span>
        <span className="text-[11px] text-muted-foreground">
          {active && !(active in ICONS) ? `фаза ядра: ${active}` : "RED → BLUE → проверка"}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {PHASES.map((p, i) => {
          const Icon = ICONS[p.key];
          const isActive = p.key === active;
          const done = order >= 0 && i < order;
          return (
            <div
              key={p.key}
              className={cn(
                "relative flex flex-col items-center gap-1.5 rounded-md border px-2 py-2.5 transition-colors duration-200",
                isActive
                  ? p.team === "red"
                    ? "border-redteam/40 bg-redteam-soft"
                    : "border-blueteam/40 bg-blueteam-soft"
                  : "border-border bg-background",
              )}
            >
              <Icon
                className={cn(
                  "size-4",
                  isActive ? teamOf(p.team) : done ? "text-foreground" : "text-muted-foreground/60",
                )}
              />
              <span
                className={cn(
                  "text-center text-[11px] leading-none",
                  isActive ? "text-foreground font-medium" : done ? "text-foreground/80" : "text-muted-foreground",
                )}
              >
                {p.label}
              </span>
              {isActive && (
                <motion.span
                  layoutId="phase-underline"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className={cn(
                    "absolute -bottom-px h-0.5 w-3/4 rounded-full",
                    p.team === "red" ? "bg-redteam" : "bg-blueteam",
                  )}
                />
              )}
              {isActive && (
                <span className="absolute right-1.5 top-1.5 flex size-1.5">
                  <span
                    className={cn(
                      "absolute inline-flex size-full animate-ping rounded-full opacity-60",
                      p.team === "red" ? "bg-redteam" : "bg-blueteam",
                    )}
                  />
                  <span
                    className={cn(
                      "relative inline-flex size-1.5 rounded-full",
                      p.team === "red" ? "bg-redteam" : "bg-blueteam",
                    )}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </MotionCard>
  );
}
