/* SSE /api/events — явный стриминг-прокси к ядру SEC.
   Rewrite не подходит: стрим нужно передавать телом ответа без буферизации,
   а при недоступности ядра отдавать 502 JSON. Формат кадров ядра:
   `data: <json>\n\n`, где json = {type: string, ...поля}; keepalive — `: keepalive`. */
import { coreUnavailable, coreUrl } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  let upstream: Response;
  try {
    upstream = await fetch(`${coreUrl()}/api/events`, {
      headers: { accept: "text/event-stream" },
      cache: "no-store",
      signal: req.signal, // разрыв клиента отменяет и соединение с ядром
    });
  } catch {
    return coreUnavailable();
  }
  if (!upstream.ok || !upstream.body) {
    return coreUnavailable();
  }
  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      "x-accel-buffering": "no",
    },
  });
}
