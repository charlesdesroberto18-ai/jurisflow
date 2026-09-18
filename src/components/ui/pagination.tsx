import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  /** Monta o href de uma página preservando os demais filtros. */
  hrefFor: (page: number) => string;
};

export function Pagination({ page, pageSize, total, hrefFor }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);
  const link = "grid size-8 place-items-center rounded-control border border-line-strong bg-surface text-ink-2 hover:bg-subtle";
  const disabled = "pointer-events-none opacity-40";

  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-4 px-5 py-3 text-sm text-ink-3">
      <p className="tabular">
        {first}–{last} de {total}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-2">
          <Link href={hrefFor(page - 1)} aria-label="Página anterior" aria-disabled={page <= 1} className={cn(link, page <= 1 && disabled)}>
            <ChevronLeft className="size-4" />
          </Link>
          <span className="tabular">
            {page} / {pages}
          </span>
          <Link href={hrefFor(page + 1)} aria-label="Próxima página" aria-disabled={page >= pages} className={cn(link, page >= pages && disabled)}>
            <ChevronRight className="size-4" />
          </Link>
        </div>
      )}
    </nav>
  );
}
