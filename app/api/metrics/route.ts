import { NextRequest, NextResponse } from "next/server";
import { getRunDetail, METRICS } from "@/lib/fixtures";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (id) {
    const detail = getRunDetail(id);
    return NextResponse.json(detail?.metrics ?? [], { headers: { "cache-control": "no-store" } });
  }
  // без id — метрики текущего прогона (state.json)
  return NextResponse.json(METRICS, { headers: { "cache-control": "no-store" } });
}
