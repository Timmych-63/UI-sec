import { NextResponse } from "next/server";
import { CONFIG } from "@/lib/fixtures";

export async function GET() {
  return NextResponse.json(CONFIG, { headers: { "cache-control": "no-store" } });
}
