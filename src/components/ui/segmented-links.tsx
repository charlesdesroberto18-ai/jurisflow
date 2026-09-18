import Link from "next/link";
import { cn } from "@/lib/cn";

export type SegmentItem = { key: string; label: string; href: string; count?: number; tone?: "danger" | "warning" };

/** Atalhos de situação (ex.: Vencidos, Próximos) como links que mudam a URL. */
export function SegmentedLinks({ items, active, label }: { items: SegmentItem[]; active: string; label: string }) {
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
      <ul className="inline-flex min-w-max gap-1 rounded-panel border border-line bg-surface p-1">
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <li key={item.key}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-control px-3 text-sm whitespace-nowrap transition-colors",
                  isActive ? "bg-brand text-white" : "text-ink-2 hover:bg-ink/[0.04] hover:text-ink",
                )}
              >
                {item.label}
                {item.count != null && item.count > 0 && (
                  <span
                    className={cn(
                      "tabular rounded-full px-1.5 text-xs font-medium",
                      isActive
                        ? "bg-white/20 text-white"
                        : item.tone === "danger"
                          ? "bg-danger-soft text-danger"
                          : item.tone === "warning"
                            ? "bg-warning-soft text-warning"
                            : "bg-ink/[0.06] text-ink-3",
                    )}
                  >
                    {item.count}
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
