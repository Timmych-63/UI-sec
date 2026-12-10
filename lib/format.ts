import type { SecEvent } from "./types";

export function hhmmss(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("ru-RU", { hour12: false });
}

export function dateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" }) +
    " " + d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function dur(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

export function elapsedSince(iso: string, now = Date.now()): number {
  return Math.max(0, (now - new Date(iso).getTime()) / 1000);
}

export const STATUS_LABEL: Record<string, string> = {
  idle: "Ожидание",
  running: "Идёт",
  finished: "Завершён",
  stopped: "Остановлен",
  error: "Ошибка",
  unknown: "Неизвестно",
};

export const STATUS_TONE: Record<string, "ok" | "warn" | "err" | "neutral" | "blue"> = {
  idle: "neutral",
  running: "blue",
  finished: "ok",
  stopped: "warn",
  error: "err",
  unknown: "neutral",
};

export const PHASE_LABEL: Record<string, string> = {
  red_recon: "Разведка",
  red_attack: "Атака",
  blue_analyze: "Анализ",
  blue_patch: "Патч",
  blue_verify: "Проверка",
  report: "Отчёт",
};

export const SOURCE_LABEL: Record<string, string> = {
  system: "SYS",
  ollama: "LLM",
  red: "RED",
  blue: "BLUE",
};

export function sourceLabel(source: string): string {
  return SOURCE_LABEL[source] ?? source;
}

/** Размер файла в человекочитаемой форме (Б/КБ/МБ/ГБ). */
export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "—";
  const units = ["Б", "КБ", "МБ", "ГБ", "ТБ"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

/* ---------- события SSE /api/events ---------- */
/** Время события: поле ядра или момент получения кадра клиентом. */
export function eventTime(ev: SecEvent): string {
  return hhmmss(ev.ts ?? ev.received ?? new Date().toISOString());
}

/** Текст события: ядро не фиксирует имя поля — пробуем вероятные ключи. */
export function eventMessage(ev: SecEvent): string {
  for (const key of ["message", "msg", "text", "detail", "line"]) {
    const v = ev[key];
    if (typeof v === "string" && v.trim()) return v;
  }
  if (typeof ev.phase === "string") return ev.phase;
  if (typeof ev.status === "string") return ev.status;
  return "";
}

/** Источник события (для бейджа): source/team/model, иначе system. */
export function eventSource(ev: SecEvent): string {
  for (const key of ["source", "team", "model"]) {
    const v = ev[key];
    if (typeof v === "string" && v.trim()) return v;
  }
  return "system";
}
