"use client";

/* Сайдбар по каркасу satnaing/shadcn-admin (MIT): бренд-блок, группы, активный
   индикатор через shared layout animation (layoutId) — перемещается плавно на GPU. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Activity, BookOpen, ClipboardCheck, Settings, Shield, Swords, Terminal, FileText,
} from "lucide-react";
import { useSecState } from "@/lib/api";
import { PHASE_LABEL, STATUS_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV = [
  {
    group: "Мониторинг",
    items: [
      { href: "/overview", label: "Обзор", icon: Activity },
      { href: "/logs", label: "Живой лог", icon: Terminal },
    ],
  },
  {
    group: "Работа",
    items: [
      { href: "/runs", label: "Запуски", icon: Swords },
      { href: "/reports", label: "Отчёты", icon: FileText },
    ],
  },
  {
    group: "Проект",
    items: [
      { href: "/brain", label: "Мозг проекта", icon: BookOpen },
      { href: "/qa", label: "QA-проверки", icon: ClipboardCheck },
    ],
  },
  {
    group: "Система",
    items: [{ href: "/settings", label: "Настройки", icon: Settings }],
  },
];

export function AppSidebar({
  className,
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { data: state, isError } = useSecState();
  const profileLabel = state?.config ? state.profiles[state.config.profile] ?? state.config.profile : null;

  return (
    <aside className={cn("w-60 shrink-0 flex-col border-r border-border bg-card", className)}>
      {/* бренд */}
      <Link
        href="/overview"
        onClick={onNavigate}
        className="flex items-center gap-2.5 border-b border-border px-4 h-14"
      >
        <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Shield className="size-4" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-tight">SEC</span>
          <span className="block text-[11px] text-muted-foreground">Red / Blue Loop</span>
        </span>
      </Link>

      {/* навигация */}
      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV.map((g) => (
          <div key={g.group} className="mb-4">
            <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {g.group}
            </div>
            <ul className="flex flex-col gap-0.5">
              {g.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href} className="relative">
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={{ type: "spring", stiffness: 420, damping: 38 }}
                        className="absolute inset-0 rounded-md bg-card-muted"
                      />
                    )}
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "relative z-10 flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
                        active ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <item.icon className={cn("size-4", active ? "text-blueteam" : "")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* текущий прогон */}
      <div className="border-t border-border p-3">
        {isError ? (
          <div className="rounded-md bg-card-muted p-2.5 text-[11px] text-warn">
            Ядро SEC недоступно
          </div>
        ) : state ? (
          <div className="rounded-md bg-card-muted p-2.5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{profileLabel ?? "профиль не выбран"}</span>
              {state.running && (
                <span className="flex items-center gap-1 text-ok">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
                  </span>
                  live
                </span>
              )}
            </div>
            <div className="mt-1 tabular text-xs text-foreground">
              {state.running
                ? `${PHASE_LABEL[state.phase ?? ""] ?? state.phase ?? "фаза —"} · круг ${state.round}`
                : state.can_resume
                  ? `${STATUS_LABEL[state.status] ?? state.status} · можно продолжить`
                  : STATUS_LABEL[state.status] ?? state.status}
            </div>
          </div>
        ) : (
          <div className="h-14 animate-pulse rounded-md bg-card-muted" />
        )}
        <div className="mt-2 px-1 text-[10px] text-muted-foreground">
          v0.4.0 · UI подключён к ядру SEC
        </div>
      </div>
    </aside>
  );
}
