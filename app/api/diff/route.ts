import { NextRequest, NextResponse } from "next/server";
import { getRunDetail } from "@/lib/fixtures";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const detail = getRunDetail(id);
  if (!detail) {
    return NextResponse.json({ error: `run ${id} not found` }, { status: 404 });
  }
  return NextResponse.json(detail.diffs, { headers: { "cache-control": "no-store" } });
}
