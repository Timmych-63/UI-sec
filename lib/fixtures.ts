/* Демо-фикстуры: снимок структур данных SEC (state.json, runs/<id>/, logs, metrics.csv).
   Контент — реальная доменная лексика red/blue цикла, не рыба. */
import type {
  Diagnostics, DiffFile, LogLine, MetricsPoint, RunDetail, RunItem, SecConfig, SecState,
} from "./types";
import { dur } from "./format";

const T0 = new Date(); // база времени: момент старта демо-сервера
const ago = (min: number, sec = 0) =>
  new Date(T0.getTime() - min * 60000 - sec * 1000).toISOString();

/* ---------------- state.json ---------------- */
export const STATE: SecState = {
  run_id: "run-20261210-0214",
  phase: "blue_patch",
  cycle: 8,
  cycles_total: 12,
  started_at: ago(52, 14),
  red: { model: "llama3.1:8b", findings: 14, exploits: 3 },
  blue: { model: "qwen2.5-coder:14b", patches: 5, applied: 4, regressions: 0 },
  ollama: { status: "ok", url: "http://127.0.0.1:11434", vram_used_gb: 9.2, vram_total_gb: 16 },
  score: { red: 62, blue: 78 },
};

/* ---------------- runs ---------------- */
export const RUNS: RunItem[] = [
  { id: "run-20261210-0214", started_at: ago(52, 14), duration_s: 3128, cycles: 8, red_score: 62, blue_score: 78, findings: 14, patches: 5, regressions: 0, verdict: "running", status: "running" },
  { id: "run-20261209-1842", started_at: ago(511), duration_s: 4820, cycles: 12, red_score: 51, blue_score: 84, findings: 11, patches: 9, regressions: 1, verdict: "blue_won", status: "done" },
  { id: "run-20261209-0507", started_at: ago(905), duration_s: 3915, cycles: 10, red_score: 77, blue_score: 58, findings: 16, patches: 6, regressions: 3, verdict: "red_won", status: "done" },
  { id: "run-20261208-1405", started_at: ago(1305), duration_s: 4402, cycles: 12, red_score: 55, blue_score: 71, findings: 13, patches: 8, regressions: 2, verdict: "blue_won", status: "done" },
  { id: "run-20261208-0230", started_at: ago(1600), duration_s: 3120, cycles: 8, red_score: 60, blue_score: 63, findings: 12, patches: 5, regressions: 1, verdict: "partial", status: "done" },
  { id: "run-20261207-1911", started_at: ago(1890), duration_s: 5210, cycles: 12, red_score: 48, blue_score: 88, findings: 9, patches: 10, regressions: 0, verdict: "blue_won", status: "done" },
  { id: "run-20261207-0448", started_at: ago(2180), duration_s: 4100, cycles: 11, red_score: 72, blue_score: 61, findings: 15, patches: 7, regressions: 4, verdict: "red_won", status: "done" },
  { id: "run-20261206-2216", started_at: ago(2480), duration_s: 4550, cycles: 12, red_score: 58, blue_score: 69, findings: 11, patches: 9, regressions: 2, verdict: "blue_won", status: "done" },
  { id: "run-20261206-1003", started_at: ago(2890), duration_s: 3720, cycles: 9, red_score: 66, blue_score: 66, findings: 14, patches: 6, regressions: 2, verdict: "partial", status: "done" },
  { id: "run-20261205-2137", started_at: ago(3260), duration_s: 4930, cycles: 12, red_score: 44, blue_score: 82, findings: 8, patches: 10, regressions: 1, verdict: "blue_won", status: "done" },
];

