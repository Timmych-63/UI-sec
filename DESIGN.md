# DESIGN.md — как повторить такой же дизайн

Это пошаговый гайд по воспроизведению дизайна SEC UI: тёмная операторская панель
для наблюдения за автоматическим циклом RED/BLUE. Всё описанное — не вкусовщина,
а правила, которые реально зашиты в код этого репозитория: укажу файл и классы
для каждого решения.

**Стек:** Next.js 16 (App Router, Turbopack) · React 19 · TypeScript strict ·
Tailwind CSS 4 · framer-motion · Recharts · TanStack Query · Radix UI ·
lucide-react · clsx + tailwind-merge + CVA.

---

## 0. Принципы (прочитай до первого класса)

1. **Плоские поверхности, 1px бордеры.** Ни теней, ни градиентов на карточках:
   глубина делается тремя уровнями фона — `background` → `card` → `card-muted` —
   и линией `border`. Это «Tabler-дисциплина»: информационная плотность без
   визуального шума.
2. **Один смысловой акцент на роль.** RED — атака, BLUE — защита, ok/warn/err —
   статус. Цвета больше нигде не используются «для красоты».
3. **Тёмная тема по умолчанию**, светлая — равноправная (те же роли, отдельные
   значения). Переключение — класс `.dark` на `<html>`, без системных медиа-запросов.
4. **Анимации только через transform/opacity.** Никаких width/height/top/left:
   композитор GPU, без layout-рефлоу, готово к 120 Гц. Вход — time-based CSS,
   перемещения — framer-motion `layoutId`.
5. **Числа — tabular-nums, данные — mono.** Все метрики, счётчики и таймеры в
   классе `.tabular`, пути/ID/логи — Geist Mono. Без этого колонки «пляшут».
6. **Контент без рыбы.** Реальные пути, ID находок, версии моделей, задержки в
   миллисекундах. Пустые состояния объясняют, почему пусто. Подробно — раздел 9.
7. **Модальные окна и лишние подтверждения не нужны** — оператор видит всё на
   одном экране; действия, недоступные в демо, отключены с пояснением в `title`.

---

## 1. Каркас проекта

```bash
npx create-next-app@latest sec-ui --ts --app --tailwind --eslint
npm i framer-motion recharts @tanstack/react-query class-variance-authority \
      clsx tailwind-merge lucide-react react-markdown remark-gfm \
      @radix-ui/react-tabs @radix-ui/react-switch
```

`lib/utils.ts` — помощник слияния классов (стандарт shadcn/ui):

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

В `next.config.ts` подключается загрузчик `@tailwindcss/turbopack` для `*.css`
(Tailwind 4 не требует `tailwind.config.ts` — все токены живут в CSS).

---

## 2. Дизайн-токены (`app/globals.css`)

Основа всего. Светлая тема — zinc-нейтрали, тёмная — почти чёрная с тёплым
цинком. Командные цвета RED/BLUE взяты из Tailwind-палитры (red-600, blue-600)
и в тёмной теме осветляются до red-400/blue-400.

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root {
  --background: #fafafa;        /* фон приложения */
  --foreground: #18181b;        /* основной текст */
  --card: #ffffff;              /* поверхность карточки */
  --card-muted: #f4f4f5;        /* вторичная поверхность (шапки таблиц, пиллы) */
  --muted-foreground: #71717a;  /* подписи, meta */
  --border: #e4e4e7;            /* 1px линии */
  --border-strong: #d4d4d8;     /* фокус, скроллбар */
  --primary: #18181b;           /* основная кнопка */
  --primary-foreground: #fafafa;
  --redteam: #dc2626;           /* команда RED */
  --redteam-soft: rgba(220, 38, 38, 0.08);   /* подложки 8–10% альфы */
  --blueteam: #2563eb;          /* команда BLUE */
  --blueteam-soft: rgba(37, 99, 235, 0.08);
  --ok: #16a34a;  --ok-soft: rgba(22, 163, 74, 0.09);
  --warn: #b45309; --warn-soft: rgba(180, 83, 9, 0.09);
  --err: #dc2626; --err-soft: rgba(220, 38, 38, 0.08);
}

