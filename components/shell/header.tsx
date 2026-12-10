"use client";

import { usePathname } from "next/navigation";
import { Moon, PanelLeft, Sun } from "lucide-react";
import { useSecState } from "@/lib/api";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const CRUMBS: { prefix: string; label: string }[] = [
  { prefix: "/overview", label: "Обзор" },
  { prefix: "/runs", label: "Запуски" },
  { prefix: "/logs", label: "Живой лог" },
  { prefix: "/reports", label: "Отчёты" },
  { prefix: "/brain", label: "Мозг проекта" },
  { prefix: "/settings", label: "Настройки" },
];

export function AppHeader({
  onMenu,
  mobileNav,
}: {
  onMenu: () => void;
  mobileNav: boolean;
}) {
  const pathname = usePathname();
  const { data: state, isError, isPending } = useSecState();
  const crumb =
    CRUMBS.find((c) => (c.prefix === "/" ? pathname === "/" : pathname.startsWith(c.prefix)))
      ?.label ?? "Обзор";

  function toggleTheme() {
    const el = document.documentElement;
    const dark = el.classList.toggle("dark");
    try {
      localStorage.setItem("sec-theme", dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }

  const provider = state?.config?.provider;
  const ollamaUrl = state?.config?.ollama_url;

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4">
      <button
        onClick={onMenu}
        aria-label="Меню"
        className={cn(
          "flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card-muted lg:hidden cursor-pointer",
          mobileNav && "bg-card-muted text-foreground",
        )}
      >
        <PanelLeft className="size-4" />
      </button>

      <div className="flex items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">SEC</span>
        <span className="text-muted-foreground/60">/</span>
        <span className="font-medium">{crumb}</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Badge tone={isError ? "err" : isPending ? "neutral" : "ok"}>
          {isError ? "ядро недоступно" : isPending ? "подключение…" : "ядро SEC"}
        </Badge>
        <span
          className="hidden items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground sm:flex"
          title={provider === "ollama" ? `Ollama ${ollamaUrl ?? "…"}` : "LLM отключён (mock)"}
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              isError
                ? "bg-err"
                : provider === "ollama"
                  ? "bg-ok"
                  : provider === "mock"
                    ? "bg-muted-foreground"
                    : "bg-muted-foreground",
            )}
          />
          {!provider
            ? "LLM …"
            : provider === "ollama"
              ? `Ollama · ${ollamaUrl ?? "…"}`
              : "LLM: mock"}
        </span>
        <button
          onClick={toggleTheme}
          aria-label="Сменить тему"
          className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-card-muted cursor-pointer"
        >
          <Sun className="size-4 dark:hidden" />
          <Moon className="hidden size-4 dark:block" />
        </button>
      </div>
    </header>
  );
}
