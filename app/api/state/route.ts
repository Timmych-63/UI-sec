/* Прокси GET /api/state к ядру SEC (query ?profile= передаётся как есть).
   Отдельный handler вместо чистого rewrite: при недоступности ядра отдаётся
   502 JSON с понятным текстом, а не страница ошибки Next. */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let upstream: Response;
  try {
    upstream = await fetchCore(`/api/state${req.nextUrl.search}`);
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
