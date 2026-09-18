"use client";

import { useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { deleteAppointmentAction } from "@/lib/actions/schedule";
import { cn } from "@/lib/cn";
import type { AppointmentItem } from "@/lib/data/schedule";
import { isoDateInBrazil, relativeDay } from "@/lib/dates";
import { appointmentStatusLabel } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { AppointmentModal, type AppointmentFormData } from "./appointment-modal";
import { DateBlock } from "./date-block";
import type { ClientOption, ProcessOption } from "./options";

type Props = { hearings: AppointmentItem[]; processId: string; clients: ClientOption[]; processes: ProcessOption[] };

/** Audiências de um processo, com cadastro já vinculado a ele. */
export function HearingList({ hearings, processId, clients, processes }: Props) {
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AppointmentFormData | null>(null);
  const now = new Date().toISOString();

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{hearings.length === 1 ? "1 audiência" : `${hearings.length} audiências`}</p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Nova audiência
        </Button>
      </div>
      {hearings.length === 0 ? (
        <EmptyState title="Nenhuma audiência neste processo" description="Audiências cadastradas aqui também aparecem na agenda." />
      ) : (
        <ul className="divide-y divide-line">
          {hearings.map((h) => {
            const day = isoDateInBrazil(h.starts_at);
            const past = h.starts_at < now;
            return (
              <li key={h.id} className="flex gap-4 px-5 py-4">
                <DateBlock date={day} done={past || h.status !== "agendado"} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("font-medium", h.status === "cancelado" && "text-ink-3 line-through")}>{h.title}</p>
                    <Badge tone={h.status === "agendado" ? (past ? "neutral" : "info") : "neutral"}>
                      {h.status === "agendado" && !past ? relativeDay(day) : appointmentStatusLabel[h.status]}
                    </Badge>
                  </div>
                  <p className="tabular mt-0.5 text-sm text-ink-3">{formatDateTime(h.starts_at)}</p>
                  {h.location && (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-ink-2">
                      <MapPin className="size-3.5" aria-hidden />
                      {h.location}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-start gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    aria-label="Editar audiência"
                    onClick={() =>
                      setEditing({
                        id: h.id,
                        kind: h.kind,
                        title: h.title,
                        starts_at: h.starts_at,
                        ends_at: h.ends_at,
                        all_day: h.all_day,
                        location: h.location,
                        status: h.status,
                        notes: h.notes,
                        client_id: h.client?.id ?? null,
                        process_id: h.process?.id ?? null,
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <DeleteButton
                    action={deleteAppointmentAction.bind(null, h.id)}
                    title="Excluir audiência?"
                    description={`"${h.title}" será excluída da agenda.`}
                    variant="ghost"
                    size="sm"
                    className="size-8 px-0"
                    label={<Trash2 className="size-4" />}
                    aria-label="Excluir audiência"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <AppointmentModal
        open={creating}
        onClose={() => setCreating(false)}
        clients={clients}
        processes={processes}
        defaultKind="audiencia"
        defaultProcessId={processId}
      />
      <AppointmentModal open={editing !== null} onClose={() => setEditing(null)} clients={clients} processes={processes} appointment={editing ?? undefined} />
    </>
  );
}
