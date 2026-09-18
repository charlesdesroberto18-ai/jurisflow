"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { deleteDeadlineAction, setDeadlineDoneAction } from "@/lib/actions/schedule";
import { cn } from "@/lib/cn";
import type { DeadlineItem } from "@/lib/data/schedule";
import { relativeDay } from "@/lib/dates";
import { deadlineSituation, priorityLabel, priorityTone } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { DateBlock } from "./date-block";
import { DeadlineModal, type DeadlineFormData } from "./deadline-modal";
import type { ProcessOption } from "./options";

type Props = {
  deadlines: DeadlineItem[];
  processes: ProcessOption[];
  defaultProcessId?: string;
  /** Oculta o processo em cada linha (quando a lista já está dentro de um processo). */
  hideProcess?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

function ToggleDone({ id, done }: { id: string; done: boolean }) {
  const [pending, start] = useTransition();
  const { show } = useToast();
  return (
    <Button
      variant={done ? "ghost" : "secondary"}
      size="sm"
      loading={pending}
      onClick={() =>
        start(async () => {
          const r = await setDeadlineDoneAction(id, !done);
          if (r.message) show(r.message, r.status === "error" ? "error" : "success");
        })
      }
      aria-label={done ? "Reabrir prazo" : "Concluir prazo"}
    >
      {!pending && (done ? <RotateCcw className="size-4" /> : <Check className="size-4" />)}
      <span className="hidden sm:inline">{done ? "Reabrir" : "Concluir"}</span>
    </Button>
  );
}

export function DeadlineList({ deadlines, processes, defaultProcessId, hideProcess, emptyTitle, emptyDescription }: Props) {
  const [editing, setEditing] = useState<DeadlineFormData | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{deadlines.length === 1 ? "1 prazo" : `${deadlines.length} prazos`}</p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Novo prazo
        </Button>
      </div>

      {deadlines.length === 0 ? (
        <EmptyState title={emptyTitle ?? "Nenhum prazo"} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-line">
          {deadlines.map((d) => {
            const done = d.status === "concluido";
            const s = deadlineSituation(d.status, d.due_date);
            return (
              <li key={d.id} className="flex gap-4 px-5 py-4">
                <DateBlock date={d.due_date} done={done} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("font-medium", done && "text-ink-3 line-through")}>{d.title}</p>
                    <Badge tone={s.tone}>{s.label}</Badge>
                    {!done && d.priority !== "media" && <Badge tone={priorityTone[d.priority]}>{priorityLabel[d.priority]}</Badge>}
                  </div>
                  <p className="mt-0.5 text-sm text-ink-3">
                    <span className="tabular">{formatDate(d.due_date)}</span>
                    {!done && <span>, {relativeDay(d.due_date).toLowerCase()}</span>}
                    {!hideProcess && d.process && (
                      <>
                        {" "}
                        em{" "}
                        <Link href={`/processos/${d.process.id}?aba=prazos`} className="font-mono text-[13px] text-ink-2 hover:text-brand hover:underline">
                          {d.process.number ?? d.process.action_type ?? "processo sem número"}
                        </Link>
                        {d.process.client && <span> ({d.process.client.name})</span>}
                      </>
                    )}
                  </p>
                  {d.description && <p className="mt-1 line-clamp-2 text-sm text-ink-2">{d.description}</p>}
                </div>
                <div className="flex shrink-0 items-start gap-1">
                  <ToggleDone id={d.id} done={done} />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    aria-label="Editar prazo"
                    onClick={() =>
                      setEditing({
                        id: d.id,
                        title: d.title,
                        description: d.description,
                        due_date: d.due_date,
                        priority: d.priority,
                        process_id: d.process?.id ?? null,
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <DeleteButton
                    action={deleteDeadlineAction.bind(null, d.id)}
                    title="Excluir prazo?"
                    description={`O prazo "${d.title}" será excluído definitivamente.`}
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    label={<Trash2 className="size-4" />}
                    aria-label="Excluir prazo"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <DeadlineModal open={creating} onClose={() => setCreating(false)} processes={processes} defaultProcessId={defaultProcessId} />
      <DeadlineModal open={editing !== null} onClose={() => setEditing(null)} processes={processes} deadline={editing ?? undefined} />
    </>
  );
}
