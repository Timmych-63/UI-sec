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

export const VERDICT_LABEL: Record<string, { text: string; tone: "ok" | "err" | "warn" | "run" }> = {
  blue_won: { text: "BLUE win", tone: "ok" },
  red_won: { text: "RED win", tone: "err" },
  partial: { text: "Частично", tone: "warn" },
  running: { text: "Идёт", tone: "run" },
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
