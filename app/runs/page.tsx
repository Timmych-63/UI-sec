"use client";

import { RunsTable } from "@/components/runs/runs-table";

export default function RunsPage() {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">История запусков</h1>
        <p className="text-xs text-muted-foreground">
          Прогоны red/blue цикла · в SEC лежат в runs/&lt;id&gt; (logs, evidence, reports)
        </p>
      </div>
      <RunsTable />
      <p className="text-[11px] text-muted-foreground">
        Замечание из исследования: в текущем API SEC нет эндпоинта списка прогонов — этот роут
        (/api/runs) относится к будущему расширению контракта (шаг 5 роадмапа).
      </p>
    </div>
  );
}
