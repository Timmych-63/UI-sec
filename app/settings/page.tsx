"use client";

/* Настройки: реальная конфигурация ядра SEC. GET /api/config (плоская форма из
   /api/state) → форма; сохранение — POST /api/config (прокси к ядру).
   Клиентская валидация зеркалит лимиты ядра: rounds 1..20, счётчики 1..10.
   Отдельная панель Ollama: список моделей с размерами, загрузка (pull) и
   прогресс из SSE-событий типа "pull". */
import { useState } from "react";
import { Check, Download, RefreshCw } from "lucide-react";
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select,
} from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { Switch } from "@/components/ui/switch";
import { useConfig, useOllamaModels, usePullModel, useSaveConfig, useSecEvents } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import type { SecConfig } from "@/lib/types";

/** Валидация зеркалит лимиты ядра; возвращает список текстов ошибок. */
function validate(f: SecConfig): string[] {
  const errs: string[] = [];
  if (f.provider === "ollama" && !/^https?:\/\//i.test(f.ollama_url.trim())) {
    errs.push("Ollama URL должен начинаться с http:// или https://");
  }
  if (!f.models.red.trim() || !f.models.blue.trim()) {
    errs.push("Имена моделей RED и BLUE не могут быть пустыми");
  }
  if (f.architect_enabled && !f.models.architect.trim()) {
    errs.push("Архитектор включён, но имя модели не задано");
  }
  if (!Number.isInteger(f.rounds) || f.rounds < 1 || f.rounds > 20) {
    errs.push("Кругов (rounds): целое число от 1 до 20");
  }
  if (!Number.isInteger(f.max_findings_per_round) || f.max_findings_per_round < 1 || f.max_findings_per_round > 10) {
    errs.push("Находок за круг (max_findings_per_round): целое от 1 до 10");
  }
  if (!Number.isInteger(f.max_patches_per_round) || f.max_patches_per_round < 1 || f.max_patches_per_round > 10) {
    errs.push("Патчей за круг (max_patches_per_round): целое от 1 до 10");
  }
  if (!Number.isFinite(f.llm.temperature) || f.llm.temperature < 0 || f.llm.temperature > 2) {
    errs.push("Температура: от 0 до 2");
  }
  if (!Number.isInteger(f.llm.max_tokens) || f.llm.max_tokens < 1) {
    errs.push("max_tokens: положительное целое число");
  }
  if (!Number.isInteger(f.llm.num_ctx) || f.llm.num_ctx < 1) {
    errs.push("num_ctx: положительное целое число");
  }
  return errs;
}

