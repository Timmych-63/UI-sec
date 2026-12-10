/* SSE /api/events — демо-трансляция сценария red/blue прогона.
   Формат кадров совпадает с SEC web.py: `data: {json}\n\n` + heartbeat. */
interface Frame {
  delay: number;
  data: Record<string, unknown>;
}

const script = (cycleBase: number): Frame[] => [
  { delay: 400, data: { kind: "phase", phase: "red_recon", cycle: cycleBase } },
  { delay: 900, data: { kind: "log", level: "INFO", source: "system", msg: `Цикл ${cycleBase} · фаза red_recon` } },
  { delay: 800, data: { kind: "log", level: "INFO", source: "red", msg: "Сканирование 127.0.0.1:8765 — /api/state, /api/logs, /api/events" } },
  { delay: 800, data: { kind: "log", level: "WARN", source: "red", msg: "SEC-045: cookie без флага SameSite — CSRF-окно" } },
  { delay: 900, data: { kind: "metric", red: 2, findings: 1 } },
  { delay: 900, data: { kind: "phase", phase: "red_attack", cycle: cycleBase } },
  { delay: 800, data: { kind: "log", level: "INFO", source: "red", msg: "Эксплуатация SEC-045: межсайтовый запрос к /api/state" } },
  { delay: 900, data: { kind: "log", level: "ERROR", source: "red", msg: "Цель отклонила запрос (CSRF-токен присутствует) — находка ложная" } },
  { delay: 900, data: { kind: "phase", phase: "blue_analyze", cycle: cycleBase } },
  { delay: 800, data: { kind: "log", level: "INFO", source: "blue", msg: "Разбор трассы: CSRF-токен на месте, SEC-045 снимается" } },
  { delay: 900, data: { kind: "phase", phase: "blue_patch", cycle: cycleBase } },
  { delay: 800, data: { kind: "log", level: "INFO", source: "blue", msg: "Патч app/auth/session.py: SameSite=Lax для всех cookie сессии" } },
  { delay: 900, data: { kind: "log", level: "INFO", source: "blue", msg: "Тесты: 44 passed, 0 failed (4.3 с)" } },
  { delay: 900, data: { kind: "metric", blue: 4, patches: 1 } },
  { delay: 900, data: { kind: "phase", phase: "blue_verify", cycle: cycleBase } },
  { delay: 800, data: { kind: "log", level: "INFO", source: "system", msg: "Повторная атака RED — отклонена (401)" } },
  { delay: 900, data: { kind: "log", level: "DEBUG", source: "ollama", msg: "BLUE: 612 токенов, 68.7 tok/s, stop: end_turn" } },
];

function framesWithTs(cycleBase: number): Frame[] {
  // ts проставляется при отправке (в step), не при создании сценария
  return script(cycleBase).map((f) => ({ ...f, data: { ...f.data } }));
}

export async function GET(req: Request) {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };
      const ping = setInterval(() => send(`: ping\n\n`), 15000);

      let cycleBase = 9;
      let queue = framesWithTs(cycleBase);

      const step = () => {
        if (closed) {
          clearInterval(ping);
          return;
        }
        const frame = queue.shift();
        if (frame) {
          send(`data: ${JSON.stringify({ ...frame.data, ts: new Date().toISOString() })}\n\n`);
          timer = setTimeout(step, frame.delay);
        } else {
          cycleBase += 1;
          queue = framesWithTs(cycleBase);
          timer = setTimeout(step, 1200);
        }
      };
      timer = setTimeout(step, 500);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(ping);
        if (timer) clearTimeout(timer);
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      });
    },
    cancel() {
      closed = true;
      if (timer) clearTimeout(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
