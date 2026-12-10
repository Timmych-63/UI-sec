/* GET /api/diff?id=<run>&round=N&file=<rel> — unified diff между копией до патча
   (backup/round_N/<rel>) и патчем (patches/round_N/<rel>).
   Diff считается через `git diff --no-index` (справочно: код 1 — есть отличия,
   0 — файлы идентичны, >=2 — ошибка git). Только чтение. */
import { spawn } from "node:child_process";
import { join, relative } from "node:path";
import { NextResponse } from "next/server";
import { requireSecRoot } from "@/lib/sec-config";
import { existsFile, safeJoin, sanitizeRunId } from "@/lib/sec-fs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface GitResult {
  code: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

function gitDiffNoIndex(cwd: string, before: string, after: string): Promise<GitResult> {
  return new Promise((resolveP) => {
    let stdout = "";
    let stderr = "";
    let child;
    try {
      child = spawn(
        "git",
        ["diff", "--no-index", "--unified=3", "--no-color", "--", before, after],
        { cwd, timeout: 15000, windowsHide: true },
      );
    } catch (e) {
      resolveP({ code: 2, signal: null, stdout: "", stderr: e instanceof Error ? e.message : String(e) });
      return;
    }
    child.stdout?.on("data", (d) => {
      stdout += String(d);
    });
    child.stderr?.on("data", (d) => {
      stderr += String(d);
    });
    child.on("error", (e) => {
      resolveP({ code: 2, signal: null, stdout, stderr: e.message });
    });
    child.on("close", (code, signal) => {
      resolveP({ code, signal, stdout, stderr });
    });
  });
}

export async function GET(req: Request) {
  const check = requireSecRoot();
  if (!check.ok) return check.response;
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const roundRaw = url.searchParams.get("round") ?? "";
  const file = url.searchParams.get("file") ?? "";

  if (!/^\d+$/.test(roundRaw) || Number(roundRaw) < 1 || Number(roundRaw) > 999) {
    return NextResponse.json({ error: "Некорректный номер раунда" }, { status: 400 });
  }
  const round = Number(roundRaw);

  const runDir = sanitizeRunId(id, check.root);
  if (!runDir) {
    return NextResponse.json({ error: "Некорректный идентификатор прогона" }, { status: 400 });
  }
  const absBefore = safeJoin(join(runDir, "backup", `round_${round}`), file);
  const absAfter = safeJoin(join(runDir, "patches", `round_${round}`), file);
  if (!absBefore || !absAfter) {
    return NextResponse.json({ error: "Некорректный путь к файлу патча" }, { status: 400 });
  }
  if (!(await existsFile(absBefore)) || !(await existsFile(absAfter))) {
    return NextResponse.json(
      { error: `Файлы для сравнения не найдены: ${file} (раунд ${round})` },
      { status: 404 },
    );
  }

  // относительные пути от каталога прогона — заголовки diff получаются читаемыми
  const relBefore = relative(runDir, absBefore);
  const relAfter = relative(runDir, absAfter);
  const result = await gitDiffNoIndex(runDir, relBefore, relAfter);

  if (result.code === 0 || result.code === 1) {
    return NextResponse.json(
      { file, round, diff: result.stdout },
      { headers: { "cache-control": "no-store" } },
    );
  }
  const detail = (result.stderr || result.stdout).split("\n").filter(Boolean).slice(-4).join("\n");
  return NextResponse.json(
    {
      error: "git diff завершился с ошибкой",
      detail: result.signal ? `git превысил лимит времени (${result.signal})` : detail || `код ${result.code}`,
    },
    { status: 500 },
  );
}
