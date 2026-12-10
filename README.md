# SEC UI — демо-панель Red/Blue Lab

Демо-интерфейс для [SEC](https://github.com/Timmych-63/Sec) — автономного цикла
RED/BLUE на локальных LLM (Ollama): состояние цикла в реальном времени, история
прогонов, живой лог, диффы патчей BLUE и итоговые отчёты.

Панель собрана по итогам исследования 14 готовых UI-решений (shadcn-admin,
Tabler, Grafana, Homepage и др.): каркас — shadcn-admin, дисциплина поверхностей
и акцентов — Tabler. Как воспроизвести такой же дизайн с нуля — отдельный гайд
**[DESIGN.md](./DESIGN.md)**.

## Быстрый старт

```bash
npm install
npm run dev
# → http://localhost:3000
```

Демо работает целиком на фикстурах (`lib/fixtures.ts`) и встроенном SSE-сценарии —
Ollama и SEC для просмотра не нужны.

## Как устроена интеграция с SEC

Route-handlers в `app/api/*` отдают **те же пути и формы ответов, что реальный
`web.py` SEC**. При переносе панели в каталог `ui/` SEC достаточно убрать
префикс — контракт `/api/*` совпадает 1:1, Python не правится.

| Эндпоинт | Назначение | В демо |
| --- | --- | --- |
| `GET /api/state` | текущее состояние цикла (state.json) | `STATE` |
| `GET /api/runs` | история прогонов | `RUNS` |
| `GET /api/runs/<id>` | детали прогона: лог, диффы, артефакты, сводка | `getRunDetail(id)` |
| `GET /api/logs?limit=&level=` | backfill живого лога | `LOGS` |
| `GET /api/metrics[?id=]` | счёт по циклам (metrics.csv) | `METRICS` |
| `GET /api/diff?id=` | патчи BLUE (unified diff) | `DIFFS` |
| `GET /api/diagnostics` | задержки LLM, vRAM, ошибки | `DIAGNOSTICS` |
| `GET /api/report?id=` | summary.md + метрики | `SUMMARY_MD` |
| `GET /api/config` | config.yaml (ollama, цикл, сервер) | `CONFIG` |
| `GET /api/events` | поток SSE: фазы, логи, метрики | сценарий red/blue |

## Стек

- **Next.js 16** (App Router, Turbopack) + **React 19**, TypeScript strict
- **Tailwind CSS 4** — дизайн-токены через CSS-переменные + `@theme inline`
- **framer-motion** — shared-layout анимации (`layoutId`) для сайдбара и степпера
- time-based CSS (`.sec-enter` / `.sec-pop`) — входные анимации без JS-циклов
- **Recharts** — графики счёта, **react-markdown** — отчёты
- **TanStack Query** + **SSE (EventSource)** — данные и «живость»
- Radix UI (`tabs`, `switch`), lucide-react, clsx + tailwind-merge + CVA

## Структура

```
app/
  api/            # 10 роутов, зеркалящих контракт SEC (вкл. SSE)
  page.tsx        # обзор: статы, степпер фаз, график, живая лента
  logs/           # живой лог: backfill + SSE, фильтры, поиск
  runs/           # история прогонов + страница прогона (4 вкладки)
  reports/        # сводка прогона (summary.md) + метрики
  settings/       # config.yaml SEC + модели Ollama
components/
  shell/          # app-shell, sidebar (layoutId), header (тема, крошки)
  ui/             # примитивы: Button/Card/Badge/Progress/Input (CVA)
  overview/       # stat-cards, phase-stepper, score-chart, live-feed, side-column
  runs/           # runs-table, diff-view (unified diff), run-detail-tabs
lib/
  types.ts        # контракт данных SEC — единственная точка правды
  api.ts          # хуки TanStack Query + useSecEvents (SSE)
  fixtures.ts     # демо-данные с доменным контентом (не рыба)
  format.ts       # даты/длительности/подписи фаз
  utils.ts        # cn()
```

## Подключение к реальному SEC

1. В `lib/api.ts` все запросы идут на относительные `/api/*` — при раздаче панели
   Flask-сервером SEC пути совпадают, менять нечего.
2. Для обратной совместимости с[next dev](#) префикс прокси настраивается в одном
   месте — `get<T>(path)`.
3. Типы в `lib/types.ts` соответствуют ответам `web.py` (state.json, metrics.csv,
   unified diff, SSE-кадры `data: {json}\n\n` + heartbeat).

## Дизайн

Тёмная тема по умолчанию (есть светлая), zinc-нейтрали, два командных акцента
(RED `#dc2626` / BLUE `#2563eb`) и статусные ok/warn/err. Полная инструкция по
воспроизведению — в **[DESIGN.md](./DESIGN.md)**.
