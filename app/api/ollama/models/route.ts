/* GET /api/ollama/models?url=<ollama-url> — список локальных моделей и их размеры.
   Ядро отвечает 502, если Ollama недоступна. */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";
  if (!url) {
    return Response.json({ error: "Не указан параметр url" }, { status: 400 });
  }
  let upstream: Response;
  try {
    upstream = await fetchCore(`/api/ollama/models?url=${encodeURIComponent(url)}`);
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
