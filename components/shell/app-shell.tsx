"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { QaShell } from "@/components/qa/qa-shell";
import { AppSidebar } from "./sidebar";
import { AppHeader } from "./header";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNav, setMobileNav] = useState(false);
  const path = usePathname();
  if (path === "/" || path === "/qa") return <QaShell>{children}</QaShell>;

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <AppSidebar className="hidden lg:flex" />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          onMenu={() => setMobileNav((v) => !v)}
          mobileNav={mobileNav}
        />
        {mobileNav && (
          <div className="border-b border-border bg-card lg:hidden">
            <AppSidebar className="flex" onNavigate={() => setMobileNav(false)} />
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1400px] p-4 md:p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
