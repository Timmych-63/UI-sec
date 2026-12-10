"use client";

/* Настройки: форма поверх /api/config (в SEC — config.yaml) + модели Ollama +
   карточка интеграции с SEC из исследования. В демо сохранение отключено. */
import { useEffect, useState } from "react";
import { Check, Download, Info } from "lucide-react";
import { Badge, Button, Input, Label, MotionCard, Select } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { useConfig } from "@/lib/api";
import { MODELS } from "@/lib/fixtures";

const MODEL_OPTIONS = [
  "llama3.1:8b",
  "qwen2.5-coder:14b",
  "mistral-nemo:12b",
  "gemma2:9b",
  "deepseek-coder-v2:16b",
];

export default function SettingsPage() {
  const { data: config } = useConfig();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState(config);

  useEffect(() => {
    if (config && !form) setForm(config);
  }, [config, form]);

  if (!form) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-xs text-muted-foreground">
        загрузка /api/config…
      </div>
    );
  }

  function save() {
    // В демо изменения не уходят в SEC: при интеграции здесь будет POST /api/config
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Настройки</h1>
        <p className="text-xs text-muted-foreground">
          config.yaml SEC · ollama, цикл, сервер · GET /api/config
        </p>
      </div>

      <div className="grid gap-3 xl:grid-cols-3">
        <MotionCard className="p-4 xl:col-span-2">
          <div className="mb-3 text-sm font-semibold tracking-tight">Цикл и модели</div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="url">Ollama URL</Label>
              <Input
                id="url"
                className="font-mono text-xs"
                value={form.ollama.url}
                onChange={(e) => setForm({ ...form, ollama: { ...form.ollama, url: e.target.value } })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="temp">Температура (общая)</Label>
              <Input
                id="temp"
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={form.ollama.temperature}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ollama: { ...form.ollama, temperature: Number(e.target.value) },
                  })
                }
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mred">Модель RED (атака)</Label>
              <Select
                id="mred"
                className="font-mono text-xs"
                value={form.ollama.model_red}
                onChange={(e) =>
                  setForm({ ...form, ollama: { ...form.ollama, model_red: e.target.value } })
                }
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mblue">Модель BLUE (защита)</Label>
              <Select
                id="mblue"
                className="font-mono text-xs"
                value={form.ollama.model_blue}
                onChange={(e) =>
                  setForm({ ...form, ollama: { ...form.ollama, model_blue: e.target.value } })
                }
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cycles">Максимум циклов</Label>
              <Input
                id="cycles"
                type="number"
                min="1"
                max="50"
                value={form.loop.max_cycles}
                onChange={(e) =>
                  setForm({ ...form, loop: { ...form.loop, max_cycles: Number(e.target.value) } })
                }
              />
            </div>
            <div className="flex items-end gap-2 pb-1">
              <Switch
                id="autostart"
                checked={form.loop.autostart}
                onCheckedChange={(v) => setForm({ ...form, loop: { ...form.loop, autostart: v } })}
              />
              <Label htmlFor="autostart" className="text-foreground">
                Автостарт прогона при запуске сервера
              </Label>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Button size="sm" onClick={save}>
              Сохранить
            </Button>
            <Button size="sm" variant="outline" onClick={() => setForm(config)}>
              Сбросить
            </Button>
            {saved && (
              <span className="sec-enter flex items-center gap-1 text-xs text-ok">
                <Check className="size-3.5" /> применено (демо: только локально)
              </span>
            )}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
            Сервер (127.0.0.1:8765) редактируется только в config.yaml — порт занят Flask SEC и
            менять его из UI опасно.
          </p>
        </MotionCard>

        <MotionCard delay={0.08} className="p-4">
          <div className="mb-3 text-sm font-semibold tracking-tight">Модели Ollama</div>
          <div className="flex flex-col gap-2">
            {MODELS.map((m) => (
              <div
                key={m.name}
                className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono text-xs">{m.name}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {m.family} · {m.size}
                  </div>
                </div>
                {m.role !== "—" && <Badge tone={m.role === "RED" ? "red" : "blue"}>{m.role}</Badge>}
                {m.installed ? (
                  <Badge tone="ok">есть</Badge>
                ) : (
                  <Button variant="ghost" size="icon" disabled title="Демо: pull недоступен">
                    <Download className="size-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </MotionCard>
      </div>

      <MotionCard delay={0.15} className="p-4">
        <div className="mb-2 flex items-center gap-2">
          <Info className="size-4 text-muted-foreground" />
          <span className="text-sm font-semibold tracking-tight">
            Как этот интерфейс подключается к SEC (из исследования)
          </span>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          UI общается с SEC только через HTTP-контракт web.py: /api/state, /api/logs,
          /api/diff, /api/diagnostics, /api/report, /api/events (SSE). Flask раздаёт каталог
          ui/ как есть — сборка интерфейса подкладывается в ui/ без правок Python.
        </p>
        <pre className="mt-2 overflow-x-auto rounded-md border border-border bg-card-muted p-3 font-mono text-[11px] leading-5 text-foreground/85">
{`# шаги (роадмап 0–5 из отчёта):
# 1) зафиксировать контракт /api/*        2) прототип на фикстурах (этот демо)
# 3) живые данные: TanStack Query + SSE   4) сборка -> ui/ (статика, без Docker)
# 5) конвертер reports/ -> Allure         6) расширение API: /api/runs (история)

SEC/web.py  ->  отдаёт ui/ как статику  ->  этот интерфейс читает /api/*`}
        </pre>
        <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
          Замечание: этот демо-стенд собран на Next.js для превью в песочнице; производственная
          сборка под SEC — Vite (base: /ui/) по шагам 0–4, либо экспорт Next как статики.
        </p>
      </MotionCard>
    </div>
  );
}
