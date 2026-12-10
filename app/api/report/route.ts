/* GET /api/report?id=<run>&file=<rel> — текст отчёта из runs/<id>/reports/.
   Только чтение: rel без ".." и абсолютных путей, файлы до 5 МиБ. */
import { join } from "node:path";
import { NextResponse } from "next/server";
import { requireSecRoot } from "@/lib/sec-config";
import { readTextFileSafe, safeJoin, sanitizeRunId } from "@/lib/sec-fs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const check = requireSecRoot();
  if (!check.ok) return check.response;
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const file = url.searchParams.get("file") ?? "";

  const runDir = sanitizeRunId(id, check.root);
  if (!runDir) {
    return NextResponse.json({ error: "Некорректный идентификатор прогона" }, { status: 400 });
  }
  const abs = safeJoin(join(runDir, "reports"), file);
  if (!abs) {
    return NextResponse.json({ error: "Некорректный путь к отчёту" }, { status: 400 });
  }
  const content = await readTextFileSafe(abs);
  if (content === null) {
    return NextResponse.json(
      { error: `Файл отчёта не найден или слишком большой: ${file}` },
      { status: 404 },
    );
  }
  const mime = file.endsWith(".html") ? "text/html" : "text/plain";
  return NextResponse.json(
    { file, mime, content },
    { headers: { "cache-control": "no-store" } },
  );
}
