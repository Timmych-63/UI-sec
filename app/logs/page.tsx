"use client";

/* Живой лог: backfill /api/logs + поток SSE /api/events, фильтры уровней и
   источников, поиск, автоскролл. Cap 400 строк (аналог SEC /api/logs?limit). */
import { useEffect, useMemo, useRef, useState } from "react";
import { Radio, Trash2 } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { useLogs, useSecEvents } from "@/lib/api";
import { SOURCE_LABEL, hhmmss } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LogLine, LogLevel } from "@/lib/types";

const LEVELS: (LogLevel | "ALL")[] = ["ALL", "INFO", "WARN", "ERROR", "DEBUG"];
const SOURCES = ["ALL", "red", "blue", "system", "ollama"] as const;
const SOURCE_TONE = { system: "neutral", ollama: "neutral", red: "red", blue: "blue" } as const;
const LEVEL_TEXT = {
  DEBUG: "text-muted-foreground",
  INFO: "text-foreground",
  WARN: "text-warn",
  ERROR: "text-err",
} as const;

export default function LogsPage() {
  const { data: backfill } = useLogs(120);
  const { events, connected } = useSecEvents(400);
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("ALL");
  const [source, setSource] = useState<(typeof SOURCES)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [autoscroll, setAutoscroll] = useState(true);
  const [clearTime, setClearTime] = useState<Date | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // события SSE → LogLine
  const streamed = useMemo<LogLine[]>(
    () =>
      events
        .filter((e) => e.kind === "log")
        .map((e) =>
          e.kind === "log"
            ? { ts: e.ts, level: e.level, source: e.source, msg: e.msg }
            : null,
        )
        .filter((l): l is LogLine => l !== null),
    [events],
  );

  const merged = useMemo<LogLine[]>(() => {
    const seen = new Set<string>();
    const out: LogLine[] = [];
    for (const l of [...(backfill ?? []), ...streamed]) {
      if (clearTime && new Date(l.ts) < clearTime) continue;
      const key = `${l.ts}|${l.msg}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(l);
    }
    return out.slice(-400);
  }, [backfill, streamed, clearTime]);

  const filtered = useMemo(() => {
    let out = merged;
    if (level !== "ALL") out = out.filter((l) => l.level === level);
    if (source !== "ALL") out = out.filter((l) => l.source === source);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter((l) => l.msg.toLowerCase().includes(q));
    }
    return out;
  }, [merged, level, source, query]);

  useEffect(() => {
    if (autoscroll && boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [filtered.length, autoscroll]);

  return (
    <div className="flex h-[calc(100dvh-8.5rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Живой лог</h1>
          <p className="text-xs text-muted-foreground">
            /api/logs (backfill) + /api/events (SSE) · cap 400 строк
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className={cn("flex items-center gap-1.5 text-[11px]", connected ? "text-ok" : "text-warn")}>
            <Radio className={cn("size-3", connected && "animate-pulse")} />
            {connected ? "SSE подключён" : "переподключение…"}
          </span>
          <Badge tone="neutral" className="tabular">{filtered.length} строк</Badge>
        </div>
      </div>

      {/* фильтры */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {LEVELS.map((l) => (
            <button
              key={l}
              onClick={() => setLevel(l)}
              className={cn(
                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                level === l ? "bg-card-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {SOURCES.map((s) => (
            <button
              key={s}
              onClick={() => setSource(s)}
              className={cn(
                "rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                source === s ? "bg-card-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s === "ALL" ? "все" : SOURCE_LABEL[s]}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="поиск по тексту…"
          className="h-8 w-48 rounded-md border border-border bg-background px-2.5 text-xs outline-none placeholder:text-muted-foreground focus-visible:border-border-strong"
        />
        <label className="ml-1 flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={autoscroll}
            onChange={(e) => setAutoscroll(e.target.checked)}
            className="accent-[var(--ok)]"
          />
          автоскролл
        </label>
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setClearTime(new Date())}>
          <Trash2 className="size-3.5" /> Очистить
        </Button>
      </div>

      {/* поток */}
      <div
        ref={boxRef}
        className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-border bg-card font-mono text-[11.5px] leading-5"
      >
        {filtered.map((l, i) => (
          <div
            key={`${l.ts}|${l.msg}|${i}`}
            className="sec-enter flex min-w-max items-start gap-2 border-b border-border/40 px-3 py-1 last:border-0"
          >
            <span className="tabular shrink-0 text-muted-foreground/70">{hhmmss(l.ts)}</span>
            <Badge tone={SOURCE_TONE[l.source]} className="shrink-0">{SOURCE_LABEL[l.source]}</Badge>
            <span className={cn("w-10 shrink-0", LEVEL_TEXT[l.level])}>{l.level}</span>
            <span className={LEVEL_TEXT[l.level]}>{l.msg}</span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
            нет строк по фильтру
          </div>
        )}
      </div>
    </div>
  );
}
