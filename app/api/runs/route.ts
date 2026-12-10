import { NextResponse } from "next/server";
import { RUNS } from "@/lib/fixtures";

export async function GET() {
  return NextResponse.json(RUNS, { headers: { "cache-control": "no-store" } });
}