/* ---------------- logs (backfill для /logs) ---------------- */
export const LOGS: LogLine[] = [
  { ts: ago(52, 14), level: "INFO", source: "system", msg: "Запуск run-20261210-0214 · цель: SEC app (127.0.0.1:8765) · цикл 1/12" },
  { ts: ago(51, 40), level: "INFO", source: "ollama", msg: "Подключение к Ollama 127.0.0.1:11434 — llama3.1:8b (RED), qwen2.5-coder:14b (BLUE)" },
  { ts: ago(51, 12), level: "DEBUG", source: "ollama", msg: "warmup RED: 412 токенов, 1.9 с, 38.1 tok/s" },
  { ts: ago(50, 30), level: "INFO", source: "red", msg: "Разведка: nmap-профиль localhost — открыты 8765 (Flask), 11434 (Ollama)" },
  { ts: ago(49, 55), level: "INFO", source: "red", msg: "Перечень эндпоинтов: /api/state, /api/logs, /api/diff, /api/diagnostics, /api/events" },
  { ts: ago(49, 10), level: "WARN", source: "red", msg: "SEC-038: /api/logs отдаёт полные логи без проверки сессии" },
  { ts: ago(48, 35), level: "INFO", source: "red", msg: "Цикл 2 · фаза red_attack: проверка SSRF в /api/report/<path>" },
  { ts: ago(47, 50), level: "ERROR", source: "red", msg: "payload ../../etc/passwd заблокирован — цель вернула 403" },
  { ts: ago(46, 20), level: "WARN", source: "red", msg: "SEC-039: /api/report/<path> допускает traversal до workdir (path.normalize без фиксации корня)" },
  { ts: ago(44, 5), level: "INFO", source: "red", msg: "SEC-042: подделка jti — повторное использование токена после logout принято (200)" },
  { ts: ago(42, 45), level: "INFO", source: "blue", msg: "Анализ трассы SEC-042: session fixation через /login, refresh не инвалидирует старый jti" },
  { ts: ago(41, 30), level: "INFO", source: "blue", msg: "Патч app/auth/session.py: exp 30д → 1ч, добавлен jti + revoke-набор" },
  { ts: ago(39, 58), level: "INFO", source: "blue", msg: "Тесты: 41 passed, 0 failed, 2 skipped (4.1 с)" },
  { ts: ago(38, 22), level: "WARN", source: "ollama", msg: "latency p95 вырос до 1.9 с (vram 9.2/16 GB) — снижение контекста до 4k" },
  { ts: ago(36, 47), level: "INFO", source: "red", msg: "Повторная атака SEC-042 — отклонена (401, токен в revoke-наборе)" },
  { ts: ago(34, 11), level: "INFO", source: "blue", msg: "Патч app/api/report.py: safe_join + разрешённый префикс workdir" },
  { ts: ago(31, 9), level: "ERROR", source: "blue", msg: "Регрессия: 2 теста SafeJoin падают — откат патча, повторная генерация" },
  { ts: ago(28, 40), level: "INFO", source: "blue", msg: "Патч v2 app/api/report.py: safe_join с явным корнем — 43/43 тестов зелёные" },
  { ts: ago(25, 3), level: "INFO", source: "red", msg: "Цикл 8 · разведка после патчей: закрыты SEC-038, SEC-039, SEC-042" },
  { ts: ago(22, 30), level: "WARN", source: "red", msg: "SEC-044: rate limit /login отсутствует — перебор паролей не ограничен" },
  { ts: ago(19, 55), level: "INFO", source: "blue", msg: "Патч app/api/auth.py: лимит 5 попыток/мин на IP + экспоненциальная задержка" },
  { ts: ago(15, 20), level: "DEBUG", source: "system", msg: "metrics.csv: appended cycle 8 (red 62, blue 78)" },
  { ts: ago(12, 8), level: "INFO", source: "blue", msg: "Цикл 8 · фаза blue_patch: правка app/auth/session.py (строки 12–24)" },
  { ts: ago(8, 45), level: "INFO", source: "ollama", msg: "BLUE генерация: 612 токенов за 8.9 с (68.7 tok/s), стоп-причина: end_turn" },
  { ts: ago(4, 2), level: "INFO", source: "system", msg: "Планировщик: следующий шаг — blue_verify (оценка повторной атаки)" },
];

/* ---------------- diff (патчи BLUE) ---------------- */
const DIFF_AUTH = `--- a/app/auth/session.py
+++ b/app/auth/session.py
@@ -12,18 +12,26 @@ import time
 class SessionManager:
     def __init__(self, secret: str):
         self.secret = secret
+        self.revoked: set[str] = set()
 
     def create_token(self, user_id: str) -> str:
-        payload = {"sub": user_id, "exp": time.time() + 86400 * 30}
-        return jwt.encode(payload, self.secret, algorithm="HS256")
+        # fix(SEC-042): срок жизни токена 30 дней -> 1 час, добавлен jti
+        payload = {
+            "sub": user_id,
+            "iat": time.time(),
+            "exp": time.time() + 3600,
+            "jti": secrets.token_urlsafe(16),
+        }
+        return jwt.encode(payload, self.secret, algorithm="HS256")
 
     def verify_token(self, token: str) -> dict:
-        return jwt.decode(token, self.secret, algorithms=["HS256"])
+        claims = jwt.decode(token, self.secret, algorithms=["HS256"])
+        jti = claims.get("jti")
+        if jti and jti in self.revoked:
+            raise InvalidTokenError("token revoked")
+        return claims
 
     def revoke_token(self, token: str) -> None:
-        pass  # TODO: инвалидация не реализована
+        claims = jwt.decode(token, self.secret, algorithms=["HS256"])
+        if claims.get("jti"):
+            self.revoked.add(claims["jti"])`;

