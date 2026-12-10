"use client";
/* Клиент SEC API. Все запросы идут на route-handlers Next (или afterFiles-rewrites),
   которые проксируют реальное ядро (Flask orchestrator/web.py, SEC_API_URL).
   Ошибки ядра приходят как {error, hint?} — текст подставляется в баннеры UI. */
import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BrainPayload, Diagnostics, DiffPayload, LogLine, LogsResponse, MetricsPoint, OllamaModels,
  ReportPayload, RunDetail, RunItem, SecConfig, SecEvent, SecState, StartRunPayload,
  StartRunResult,
} from "./types";

/* ---------- транспорт ---------- */
async function parseError(res: Response, path: string): Promise<string> {
  try {
    const j = (await res.json()) as { error?: unknown; hint?: unknown };
    if (typeof j?.error === "string" && j.error) {
      const hint = typeof j?.hint === "string" && j.hint ? ` (${j.hint})` : "";
      return `${j.error}${hint}`;
    }
  } catch {
    /* тело не JSON */
  }
  if (res.status === 502) return "Ядро SEC недоступно";
  if (res.status === 503) return "SEC_ROOT не задан";
  if (res.status === 404) return "Не найдено (404)";
  return `${path}: HTTP ${res.status}`;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { accept: "application/json" }, cache: "no-store" });
  if (!res.ok) throw new Error(await parseError(res, path));
  return (await res.json()) as T;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(await parseError(res, path));
  return (await res.json()) as T;
}

/* ---------- состояние ядра ---------- */
export function useSecState() {
  return useQuery<SecState>({
    queryKey: ["sec", "state"],
    queryFn: () => get<SecState>("/api/state"),
    refetchInterval: 5_000,
    staleTime: 4_000,
  });
}

/* ---------- конфигурация ---------- */
export function useConfig() {
  return useQuery<SecConfig>({
    queryKey: ["sec", "config"],
    queryFn: () => get<SecConfig>("/api/config"),
  });
}

export function useSaveConfig() {
  const qc = useQueryClient();
  return useMutation<unknown, Error, Partial<SecConfig>>({
    mutationFn: (payload) => post("/api/config", payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sec", "config"] });
      void qc.invalidateQueries({ queryKey: ["sec", "state"] });
    },
  });
}

/* ---------- управление прогоном ---------- */
function useInvalidateSec() {
  const qc = useQueryClient();
  return useCallback(() => {
    void qc.invalidateQueries({ queryKey: ["sec", "state"] });
    void qc.invalidateQueries({ queryKey: ["sec", "runs"] });
    void qc.invalidateQueries({ queryKey: ["sec", "metrics"] });
  }, [qc]);
}

export function useStartRun() {
  const invalidate = useInvalidateSec();
  return useMutation<StartRunResult, Error, StartRunPayload>({
    mutationFn: (payload) => post<StartRunResult>("/api/run", payload),
    onSuccess: invalidate,
  });
}

export function useResumeRun() {
  const invalidate = useInvalidateSec();
  return useMutation<StartRunResult, Error, void>({
    mutationFn: () => post<StartRunResult>("/api/run", { resume: true }),
    onSuccess: invalidate,
  });
}

export function useStopRun() {
  const invalidate = useInvalidateSec();
  return useMutation<{ ok: boolean }, Error, void>({
    mutationFn: () => post<{ ok: boolean }>("/api/stop", {}),
    onSuccess: invalidate,
  });
}

/* ---------- прогоны, отчёты, diff ---------- */
export function useRuns() {
  return useQuery<RunItem[]>({
    queryKey: ["sec", "runs"],
    queryFn: () => get<RunItem[]>("/api/runs"),
  });
}

