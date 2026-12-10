"use client";

/* Живая лента событий SSE /api/events. Появление строк — time-based CSS
   (.sec-enter на каждом новом элементе), только transform/opacity. */
import { Radio } from "lucide-react";
import { Badge, MotionCard } from "@/components/ui/primitives";
import { useSecEvents } from "@/lib/api";
import { SOURCE_LABEL, hhmmss } from "@/lib/format";
import { cn } from "@/lib/utils";

const SOURCE_TONE = {
  system: "neutral",
  ollama: "neutral",
  red: "red",
  blue: "blue",
} as const;

const LEVEL_TEXT = {
  DEBUG: "text-muted-foreground",
  INFO: "text-foreground",
  WARN: "text-warn",
  ERROR: "text-err",
} as const;

export function LiveFeed({ limit = 14 }: { limit?: number }) {
  const { events, connected } = useSecEvents(80);
  const recent = events.filter((e) => e.kind === "log" || e.kind === "phase").slice(-limit).reverse();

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
          <div
            key={`${ev.ts}-${idx}-${ev.kind}`}
            className="sec-enter flex items-start gap-2 border-b border-border/60 py-1.5 last:border-0"
          >
            <span className="tabular shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">
              {hhmmss(ev.ts)}
            </span>
            {ev.kind === "phase" ? (
              <Badge tone="outline">фаза → {ev.phase}</Badge>
            ) : (
              <>
                <Badge tone={SOURCE_TONE[ev.source]}>{SOURCE_LABEL[ev.source]}</Badge>
                <span className={cn("line-clamp-2 text-xs leading-5", LEVEL_TEXT[ev.level])}>
                  {ev.msg}
                </span>
              </>
            )}
          </div>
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