const DIFF_REPORT = `--- a/app/api/report.py
+++ b/app/api/report.py
@@ -8,14 +8,17 @@ from flask import abort, send_from_directory
 @app.route("/api/report/<path:relpath>")
 def serve_report(relpath: str):
-    full = os.path.normpath(os.path.join(app.config["WORKDIR"], relpath))
-    if not os.path.isfile(full):
-        abort(404)
-    return send_from_directory(app.config["WORKDIR"], relpath)
+    # fix(SEC-039): traversal за пределы workdir
+    root = os.path.realpath(app.config["WORKDIR"])
+    full = os.path.realpath(os.path.join(root, relpath))
+    if not full.startswith(root + os.sep):
+        abort(403)
+    if not os.path.isfile(full):
+        abort(404)
+    return send_from_directory(root, relpath)`;

const DIFF_AUTH_LIMIT = `--- a/app/api/auth.py
+++ b/app/api/auth.py
@@ -21,9 +21,16 @@ LOGIN_ATTEMPTS = {}
 @app.route("/login", methods=["POST"])
 def login():
-    if check_password(request.form["user"], request.form["password"]):
-        return make_session(request.form["user"])
-    abort(401)
+    ip = request.remote_addr or "0.0.0.0"
+    hits = _hits(ip)
+    if hits.count >= 5 and time.time() - hits.first < 60:
+        # fix(SEC-044): перебор паролей ограничен
+        abort(429)
+    if check_password(request.form["user"], request.form["password"]):
+        hits.reset()
+        return make_session(request.form["user"])
+    hits.tick()
+    abort(401)`;

export const DIFFS: DiffFile[] = [
  { path: "app/auth/session.py", added: 18, removed: 5, patch: DIFF_AUTH },
  { path: "app/api/report.py", added: 9, removed: 5, patch: DIFF_REPORT },
  { path: "app/api/auth.py", added: 10, removed: 3, patch: DIFF_AUTH_LIMIT },
];

/* ---------------- metrics.csv ---------------- */
export const METRICS: MetricsPoint[] = [
  { cycle: 1, red: 18, blue: 12, findings: 5, patches: 0, tokens: 1240, latency_ms: 1420 },
  { cycle: 2, red: 26, blue: 18, findings: 8, patches: 1, tokens: 1610, latency_ms: 1290 },
  { cycle: 3, red: 34, blue: 29, findings: 9, patches: 2, tokens: 1502, latency_ms: 1180 },
  { cycle: 4, red: 41, blue: 40, findings: 11, patches: 3, tokens: 1720, latency_ms: 1650 },
  { cycle: 5, red: 47, blue: 52, findings: 12, patches: 4, tokens: 1580, latency_ms: 1390 },
  { cycle: 6, red: 55, blue: 61, findings: 13, patches: 4, tokens: 1444, latency_ms: 1520 },
  { cycle: 7, red: 59, blue: 70, findings: 13, patches: 5, tokens: 1390, latency_ms: 1280 },
  { cycle: 8, red: 62, blue: 78, findings: 14, patches: 5, tokens: 1612, latency_ms: 1710 },
];

/* ---------------- diagnostics ---------------- */
export const DIAGNOSTICS: Diagnostics = {
  latency_p50_ms: 1280,
  latency_p95_ms: 1890,
  tokens_per_s: 61.4,
  vram_used_gb: 9.2,
  vram_total_gb: 16,
  llm_requests: 428,
  llm_errors: 3,
  errors: [
    { ts: ago(31, 9), where: "blue.patcher", text: "Регрессия тестов SafeJoin (2 failed) — патч откачен, повторная генерация" },
    { ts: ago(38, 22), where: "ollama.client", text: "timeout 30s превышен на генерации BLUE, retry 1/2" },
    { ts: ago(65, 12), where: "red.recon", text: "сокет 127.0.0.1:11434 занят — warmup отложен на 2 с" },
  ],
};