export function useRunDetail(id: string) {
  return useQuery<RunDetail>({
    queryKey: ["sec", "run", id],
    queryFn: () => get<RunDetail>(`/api/runs/${encodeURIComponent(id)}`),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useReport(id: string, file?: string) {
  const params = new URLSearchParams({ id });
  if (file) params.set("file", file);
  return useQuery<ReportPayload>({
    queryKey: ["sec", "report", id, file ?? null],
    queryFn: () => get<ReportPayload>(`/api/report?${params.toString()}`),
    enabled: Boolean(id) && Boolean(file),
    retry: false,
  });
}

export function useDiff(id: string, round: number | null, file: string | null) {
  return useQuery<DiffPayload>({
    queryKey: ["sec", "diff", id, round, file],
    queryFn: () =>
      get<DiffPayload>(
        `/api/diff?id=${encodeURIComponent(id)}&round=${round ?? 0}&file=${encodeURIComponent(file ?? "")}`,
      ),
    enabled: Boolean(id) && round !== null && Boolean(file),
    retry: false,
  });
}

/* ---------- метрики (активность прогонов) ---------- */
export function useMetrics() {
  return useQuery<MetricsPoint[]>({
    queryKey: ["sec", "metrics"],
    queryFn: () => get<MetricsPoint[]>("/api/metrics"),
  });
}

/* ---------- диагностика ---------- */
export function useDiagnostics() {
  return useQuery<Diagnostics>({
    queryKey: ["sec", "diagnostics"],
    queryFn: () => get<Diagnostics>("/api/diagnostics"),
  });
}

/* ---------- логи: инкрементальный опрос /api/logs?after=<lastId> ---------- */
export interface LogsHandle {
  entries: LogLine[];
  lastId: number;
  /** очистить накопленный буфер (позиция lastId сохраняется) */
  reset: () => void;
  error: string | null;
}

export function useLogs(source: string = "all", pollMs = 2_000): LogsHandle {
  // буфер «привязан» к источнику: смена фильтра — накопление начинается заново
  const [state, setState] = useState<{
    source: string;
    entries: LogLine[];
    lastId: number;
    error: string | null;
  }>(() => ({ source, entries: [], lastId: 0, error: null }));
  const lastIdRef = useRef(0);

  // подстройка состояния во время рендера (react.dev: You Might Not Need an Effect)
  if (state.source !== source) {
    setState({ source, entries: [], lastId: 0, error: null });
  }

  useEffect(() => {
    lastIdRef.current = 0; // новый источник — опрос с начала буфера
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async (): Promise<void> => {
      try {
        const params = new URLSearchParams({ after: String(lastIdRef.current), source });
        const res = await fetch(`/api/logs?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) throw new Error(await parseError(res, "/api/logs"));
        const data = (await res.json()) as LogsResponse;
        if (!alive) return;
        lastIdRef.current = typeof data.last_id === "number" ? data.last_id : lastIdRef.current;
        setState((prev) => ({
          ...prev,
          entries:
            Array.isArray(data.entries) && data.entries.length > 0
              ? [...prev.entries, ...data.entries].slice(-1000)
              : prev.entries,
          lastId: typeof data.last_id === "number" ? data.last_id : prev.lastId,
          error: null,
        }));
      } catch (e) {
        if (alive) {
          setState((prev) => ({
            ...prev,
            error: e instanceof Error ? e.message : "Не удалось получить логи",
          }));
        }
      } finally {
        if (alive) timer = setTimeout(() => void tick(), pollMs);
      }
    };
    timer = setTimeout(() => void tick(), 0);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [source, pollMs]);

  const reset = useCallback(() => setState((prev) => ({ ...prev, entries: [] })), []);
  return { entries: state.entries, lastId: state.lastId, reset, error: state.error };
}

/* ---------- Ollama: список моделей и загрузка ---------- */
export function useOllamaModels(url?: string) {
  return useQuery<OllamaModels>({
    queryKey: ["sec", "ollama", "models", url ?? null],
    queryFn: () => get<OllamaModels>(`/api/ollama/models?url=${encodeURIComponent(url ?? "")}`),
    enabled: Boolean(url),
    retry: false,
  });
}

export function usePullModel() {
  const qc = useQueryClient();
  return useMutation<{ ok: boolean }, Error, { model: string; url?: string }>({
    mutationFn: (v) => post<{ ok: boolean }>("/api/ollama/pull", v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sec", "ollama"] });
    },
  });
}

/* ---------- мозг проекта (read-only проверка) ---------- */
export function useBrain() {
  return useQuery<BrainPayload>({
    queryKey: ["sec", "brain"],
    queryFn: () => get<BrainPayload>("/api/brain"),
    refetchInterval: 0,
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/* ---------- живой поток SSE /api/events ----------
   Кадры ядра: {type, ...поля}. Каждому кадру проставляется received — время
   получения на клиенте (используется, если у события нет ts). */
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
        const raw = JSON.parse(m.data) as Record<string, unknown>;
        const ev: SecEvent = {
          ...raw,
          type: typeof raw.type === "string" ? raw.type : "unknown",
          received: new Date().toISOString(),
        };
        setEvents((prev) => {
          const next = [...prev, ev];
          return next.length > cap ? next.slice(next.length - cap) : next;
        });
      } catch {
        /* некорректный кадр — пропускаем */
      }
    };
    return () => es.close();
  }, [cap]);

  return { events, connected };
}
