"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "./button";
import { Select } from "./field";
import { cn } from "@/lib/cn";

export type FilterSelect = {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
};

type FilterBarProps = {
  query?: string;
  searchPlaceholder: string;
  selects: FilterSelect[];
  clearHref: string;
  hasActiveFilters: boolean;
  /** Parâmetros da URL mantidos ao filtrar (ex.: a aba de situação escolhida). */
  hidden?: Record<string, string | undefined>;
  children?: ReactNode;
};

/**
 * Barra de busca e filtros como formulário GET: a URL guarda o estado (compartilhável,
 * funciona com voltar/avançar). Os selects aplicam o filtro assim que mudam.
 */
export function FilterBar({ query, searchPlaceholder, selects, clearHref, hasActiveFilters, hidden }: FilterBarProps) {
  return (
    <form
      method="get"
      role="search"
      className={cn(
        "flex flex-col gap-3 border-b border-line px-5 py-4",
        // Com muitos filtros, a linha única só cabe em telas largas.
        selects.length > 2 ? "xl:flex-row xl:items-center" : "md:flex-row md:items-center",
      )}
    >
      {Object.entries(hidden ?? {}).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          type="search"
          name="q"
          defaultValue={query}
          maxLength={80}
          placeholder={searchPlaceholder}
          aria-label="Buscar"
          className="h-10 w-full rounded-control border border-line-strong bg-surface pr-3 pl-9 text-[15px] placeholder:text-ink-3 focus:border-brand focus:ring-2 focus:ring-brand/25 focus:outline-none"
        />
      </div>
      <div className={cn("flex flex-wrap gap-2", selects.length > 2 ? "xl:shrink-0 xl:flex-nowrap" : "md:shrink-0 md:flex-nowrap")}>
        {selects.map((s) => (
          <Select
            key={s.name}
            name={s.name}
            defaultValue={s.value ?? ""}
            aria-label={s.label}
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
            className="min-w-44 flex-1 md:w-48 md:flex-none"
          >
            <option value="">{s.label}: todos</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        ))}
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
        {hasActiveFilters && (
          <Link href={clearHref} className="inline-flex h-10 items-center px-2 text-sm font-medium text-brand hover:underline">
            Limpar
          </Link>
        )}
      </div>
    </form>
  );
}
