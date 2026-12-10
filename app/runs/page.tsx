"use client";

import { RunsTable } from "@/components/runs/runs-table";

export default function RunsPage() {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">История запусков</h1>
        <p className="text-xs text-muted-foreground">
          Прогоны читаются с диска &lt;SEC_ROOT&gt;/runs (только чтение) · state.json, reports/, patches/
        </p>
      </div>
      <RunsTable />
    </div>
  );
}
