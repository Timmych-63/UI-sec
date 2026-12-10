import { NextRequest, NextResponse } from "next/server";
import { LOGS } from "@/lib/fixtures";

export async function GET(req: NextRequest) {
  const limit = Math.min(500, Number(req.nextUrl.searchParams.get("limit") ?? 200) || 200);
  const level = req.nextUrl.searchParams.get("level");
  let out = LOGS;
  if (level) out = out.filter((l) => l.level === level.toUpperCase());
  return NextResponse.json(out.slice(-limit), { headers: { "cache-control": "no-store" } });
}
