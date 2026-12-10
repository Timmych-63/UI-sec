"use client";
/* Карточка «Управление прогоном»: профиль, круги, провайдер; кнопки
   Запустить / Стоп / Продолжить работают с реальным ядром (POST /api/run|stop). */
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Square } from "lucide-react";
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select,
} from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { useResumeRun, useSecState, useStartRun, useStopRun } from "@/lib/api";
import { PHASE_LABEL, STATUS_LABEL } from "@/lib/format";

const clampRound = (n: number) => Math.min(20, Math.max(1, Math.round(n) || 1));

export function RunControl() {
  const { data: state, isPending, isError } = useSecState();
  const start = useStartRun();
  const stop = useStopRun();
  const resume = useResumeRun();

  const [profile, setProfile] = useState("");
  const [rounds, setRounds] = useState(3);
  const [provider, setProvider] = useState<"mock" | "ollama">("mock");
  const initRef = useRef(false);

  // стартовые значения формы — из конфигурации ядра, один раз
  const cfg = state?.config ?? null;
  useEffect(() => {
    if (initRef.current || !cfg) return;
    initRef.current = true;
    const keys = Object.keys(state?.profiles ?? {});
    setProfile(keys.includes(cfg.profile) ? cfg.profile : keys[0] ?? cfg.profile);
    setRounds(clampRound(cfg.rounds));
    setProvider(cfg.provider === "ollama" ? "ollama" : "mock");
  }, [cfg, state?.profiles]);

  const profiles = state?.profiles ?? {};
  const profileKeys = Object.keys(profiles);
  const running = state?.running === true;
  const canResume = state?.can_resume === true && !running;
  const roundsValid = Number.isInteger(rounds) && rounds >= 1 && rounds <= 20;
  const busy = start.isPending || stop.isPending || resume.isPending;
  const mutationError =
    (start.isError ? start.error.message : null) ??
    (stop.isError ? stop.error.message : null) ??
    (resume.isError ? resume.error.message : null);

  function run() {
    start.mutate({
      profile,
      rounds: clampRound(rounds),
      provider,
      ollama_url: cfg?.ollama_url,
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Управление прогоном</CardTitle>
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {isError ? (
              <Badge tone="err">ядро недоступно</Badge>
            ) : state ? (
              <>
                <Badge tone={running ? "blue" : "neutral"}>
                  {STATUS_LABEL[state.status] ?? state.status}
                </Badge>
                <Badge tone="outline">
                  фаза: {PHASE_LABEL[state.phase ?? ""] ?? state.phase ?? "—"}
                </Badge>
                <Badge tone="outline" className="tabular">круг {state.round}</Badge>
              </>
            ) : (
              isPending && <Badge tone="neutral">подключение…</Badge>
            )}
          </div>
        </div>
        <CardDescription>
          Запуск red/blue-цикла на реальном ядре: POST /api/run · остановка — POST /api/stop
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {mutationError && (
          <Banner tone="err" title="Не удалось выполнить команду">
            {mutationError}
          </Banner>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="run-profile">Профиль цели</Label>
            <Select
              id="run-profile"
              className="text-xs"
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              disabled={profileKeys.length === 0}
            >
              {profileKeys.length === 0 && <option value="">ядро недоступно</option>}
              {profileKeys.map((key) => (
                <option key={key} value={key}>
                  {profiles[key] ? `${key} — ${profiles[key]}` : key}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="run-rounds">Кругов (1–20)</Label>
            <Input
              id="run-rounds"
              type="number"
              min={1}
              max={20}
              value={rounds}
              onChange={(e) => setRounds(Number(e.target.value))}
            />
            {!roundsValid && (
              <span className="text-[11px] text-warn">целое число от 1 до 20</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="run-provider">Провайдер LLM</Label>
            <Select
              id="run-provider"
              className="text-xs"
              value={provider}
              onChange={(e) => setProvider(e.target.value === "ollama" ? "ollama" : "mock")}
            >
              <option value="mock">mock — без LLM</option>
              <option value="ollama">ollama — локальные модели</option>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={run} disabled={running || busy || !roundsValid || profileKeys.length === 0}>
            <Play className="size-3.5" />
            {start.isPending ? "Запускаю…" : "Запустить"}
          </Button>
          <Button
            variant="destructive"
            onClick={() => stop.mutate()}
            disabled={!running || stop.isPending}
            title={running ? "Остановить активный прогон" : "Нет активного прогона"}
          >
            <Square className="size-3.5" />
            {stop.isPending ? "Останавливаю…" : "Стоп"}
          </Button>
          {canResume && (
            <Button variant="outline" onClick={() => resume.mutate()} disabled={resume.isPending}>
              <RotateCcw className="size-3.5" />
              {resume.isPending ? "Продолжаю…" : "Продолжить"}
            </Button>
          )}
          {state?.workdir && (
            <span className="ml-auto max-w-[320px] truncate font-mono text-[11px] text-muted-foreground" title={state.workdir}>
              workdir: {state.workdir}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
