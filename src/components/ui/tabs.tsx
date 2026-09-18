import Link from "next/link";
import { cn } from "@/lib/cn";

export type TabItem = { key: string; label: string; count?: number; href: string };

/** Abas como links (?aba=): cada aba tem URL própria e funciona com voltar/avançar. */
export function Tabs({ items, active, label }: { items: TabItem[]; active: string; label: string }) {
  return (
    <nav
      aria-label={label}
      className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex min-w-max gap-1 border-b border-line">
        {items.map((tab) => {
          const isActive = tab.key === active;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "-mb-px flex h-10 items-center gap-2 border-b-2 px-3 text-sm whitespace-nowrap transition-colors",
                  isActive ? "border-brand font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink",
                )}
              >
                {tab.label}
                {tab.count != null && (
                  <span
                    className={cn(
                      "tabular rounded-full px-1.5 text-xs",
                      isActive ? "bg-brand-soft text-brand" : "bg-ink/[0.06] text-ink-3",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