.dark {
  --background: #09090b;
  --foreground: #e4e4e7;
  --card: #101013;              /* чуть светлее фона — поверхность читается */
  --card-muted: #18181b;
  --muted-foreground: #9f9fab;
  --border: #232329;
  --border-strong: #33333b;
  --primary: #e4e4e7;  --primary-foreground: #09090b;
  --redteam: #f87171; --redteam-soft: rgba(248, 113, 113, 0.1);
  --blueteam: #60a5fa; --blueteam-soft: rgba(96, 165, 250, 0.1);
  --ok: #4ade80;  --ok-soft: rgba(74, 222, 128, 0.1);
  --warn: #fbbf24; --warn-soft: rgba(251, 191, 36, 0.1);
  --err: #f87171; --err-soft: rgba(248, 113, 113, 0.1);
}
```

Дальше токены пробрасываются в Tailwind 4 через `@theme inline` — так в JSX
работают `bg-card`, `text-muted-foreground`, `border-border`, `text-ok`,
`bg-redteam-soft` и т.д.:

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-muted: var(--card-muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-redteam: var(--redteam);   --color-redteam-soft: var(--redteam-soft);
  --color-blueteam: var(--blueteam); --color-blueteam-soft: var(--blueteam-soft);
  --color-ok: var(--ok);   --color-ok-soft: var(--ok-soft);
  --color-warn: var(--warn); --color-warn-soft: var(--warn-soft);
  --color-err: var(--err);  --color-err-soft: var(--err-soft);
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, "SF Mono", monospace;
}
```

Софт-подложки (`*-soft`, 8–10% альфы) — ключевая идея: бейдж, активная фаза,
строка diff никогда не кричат чистым цветом, всегда тонированы ролью.

Мелкая механика в том же файле:

```css
.tabular { font-variant-numeric: tabular-nums; }   /* цифры одной ширины */

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb {
  background: var(--border-strong); border-radius: 8px;
  border: 3px solid var(--background);  /* эффект «плавающей» ручки */
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Плюс готовые стили `.md …` для рендера отчётов react-markdown (заголовки, код,
таблицы с `--card-muted` шапкой) — отчёт выглядит частью панели, а не чужим HTML.

---

## 3. Типографика

```ts
// app/layout.tsx
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });
const geistMono = Geist({ variable: "--font-geist-mono", subsets: ["latin", "cyrillic"] });
```

Шкала размеров (от крупных к мелким):

| Класс | Где применяется |
| --- | --- |
| `text-2xl font-semibold tracking-tight` + `.tabular` | значения stat-карточек |
| `text-lg font-semibold tracking-tight` | `h1` страницы |
| `text-sm font-semibold tracking-tight` | заголовки карточек |
| `text-sm` | базовый текст, пункты меню |
| `text-xs` | вторичный текст, ячейки таблиц |
| `text-[11px]` | meta, бейджи, подписи осей |
| `text-[10px]` | подписи групп навигации, дисклеймеры |

Правила: заголовки всегда `tracking-tight`; meta-текст всегда
`text-muted-foreground`; mono — для `run_id`, путей, моделей, логов, diff.

---

## 4. Каркас приложения (shell)

Три постоянных региона (`components/shell/`):

```
<div className="flex h-dvh w-full overflow-hidden">
  <AppSidebar className="hidden lg:flex" />      ← w-60, только ≥lg
  <div className="flex min-w-0 flex-1 flex-col">
    <AppHeader … />                              ← h-14, border-b, bg-card
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1400px] p-4 md:p-6">…</div>
    </main>
  </div>
