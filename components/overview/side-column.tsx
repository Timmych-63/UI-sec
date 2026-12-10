"use client";

/* Правая колонка обзора: Ollama + текущий прогон. */
import { Cpu, Pause, Square } from "lucide-react";
import { Badge, Button, MotionCard, Progress } from "@/components/ui/primitives";
import { ScoreBar } from "./stat-cards";
import { useSecState } from "@/lib/api";
import { PHASE_LABEL, dur, elapsedSince } from "@/lib/format";

export function SideColumn() {
  const { data: state } = useSecState();

  return (
    <div className="flex flex-col gap-3">
      <MotionCard delay={0.3} className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <Cpu className="size-4 text-muted-foreground" />
          <span className="text-sm font-semibold tracking-tight">Ollama</span>
          <Badge tone={state?.ollama.status === "ok" ? "ok" : "warn"} className="ml-auto">
            {state ? state.ollama.status : "…"}
          </Badge>
        </div>
        <div className="font-mono text-[11px] text-muted-foreground">
          {state?.ollama.url ?? "…"}
        </div>
        <div className="mt-3 space-y-2">
          <ModelRow name={state?.red.model} role="RED" />
          <ModelRow name={state?.blue.model} role="BLUE" />
        </div>
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
            <span>vRAM</span>
            <span className="tabular">
              {state ? `${state.ollama.vram_used_gb} / ${state.ollama.vram_total_gb} ГБ` : "…"}
            </span>
          </div>
          <Progress
            value={state ? (state.ollama.vram_used_gb / state.ollama.vram_total_gb) * 100 : 0}
            barClassName="bg-blueteam"
          />
        </div>
      </MotionCard>

      <MotionCard delay={0.35} className="p-4">
        <div className="mb-2 text-sm font-semibold tracking-tight">Текущий прогон</div>
        <div className="font-mono text-xs text-muted-foreground">{state?.run_id ?? "…"}</div>
        <div className="tabular mt-2 flex items-baseline justify-between text-sm">
          <span>
            {state ? `${PHASE_LABEL[state.phase]} · цикл ${state.cycle}/${state.cycles_total}` : "…"}
          </span>
          <span className="text-muted-foreground">
            {state ? dur(elapsedSince(state.started_at)) : "…"}
          </span>
        </div>
        <div className="mt-3">
          <ScoreBar />
        </div>
        <div className="mt-3 flex gap-2">
          <Button variant="outline" size="sm" className="flex-1" disabled title="Демо: управление недоступно">
            <Pause className="size-3.5" /> Пауза
          </Button>
          <Button variant="destructive" size="sm" className="flex-1" disabled title="Демо: управление недоступно">
            <Square className="size-3.5" /> Стоп
          </Button>
        </div>
        <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
          Управление прогоном включится при сборке в ui/ — сейчас кнопки отключены намеренно.
        </p>
      </MotionCard>
    </div>
  );
}

function ModelRow({ name, role }: { name?: string; role: "RED" | "BLUE" }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5">
      <span className="font-mono text-xs">{name ?? "…"}</span>
      <Badge tone={role === "RED" ? "red" : "blue"}>{role}</Badge>
    </div>
  );
}
