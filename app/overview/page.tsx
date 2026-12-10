"use client";

/* Обзор: живой статус red/blue-цикла от реального ядра SEC (orchestrator/web.py).
   Управление прогоном — карточка RunControl; графики и лента — живые данные. */
import { useSecState } from "@/lib/api";
import { Banner } from "@/components/ui/banner";
import { LiveFeed } from "@/components/overview/live-feed";
import { PhaseStepper } from "@/components/overview/phase-stepper";
import { RunControl } from "@/components/overview/run-control";
import { ScoreChart } from "@/components/overview/score-chart";
import { SideColumn } from "@/components/overview/side-column";
import { StatCards } from "@/components/overview/stat-cards";

export default function OverviewPage() {
  const { isError, error, isPending } = useSecState();

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Обзор</h1>
        <p className="text-xs text-muted-foreground">
          Живой статус прогона · данные реального ядра SEC (Flask :8765) + SSE
        </p>
      </div>

      {isError && (
        <Banner tone="err" title="Ядро SEC недоступно">
          {error instanceof Error ? error.message : "проверка состояния не удалась"} · запустите
          Flask-процесс orchestrator/web.py и обновите страницу
        </Banner>
      )}

      <RunControl />
      <StatCards />
      <PhaseStepper />

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-3">
          <ScoreChart />
          <LiveFeed />
        </div>
        <SideColumn />
      </div>

      {isPending && (
        <p className="text-center text-xs text-muted-foreground">подключение к ядру SEC…</p>
      )}
    </div>
  );
}
