/* Серверные помощники интеграции с ядром SEC (Flask, orchestrator/web.py).
   Используется только в route-handlers (runtime = "nodejs").
   Переменные окружения читаются здесь — единственная точка правды для адресов. */
import { NextResponse } from "next/server";

/** Базовый URL ядра SEC. */
export function coreUrl(): string {
  return process.env.SEC_API_URL ?? "http://127.0.0.1:8765";
}

/** Путь к checkout Sec (каталоги runs/ и brain); null — дисковые роуты недоступны. */
export function secRoot(): string | null {
  const root = process.env.SEC_ROOT;
  if (!root || !root.trim()) return null;
  return root;
}

/** Интерпретатор Python для автономного просмотрщика мозга. */
export function secPython(): string {
  return process.env.SEC_PYTHON ?? "python";
}

/** Подготовленный каталог brain-прогона (read-only); null — проверка мозга не настроена. */
export function brainRun(): string | null {
  const run = process.env.SEC_BRAIN_RUN;
  if (!run || !run.trim()) return null;
  return run;
}

export type SecRootCheck = { ok: true; root: string } | { ok: false; response: NextResponse };

/** Дисковые роуты требуют SEC_ROOT: без него — 503 с подсказкой. */
export function requireSecRoot(): SecRootCheck {
  const root = secRoot();
  if (!root) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "SEC_ROOT не задан", hint: "Укажите SEC_ROOT — путь к checkout Sec" },
        { status: 503, headers: { "cache-control": "no-store" } },
      ),
    };
  }
  return { ok: true, root };
}

/** Единый ответ «ядро недоступно» (502 JSON) для проксирующих роутов. */
export function coreUnavailable(hint?: string): NextResponse {
  return NextResponse.json(
    {
      error: "Ядро SEC недоступно",
      hint: hint ?? `Проверьте, что запущен Flask-процесс orchestrator/web.py (${coreUrl()})`,
    },
    { status: 502, headers: { "cache-control": "no-store" } },
  );
}

/** Запрос к ядру SEC; сетевые ошибки отдаёт вызывающему (обычно → 502 JSON). */
export function fetchCore(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${coreUrl()}${path}`, {
    cache: "no-store",
    ...init,
    headers: { accept: "application/json", ...(init?.headers ?? {}) },
  });
}

/** Прокси-ответ: статус и тело ядра передаются как есть. */
export async function proxyResponse(upstream: Response): Promise<Response> {
  const body = await upstream.arrayBuffer();
  return new Response(body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}
