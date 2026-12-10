"use client";
/* Клиент SEC API. Демо работает через route-handlers Next, которые отдают те же
   пути и формы ответов, что реальный web.py SEC. При сборке в ui/ SEC достаточно
   убрать префикс — пути /api/* совпадают. */
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  Diagnostics, LogLine, MetricsPoint, ReportPayload, RunDetail, RunItem, SecConfig, SecEvent, SecState,
} from "./types";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export function useSecState() {
  return useQuery<SecState>({
    queryKey: ["sec", "state"],
    queryFn: () => get<SecState>("/api/state"),
    refetchInterval: 10_000,
  });
}

export function useRuns() {
  return useQuery<RunItem[]>({
    queryKey: ["sec", "runs"],
    queryFn: () => get<RunItem[]>("/api/runs"),
  });
}

export function useRunDetail(id: string) {
  return useQuery<RunDetail>({
    queryKey: ["sec", "run", id],
    queryFn: () => get<RunDetail>(`/api/runs/${id}`),
  });
}

export function useMetrics() {
  return useQuery<MetricsPoint[]>({
    queryKey: ["sec", "metrics"],
    queryFn: () => get<MetricsPoint[]>("/api/metrics"),
  });
}

export function useDiagnostics() {
  return useQuery<Diagnostics>({
    queryKey: ["sec", "diagnostics"],
    queryFn: () => get<Diagnostics>("/api/diagnostics"),
  });
}

export function useLogs(limit = 200) {
  return useQuery<LogLine[]>({
    queryKey: ["sec", "logs", limit],
    queryFn: () => get<LogLine[]>(`/api/logs?limit=${limit}`),
  });
}

export function useReport(id: string) {
  return useQuery<ReportPayload>({
    queryKey: ["sec", "report", id],
    queryFn: () => get<ReportPayload>(`/api/report?id=${id}`),
  });
}

export function useConfig() {
  return useQuery<SecConfig>({
    queryKey: ["sec", "config"],
    queryFn: () => get<SecConfig>("/api/config"),
  });
}

/* Живой поток SSE /api/events — как у SEC (web.py шлёт фазы, логи, метрики). */
export function useSecEvents(cap = 300) {
  const [events, setEvents] = useState<SecEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const srcRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/events");
    srcRef.current = es;
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (m) => {
      try {
        const ev = JSON.parse(m.data) as SecEvent;
        setEvents((prev) => {
          const next = [...prev, ev];
          return next.length > cap ? next.slice(next.length - cap) : next;
        });
      } catch {
        /* ignore malformed frame */
      }
    };
    return () => es.close();
  }, [cap]);

  return { events, connected };
}
