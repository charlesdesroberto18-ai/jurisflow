import type { ReactNode } from "react";

/** Bloco de formulário: título à esquerda (desktop) e campos em duas colunas. */
export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-4 border-b border-line px-5 py-6 last:border-b-0 md:grid-cols-[200px_1fr]">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}