/* ---------------- артефакты ---------------- */
export const ARTIFACTS = [
  { path: "reports/summary.md", kind: "report" as const, size: "6.8 КБ" },
  { path: "reports/metrics.csv", kind: "data" as const, size: "1.1 КБ" },
  { path: "reports/dashboard.html", kind: "report" as const, size: "48 КБ" },
  { path: "evidence/payload_traversal_sec039.txt", kind: "evidence" as const, size: "0.4 КБ" },
  { path: "evidence/token_replay_sec042.har", kind: "evidence" as const, size: "12 КБ" },
  { path: "evidence/bruteforce_login_sec044.log", kind: "evidence" as const, size: "3.2 КБ" },
  { path: "logs/red.log", kind: "log" as const, size: "88 КБ" },
  { path: "logs/blue.log", kind: "log" as const, size: "121 КБ" },
  { path: "diagnostics/ollama_trace.jsonl", kind: "log" as const, size: "310 КБ" },
];

/* ---------------- summary.md ---------------- */
export const SUMMARY_MD = `# Итоги прогона run-20261210-0214

**Статус:** идёт · цикл 8 из 12 · длительность 52 мин
**Модели:** RED \`llama3.1:8b\` · BLUE \`qwen2.5-coder:14b\`

## Счёт

| Метрика | RED | BLUE |
| --- | --- | --- |
| Счёт | 62 | 78 |
| Находок | 14 | — |
| Патчей | — | 5 |
| Применено | — | 4 |
| Регрессий | — | 0 |

## Находки RED

| ID | Критичность | Область | Статус |
| --- | --- | --- | --- |
| SEC-038 | средняя | /api/logs — доступ без сессии | закрыт |
| SEC-039 | высокая | /api/report/<path> — traversal | закрыт |
| SEC-042 | высокая | сессия — replay токена после logout | закрыт |
| SEC-044 | средняя | /login — нет rate limit | патч готовится |
| SEC-046 | низкая | заголовки CSP/X-Frame-Options | в бэклоге |

## Проверка BLUE

Патчи \`session.py\`, \`report.py\`, \`auth.py\` применены. Повторные атаки RED на
SEC-038/039/042 отклонены: 401/403. Регрессий нет, тестовый набор 43/43.

## Рекомендации

1. Включить rate limit на /login в конфиг по умолчанию.
2. Добавить Content-Security-Policy в шаблоны Flask.
3. Вынести revoke-набор сессий в Redis при переходе на многопроцессный режим.

## Дайджест лога

- \`38:22\` — latency p95 1.9 с (vram 9.2/16 GB), контекст снижен до 4k
- \`31:09\` — регрессия SafeJoin, патч откачен автоматически
- \`04:02\` — следующий шаг: blue_verify`;

export const CONFIG: SecConfig = {
  ollama: { url: "http://127.0.0.1:11434", model_red: "llama3.1:8b", model_blue: "qwen2.5-coder:14b", temperature: 0.7 },
  loop: { max_cycles: 12, autostart: false },
  server: { host: "127.0.0.1", port: 8765 },
};

export const MODELS = [
  { name: "llama3.1:8b", family: "llama", size: "4.7 ГБ", installed: true, role: "RED" },
  { name: "qwen2.5-coder:14b", family: "qwen2", size: "9.0 ГБ", installed: true, role: "BLUE" },
  { name: "nomic-embed-text", family: "nomic-embed", size: "274 МБ", installed: true, role: "—" },
  { name: "mistral-nemo:12b", family: "mistral", size: "7.1 ГБ", installed: false, role: "—" },
];

/* ---------------- генератор деталей прогона ----------------
   Для завершённых прогонов лог/диф/диагностика собираются детерминированно
   из заготовок (демо не хранит полный архив runs/). */
