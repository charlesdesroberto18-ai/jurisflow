import type { Metadata } from "next";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { TaskList } from "@/components/schedule/task-list";
import { listClientOptions } from "@/lib/data/clients";
import { countTasks, listProcessOptions, listTasks, type TaskSituationFilter } from "@/lib/data/schedule";
import { priorityLabel, type Priority } from "@/lib/domain";
import { PRIORITIES } from "@/lib/validation/schedule";

export const metadata: Metadata = { title: "Tarefas" };

const SITUATIONS: { key: TaskSituationFilter; label: string }[] = [
  { key: "abertas", label: "Abertas" },
  { key: "atrasadas", label: "Atrasadas" },
  { key: "concluidas", label: "Concluídas" },
  { key: "todas", label: "Todas" },
];

const EMPTY: Record<TaskSituationFilter, [string, string]> = {
  abertas: ["Nenhuma tarefa aberta", "Cadastre tarefas para organizar o trabalho do escritório."],
  atrasadas: ["Nenhuma tarefa atrasada", "Tudo em dia."],
  concluidas: ["Nenhuma tarefa concluída", "Tarefas concluídas ficam guardadas aqui."],
  todas: ["Nenhuma tarefa cadastrada", "Cadastre a primeira tarefa."],
};

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function TasksPage({ searchParams }: PageProps<"/tarefas">) {
  await connection(); // "atrasada" depende da data de hoje
  const sp = await searchParams;
  const situacao = (SITUATIONS.find((s) => s.key === sp.situacao)?.key ?? "abertas") as TaskSituationFilter;
  const priority = PRIORITIES.includes(str(sp.prioridade) as Priority) ? (str(sp.prioridade) as Priority) : undefined;
  const q = str(sp.q)?.slice(0, 80) ?? "";

  const [tasks, counts, clients, processes] = await Promise.all([
    listTasks({ situacao, priority, q }),
    countTasks(),
    listClientOptions(),
    listProcessOptions(),
  ]);

  const href = (key: string) => {
    const params = new URLSearchParams({ situacao: key });
    if (priority) params.set("prioridade", priority);
    if (q) params.set("q", q);
    return `/tarefas?${params}`;
  };

  return (
    <>
      <PageHeader title="Tarefas" description="Trabalho interno do escritório, ligado a clientes e processos." />
      <div className="mb-4">
        <SegmentedLinks
          label="Situação das tarefas"
          active={situacao}
          items={SITUATIONS.map((s) => ({
            key: s.key,
            label: s.label,
            href: href(s.key),
            count: s.key === "abertas" ? counts.abertas : s.key === "atrasadas" ? counts.atrasadas : undefined,
            tone: s.key === "atrasadas" ? "danger" : undefined,
          }))}
        />
      </div>
      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar pelo título da tarefa"
          clearHref={`/tarefas?situacao=${situacao}`}
          hasActiveFilters={Boolean(q || priority)}
          hidden={{ situacao }}
          selects={[{ name: "prioridade", label: "Prioridade", value: priority, options: PRIORITIES.map((p) => ({ value: p, label: priorityLabel[p] })) }]}
        />
        <TaskList
          tasks={tasks}
          clients={clients}
          processes={processes}
          emptyTitle={q || priority ? "Nenhuma tarefa encontrada" : EMPTY[situacao][0]}
          emptyDescription={q || priority ? "Revise a busca ou limpe os filtros." : EMPTY[situacao][1]}
        />
      </Card>
    </>
  );
}
