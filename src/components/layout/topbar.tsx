"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Bell, LogOut, Menu, Search, Settings, X } from "lucide-react";
import { logout } from "@/app/(auth)/actions";
import type { Alert } from "@/lib/data/alerts";
import { cn } from "@/lib/cn";
import { Popover } from "@/components/ui/popover";
import { EmptyState } from "@/components/ui/states";

export type ShellUser = { name: string; email: string; officeName: string };

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

function SearchForm({ className, autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/busca?q=${encodeURIComponent(q)}`);
    onDone?.();
  }

  return (
    <form role="search" onSubmit={onSubmit} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus={autoFocus}
        maxLength={100}
        placeholder="Buscar cliente, processo ou nº CNJ"
        aria-label="Buscar"
        className="h-9 w-full rounded-control border border-line bg-subtle pr-3 pl-9 text-sm text-ink placeholder:text-ink-3 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/25 focus:outline-none"
      />
    </form>
  );
}

const iconButton =
  "grid size-9 place-items-center rounded-control text-ink-2 transition-colors hover:bg-ink/5 hover:text-ink";

export function Topbar({ user, alerts, onOpenMenu }: { user: ShellUser; alerts: Alert[]; onOpenMenu: () => void }) {
  const urgent = alerts.some((a) => a.urgent);
  const [mobileSearch, setMobileSearch] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="flex h-14 items-center gap-2 px-4 lg:px-8">
        <button type="button" onClick={onOpenMenu} className={cn(iconButton, "-ml-2 lg:hidden")} aria-label="Abrir menu">
          <Menu className="size-5" />
        </button>

        {mobileSearch ? (
          <div className="flex flex-1 items-center gap-2 sm:hidden">
            <SearchForm className="flex-1" autoFocus onDone={() => setMobileSearch(false)} />
            <button type="button" onClick={() => setMobileSearch(false)} className={iconButton} aria-label="Fechar busca">
              <X className="size-5" />
            </button>
          </div>
        ) : (
          <span className="font-semibold text-ink sm:hidden">JurisFlow</span>
        )}

        <SearchForm className="hidden w-full max-w-md sm:block" />

        <div className={cn("ml-auto flex items-center gap-1", mobileSearch && "hidden sm:flex")}>
          <button type="button" onClick={() => setMobileSearch(true)} className={cn(iconButton, "sm:hidden")} aria-label="Buscar">
            <Search className="size-5" />
          </button>

          <Popover
            className="w-80 max-w-[calc(100vw-2rem)]"
            trigger={({ toggle, ...aria }) => (
              <button
                type="button"
                onClick={toggle}
                className={cn(iconButton, "relative")}
                aria-label={alerts.length ? `Notificações: ${alerts.length} alertas` : "Notificações"}
                {...aria}
              >
                <Bell className="size-5" />
                {alerts.length > 0 && (
                  <span
                    className={cn("absolute top-1.5 right-1.5 size-2 rounded-full ring-2 ring-surface", urgent ? "bg-danger" : "bg-warning")}
                    aria-hidden
                  />
                )}
              </button>
            )}
          >
            {(close) => (
              <div>
                <p className="border-b border-line px-4 py-3 text-sm font-semibold">Notificações</p>
                {alerts.length === 0 ? (
                  <EmptyState className="py-8" title="Nada pendente" description="Prazos, audiências e pagamentos que precisam de atenção aparecem aqui." />
                ) : (
                  <ul className="py-1">
                    {alerts.map((a) => (
                      <li key={a.key}>
                        <Link
                          href={a.href}
                          onClick={close}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-ink/[0.04]"
                        >
                          <span className={cn("size-2 shrink-0 rounded-full", a.urgent ? "bg-danger" : "bg-warning")} aria-hidden />
                          {a.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Popover>

          <Popover
            className="w-64"
            trigger={({ toggle, ...aria }) => (
              <button
                type="button"
                onClick={toggle}
                className="ml-1 grid size-9 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                aria-label="Menu do perfil"
                {...aria}
              >
                {initials(user.name || user.email)}
              </button>
            )}
          >
            {(close) => (
              <div className="py-1">
                <div className="border-b border-line px-4 py-3">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-sm text-ink-3">{user.email}</p>
                  {user.officeName && <p className="mt-1 truncate text-xs text-ink-3">{user.officeName}</p>}
                </div>
                <Link
                  href="/configuracoes"
                  onClick={close}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink-2 hover:bg-ink/[0.04] hover:text-ink"
                >
                  <Settings className="size-4" aria-hidden />
                  Configurações
                </Link>
                <form action={logout} className="border-t border-line">
                  <button
                    type="submit"
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-ink-2 hover:bg-ink/[0.04] hover:text-ink"
                  >
                    <LogOut className="size-4" aria-hidden />
                    Sair
                  </button>
                </form>
              </div>
            )}
          </Popover>
        </div>
      </div>
    </header>
  );
}
