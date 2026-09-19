import { cn } from "@/lib/cn";

type Row = { key: string; label: string; value: number; display?: string };

/**
 * Barras horizontais de série única (magnitude). Cada barra tem o valor escrito
 * ao lado, então a leitura não depende de cor nem de passar o mouse.
 */
export function BarList({ rows, emptyText = "Sem dados.", className }: { rows: Row[]; emptyText?: string; className?: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || max === 0) return <p className={cn("text-sm text-ink-3", className)}>{emptyText}</p>;

  return (
    <ul className={cn("space-y-2.5", className)}>
      {rows.map((r) => {
        const pct = (r.value / max) * 100;
        return (
          <li key={r.key} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[minmax(0,11rem)_1fr_auto]">
            <span className="truncate text-ink-2" title={r.label}>
              {r.label}
            </span>
            <span className="h-2.5 rounded-full bg-ink/[0.05]" aria-hidden>
              {r.value > 0 && (
                <span className="block h-full rounded-full bg-data" style={{ width: `max(${pct}%, 6px)` }} />
              )}
            </span>
            <span className="tabular min-w-8 text-right font-medium text-ink">{r.display ?? r.value}</span>
          </li>
        );
      })}
    </ul>
  );
}
