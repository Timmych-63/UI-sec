import { NextResponse } from "next/server";
import { STATE } from "@/lib/fixtures";

export async function GET() {
  return NextResponse.json(STATE, { headers: { "cache-control": "no-store" } });
}
