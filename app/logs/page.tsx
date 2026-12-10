"use client";

/* Живой лог: инкрементальный опрос /api/logs?after=<lastId> (2 с) + SSE /api/events,
   фильтр источника, поиск, автоскролл. Буфер — 1000 строк (кольцевой буфер ядра
   подмешивается порциями: только новые записи по id). */
import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Radio, Trash2 } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { useLogs, useSecEvents } from "@/lib/api";
import { eventMessage, eventSource, eventTime, sourceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const SOURCES = ["all", "red", "blue", "system"] as const;
type SourceFilter = (typeof SOURCES)[number];
const SOURCE_TONE = { system: "neutral", red: "red", blue: "blue" } as const;
function sourceTone(source: string): "neutral" | "red" | "blue" {
  return (SOURCE_TONE as Record<string, "neutral" | "red" | "blue">)[source] ?? "neutral";
}

export default function LogsPage() {
  const [source, setSource] = useState<SourceFilter>("all");
  const { entries, reset, error } = useLogs(source);
  const { events, connected } = useSecEvents(400);
  const [query, setQuery] = useState("");
  const [autoscroll, setAutoscroll] = useState(true);
  const boxRef = useRef<HTMLDivElement>(null);

  // события SSE → строки лога (те же поля, что в ring buffer, читаются защитно)
  const streamed = useMemo(
    () =>
      events
        .filter((e) => e.type === "log")
        .map((e, i) => ({
          id: -1 - i,
          source: eventSource(e),
          message: eventMessage(e),
          time: eventTime(e),
        }))
        .filter((l) => l.message !== ""),
    [events],
  );

  const merged = useMemo(() => {
    const polled = entries.map((l) => ({ ...l, time: "" }));
    return [...polled, ...streamed].slice(-400);
  }, [entries, streamed]);

  const filtered = useMemo(() => {
    let out = merged;
    if (source !== "all") out = out.filter((l) => l.source === source);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter((l) => l.message.toLowerCase().includes(q));
    }
    return out;
  }, [merged, source, query]);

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
            /api/logs (after={">"}last_id, каждые 2 с) + /api/events (SSE) · буфер 400 строк
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className={cn("flex items-center gap-1.5 text-[11px]", connected ? "text-ok" : "text-warn")}>
            <Radio className={cn("size-3", connected && "animate-pulse")} />
            {connected ? "SSE подключён" : "переподключение…"}
          </span>
          <a
            href="/api/logs/file"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-card-muted hover:text-foreground"
            title="Слитый файл логов текущего прогона (ядро отдаёт 404, если прогона нет)"
          >
            <ExternalLink className="size-3" /> Открыть файл лога
          </a>
          <Badge tone="neutral" className="tabular">{filtered.length} строк</Badge>
        </div>
      </div>

      {error && (
        <Banner tone="err" title="Логи недоступны">
          {error}
        </Banner>
      )}

      {/* фильтры */}
      <div className="flex flex-wrap items-center gap-2">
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
              {s === "all" ? "все" : sourceLabel(s)}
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
        <Button variant="ghost" size="sm" className="ml-auto" onClick={reset}>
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
            key={`${l.id}|${i}`}
            className="sec-enter flex min-w-max items-start gap-2 border-b border-border/40 px-3 py-1 last:border-0"
          >
            <span className="tabular shrink-0 text-muted-foreground/70">
              {l.time || `#${l.id}`}
            </span>
            <Badge tone={sourceTone(l.source)} className="shrink-0">
              {sourceLabel(l.source)}
            </Badge>
            <span className="text-foreground/90">{l.message}</span>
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
