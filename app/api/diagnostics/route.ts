import { NextResponse } from "next/server";
import { DIAGNOSTICS } from "@/lib/fixtures";

export async function GET() {
  return NextResponse.json(DIAGNOSTICS, { headers: { "cache-control": "no-store" } });
}
