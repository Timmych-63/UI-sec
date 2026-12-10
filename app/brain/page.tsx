"use client";

/* Мозг проекта — read-only просмотр снимка документации Shop50.
   Проверка выполняется тем же автономным валидатором ядра
   (orchestrator.project_brain.viewer --check), но через UI-роут /api/brain;
   браузер не передаёт ни одного пути — только переменные окружения сервера. */
import { RefreshCw, ShieldCheck } from "lucide-react";
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MotionCard,
} from "@/components/ui/primitives";
import { Banner } from "@/components/ui/banner";
import { useBrain } from "@/lib/api";

const COMMAND_CHECK = "python -B -m orchestrator.project_brain.viewer --run $env:SEC_BRAIN_RUN --check";
const COMMAND_VIEWER = "python -B -m orchestrator.project_brain.viewer --run $run --port 8765";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <MotionCard className="p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="tabular mt-1.5 text-2xl font-semibold tracking-tight">{value}</div>
    </MotionCard>
  );
}

function Row({ name, value }: { name: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2.5 last:border-0">
      <span className="text-sm text-muted-foreground">{name}</span>
      <span className="tabular text-sm font-medium">{value}</span>
    </div>
  );
}

export default function BrainPage() {
  const { data, isLoading, isFetching, isError, error, refetch } = useBrain();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Мозг проекта — read-only</h1>
          <p className="text-xs text-muted-foreground">
            Локальный снимок документации Shop50 · проверка автономным валидатором ядра
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {data?.verified && (
            <Badge tone="ok" className="gap-1.5">
              <ShieldCheck className="size-3.5" /> Целостность подтверждена
            </Badge>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            title="Повторно запустить orchestrator.project_brain.viewer --check"
          >
            <RefreshCw className={isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
            Проверить снова
          </Button>
        </div>
      </div>

      {isError && (
        <Banner tone="err" title="Роут /api/brain недоступен">
          {error instanceof Error ? error.message : "запрос не выполнен"}
        </Banner>
      )}

      {isLoading && (
        <Card className="p-10 text-center text-xs text-muted-foreground">
          Выполняется проверка целостности (до 30 с)…
        </Card>
      )}

      {!isLoading && data && !data.configured && (
        <Card>
          <CardHeader>
            <CardTitle>Проверка мозга не настроена</CardTitle>
            <CardDescription>
              UI-роут /api/brain вызывает тот же валидатор, что и ядро, — пути задаются только
              переменными окружения сервера.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Banner tone="info">{data.hint ?? "Задайте переменные окружения и перезапустите UI"}</Banner>
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <tbody>
                  {[
                    ["SEC_ROOT", "путь к checkout Sec (cwd валидатора)"],
                    ["SEC_BRAIN_RUN", "подготовленный каталог brain-прогона"],
                    ["SEC_PYTHON", "интерпретатор Python (по умолчанию python)"],
                  ].map(([k, v]) => (
                    <tr key={k} className="border-b border-border/60 last:border-0">
                      <td className="px-3 py-2 font-mono text-xs">{k}</td>
                      <td className="px-3 py-2 text-xs text-muted-foreground">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-muted-foreground">
                Команда проверки, которую выполняет UI:
              </div>
              <pre className="overflow-x-auto rounded-md border border-border bg-card-muted p-3 font-mono text-[11px] leading-5 text-foreground/85">
                {COMMAND_CHECK}
              </pre>
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-muted-foreground">
                Автономный просмотрщик (из документации ядра):
              </div>
              <pre className="overflow-x-auto rounded-md border border-border bg-card-muted p-3 font-mono text-[11px] leading-5 text-foreground/85">
                {COMMAND_VIEWER}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}

      {!isLoading && data?.configured && !data.verified && (
        <Banner tone="warn" title="Целостность не подтверждена">
          {data.error ?? "валидатор завершился с ошибкой"}
        </Banner>
      )}

      {!isLoading && data?.verified && data.view && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Файлов в снимке" value={data.view.files} />
            <Stat label="Индексировано" value={data.view.indexed} />
            <Stat label="Исключено" value={data.view.excluded} />
            <Stat label="Компонентов" value={data.view.component_count} />
          </div>

          <div className="grid items-start gap-3 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Контрольный снимок</CardTitle>
                <CardDescription>факты валидатора orchestrator.project_brain.viewer</CardDescription>
              </CardHeader>
              <CardContent>
                <Row name="Commit" value={<span className="break-all font-mono text-xs">{data.view.commit}</span>} />
                <Row
                  name="Snapshot (SHA-256)"
                  value={<span className="break-all font-mono text-xs">{data.view.snapshot}</span>}
                />
                <Row name="Частичное покрытие" value={data.view.partial ? "Да" : "Нет"} />
                <Row name="Ошибки разбора" value={String(data.view.parse_errors)} />
                <Row
                  name="Runtime-проверка"
                  value={data.view.runtime_verified ? "выполнена" : "не выполнялась (статический снимок)"}
                />
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Компоненты</CardTitle>
                <CardDescription>группы файлов снимка (id / kind / файлов)</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[420px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-card-muted text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                        <th className="px-4 py-2 font-medium">id</th>
                        <th className="px-4 py-2 font-medium">kind</th>
                        <th className="px-4 py-2 text-right font-medium">файлов</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.view.components.map((c) => (
                        <tr key={c.id} className="border-b border-border/60 last:border-0 hover:bg-card-muted/40">
                          <td className="px-4 py-2 font-mono text-xs">{c.id}</td>
                          <td className="px-4 py-2 text-xs text-muted-foreground">{c.kind}</td>
                          <td className="tabular px-4 py-2 text-right text-xs">{c.file_count}</td>
                        </tr>
                      ))}
                      {data.view.components.length === 0 && (
                        <tr>
                          <td colSpan={3} className="px-4 py-6 text-center text-xs text-muted-foreground">
                            валидатор не вернул компонентов
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          <p className="text-xs text-muted-foreground">
            Статическая документация: поведение и безопасность не оцениваются. Проверка выполняется
            командой <span className="font-mono">viewer --check</span> с cwd = SEC_ROOT; запись на
            диск исключена.
          </p>
        </div>
      )}
    </div>
  );
}