export default function SettingsPage() {
  const { data: config, isError, error } = useConfig();
  const [form, setForm] = useState<SecConfig | null>(null);
  const [saved, setSaved] = useState(false);
  const save = useSaveConfig();

  const [pullModelName, setPullModelName] = useState("");
  const pull = usePullModel();
  const { events } = useSecEvents(60);

  // форма инициализируется из конфигурации ядра один раз (подстройка на рендере)
  if (config && !form) setForm(config);

  // прогресс последней загрузки модели — кадры SSE типа "pull"
  const lastPull = [...events].reverse().find((e) => e.type === "pull");
  const pullPct = lastPull && typeof lastPull.pct === "number" ? lastPull.pct : null;
  const ollamaUrl = form?.ollama_url.trim() || config?.ollama_url.trim() || undefined;
  const modelsQuery = useOllamaModels(ollamaUrl);

  if (isError) {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Настройки</h1>
          <p className="text-xs text-muted-foreground">
            Конфигурация ядра SEC · GET/POST /api/config (прокси к ядру)
          </p>
        </div>
        <Banner tone="err" title="Не удалось загрузить конфигурацию">
          {error instanceof Error ? error.message : "ядро SEC недоступно"}
        </Banner>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
        загрузка /api/config…
      </div>
    );
  }

  const errors = form ? validate(form) : ["конфигурация ещё не загружена"];
  const canSave = errors.length === 0 && !save.isPending && form !== null;

  function patch(p: Partial<SecConfig>) {
    setForm((prev) => (prev ? { ...prev, ...p } : prev));
  }

  function saveConfig() {
    if (!form) return;
    save.mutate(
      {
        provider: form.provider,
        ollama_url: form.ollama_url.trim(),
        models: form.models,
        rounds: form.rounds,
        max_findings_per_round: form.max_findings_per_round,
        max_patches_per_round: form.max_patches_per_round,
        allow_llm_poc: form.allow_llm_poc,
        architect_enabled: form.architect_enabled,
        isolation_mode: form.isolation_mode,
        patching_mode: form.patching_mode,
        llm: {
          temperature: form.llm.temperature,
          max_tokens: form.llm.max_tokens,
          num_ctx: form.llm.num_ctx,
          strict_json: form.llm.strict_json,
        },
      },
      {
        onSuccess: () => {
          setSaved(true);
          setTimeout(() => setSaved(false), 2500);
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Настройки</h1>
        <p className="text-xs text-muted-foreground">
          Конфигурация ядра SEC · POST /api/config сохраняет изменения в ядре
        </p>
      </div>

      {save.isError && (
        <Banner tone="err" title="Сохранение не выполнено">
          {save.error.message}
        </Banner>
      )}

      <div className="grid items-start gap-3 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Прогон и модели</CardTitle>
            <CardDescription>профиль и лимиты задаёт ядро при запуске (POST /api/run)</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="provider">Провайдер LLM</Label>
              <Select
                id="provider"
                className="text-xs"
                value={form.provider}
                onChange={(e) => patch({ provider: e.target.value === "ollama" ? "ollama" : "mock" })}
              >
                <option value="mock">mock — без LLM</option>
                <option value="ollama">ollama — локальные модели</option>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ollama-url">Ollama URL</Label>
              <Input
                id="ollama-url"
                className="font-mono text-xs"
                value={form.ollama_url}
                onChange={(e) => patch({ ollama_url: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="model-red">Модель RED (атака)</Label>
              <Input
                id="model-red"
                className="font-mono text-xs"
                value={form.models.red}
                onChange={(e) => patch({ models: { ...form.models, red: e.target.value } })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="model-blue">Модель BLUE (защита)</Label>
              <Input
                id="model-blue"
                className="font-mono text-xs"
                value={form.models.blue}
                onChange={(e) => patch({ models: { ...form.models, blue: e.target.value } })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="model-arch">Модель архитектора</Label>
              <Input
                id="model-arch"
                className="font-mono text-xs"
                value={form.models.architect}
                onChange={(e) => patch({ models: { ...form.models, architect: e.target.value } })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rounds">Кругов (1–20)</Label>
              <Input
                id="rounds"
                type="number"
                min={1}
                max={20}
                value={form.rounds}
                onChange={(e) => patch({ rounds: Number(e.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="max-findings">Находок за круг (1–10)</Label>
              <Input
                id="max-findings"
                type="number"
                min={1}
                max={10}
                value={form.max_findings_per_round}
                onChange={(e) => patch({ max_findings_per_round: Number(e.target.value) })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="max-patches">Патчей за круг (1–10)</Label>
              <Input
                id="max-patches"
                type="number"
                min={1}
                max={10}
                value={form.max_patches_per_round}
                onChange={(e) => patch({ max_patches_per_round: Number(e.target.value) })}
              />
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Switch
                id="allow-poc"
                checked={form.allow_llm_poc}
                onCheckedChange={(v) => patch({ allow_llm_poc: v })}
              />
              <Label htmlFor="allow-poc" className="text-foreground">
                Разрешить LLM создавать PoC-эксплойты
              </Label>
            </div>
            <div className="flex items-center gap-2 pb-1">
              <Switch
                id="architect"
                checked={form.architect_enabled}
                onCheckedChange={(v) => patch({ architect_enabled: v })}
              />
              <Label htmlFor="architect" className="text-foreground">
                Включить архитектора (ревизия плана)
              </Label>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="isolation">Изоляция цели</Label>
              <Select
                id="isolation"
                className="text-xs"
                value={form.isolation_mode}
                onChange={(e) =>
                  patch({ isolation_mode: e.target.value as SecConfig["isolation_mode"] })
                }
              >
                <option value="host">host — на хосте</option>
                <option value="docker">docker — контейнер</option>
                <option value="auto">auto — по ситуации</option>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="patching">Режим патчинга</Label>
              <Select
                id="patching"
                className="text-xs"
                value={form.patching_mode}
                onChange={(e) =>
                  patch({ patching_mode: e.target.value as SecConfig["patching_mode"] })
                }
              >
                <option value="auto">auto — решает модель</option>
                <option value="hunks">hunks — точечные правки</option>
                <option value="whole_file">whole_file — файл целиком</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3">
          <Card>
            <CardHeader>
              <CardTitle>Параметры LLM</CardTitle>
              <CardDescription>общие для запросов к моделям</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="temperature">Температура (0–2)</Label>
                <Input
                  id="temperature"
                  type="number"
                  step="0.1"
                  min={0}
                  max={2}
                  value={form.llm.temperature}
                  onChange={(e) => patch({ llm: { ...form.llm, temperature: Number(e.target.value) } })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="max-tokens">max_tokens</Label>
                <Input
                  id="max-tokens"
                  type="number"
                  min={1}
                  value={form.llm.max_tokens}
                  onChange={(e) => patch({ llm: { ...form.llm, max_tokens: Number(e.target.value) } })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="num-ctx">num_ctx (окно контекста)</Label>
                <Input
                  id="num-ctx"
                  type="number"
                  min={1}
                  value={form.llm.num_ctx}
                  onChange={(e) => patch({ llm: { ...form.llm, num_ctx: Number(e.target.value) } })}
                />
              </div>
              <div className="flex items-center gap-2 pb-1 md:col-span-3">
                <Switch
                  id="strict-json"
                  checked={Boolean(form.llm.strict_json)}
                  onCheckedChange={(v) => patch({ llm: { ...form.llm, strict_json: v } })}
                />
                <Label htmlFor="strict-json" className="text-foreground">
                  Строгий JSON-режим ответов модели
                </Label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Модели Ollama</CardTitle>
              <CardDescription>
                GET /api/ollama/models · загрузка — POST /api/ollama/pull, прогресс приходит по SSE
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {modelsQuery.isPending && (
                <p className="text-xs text-muted-foreground">запрос списка моделей…</p>
              )}
              {modelsQuery.isError && (
                <Banner tone="warn">Список моделей недоступен: {modelsQuery.error.message}</Banner>
              )}
              <div className="flex flex-col gap-2">
                {(modelsQuery.data?.models ?? []).map((m) => (
                  <div
                    key={m}
                    className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-mono text-xs">{m}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {modelsQuery.data && modelsQuery.data.sizes[m]
                          ? formatBytes(modelsQuery.data.sizes[m])
                          : "размер неизвестен"}
                      </div>
                    </div>
                    <Badge tone="ok">есть</Badge>
                  </div>
                ))}
                {modelsQuery.data && modelsQuery.data.models.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    на сервере Ollama не найдено ни одной модели
                  </p>
                )}
              </div>
              <div className="flex items-end gap-2">
                <div className="flex flex-1 flex-col gap-1.5">
                  <Label htmlFor="pull-model">Загрузить модель по имени</Label>
                  <Input
                    id="pull-model"
                    className="font-mono text-xs"
                    placeholder="llama3.1:8b"
                    value={pullModelName}
                    onChange={(e) => setPullModelName(e.target.value)}
                  />
                </div>
                <Button
                  variant="outline"
                  disabled={!pullModelName.trim() || pull.isPending}
                  onClick={() => pull.mutate({ model: pullModelName.trim(), url: ollamaUrl })}
                >
                  <Download className="size-3.5" />
                  {pull.isPending ? "Загрузка…" : "Загрузить"}
                </Button>
              </div>
              {pull.isError && <Banner tone="err">Загрузка не начата: {pull.error.message}</Banner>}
              {pull.isSuccess && (
                <p className="flex items-center gap-1 text-xs text-ok">
                  <Check className="size-3.5" /> ядро приняло запрос загрузки — прогресс ниже
                </p>
              )}
              {lastPull && (
                <div className="rounded-md border border-border bg-background p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono">
                      {typeof lastPull.model === "string" ? lastPull.model : "модель"} ·{" "}
                      {typeof lastPull.status === "string" ? lastPull.status : "загрузка"}
                    </span>
                    <span className="tabular text-muted-foreground">
                      {pullPct !== null ? `${Math.round(pullPct)}%` : "…"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-card-muted">
                    <div
                      style={{ transform: `scaleX(${(pullPct ?? 0) / 100})` }}
                      className="h-full w-full origin-left rounded-full bg-blueteam transition-transform duration-500 ease-out"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-4">
          {errors.length > 0 ? (
            <Banner tone="warn" className="flex-1" title="Проверьте форму">
              <ul className="list-disc pl-4">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Banner>
          ) : (
            <span className="flex-1 text-xs text-muted-foreground">
              Все поля прошли клиентскую проверку — лимиты совпадают с ядром.
            </span>
          )}
          <Button onClick={saveConfig} disabled={!canSave}>
            Сохранить
          </Button>
          <Button variant="outline" onClick={() => setForm(config ?? null)} disabled={save.isPending}>
            <RefreshCw className="size-3.5" /> Сбросить
          </Button>
          {saved && save.isSuccess && (
            <span className="sec-enter flex items-center gap-1 text-xs text-ok">
              <Check className="size-3.5" /> сохранено в ядре SEC
            </span>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
