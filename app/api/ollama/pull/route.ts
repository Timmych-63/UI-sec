/* POST /api/ollama/pull {model, url?} — загрузка модели (прогресс приходит
   кадрами SSE /api/events типа "pull"). */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let upstream: Response;
  try {
    upstream = await fetchCore("/api/ollama/pull", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
    });
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
