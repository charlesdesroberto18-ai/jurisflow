"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/format";

type Month = { month: string; label: string; total: number };

/**
 * Colunas mensais de série única. Passar o mouse (ou focar pelo teclado) mostra
 * o valor do mês; "Ver em tabela" oferece a leitura sem gráfico.
 */
export function MonthlyColumns({ data, title }: { data: Month[]; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(0, ...data.map((d) => d.total));
  const current = active ?? data.length - 1;

  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-sm text-ink-3">{title}</span>
        <span className="text-sm">
          <span className="text-ink-3">{data[current]?.label}: </span>
          <span className="tabular font-semibold text-ink">{formatCurrency(data[current]?.total ?? 0)}</span>
        </span>
      </figcaption>

      {max === 0 ? (
        <p className="mt-4 text-sm text-ink-3">Nenhum recebimento nos últimos 12 meses.</p>
      ) : (
        <div className="mt-4">
          <div className="flex h-40 items-end gap-[2px] border-b border-line-strong" onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => {
              const h = (d.total / max) * 100;
              return (
                <button
                  key={d.month}
                  type="button"
                  className="group flex h-full flex-1 items-end focus-visible:outline-offset-0"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`${d.label}: ${formatCurrency(d.total)}`}
                >
                  <span
                    className={cn(
                      "block w-full rounded-t-[4px] bg-data transition-opacity",
                      active !== null && active !== i && "opacity-40",
                    )}
                    style={{ height: d.total > 0 ? `max(${h}%, 3px)` : 0 }}
                  />
                </button>
              );
            })}
          </div>
          <div className="mt-1.5 flex gap-[2px]" aria-hidden>
            {data.map((d, i) => (
              <span key={d.month} className={cn("flex-1 text-center text-[11px] text-ink-3", i % 2 === 1 && "max-sm:invisible")}>
                {d.label.slice(0, 3)}
              </span>
            ))}
          </div>
        </div>
      )}

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-brand hover:underline">Ver em tabela</summary>
        <table className="mt-2 w-full max-w-sm text-sm">
          <thead className="text-left text-ink-3">
            <tr>
              <th className="py-1 font-medium">Mês</th>
              <th className="py-1 text-right font-medium">Recebido</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((d) => (
              <tr key={d.month}>
                <td className="py-1">{d.label}</td>
                <td className="tabular py-1 text-right">{formatCurrency(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
