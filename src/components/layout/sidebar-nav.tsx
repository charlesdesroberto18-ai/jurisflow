"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { isActive, navGroups, settingsItem, type NavItem } from "./nav-items";

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-control px-3 text-sm transition-colors",
        active ? "bg-brand-soft font-medium text-brand" : "text-ink-2 hover:bg-ink/[0.04] hover:text-ink",
      )}
    >
      {active && <span className="absolute inset-y-2 -left-3 w-[3px] rounded-r-full bg-brand" aria-hidden />}
      <Icon className={cn("size-[18px] shrink-0", active ? "text-brand" : "text-ink-3 group-hover:text-ink-2")} aria-hidden />
      {item.label}
    </Link>
  );
}

export function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 rounded-control px-1 py-1">
      <span className="grid size-8 place-items-center rounded-control bg-brand text-white" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M12 4v16M6 8h12M4 14l2-6 2 6a2 2 0 0 1-4 0ZM16 14l2-6 2 6a2 2 0 0 1-4 0ZM9 20h6" />
        </svg>
      </span>
      <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink">JurisFlow</span>
    </Link>
  );
}

/** Conteúdo da navegação lateral, usado tanto na sidebar fixa quanto na gaveta do celular. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Navegação principal" className="flex h-full flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group, i) => (
          <div key={group.label ?? i}>
            {group.label && <p className="mb-1 px-3 text-xs font-medium text-ink-3">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} onNavigate={onNavigate} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line px-3 py-3">
        <NavLink item={settingsItem} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}
