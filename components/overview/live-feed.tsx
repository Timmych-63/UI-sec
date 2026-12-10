"use client";

/* Живая лента событий SSE /api/events. Появление строк — time-based CSS
   (.sec-enter на каждом новом элементе), только transform/opacity. */
import { Radio } from "lucide-react";
import { Badge, MotionCard } from "@/components/ui/primitives";
import { useSecEvents } from "@/lib/api";
import { eventMessage, eventSource, eventTime, sourceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SecEvent } from "@/lib/types";

const SOURCE_TONE = {
  system: "neutral",
  ollama: "neutral",
  red: "red",
  blue: "blue",
} as const;

function sourceTone(source: string): "neutral" | "red" | "blue" {
  return (SOURCE_TONE as Record<string, "neutral" | "red" | "blue">)[source] ?? "neutral";
}

function EventRow({ ev }: { ev: SecEvent }) {
  const time = eventTime(ev);
  if (ev.type === "phase") {
    return (
      <div className="sec-enter flex items-start gap-2 border-b border-border/60 py-1.5 last:border-0">
        <span className="tabular shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">{time}</span>
        <Badge tone="outline">фаза → {typeof ev.phase === "string" ? ev.phase : "—"}</Badge>
      </div>
    );
  }
  if (ev.type === "run_status") {
    return (
      <div className="sec-enter flex items-start gap-2 border-b border-border/60 py-1.5 last:border-0">
        <span className="tabular shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">{time}</span>
        <Badge tone="blue">статус → {typeof ev.status === "string" ? ev.status : "—"}</Badge>
        {eventMessage(ev) && (
          <span className="line-clamp-2 text-xs leading-5 text-foreground/85">{eventMessage(ev)}</span>
        )}
      </div>
    );
  }
  if (ev.type === "pull") {
    return (
      <div className="sec-enter flex items-start gap-2 border-b border-border/60 py-1.5 last:border-0">
        <span className="tabular shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">{time}</span>
        <Badge tone="outline">pull</Badge>
        <span className="line-clamp-2 text-xs leading-5 text-foreground/85">
          {typeof ev.model === "string" ? ev.model : "модель"} ·{" "}
          {typeof ev.status === "string" ? ev.status : "загрузка"}
          {typeof ev.pct === "number" ? ` · ${ev.pct}%` : ""}
        </span>
      </div>
    );
  }
  // логовые и неизвестные события: источник + текст (поля ядра читаются защитно)
  const source = eventSource(ev);
  const text = eventMessage(ev);
  return (
    <div className="sec-enter flex items-start gap-2 border-b border-border/60 py-1.5 last:border-0">
      <span className="tabular shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">{time}</span>
      <Badge tone={sourceTone(source)}>{sourceLabel(source)}</Badge>
      <span className="line-clamp-2 text-xs leading-5 text-foreground/85">
        {text || ev.type}
      </span>
    </div>
  );
}

export function LiveFeed({ limit = 14 }: { limit?: number }) {
  const { events, connected } = useSecEvents(80);
  const recent = events.slice(-limit).reverse();

  return (
    <MotionCard delay={0.25} className="flex flex-col p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Поток событий</span>
        <span className={cn("flex items-center gap-1.5 text-[11px]", connected ? "text-ok" : "text-warn")}>
          <Radio className={cn("size-3", connected && "animate-pulse")} />
          {connected ? "SSE подключён" : "переподключение…"}
        </span>
      </div>
      <div className="min-h-[260px] flex-1 overflow-hidden">
        {recent.map((ev, idx) => (
          <EventRow key={`${ev.received ?? ""}-${idx}-${ev.type}`} ev={ev} />
        ))}
        {recent.length === 0 && (
          <div className="flex h-40 items-center justify-center text-xs text-muted-foreground">
            ожидание событий…
          </div>
        )}
      </div>
    </MotionCard>
  );
}
