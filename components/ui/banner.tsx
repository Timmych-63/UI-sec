"use client";
/* Плоский баннер сообщений (ошибка ядра, подсказка по окружению, успех).
   Тон задаётся смысловым цветом из globals.css, без градиентов и глоу. */
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const TONE = {
  err: "border-err/40 bg-err-soft text-err",
  warn: "border-warn/40 bg-warn-soft text-warn",
  ok: "border-ok/40 bg-ok-soft text-ok",
  info: "border-border bg-card-muted text-foreground/85",
} as const;

const ICON = {
  err: AlertTriangle,
  warn: AlertTriangle,
  ok: CheckCircle2,
  info: Info,
} as const;

export function Banner({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: keyof typeof TONE;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = ICON[tone];
  return (
    <div
      role={tone === "err" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm", TONE[tone], className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        {title && <div className="font-medium">{title}</div>}
        {children && <div className="text-[13px] leading-5 opacity-90 break-words">{children}</div>}
      </div>
    </div>
  );
}