</div>
```

- **Сайдбар** (`w-60 shrink-0 border-r bg-card`): бренд-блок `h-14 border-b`
  (иконка в `size-8 rounded-md bg-primary` + двухстрочный логотип), группы
  навигации с подписями `text-[10px] font-semibold uppercase tracking-wider`,
  пункты `h-9 rounded-md px-2.5 gap-2.5`. Внизу — живая карточка текущего
  прогона (mono `run_id`, зелёная точка `animate-ping`, `tabular` таймер).
- **Хедер** (`h-14 shrink-0 border-b bg-card px-4`): хлебные крошки `SEC / {страница}`
  слева; справа бейдж режима, чип статуса Ollama (точка `size-1.5 bg-ok`),
  переключатель темы (`Sun` c `dark:hidden`, `Moon` c `hidden dark:block`).
- На мобильных сайдбар превращается в выпадающий блок под хедером
  (`lg:hidden`), кнопка `PanelLeft` видна только на маленьких экранах.

Тема без вспышки: в `<head>` инлайн-скрипт читает `localStorage['sec-theme']` до
первой отрисовки, `<html>` по умолчанию носит `className="dark"`.

---

## 5. Примитивы (`components/ui/primitives.tsx`)

Минимальный набор по мотивам shadcn/ui, варианты — через CVA.

**Card** — базовая поверхность:

```tsx
div className="rounded-lg border border-border bg-card text-card-foreground"
```

и слоты `CardHeader/CardTitle/CardDescription/CardContent` (p-4, title —
`text-sm font-semibold tracking-tight`, description — `text-xs muted`).

**Badge** — 7 тонов, «стеклянная» пилюля 11px:

```tsx
base: "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none"
neutral: border-border bg-card-muted text-muted-foreground
red:      bg-redteam-soft text-redteam border-transparent
blue:     bg-blueteam-soft text-blueteam
ok/warn/err: аналогично, через *_soft
outline:  border-border bg-transparent text-foreground
```

**Button** — `h-9 rounded-md text-sm font-medium`, варианты `default
(bg-primary)` / `outline (border + hover:bg-card-muted)` / `ghost` /
`destructive (bg-err-soft text-err border-err/30)`; размеры `sm (h-8)` и `icon`.
Ховеры — только `transition-colors`, ~200мс, без масштабов и теней.

**Progress** — важный паттерн: полоса меняется через `transform: scaleX()`,
а не через width:

```tsx
div className="h-1.5 w-full overflow-hidden rounded-full bg-card-muted">
  <div style={{ transform: `scaleX(${value / 100})` }}
       className="h-full w-full origin-left rounded-full bg-primary
                  transition-transform duration-500 ease-out" />
```

**Input/Select/Label** — `h-9 rounded-md border-border bg-background`, фокус
подсвечивается только рамкой (`focus-visible:border-border-strong`).
**Tabs** (Radix): обёртка `h-9 rounded-lg border bg-card p-1`, активный триггер
`data-[state=active]:bg-card-muted`. **Switch** (Radix): `h-5 w-9`, включённое
состояние — `data-[state=checked]:bg-ok`.

---

## 6. Анимации (три уровня)

### 6.1 Вход — time-based CSS

Ключевая техника демо: анимации считаются по времени, а не по кадрам, поэтому
завершаются при любой частоте кадров и не конкурируют с JS:

```css
@keyframes sec-enter { from { opacity: 0; transform: translateY(10px); }
                       to   { opacity: 1; transform: translateY(0); } }
@keyframes sec-pop   { from { opacity: 0; transform: scale(0.96); }
                       to   { opacity: 1; transform: scale(1); } }
