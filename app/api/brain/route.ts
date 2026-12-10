/* GET /api/brain — проверка целостности снимка «Мозг проекта» Shop50.
   Вызывается ТОТ ЖЕ автономный валидатор, что и в ядре:
     <SEC_PYTHON> -B -m orchestrator.project_brain.viewer --run <SEC_BRAIN_RUN> --check
   с cwd=<SEC_ROOT>. Пути задаются только переменными окружения — браузер не
   передаёт ни одного пути. Exit 0 → stdout содержит JSON-снимок; exit 1 →
   целостность не подтверждена. */
import { spawn } from "node:child_process";
import { NextResponse } from "next/server";
import { brainRun, requireSecRoot, secPython } from "@/lib/sec-config";
import type { BrainPayload, BrainView } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VIEWER_TIMEOUT_MS = 30_000;

function runBrainCheck(root: string, run: string): Promise<BrainPayload> {
  return new Promise((resolveP) => {
    let stdout = "";
    let stderr = "";
    let settled = false;
    let child;
    try {
      child = spawn(
        secPython(),
        ["-B", "-m", "orchestrator.project_brain.viewer", "--run", run, "--check"],
        { cwd: root, timeout: VIEWER_TIMEOUT_MS, windowsHide: true },
      );
    } catch (e) {
      resolveP({
        configured: true,
        verified: false,
        error: `Не удалось запустить просмотрщик мозга: ${e instanceof Error ? e.message : String(e)}`,
      });
      return;
    }
    child.stdout?.on("data", (d) => {
      stdout += String(d);
    });
    child.stderr?.on("data", (d) => {
      stderr += String(d);
    });
    child.on("error", (e) => {
      if (settled) return;
      settled = true;
      resolveP({ configured: true, verified: false, error: `python недоступен: ${e.message}` });
    });
    child.on("close", (code, signal) => {
      if (settled) return;
      settled = true;
      if (signal) {
        resolveP({
          configured: true,
          verified: false,
          error: `Проверка мозга превысила лимит времени (${Math.round(VIEWER_TIMEOUT_MS / 1000)} с)`,
        });
        return;
      }
      if (code === 0) {
        try {
          const view = JSON.parse(stdout) as BrainView;
          resolveP({ configured: true, verified: true, view });
        } catch {
          resolveP({
            configured: true,
            verified: false,
            error: "Просмотрщик мозга вернул некорректный JSON",
          });
        }
        return;
      }
      // код 1 — валидатор заблокировал доступ (нарушение целостности); прочие — сбой запуска
      const tail = (stderr || stdout).split("\n").filter(Boolean).slice(-6).join("\n");
      resolveP({
        configured: true,
        verified: false,
        error: tail || `Просмотрщик мозга завершился с кодом ${code ?? "—"}`,
      });
    });
  });
}

export async function GET() {
  const rootCheck = requireSecRoot();
  const run = brainRun();
  if (rootCheck.ok === false || run === null) {
    return NextResponse.json(
      {
        verified: false,
        configured: false,
        hint: "Задайте SEC_BRAIN_RUN и SEC_ROOT (путь к checkout Sec), затем перезапустите UI",
      } satisfies BrainPayload,
      { headers: { "cache-control": "no-store" } },
    );
  }
  const payload = await runBrainCheck(rootCheck.root, run);
  return NextResponse.json(payload, { headers: { "cache-control": "no-store" } });
}
