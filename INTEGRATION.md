# INTEGRATION — подключение UI к реальному ядру SEC

Приложение — Next.js 16 App Router (React 19, TS strict, Tailwind 4, TanStack Query 5,
framer-motion, Recharts), работающее **в паре** с локальным ядром SEC (Flask,
`orchestrator/web.py`). Никаких фикстур: все данные приходят из ядра или с диска
`<SEC_ROOT>/runs`.

## Архитектура

```
Браузер ──► Next.js UI (npm run start -- --hostname 127.0.0.1 --port 3001)
              │  route-handlers/rewrites  (runtime: nodejs)
              ├──────────► Flask-ядро SEC: http://127.0.0.1:8765   (orchestrator/web.py)
              └──────────► диск <SEC_ROOT>/runs/... (только чтение)
```

- **Проксируемые эндпоинты ядра**: `/api/state`, `/api/logs`, `/api/logs/file`,
  `/api/diagnostics`, `/api/run`, `/api/stop`, `/api/ollama/models`, `/api/ollama/pull`.
  Перечислены в `rewrites()` (`next.config.ts`, afterFiles — Query string передаётся как есть).
  Для надёжных ошибок (502 JSON `Ядро SEC недоступно`) те же пути продублированы явными
  route-handlers: rewrite применяется только если handler отсутствует (state/logs/diagnostics
  handlers проксируют ответ ядра, включая его 400/404/409).
- **Свой слой UI**: `/api/config` (GET собирает плоскую конфигурацию из `/api/state`, POST
  передаёт тело ядру), `/api/events` (стриминг-прокси SSE), `/api/runs`, `/api/runs/[id]`,
  `/api/report`, `/api/diff`, `/api/metrics`, `/api/brain` — дисковые/read-only.
- **Безопасность**: идентификатор прогона — `/^[A-Za-z0-9._-]+$/` и резолв внутрь
  `<SEC_ROOT>/runs`; rel-пути без `..` и абсолютных; текстовые файлы ≤ 5 МиБ; роут `/api/brain`
  не принимает путей от клиента — команда валидатора собирается только из переменных окружения.

## Переменные окружения (сервер, Node runtime)

| Переменная      | Назначение                                                        | По умолчанию              |
| --------------- | ----------------------------------------------------------------- | ------------------------- |
| `SEC_API_URL`   | базовый URL ядра SEC (Flask `orchestrator/web.py`)                | `http://127.0.0.1:8765`   |
| `SEC_ROOT`      | путь к checkout Sec (каталоги `runs/` и brain); без него дисковые роуты отвечают 503 | — |
| `SEC_PYTHON`    | интерпретатор Python для валидатора мозга                         | `python`                  |
| `SEC_BRAIN_RUN` | подготовленный каталог brain-прогона (read-only)                  | —                         |
| `SEC_SHOP50_REPO` | контрольный Shop50 для QA-исполнителя `/qa` (не менять)         | —                         |

Пример: `.env.example` в корне.

## Быстрый старт (PowerShell)

```powershell
# 1) ядро SEC
cd C:\SEC
python orchestrator\web.py            # Flask слушает 127.0.0.1:8765

# 2) интерфейс
cd C:\SEC\ui\sec-merged
copy .env.example .env                # задать SEC_ROOT, при необходимости SEC_BRAIN_RUN
npm ci
npm run build
npm run start -- --hostname 127.0.0.1 --port 3001

# 3) открыть http://127.0.0.1:3001  → редирект на /qa (пространство отчётности)
#    панель управления: http://127.0.0.1:3001/overview
```

## Карта страниц

| Путь            | Назначение                                                                 |
| --------------- | -------------------------------------------------------------------------- |
| `/`             | редирект на `/qa` (пространство QA-отчётности, не изменялось)               |
| `/qa`           | QA-проверки Shop50 + импорт BRAIN_RUN.json / SUMMARY.json (QA-инвариант)    |
| `/overview`     | живой статус ядра: управление прогоном, статкарты, степпер фаз, график, SSE |
| `/logs`         | инкрементальный опрос `/api/logs` (after=last_id, 2 с) + SSE, фильтры       |
| `/runs`         | история прогонов с диска `<SEC_ROOT>/runs`                                  |
| `/runs/[id]`    | карточка прогона: state.json, отчёты (превью), раунды + diff патчей         |
| `/reports`      | выбор прогона → файлы `reports/` → превью (html → iframe, текст → pre)      |
| `/brain`        | «Мозг проекта» read-only: проверка `viewer --check`, снимок и компоненты    |
| `/settings`     | конфигурация ядра (POST /api/config), модели Ollama и pull с прогрессом     |

## Инварианты QA (не изменялось)

`app/page.tsx` (редирект на `/qa`), `app/qa/page.tsx`, `components/qa/*`,
`lib/qa-functional.ts`, `lib/qa-report.ts`, `tests/qa-functional.test.mjs`,
`tests/qa-report.test.mjs` — byte-for-byte как в ветке `feature/qa-functional-707c64d`.

## Чек-лист приёмки

- [ ] `npm run build` — зелёный; `npm run test:qa` — 9/9.
- [ ] Подняты оба процесса: Flask `:8765` и `npm run start -- --port 3001`.
- [ ] `GET /api/state` отдаёт состояние ядра; при выключенном ядре — 502 JSON «Ядро SEC недоступно».
- [ ] `GET /api/runs` без `SEC_ROOT` — 503 JSON «SEC_ROOT не задан».
- [ ] На `/overview` запускается и останавливается прогон; логи текут на `/logs`.
- [ ] `/brain` показывает результат `SEC_PYTHON -B -m orchestrator.project_brain.viewer --run $SEC_BRAIN_RUN --check` (cwd = SEC_ROOT).
