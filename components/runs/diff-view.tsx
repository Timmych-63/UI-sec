"use client";

/* Рендер unified diff: раскраска строк (+/-/@@/заголовок), номера строк.
   Данные приходят из /api/diff (в SEC — /api/diff). */
import { useState } from "react";
import { ChevronRight, Copy, Check } from "lucide-react";
import { Badge } from "@/components/ui/primitives";
import type { DiffFile } from "@/lib/types";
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

function DiffFileView({ file }: { file: DiffFile }) {
  const [open, setOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const rows = parsePatch(file.patch);

  async function copy() {
    try {
      await navigator.clipboard.writeText(file.patch);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border bg-card-muted px-3 py-2">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1 text-xs font-medium cursor-pointer"
        >
          <ChevronRight
            className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-90")}
          />
          <span className="font-mono">{file.path}</span>
        </button>
        <span className="tabular ml-auto text-[11px]">
          <span className="text-ok">+{file.added}</span>{" "}
          <span className="text-err">−{file.removed}</span>
        </span>
        <button
          onClick={copy}
          title="Скопировать патч"
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background cursor-pointer"
        >
          {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      {open && (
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
      )}
    </div>
  );
}

export function DiffView({ files }: { files: DiffFile[] }) {
  if (files.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-xs text-muted-foreground">
        Для этого прогона патчей не зафиксировано.
      </div>
    );
  }
  const totalAdd = files.reduce((s, f) => s + f.added, 0);
  const totalDel = files.reduce((s, f) => s + f.removed, 0);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>патчей: {files.length}</span>
        <Badge tone="ok" className="tabular">+{totalAdd}</Badge>
        <Badge tone="err" className="tabular">−{totalDel}</Badge>
        <span className="ml-auto">данные /api/diff</span>
      </div>
      {files.map((f) => (
        <DiffFileView key={f.path} file={f} />
      ))}
    </div>
  );
}
