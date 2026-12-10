/* Прокси GET /api/diagnostics — рабочий каталог и последние LLM-вызовы ядра. */
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let upstream: Response;
  try {
    upstream = await fetchCore("/api/diagnostics");
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
