/* GET /api/metrics — точки для графика активности: последние 20 прогонов,
   собранные из listRuns + state.json (состав полей ядра может отличаться,
   отсутствующие счётчики отдаются как null). */
import { join } from "node:path";
import { NextResponse } from "next/server";
import { requireSecRoot } from "@/lib/sec-config";
import { countFromState, listRuns, readState, runsRoot } from "@/lib/sec-fs";
import type { MetricsPoint } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const check = requireSecRoot();
  if (!check.ok) return check.response;
  const base = runsRoot(check.root);
  const runs = (await listRuns(check.root)).slice(0, 20);
  const points: MetricsPoint[] = [];
  for (const run of runs) {
    const state = await readState(join(base, run.id));
    const findings = countFromState(state, ["findings", "findings_total", "red_findings"]);
    const patches = countFromState(state, ["patches", "patches_total", "patches_applied"]);
    points.push({
      id: run.id,
      label: run.id,
      rounds_done: run.rounds_done,
      findings,
      patches,
      status: run.status,
    });
  }
  return NextResponse.json(points, { headers: { "cache-control": "no-store" } });
}