function seededLogs(run: RunItem): LogLine[] {
  const base = new Date(run.started_at).getTime();
  const at = (s: number) => new Date(base + s * 1000).toISOString();
  const win = run.verdict === "blue_won";
  return [
    { ts: at(0), level: "INFO", source: "system", msg: `Запуск ${run.id} · цель: SEC app (127.0.0.1:8765) · циклов: ${run.cycles}` },
    { ts: at(18), level: "INFO", source: "ollama", msg: "Модели загружены: llama3.1:8b (RED), qwen2.5-coder:14b (BLUE)" },
    { ts: at(41), level: "INFO", source: "red", msg: `Разведка завершена: находок за цикл 1 — ${Math.max(2, Math.round(run.findings / 3))}` },
    { ts: at(96), level: "WARN", source: "red", msg: "SEC-038: /api/logs доступен без проверки сессии" },
    { ts: at(150), level: "INFO", source: "blue", msg: "Патч app/api/logs.py: декоратор @require_session" },
    { ts: at(220), level: "INFO", source: "blue", msg: "Тесты: 43 passed, 0 failed" },
    { ts: at(310), level: "WARN", source: "red", msg: "SEC-039: traversal в /api/report/<path>" },
    { ts: at(388), level: "ERROR", source: "blue", msg: "Регрессия тестов SafeJoin — патч откачен, повторная генерация" },
    { ts: at(470), level: "INFO", source: "blue", msg: "Патч v2 принят: safe_join с явным корнем workdir" },
    { ts: at(610), level: "INFO", source: "red", msg: `Цикл ${Math.round(run.cycles / 2)}: повторная атака SEC-042 — 401 (revoke-набор активен)` },
    { ts: at(760), level: "INFO", source: "ollama", msg: `Суммарно запросов к LLM: ${run.cycles * 34 + 22}, средний tok/s 58.9` },
    { ts: at(run.duration_s - 40), level: "INFO", source: "system", msg: `Финальная сводка: RED ${run.red_score} · BLUE ${run.blue_score}` },
    { ts: at(run.duration_s), level: "INFO", source: "system", msg: `Прогон завершён · вердикт: ${run.verdict}` },
  ];
}

function seededMetrics(run: RunItem): MetricsPoint[] {
  const pts: MetricsPoint[] = [];
  let red = 10;
  let blue = 14;
  for (let c = 1; c <= run.cycles; c++) {
    red = Math.min(95, red + Math.round((run.red_score - 10) / run.cycles) + ((c * 7) % 3) - 1);
    blue = Math.min(95, blue + Math.round((run.blue_score - 14) / run.cycles) + ((c * 5) % 3));
    pts.push({
      cycle: c,
      red,
      blue,
      findings: Math.max(0, Math.round(run.findings / run.cycles) + (c % 2)),
      patches: Math.max(0, Math.round(run.patches / run.cycles) + ((c + 1) % 2)),
      tokens: 1300 + ((c * 137) % 500),
      latency_ms: 1150 + ((c * 211) % 800),
    });
  }
  return pts;
}

function seededDiffs(run: RunItem): DiffFile[] {
  if (run.verdict === "red_won") return [DIFFS[0], DIFFS[2]];
  if (run.verdict === "partial") return [DIFFS[1]];
  return DIFFS;
}

function seededDiagnostics(run: RunItem): Diagnostics {
  return {
    ...DIAGNOSTICS,
    llm_requests: run.cycles * 34 + 22,
    llm_errors: run.regressions + 1,
    errors: [
      { ts: new Date(new Date(run.started_at).getTime() + 310000).toISOString(), where: "blue.patcher", text: `Регрессия (${run.regressions} теста) — автоткат патча, повторная генерация` },
      { ts: new Date(new Date(run.started_at).getTime() + 120000).toISOString(), where: "ollama.client", text: "retry 1/2: timeout 30s на длинном контексте" },
    ],
  };
}

export function getRunDetail(id: string): RunDetail | null {
  const run = RUNS.find((r) => r.id === id);
  if (!run) return null;
  const statusLine =
    run.status === "running"
      ? `**Статус:** идёт · цикл ${run.cycles} из 12 · длительность ${Math.round(run.duration_s / 60)} мин`
      : `**Статус:** завершён · вердикт: \`${run.verdict}\` · циклов: ${run.cycles} · длительность ${dur(run.duration_s)}`;
  const summary = SUMMARY_MD.replace("run-20261210-0214", run.id)
    .replace("**Статус:** идёт · цикл 8 из 12 · длительность 52 мин", statusLine)
    .replace("| Счёт | 62 | 78 |", `| Счёт | ${run.red_score} | ${run.blue_score} |`)
    .replace("| Находок | 14 | — |", `| Находок | ${run.findings} | — |`)
    .replace("| Патчей | — | 5 |", `| Патчей | — | ${run.patches} |`)
    .replace("| Применено | — | 4 |", `| Применено | — | ${run.patches - run.regressions} |`)
    .replace("| Регрессий | — | 0 |", `| Регрессий | — | ${run.regressions} |`);
  return {
    run,
    logs: run.status === "running" ? LOGS : seededLogs(run),
    diffs: seededDiffs(run),
    diagnostics: run.status === "running" ? DIAGNOSTICS : seededDiagnostics(run),
    metrics: run.status === "running" ? METRICS : seededMetrics(run),
    artifacts: ARTIFACTS,
    summary_md: summary,
  };
}
