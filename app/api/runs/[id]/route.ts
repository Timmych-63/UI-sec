/* GET /api/runs/[id] — карточка прогона с диска: state.json, список отчётов,
   раунды с артефактами (backup/round_N, patches/round_N) и rel-пути патчей. */
import { join } from "node:path";
import { NextResponse } from "next/server";
import { requireSecRoot } from "@/lib/sec-config";
import {
  existsDir, listDirSafe, listFilesRecursive, readState, roundsAvailable, sanitizeRunId,
} from "@/lib/sec-fs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const check = requireSecRoot();
  if (!check.ok) return check.response;
  const { id } = await params;
  const runDir = sanitizeRunId(id, check.root);
  if (!runDir) {
    return NextResponse.json({ error: "Некорректный идентификатор прогона" }, { status: 400 });
  }
  const state = await readState(runDir);
  if (!state) {
    return NextResponse.json({ error: `Прогон не найден: ${id}` }, { status: 404 });
  }

  const reportEntries = await listDirSafe(join(runDir, "reports"));
  const reports = reportEntries
    .filter((e) => e.isFile)
    .map((e) => ({ file: e.name, size: e.size }));

  const rounds = await roundsAvailable(runDir);
  const patches: { round: number; files: string[] }[] = [];
  for (const n of rounds) {
    const patchesDir = join(runDir, "patches", `round_${n}`);
    if (await existsDir(patchesDir)) {
      const files = await listFilesRecursive(patchesDir);
      if (files.length > 0) patches.push({ round: n, files });
    }
  }

  return NextResponse.json(
    {
      id,
      profile: id.includes("-") ? id.slice(0, id.indexOf("-")) : id,
      state,
      reports,
      rounds_available: rounds,
      patches,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