.sec-enter { animation: sec-enter 0.32s cubic-bezier(0.22, 1, 0.36, 1) both; }
.sec-pop   { animation: sec-pop   0.28s cubic-bezier(0.22, 1, 0.36, 1) both; }
```

`cubic-bezier(0.22, 1, 0.36, 1)` — «easeOutQuint»: резкий старт, мягкая посадка.
`both` держит стартовое состояние до старта — на нём строится стаггер.

**MotionCard** — карточка с отложенным входом:

```tsx
export function MotionCard({ className, delay = 0, ...props }) {
  return <div style={{ animationDelay: `${delay}s` }}
              className={cn("sec-enter rounded-lg border border-border bg-card", className)} {...props} />;
}
```

Стаггер сетки стат-карточек: `delay={i * 0.05}`. Стаггер строк таблицы —
`animationDelay: Math.min(i * 0.03, 0.3)s` (с потолком, чтобы 100 строк не
ожидали 3 секунды).

### 6.2 Перемещения — framer-motion layoutId

Элементы, «переезжающие» между позициями (активный пункт меню, подчёркивание
активной фазы), получают один и тот же `layoutId` — framer-motion сам строит
морфинг между рендерами:

```tsx
{active && (
  <motion.span layoutId="nav-active"
    transition={{ type: "spring", stiffness: 420, damping: 38 }}
    className="absolute inset-0 rounded-md bg-card-muted" />
)}
```

Spring-параметры демо: навигация `420/38` (быстро и плотно), степпер фаз
`380/32`. Подчёркивание фазы — `absolute -bottom-px h-0.5 w-3/4 rounded-full`,
цвет по команде.

### 6.3 Живые числа

- Значение stat-карточки обёрнуто в `key={String(value)}` — при смене данных
  React перемонтирует узел, и `sec-enter` проигрывается заново: число «впадает»
  при каждом обновлении.
- `Progress` — `transition-transform duration-500` на `scaleX`.
- Полоса счёта RED/BLUE — два плеча с `flex-grow` и
  `transition-[flex-grow] duration-700 ease-out`.
- Пульс жизни — Tailwind `animate-ping` на точке `size-1.5` (в сайдбаре, чипе
  Ollama, активной фазе).

Что запрещено: анимировать layout-свойства; включать внутренние анимации
графиков (см. ниже); «пружинить» текст; анимировать без `prefers-reduced-motion`
отключалки (она уже в globals.css).

---

## 7. Графики (Recharts)

Паттерн карточки графика (`score-chart.tsx`): высота `h-52`, маргины
`{ top: 4, right: 8, bottom: 0, left: -18 }`, и главное — все цвета из токенов:

```tsx
<CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
<XAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false}
       axisLine={{ stroke: "var(--border)" }} />
<YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
<Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)",
          borderRadius: 8, fontSize: 12, color: "var(--foreground)" }} />
```

Заливка областей — вертикальный градиент 0.25 → 0.02 альфы того же командного
цвета (это не «декоративный градиент», а стандартная читаемость area-чарта).
`strokeWidth={1.8}`, `dot={false}`. Обязательно `isAnimationActive={false}` —
внутренняя анимация Recharts дёргает layout и конфликтует с токен-подходом;
данные и так обновляются каждые 10 секунд.

---

## 8. Таблицы, лог, diff

**Таблица прогонов**: шапка `bg-card-muted text-[11px] uppercase tracking-wide
text-muted-foreground` с `px-3 py-2 font-medium`; строки `border-b
border-border/60 hover:bg-card-muted transition-colors sec-enter`; все числа
`.tabular text-right`; счёт RED/BLUE подкрашен `text-redteam/text-blueteam`;
вердикты — бейджами тона ok/err/warn/blue; справа `ChevronRight`, выезжающий на
`group-hover:translate-x-0.5`.

**Живой лог**: моноширинный поток `text-[11.5px] leading-5` в карточке с
`overflow-y-auto`; строка = время `.tabular` + бейдж источника (SYS/LLM/RED/BLUE)
+ уровень цветом (`INFO` — обычный, `WARN` — `text-warn`, `ERROR` — `text-err`,
`DEBUG` — muted). Фильтры — сегментные переключатели: контейнер `rounded-lg
border bg-card p-1`, активный сегмент `bg-card-muted`. Backfill из `/api/logs`
склеивается со стримом SSE с дедупликацией по `ts|msg`, cap 400 строк,
автоскролл переключается чекбоксом.

**Diff** (`diff-view.tsx`): unified diff парсится в строки типов
`meta / hunk / add / del / ctx`; раскраска через soft-подложки:

```ts
const ROW_STYLE = {
  meta: "text-muted-foreground",
  hunk: "text-blueteam bg-blueteam-soft",
  add:  "text-ok bg-ok-soft",
  del:  "text-err bg-err-soft",
  ctx:  "text-foreground/80",
};
```

Шапка файла — `bg-card-muted` с `font-mono` путём, счётчиком `+N/−N` и кнопкой
копирования. Номера строк — отдельная узкая колонка `text-muted-foreground/50`.

---

## 9. Данные и «живость»

```tsx
// components/providers.tsx
new QueryClient({ defaultOptions: { queries: {
  staleTime: 5_000, retry: 2, refetchOnWindowFocus: false } } })

