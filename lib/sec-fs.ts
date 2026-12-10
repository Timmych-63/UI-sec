/* Чтение артефактов прогонов из <SEC_ROOT>/runs — только чтение.
   Все пути, пришедшие от клиента, проходят санитизацию: идентификатор прогона
   обязан совпадать с /^[A-Za-z0-9._-]+$/ и резолвиться внутрь <SEC_ROOT>/runs,
   rel-пути не могут содержать ".." или быть абсолютными. Файлы выдаются
   текстом и только регулярные, не более MAX_FILE_BYTES. */
import type { Dirent } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { secRoot } from "./sec-config";

export const RUN_ID_RE = /^[A-Za-z0-9._-]+$/;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

/** Корень каталога прогонов для заданного SEC_ROOT. */
export function runsRoot(root: string): string {
  return resolve(root, "runs");
}

/** Каталог прогона по идентификатору; null — идентификатор небезопасен. */
export function sanitizeRunId(id: string, root: string): string | null {
  if (!RUN_ID_RE.test(id) || id.includes("..") || id.startsWith(".")) return null;
  const base = runsRoot(root);
  const abs = resolve(base, id);
  if (!abs.startsWith(base + sep)) return null;
  return abs;
}

/** Присоединение rel-пути к базовому каталогу с защитой от traversal. */
export function safeJoin(base: string, rel: string): string | null {
  if (!rel || rel.startsWith("/") || rel.includes("\\") || rel.includes("\0")) return null;
  if (rel.split("/").some((part) => part === "..")) return null;
  const abs = resolve(base, rel);
  if (abs !== base && !abs.startsWith(base + sep)) return null;
  return abs;
}

/** Существует ли каталог. */
export async function existsDir(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** Существует ли регулярный файл. */
export async function existsFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/** state.json прогона (объект); null — файл отсутствует или повреждён. */
export async function readState(runDir: string): Promise<Record<string, unknown> | null> {
  try {
    const text = await readFile(join(runDir, "state.json"), "utf8");
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export interface DirEntry {
  name: string;
  isFile: boolean;
  isDir: boolean;
  size: number;
}

/** Содержимое каталога (без скрытых файлов), отсортированное по имени. */
export async function listDirSafe(dir: string): Promise<DirEntry[]> {
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: DirEntry[] = [];
  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const isFile = e.isFile();
    const isDir = e.isDirectory();
    let size = 0;
    if (isFile) {
      try {
        size = (await stat(join(dir, e.name))).size;
      } catch {
        size = 0;
      }
    }
    out.push({ name: e.name, isFile, isDir, size });
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

/** rel-пути всех регулярных файлов в каталоге (рекурсивно). */
export async function listFilesRecursive(dir: string): Promise<string[]> {
  const out: string[] = [];
  const walk = async (cur: string, prefix: string): Promise<void> => {
    for (const e of await listDirSafe(cur)) {
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDir) await walk(join(cur, e.name), rel);
      else if (e.isFile) out.push(rel);
    }
  };
  await walk(dir, "");
  return out;
}

/** Текст файла: только регулярные файлы и не более maxBytes; иначе null. */
export async function readTextFileSafe(
  absPath: string,
  maxBytes: number = MAX_FILE_BYTES,
): Promise<string | null> {
  try {
    const st = await stat(absPath);
    if (!st.isFile() || st.size > maxBytes) return null;
    return await readFile(absPath, "utf8");
  } catch {
    return null;
  }
}

export interface RunDiskInfo {
  id: string;
  profile: string;
  status: string;
  phase: string | null;
  rounds_done: number;
  rounds_requested: number | null;
  updated_at: string;
}

function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}
function asNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/** Числовое поле из state.json по нескольким вероятным ключам (массив → длина). */
export function countFromState(state: Record<string, unknown> | null, keys: string[]): number | null {
  if (!state) return null;
  for (const key of keys) {
    const v = state[key];
    const n = asNumber(v);
    if (n !== null) return n;
    if (Array.isArray(v)) return v.length;
  }
  return null;
}

function profileOf(id: string): string {
  return id.includes("-") ? id.slice(0, id.indexOf("-")) : id;
}

/** Сводка прогона из state.json — состав полей ядра может меняться, читаем защитно. */
export function deriveRunInfo(id: string, state: Record<string, unknown> | null, mtime: Date): RunDiskInfo {
  const meta =
    state?.run_meta && typeof state.run_meta === "object" && !Array.isArray(state.run_meta)
      ? (state.run_meta as Record<string, unknown>)
      : null;
  const status = asString(state?.status) ?? (state?.running === true ? "running" : "unknown");
  const roundsRequested =
    asNumber(meta?.rounds_requested) ?? asNumber(state?.rounds_requested) ?? asNumber(state?.rounds);
  const roundsDone = asNumber(state?.round) ?? asNumber(state?.rounds_done) ?? 0;
  return {
    id,
    profile: profileOf(id),
    status,
    phase: asString(state?.phase),
    rounds_done: Math.max(0, Math.floor(roundsDone)),
    rounds_requested: roundsRequested === null ? null : Math.max(0, Math.floor(roundsRequested)),
    updated_at: mtime.toISOString(),
  };
}

/** Список прогонов: каталоги <root>/runs с state.json, новые — первыми. */
export async function listRuns(root: string): Promise<RunDiskInfo[]> {
  const base = runsRoot(root);
  let entries: Dirent[];
  try {
    entries = await readdir(base, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: RunDiskInfo[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const dir = join(base, e.name);
    const state = await readState(dir);
    if (!state) continue; // только каталоги с state.json
    let mtime: Date;
    try {
      mtime = (await stat(dir)).mtime;
    } catch {
      mtime = new Date(0);
    }
    out.push(deriveRunInfo(e.name, state, mtime));
  }
  out.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return out;
}

/** Раунды, для которых на диске есть backup/round_N или patches/round_N. */
export async function roundsAvailable(runDir: string): Promise<number[]> {
  const nums = new Set<number>();
  const re = /^round_(\d+)$/;
  for (const parent of ["backup", "patches"]) {
    for (const e of await listDirSafe(join(runDir, parent))) {
      if (!e.isDir) continue;
      const m = re.exec(e.name);
      if (m) nums.add(Number(m[1]));
    }
  }
  return [...nums].sort((a, b) => a - b);
}

/** Ошибка SEC_ROOT ещё не проверена в клиентском коде — helper для роутов. */
export function currentRunsRoot(): string | null {
  const root = secRoot();
  return root ? runsRoot(root) : null;
}
