"use client";

/* Правая колонка обзора: провайдер LLM + текущий прогон (стоп — реальное ядро). */
import { Cpu, Square } from "lucide-react";
import { Badge, Button, MotionCard } from "@/components/ui/primitives";
import { ScoreBar } from "./stat-cards";
import { useSecState, useStopRun } from "@/lib/api";
import { PHASE_LABEL, STATUS_LABEL } from "@/lib/format";

export function SideColumn() {
  const { data: state, isError } = useSecState();
  const stop = useStopRun();
  const cfg = state?.config ?? null;
  const running = state?.running === true;
  const workdirName = state?.workdir
    ? state.workdir.split(/[\\/]/).filter(Boolean).pop() ?? state.workdir
    : null;

  return (
    <div className="flex flex-col gap-3">
      <MotionCard delay={0.3} className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <Cpu className="size-4 text-muted-foreground" />
          <span className="text-sm font-semibold tracking-tight">LLM</span>
          <Badge
            tone={cfg?.provider === "ollama" ? (isError ? "warn" : "ok") : "neutral"}
            className="ml-auto"
          >
            {cfg ? (cfg.provider === "ollama" ? "ollama" : "mock") : "…"}
          </Badge>
        </div>
        <div className="font-mono text-[11px] break-all text-muted-foreground">
          {cfg ? (cfg.provider === "ollama" ? cfg.ollama_url : "LLM отключён: provider=mock") : "…"}
        </div>
        <div className="mt-3 space-y-2">
          <ModelRow name={cfg?.models.red} role="RED" />
          <ModelRow name={cfg?.models.blue} role="BLUE" />
          {cfg?.architect_enabled && <ModelRow name={cfg.models.architect} role="ARCH" />}
        </div>
        {cfg?.provider === "ollama" && (
          <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
            Список моделей и загрузка новых — на странице «Настройки».
          </p>
        )}
      </MotionCard>

      <MotionCard delay={0.35} className="p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-sm font-semibold tracking-tight">Текущий прогон</span>
          {state && (
            <Badge tone={running ? "ok" : "neutral"}>
              {STATUS_LABEL[state.status] ?? state.status}
            </Badge>
          )}
        </div>
        <div className="font-mono text-xs break-all text-muted-foreground">
          {workdirName ?? "рабочий каталог не создан"}
        </div>
        <div className="tabular mt-2 flex items-baseline justify-between text-sm">
          <span>
            {state
              ? `${PHASE_LABEL[state.phase ?? ""] ?? state.phase ?? "фаза —"} · круг ${state.round}`
              : "…"}
          </span>
        </div>
        <div className="mt-3">
          <ScoreBar />
        </div>
        <div className="mt-3">
          <Button
            variant="destructive"
            size="sm"
            className="w-full"
            disabled={!running || stop.isPending}
            onClick={() => stop.mutate()}
          >
            <Square className="size-3.5" />
            {stop.isPending ? "Останавливаю…" : "Стоп"}
          </Button>
        </div>
        {stop.isError && (
          <p className="mt-2 text-[11px] text-err" role="alert">
            {stop.error.message}
          </p>
        )}
      </MotionCard>
    </div>
  );
}

function ModelRow({ name, role }: { name?: string; role: "RED" | "BLUE" | "ARCH" }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5">
      <span className="truncate font-mono text-xs">{name || "—"}</span>
      <Badge tone={role === "RED" ? "red" : role === "BLUE" ? "blue" : "outline"}>{role}</Badge>
    </div>
  );
}
