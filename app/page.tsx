"use client";

import { StatCards } from "@/components/overview/stat-cards";
import { PhaseStepper } from "@/components/overview/phase-stepper";
import { ScoreChart } from "@/components/overview/score-chart";
import { LiveFeed } from "@/components/overview/live-feed";
import { SideColumn } from "@/components/overview/side-column";

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Обзор</h1>
        <p className="text-xs text-muted-foreground">
          Состояние цикла red/blue в реальном времени · данные /api/state + /api/events
        </p>
      </div>
      <StatCards />
      <PhaseStepper />
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <ScoreChart />
          <LiveFeed />
        </div>
        <SideColumn />
      </div>
    </div>
  );
}
