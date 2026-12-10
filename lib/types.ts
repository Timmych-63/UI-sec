/* Контракт данных SEC (по исследованию web.py) + клиентские типы событий.
   Единственная точка правды для UI: при интеграции в SEC правится только lib/api.ts. */

export type Phase =
  | "red_recon"
  | "red_attack"
  | "blue_analyze"
  | "blue_patch"
  | "blue_verify"
  | "report";

export const PHASES: { key: Phase; label: string; team: "red" | "blue" | "sys" }[] = [
  { key: "red_recon", label: "Разведка", team: "red" },
  { key: "red_attack", label: "Атака", team: "red" },
  { key: "blue_analyze", label: "Анализ", team: "blue" },
  { key: "blue_patch", label: "Патч", team: "blue" },
  { key: "blue_verify", label: "Проверка", team: "blue" },
];

export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR";
export type LogSource = "system" | "ollama" | "red" | "blue";

export interface LogLine {
  ts: string;
  level: LogLevel;
  source: LogSource;
  msg: string;
}

export interface SecState {
  run_id: string;
  phase: Phase;
  cycle: number;
  cycles_total: number;
  started_at: string;
  red: { model: string; findings: number; exploits: number };
  blue: { model: string; patches: number; applied: number; regressions: number };
  ollama: { status: "ok" | "degraded" | "down"; url: string; vram_used_gb: number; vram_total_gb: number };
  score: { red: number; blue: number };
}

export type RunVerdict = "blue_won" | "red_won" | "partial" | "running";

export interface RunItem {
  id: string;
  started_at: string;
  duration_s: number;
  cycles: number;
  red_score: number;
  blue_score: number;
  findings: number;
  patches: number;
  regressions: number;
  verdict: RunVerdict;
  status: "running" | "done";
}

export interface MetricsPoint {
  cycle: number;
  red: number;
  blue: number;
  findings: number;
  patches: number;
  tokens: number;
  latency_ms: number;
}

export interface DiffFile {
  path: string;
  added: number;
  removed: number;
  patch: string; // unified diff
}

export interface DiagnosticError {
  ts: string;
  where: string;
  text: string;
}

export interface Diagnostics {
  latency_p50_ms: number;
  latency_p95_ms: number;
  tokens_per_s: number;
  vram_used_gb: number;
  vram_total_gb: number;
  llm_requests: number;
  llm_errors: number;
  errors: DiagnosticError[];
}

export interface RunDetail {
  run: RunItem;
  logs: LogLine[];
  diffs: DiffFile[];
  diagnostics: Diagnostics;
  metrics: MetricsPoint[];
  artifacts: { path: string; kind: "evidence" | "report" | "log" | "data"; size: string }[];
  summary_md: string;
}

export interface ReportPayload {
  run_id: string;
  summary_md: string;
  metrics: MetricsPoint[];
}

export interface SecConfig {
  ollama: { url: string; model_red: string; model_blue: string; temperature: number };
  loop: { max_cycles: number; autostart: boolean };
  server: { host: string; port: number };
}

/* --- поток событий SSE /api/events --- */
export type SecEvent =
  | { kind: "log"; ts: string; level: LogLevel; source: LogSource; msg: string }
  | { kind: "phase"; ts: string; phase: Phase; cycle: number }
  | { kind: "metric"; ts: string; red?: number; blue?: number; findings?: number; patches?: number };
