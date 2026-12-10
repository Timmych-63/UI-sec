import { NextResponse } from "next/server";
import { getRunDetail } from "@/lib/fixtures";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const detail = getRunDetail(id);
  if (!detail) {
    return NextResponse.json({ error: `run ${id} not found` }, { status: 404 });
  }
  return NextResponse.json(detail, { headers: { "cache-control": "no-store" } });
}