// lib/api.ts
useQuery({ queryKey: ["sec", "state"], queryFn: () => get("/api/state"), refetchInterval: 10_000 })

// SSE с кольцевым буфером
export function useSecEvents(cap = 300) {
  … es.onmessage = (m) => setEvents(prev =>
      [...prev, JSON.parse(m.data)].slice(-cap)); …
}
```

Правила:

- **Скелетоны, не спиннеры**: пока данных нет — блок `animate-pulse bg-card-muted`
  или заглушки `…`; никаких полноэкранных лоадеров.
- **Оптимистичные подписи источников**: каждый блок подписан, откуда данные
  (`metrics.csv`, `/api/logs (backfill) + /api/events (SSE)`) — оператор всегда
  знает степень доверия к цифре.
- **SSE-статус видим**: `SSE подключён` / `переподключение…` с точкой
  `animate-pulse` в шапке карточки.
- **Один контракт** (`lib/types.ts`) — единственная точка правды; UI-компоненты
  не знают, откуда пришли данные.

---

## 10. Контент без «рыбы» (анти-нейрослоп)

Дизайн ломается не цветами, а фейковым текстом. Правила, по которым написаны
фикстуры (`lib/fixtures.ts`):

1. **Реальная доменная лексика**: ID находок `SEC-038…SEC-046`, пути
   `/api/report/<path>`, имена файлов патчей `app/auth/session.py`, модели
   `llama3.1:8b` / `qwen2.5-coder:14b`, порты `11434`/`8765`.
2. **Числа с единицами и диапазоном**: не «высокая задержка», а «latency p95
   вырос до 1.9 с (vram 9.2/16 GB) — снижение контекста до 4k».
3. **Лог как история с сюжетом**: находка → анализ → патч → тесты → регрессия →
   откат → патч v2. Ошибки и откаты — обязательны: идеально зелёный лог читается
   как реклама.
4. **Отчёт со структурой, а не абзацем**: таблицы счёта, находки с
   критичностью и статусом, рекомендации нумерованным списком, дайджест лога
   с таймкодами.
5. **Пустые состояния объясняют**: «нет строк по фильтру», «Для этого прогона
   патчей не зафиксировано» — а не «No data».
6. **Отключённое действие объясняет почему**: `title="Демо: управление
   недоступно"`, «сохранено (демо: только локально)».

---

## 11. Чеклист сборки своего проекта

1. Скопируй `globals.css` (токены + `@theme inline` + `.tabular` + скроллбар +
   `sec-*` keyframes + reduced-motion), поменяй значения под свой бренд.
2. Подключи Geist Sans/Mono с `cyrillic` в `layout.tsx`, добавь инлайн-скрипт темы.
3. Собери `cn()`, примитивы (Card/Badge/Button/Progress/Input) на CVA.
4. Собери shell: `h-dvh` + сайдбар `w-60` + хедер `h-14`; активный пункт —
   `layoutId="nav-active"`, spring `420/38`.
5. Прогони все входные анимации через `MotionCard` со стаггером `0.05s`,
   таблицы — `0.03s` с потолком `0.3s`.
6. Данные: TanStack Query (`staleTime 5s`, опрос ключевого ресурса 10s) + SSE
   хук с кольцевым буфером.
7. Графики: Recharts с токен-цветами, `isAnimationActive={false}`.
8. Таблицы/лог/diff: моно-шрифт 11.5px, soft-подложки, `.tabular` для чисел.
9. Пройди по разделу 10 и вычисти «рыбу» из контента.
10. Проверь светрую и тёмную тему, `prefers-reduced-motion`, мобильный сайдбар.

Если после этого посмотреть на панель и захотеть «ещё живости» — добавить
нечего, кроме данных: анимации здесь намеренно экономные, читаемость важнее
эффектности.
