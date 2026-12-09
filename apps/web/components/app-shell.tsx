"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { Avatar, AvatarFallback, DemoBadge, cn } from "@campusos/ui";
import { NAV_ITEMS } from "@/lib/navigation";
import { ThemeToggle } from "./theme-toggle";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="CampusOS home">
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary text-primary-foreground shadow-sm">
        <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-[-0.02em]">CampusOS</span>
        <span className="block text-[11px] text-muted-foreground">JECRC University</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-16 items-center px-5">
          <Brand />
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
                {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-accent" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-muted/60 p-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              Demo workspace
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              No ERP credentials, tokens or live records are used in this build.
            </p>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-content items-center gap-3 px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Brand />
            </div>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <DemoBadge className="hidden sm:inline-flex" />
              <ThemeToggle />
              <Avatar className="ml-1 border border-border">
                <AvatarFallback>AS</AvatarFallback>
              </Avatar>
            </div>
          </div>
          <nav
            className="mx-auto flex max-w-content gap-1 overflow-x-auto px-4 pb-2 sm:px-6 lg:hidden"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto max-w-content px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="mx-auto max-w-content px-4 pb-8 pt-2 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
          CampusOS milestone 1 · Fictional demo data only · Not affiliated with or connected to the JECRC Mastersoft ERP.
        </footer>
      </div>
    </div>
  );
}
