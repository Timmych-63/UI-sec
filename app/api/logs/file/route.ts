/* Слитый файл логов текущего прогона (text/plain) — прокси к ядру SEC.
   Ядро отдаёт 404, если прогона нет. */
import { NextResponse } from "next/server";
import { coreUnavailable, fetchCore } from "@/lib/sec-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let upstream: Response;
  try {
    upstream = await fetchCore("/api/logs/file");
  } catch {
    return coreUnavailable();
  }
  if (upstream.status === 404) {
    return NextResponse.json(
      { error: "Активного прогона нет — файл лога отсутствует" },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  if (!upstream.ok) return coreUnavailable();
  const text = await upstream.text();
  return new Response(text, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
