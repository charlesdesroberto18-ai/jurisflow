import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

type ModulePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  phase: number;
  features: string[];
};

/**
 * Página provisória para módulos ainda não implementados.
 * Diz com clareza o que o módulo fará, sem exibir botões que não funcionam.
 */
export function ModulePlaceholder({ title, description, icon, phase, features }: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <EmptyState
          icon={icon}
          title={`Módulo em construção — previsto para a fase ${phase}`}
          description={
            <span className="mt-3 block text-left">
              <span className="block text-ink-2">O que estará disponível:</span>
              <span className="mt-2 block space-y-1">
                {features.map((f) => (
                  <span key={f} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-ink-3" aria-hidden />
                    {f}
                  </span>
                ))}
              </span>
            </span>
          }
        />
      </Card>
    </>
  );
}
