/* /api/config на стороне UI.
   GET собирает плоскую конфигурацию из /api/state ядра (ядро отдаёт config
   вложенным объектом + profiles/can_resume/running); POST передаёт тело как
   есть в POST /api/config ядра. */
import type { NextRequest } from "next/server";
import { coreUnavailable, fetchCore, proxyResponse } from "@/lib/sec-config";
import type { SecConfig } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function str(v: unknown, fallback: string): string {
  return typeof v === "string" && v ? v : fallback;
}
function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}
function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export async function GET(req: NextRequest) {
  const profile = req.nextUrl.searchParams.get("profile");
  let upstream: Response;
  try {
    upstream = await fetchCore(`/api/state${profile ? `?profile=${encodeURIComponent(profile)}` : ""}`);
  } catch {
    return coreUnavailable();
  }
  if (!upstream.ok) {
    return Response.json(
      { error: "Ядро SEC недоступно", hint: `Ядро ответило HTTP ${upstream.status}` },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }
  let raw: Record<string, unknown>;
  try {
    raw = asRecord(await upstream.json());
  } catch {
    return coreUnavailable("Ядро вернуло некорректный JSON для /api/state");
  }
  const cfg = asRecord(raw.config);
  const models = asRecord(cfg.models);
  const llm = asRecord(cfg.llm);
  const profiles = asRecord(raw.profiles) as Record<string, string>;

  const flat: SecConfig = {
    profile: str(cfg.profile, profile ?? Object.keys(profiles)[0] ?? "lab"),
    provider: oneOf(cfg.provider, ["mock", "ollama"] as const, "mock"),
    ollama_url: str(cfg.ollama_url, "http://127.0.0.1:11434"),
    models: {
      red: str(models.red, ""),
      blue: str(models.blue, ""),
      architect: str(models.architect, ""),
    },
    rounds: Math.max(1, Math.trunc(num(cfg.rounds, 3))),
    max_findings_per_round: Math.max(1, Math.trunc(num(cfg.max_findings_per_round, 5))),
    max_patches_per_round: Math.max(1, Math.trunc(num(cfg.max_patches_per_round, 5))),
    allow_llm_poc: bool(cfg.allow_llm_poc, false),
    architect_enabled: bool(cfg.architect_enabled, false),
    isolation_mode: oneOf(cfg.isolation_mode, ["host", "docker", "auto"] as const, "auto"),
    patching_mode: oneOf(cfg.patching_mode, ["auto", "hunks", "whole_file"] as const, "auto"),
    llm: {
      temperature: num(llm.temperature, 0.2),
      max_tokens: Math.max(1, Math.trunc(num(llm.max_tokens, 2048))),
      num_ctx: Math.max(1, Math.trunc(num(llm.num_ctx, 8192))),
      timeout_s: typeof llm.timeout_s === "number" ? llm.timeout_s : undefined,
      retries: typeof llm.retries === "number" ? llm.retries : undefined,
      strict_json: bool(llm.strict_json, true),
    },
    profiles,
    can_resume: raw.can_resume === true,
    running: raw.running === true,
  };
  return Response.json(flat, { headers: { "cache-control": "no-store" } });
}

export async function POST(req: NextRequest) {
  let upstream: Response;
  try {
    upstream = await fetchCore("/api/config", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: await req.text(),
    });
  } catch {
    return coreUnavailable();
  }
  return proxyResponse(upstream);
}
