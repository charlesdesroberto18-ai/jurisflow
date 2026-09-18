import type { Metadata } from "next";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { DeadlineList } from "@/components/schedule/deadline-list";
import { countDeadlines, listDeadlines, listProcessOptions, type DeadlineSituationFilter } from "@/lib/data/schedule";
import { priorityLabel, type Priority } from "@/lib/domain";
import { PRIORITIES } from "@/lib/validation/schedule";

export const metadata: Metadata = { title: "Prazos" };

const SITUATIONS: { key: DeadlineSituationFilter; label: string }[] = [
  { key: "vencidos", label: "Vencidos" },
  { key: "proximos", label: "Próximos 7 dias" },
  { key: "pendentes", label: "Pendentes" },
  { key: "concluidos", label: "Concluídos" },
  { key: "todos", label: "Todos" },
];

const EMPTY: Record<DeadlineSituationFilter, [string, string]> = {
  vencidos: ["Nenhum prazo vencido", "Tudo em dia."],
  proximos: ["Nada vence nos próximos 7 dias", "Os prazos da próxima semana aparecem aqui."],
  pendentes: ["Nenhum prazo pendente", "Cadastre prazos para acompanhar os vencimentos."],
  concluidos: ["Nenhum prazo concluído", "Prazos concluídos ficam guardados aqui."],
  todos: ["Nenhum prazo cadastrado", "Cadastre o primeiro prazo."],
};

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function DeadlinesPage({ searchParams }: PageProps<"/prazos">) {
  await connection(); // "vencido" depende da data de hoje
  const sp = await searchParams;
  const situacao = (SITUATIONS.find((s) => s.key === sp.situacao)?.key ?? "pendentes") as DeadlineSituationFilter;
  const priority = PRIORITIES.includes(str(sp.prioridade) as Priority) ? (str(sp.prioridade) as Priority) : undefined;
  const q = str(sp.q)?.slice(0, 80) ?? "";

  const [deadlines, counts, processes] = await Promise.all([
    listDeadlines({ situacao, priority, q }),
    countDeadlines(),
    listProcessOptions(),
  ]);

  const href = (key: string) => {
    const params = new URLSearchParams({ situacao: key });
    if (priority) params.set("prioridade", priority);
    if (q) params.set("q", q);
    return `/prazos?${params}`;
  };

  return (
    <>
      <PageHeader title="Prazos" description="Prazos processuais e internos, com alerta de vencimento." />

      <div className="mb-4">
        <SegmentedLinks
          label="Situação dos prazos"
          active={situacao}
          items={SITUATIONS.map((s) => ({
            key: s.key,
            label: s.label,
            href: href(s.key),
            count: s.key === "vencidos" ? counts.vencidos : s.key === "proximos" ? counts.proximos : s.key === "pendentes" ? counts.pendentes : undefined,
            tone: s.key === "vencidos" ? "danger" : s.key === "proximos" ? "warning" : undefined,
          }))}
        />
      </div>

      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar pelo título do prazo"
          clearHref={`/prazos?situacao=${situacao}`}
          hasActiveFilters={Boolean(q || priority)}
          hidden={{ situacao }}
          selects={[{ name: "prioridade", label: "Prioridade", value: priority, options: PRIORITIES.map((p) => ({ value: p, label: priorityLabel[p] })) }]}
        />
        <DeadlineList
          deadlines={deadlines}
          processes={processes}
          emptyTitle={q || priority ? "Nenhum prazo encontrado" : EMPTY[situacao][0]}
          emptyDescription={q || priority ? "Revise a busca ou limpe os filtros." : EMPTY[situacao][1]}
        />
      </Card>
    </>
  );
}
