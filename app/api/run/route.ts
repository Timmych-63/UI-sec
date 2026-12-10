/* POST /api/run — запуск/продолжение прогона (тело передаётся ядру как есть).
   Ядро отвечает 409, если прогон уже выполняется. */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let upstream: Response;
  try {
    upstream = await fetchCore("/api/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
    });
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
