/* Контракт реального ядра SEC (Flask, orchestrator/web.py) + клиентские типы.
   Единственная точка правды для UI: при изменении контракта ядра правятся
   этот файл и lib/api.ts. Состав state.json ядра не фиксирован — поля снимка
   читаются защитно (Record<string, unknown>). */

/* ---------- статусы, фазы, режимы ---------- */
export type SecStatus = "idle" | "running" | "finished" | "stopped" | "error";
export type Provider = "mock" | "ollama";
export type IsolationMode = "host" | "docker" | "auto";
export type PatchingMode = "auto" | "hunks" | "whole_file";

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

/* ---------- конфигурация (GET /api/state -> config, POST /api/config) ---------- */
export interface SecModels {
  red: string;
  blue: string;
  architect: string;
}

export interface SecLlm {
  temperature: number;
  max_tokens: number;
  num_ctx: number;
  timeout_s?: number;
  retries?: number;
  strict_json?: boolean;
}

/** Конфигурация ядра в виде, который принимает POST /api/run и POST /api/config. */
export interface SecCoreConfig {
  profile: string;
  provider: Provider;
  ollama_url: string;
  models: SecModels;
  rounds: number;
  max_findings_per_round: number;
  max_patches_per_round: number;
  allow_llm_poc: boolean;
  architect_enabled: boolean;
  isolation_mode: IsolationMode;
  patching_mode: PatchingMode;
  llm: SecLlm;
}

/** Плоская конфигурация, отдаваемая UI-роутом GET /api/config. */
export interface SecConfig extends SecCoreConfig {
  profiles: Record<string, string>;
  can_resume: boolean;
  running: boolean;
}

/* ---------- GET /api/state ---------- */
/** Снимок run state.json — читается защитно, ключи зависят от версии ядра. */
export type RunStateSnapshot = Record<string, unknown>;

export interface SecState {
  running: boolean;
  status: SecStatus;
  phase: string | null;
  round: number;
  workdir: string | null;
  profiles: Record<string, string>;
  can_resume: boolean;
  config: SecCoreConfig | null;
  state: RunStateSnapshot | null;
  reports_dir: string | null;
}

/* ---------- GET /api/logs (инкрементальный ring buffer) ---------- */
export interface LogLine {
  id: number;
  source: string;
  message: string;
}

export interface LogsResponse {
  entries: LogLine[];
  last_id: number;
}

/* ---------- GET /api/diagnostics ---------- */
export interface Diagnostics {
  workdir: string | null;
  calls: unknown[];
}

/* ---------- прогоны (диск <SEC_ROOT>/runs, только чтение) ---------- */
export interface RunItem {
  id: string;
  profile: string;
  status: string;
  phase: string | null;
  rounds_done: number;
  rounds_requested: number | null;
  updated_at: string;
}

export interface ReportFileInfo {
  file: string;
  size: number;
}

export interface PatchFiles {
  round: number;
  files: string[];
}

export interface RunDetail {
  id: string;
  profile: string;
  state: RunStateSnapshot | null;
  reports: ReportFileInfo[];
  rounds_available: number[];
  patches: PatchFiles[];
}

/* ---------- GET /api/report, GET /api/diff ---------- */
export interface ReportPayload {
  file: string;
  mime: "text/html" | "text/plain";
  content: string;
}

export interface DiffPayload {
  file: string;
  round: number;
  diff: string;
}

/* ---------- GET /api/metrics (активность прогонов) ---------- */
export interface MetricsPoint {
  id: string;
  label: string;
  rounds_done: number;
  findings: number | null;
  patches: number | null;
  status: string;
}

/* ---------- GET /api/brain ---------- */
export interface BrainComponent {
  id: string;
  kind: string;
  file_count: number;
}

export interface BrainView {
  commit: string;
  snapshot: string;
  files: number;
  indexed: number;
  excluded: number;
  parse_errors: number;
  partial: boolean;
  component_count: number;
  components: BrainComponent[];
  runtime_verified: boolean;
}

export interface BrainPayload {
  configured: boolean;
  verified: boolean;
  hint?: string;
  error?: string;
  view?: BrainView;
}

/* ---------- POST /api/run ---------- */
export interface StartRunPayload {
  profile?: string;
  rounds?: number;
  provider?: Provider;
  ollama_url?: string;
  models?: SecModels;
  max_findings_per_round?: number;
  max_patches_per_round?: number;
  allow_llm_poc?: boolean;
  architect_enabled?: boolean;
  isolation_mode?: IsolationMode;
  patching_mode?: PatchingMode;
  llm?: Partial<SecLlm>;
  resume?: boolean;
}

export interface StartRunResult {
  ok: boolean;
  workdir: string;
  resumed: boolean;
}

/* ---------- GET /api/ollama/models ---------- */
export interface OllamaModels {
  models: string[];
  sizes: Record<string, number>;
}

/* ---------- SSE /api/events ----------
   Кадр ядра: data: <json>, json = {type: string, ...поля}. Известные типы:
   "run_status", "pull" ({model, status, pct}), фазовые и логовые события.
   Состав полей не фиксирован — читается защитно (typeof-проверки). */
export interface SecEvent {
  type: string;
  ts?: string;
  /** время получения кадра клиентом (если ядро не прислало ts) */
  received?: string;
  [key: string]: unknown;
}
