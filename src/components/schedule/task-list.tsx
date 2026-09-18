"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { deleteTaskAction, setTaskStatusAction } from "@/lib/actions/schedule";
import { cn } from "@/lib/cn";
import type { TaskItem } from "@/lib/data/schedule";
import { relativeDay, todayISO } from "@/lib/dates";
import { priorityLabel, priorityTone, taskStatusLabel, taskStatusTone } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import type { ClientOption, ProcessOption } from "./options";
import { TaskModal, type TaskFormData } from "./task-modal";

type Props = {
  tasks: TaskItem[];
  clients: ClientOption[];
  processes: ProcessOption[];
  defaultProcessId?: string;
  defaultClientId?: string;
  hideLinks?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

/** Caixa de conclusão: marca como concluída ou reabre como pendente. */
function DoneCheckbox({ id, done, title }: { id: string; done: boolean; title: string }) {
  const [pending, start] = useTransition();
  const { show } = useToast();
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={done ? `Reabrir: ${title}` : `Concluir: ${title}`}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await setTaskStatusAction(id, done ? "pendente" : "concluida");
          if (r.message) show(r.message, r.status === "error" ? "error" : "success");
        })
      }
      className={cn(
        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] border transition-colors disabled:opacity-50",
        done ? "border-success bg-success text-white" : "border-line-strong bg-surface hover:border-brand",
      )}
    >
      {done && <Check className="size-3.5" strokeWidth={3} />}
    </button>
  );
}

export function TaskList({ tasks, clients, processes, defaultProcessId, defaultClientId, hideLinks, emptyTitle, emptyDescription }: Props) {
  const [editing, setEditing] = useState<TaskFormData | null>(null);
  const [creating, setCreating] = useState(false);
  const today = todayISO();

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{tasks.length === 1 ? "1 tarefa" : `${tasks.length} tarefas`}</p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Nova tarefa
        </Button>
      </div>

      {tasks.length === 0 ? (
        <EmptyState title={emptyTitle ?? "Nenhuma tarefa"} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((t) => {
            const done = t.status === "concluida";
            const late = !done && t.due_date != null && t.due_date < today;
            return (
              <li key={t.id} className="flex gap-3 px-5 py-4">
                <DoneCheckbox id={t.id} done={done} title={t.title} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("font-medium", done && "text-ink-3 line-through")}>{t.title}</p>
                    {t.status === "em_andamento" && <Badge tone={taskStatusTone[t.status]}>{taskStatusLabel[t.status]}</Badge>}
                    {late && <Badge tone="danger">Atrasada</Badge>}
                    {!done && (t.priority === "alta" || t.priority === "urgente") && (
                      <Badge tone={priorityTone[t.priority]}>{priorityLabel[t.priority]}</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-3">
                    {t.due_date ? (
                      <span className={cn("tabular", late && "font-medium text-danger")}>
                        {formatDate(t.due_date)}
                        {!done && `, ${relativeDay(t.due_date).toLowerCase()}`}
                      </span>
                    ) : (
                      "Sem prazo"
                    )}
                    {!hideLinks && t.client && (
                      <>
                        {" "}
                        para{" "}
                        <Link href={`/clientes/${t.client.id}`} className="text-ink-2 hover:text-brand hover:underline">
                          {t.client.name}
                        </Link>
                      </>
                    )}
                    {!hideLinks && t.process && (
                      <>
                        {" "}
                        em{" "}
                        <Link href={`/processos/${t.process.id}?aba=tarefas`} className="font-mono text-[13px] text-ink-2 hover:text-brand hover:underline">
                          {t.process.number ?? t.process.action_type ?? "processo"}
                        </Link>
                      </>
                    )}
                  </p>
                  {t.description && <p className="mt-1 line-clamp-2 text-sm text-ink-2">{t.description}</p>}
                </div>
                <div className="flex shrink-0 items-start gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    aria-label="Editar tarefa"
                    onClick={() =>
                      setEditing({
                        id: t.id,
                        title: t.title,
                        description: t.description,
                        due_date: t.due_date,
                        priority: t.priority,
                        status: t.status,
                        client_id: t.client?.id ?? null,
                        process_id: t.process?.id ?? null,
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <DeleteButton
                    action={deleteTaskAction.bind(null, t.id)}
                    title="Excluir tarefa?"
                    description={`A tarefa "${t.title}" será excluída definitivamente.`}
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    label={<Trash2 className="size-4" />}
                    aria-label="Excluir tarefa"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TaskModal
        open={creating}
        onClose={() => setCreating(false)}
        clients={clients}
        processes={processes}
        defaultProcessId={defaultProcessId}
        defaultClientId={defaultClientId}
      />
      <TaskModal open={editing !== null} onClose={() => setEditing(null)} clients={clients} processes={processes} task={editing ?? undefined} />
    </>
  );
}
