/* Прокси GET /api/logs?after=<id>&source=<src> — инкрементальный ring buffer ядра. */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let upstream: Response;
  try {
    upstream = await fetchCore(`/api/logs${req.nextUrl.search}`);
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
