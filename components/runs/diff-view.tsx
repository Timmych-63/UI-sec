"use client";

/* Рендер unified diff (строки +/-/@@/заголовок). Текст патча приходит из
   /api/diff?id=&round=&file= — git diff --no-index backup/round_N vs patches/round_N. */
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { useDiff } from "@/lib/api";
import { cn } from "@/lib/utils";

type Row = { kind: "meta" | "hunk" | "add" | "del" | "ctx"; text: string };

function parsePatch(patch: string): Row[] {
  return patch.split("\n").map((text) => {
    if (text.startsWith("+++") || text.startsWith("---")) return { kind: "meta", text };
    if (text.startsWith("@@")) return { kind: "hunk", text };
    if (text.startsWith("+")) return { kind: "add", text };
    if (text.startsWith("-")) return { kind: "del", text };
    return { kind: "ctx", text };
  });
}

const ROW_STYLE: Record<Row["kind"], string> = {
  meta: "text-muted-foreground",
  hunk: "text-blueteam bg-blueteam-soft",
  add: "text-ok bg-ok-soft",
  del: "text-err bg-err-soft",
  ctx: "text-foreground/80",
};

export function DiffView({
  runId,
  round,
  file,
}: {
  runId: string;
  round: number | null;
  file: string | null;
}) {
  const enabled = Boolean(runId && round && file);
  const { data, isLoading, isError, error } = useDiff(runId, round, file);
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.diff);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  }

  if (!enabled) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        Выберите раунд и файл патча.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        считаю diff ({file})…
      </div>
    );
  }

  if (isError) {
    return (
      <Banner tone="err" title="Diff недоступен">
        {error instanceof Error ? error.message : "—"}
      </Banner>
    );
  }

  const diff = data?.diff ?? "";
  if (!diff.trim()) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        Файлы идентичны — изменений в этом патче нет.
      </div>
    );
  }

  const rows = parsePatch(diff);
  const added = rows.filter((r) => r.kind === "add").length;
  const removed = rows.filter((r) => r.kind === "del").length;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border bg-card-muted px-3 py-2">
        <span className="font-mono text-xs">{file}</span>
        <span className="ml-auto tabular text-[11px]">
          <span className="text-ok">+{added}</span> <span className="text-err">−{removed}</span>
        </span>
        <button
          onClick={copy}
          title="Скопировать патч"
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background cursor-pointer"
        >
          {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      <div className="overflow-x-auto">
        <pre className="py-1 font-mono text-[11.5px] leading-5">
          {rows.map((r, i) => (
            <div key={i} className={cn("flex min-w-max px-3", ROW_STYLE[r.kind])}>
              <span className="tabular w-8 shrink-0 select-none pr-2 text-right text-muted-foreground/50">
                {r.kind === "ctx" || r.kind === "add" || r.kind === "del" ? i + 1 : ""}
              </span>
              <span className="whitespace-pre">{r.text || " "}</span>
            </div>
          ))}
        </pre>
      </div>
      <div className="border-t border-border px-3 py-1.5 text-[10px] text-muted-foreground">
        <Badge tone="neutral">git diff --no-index</Badge>{" "}
        backup/round_{round}/{file} → patches/round_{round}/{file}
      </div>
    </div>
  );
}
