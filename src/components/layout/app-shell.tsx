"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Brand, SidebarNav } from "./sidebar-nav";
import { NoticeFromQuery, ToastProvider } from "@/components/ui/toast";
import type { Alert } from "@/lib/data/alerts";
import { Topbar, type ShellUser } from "./topbar";

/**
 * Estrutura da área logada: sidebar fixa a partir de 1024px;
 * abaixo disso a navegação vira uma gaveta aberta pelo botão de menu.
 */
export function AppShell({ user, alerts, children }: { user: ShellUser; alerts: Alert[]; children: ReactNode }) {
  const pathname = usePathname();
  // A gaveta guarda a rota em que foi aberta; ao trocar de página ela fecha sozinha.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const drawerOpen = openedAt === pathname;
  const setDrawerOpen = (open: boolean) => setOpenedAt(open ? pathname : null);
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (drawerOpen && !dialog.open) dialog.showModal();
    if (!drawerOpen && dialog.open) dialog.close();
  }, [drawerOpen]);

  // Ao alargar a janela até o layout com sidebar, a gaveta (modal) ficaria aberta e invisível.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpenedAt(null);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <ToastProvider>
    <div className="min-h-dvh lg:pl-60">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-control bg-brand px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-14 items-center border-b border-line px-5">
          <Brand />
        </div>
        <SidebarNav />
      </aside>

      <dialog
        ref={drawerRef}
        onCancel={(e) => {
          e.preventDefault();
          setDrawerOpen(false);
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false);
        }}
        aria-label="Menu"
        className="m-0 h-dvh max-h-dvh w-72 max-w-[85vw] border-r border-line bg-surface p-0 text-ink lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-14 items-center justify-between border-b border-line px-4">
            <Brand />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="grid size-9 place-items-center rounded-control text-ink-2 hover:bg-ink/5"
              aria-label="Fechar menu"
            >
              <X className="size-5" />
            </button>
          </div>
          <SidebarNav onNavigate={() => setDrawerOpen(false)} />
        </div>
      </dialog>

      <Suspense fallback={<div className="h-14 border-b border-line bg-surface" />}>
        <Topbar user={user} alerts={alerts} onOpenMenu={() => setDrawerOpen(true)} />
      </Suspense>

      <main id="conteudo" className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
      <Suspense>
        <NoticeFromQuery />
      </Suspense>
    </div>
    </ToastProvider>
  );
}
