/* GET /api/runs — история прогонов с диска <SEC_ROOT>/runs (только чтение).
   Ядро SEC не хранит список прогонов в API, поэтому UI читает каталог сам. */
import { NextResponse } from "next/server";
import { requireSecRoot } from "@/lib/sec-config";
import { listRuns } from "@/lib/sec-fs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const check = requireSecRoot();
  if (!check.ok) return check.response;
  const runs = await listRuns(check.root);
  return NextResponse.json(runs, { headers: { "cache-control": "no-store" } });
}
