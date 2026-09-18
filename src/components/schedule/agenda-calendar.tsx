"use client";

import Link from "next/link";
import { useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { deleteAppointmentAction } from "@/lib/actions/schedule";
import { cn } from "@/lib/cn";
import type { AppointmentItem } from "@/lib/data/schedule";
import { dayOfMonth, isoDateInBrazil, labelLongDay, labelWeekday, timeInBrazil, todayISO } from "@/lib/dates";
import { appointmentKindLabel, appointmentStatusLabel, type Priority } from "@/lib/domain";
import { AppointmentModal, type AppointmentFormData } from "./appointment-modal";
import type { ClientOption, ProcessOption } from "./options";

export type AgendaView = "mes" | "semana" | "dia";

type AgendaDeadline = {
  id: string;
  title: string;
  due_date: string;
  priority: Priority;
  status: "pendente" | "concluido";
  process: { id: string; number: string | null } | null;
};

type Props = {
  view: AgendaView;
  date: string;
  days: string[];
  appointments: AppointmentItem[];
  deadlines: AgendaDeadline[];
  clients: ClientOption[];
  processes: ProcessOption[];
};

const KIND_STYLE: Record<string, string> = {
  audiencia: "border-l-brand bg-brand-soft text-brand",
  reuniao: "border-l-info bg-info-soft text-info",
  compromisso: "border-l-ink-3 bg-ink/[0.05] text-ink-2",
  outro: "border-l-ink-3 bg-ink/[0.05] text-ink-2",
};

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toFormData(a: AppointmentItem): AppointmentFormData {
  return {
    id: a.id,
    kind: a.kind,
    title: a.title,
    starts_at: a.starts_at,
    ends_at: a.ends_at,
    all_day: a.all_day,
    location: a.location,
    status: a.status,
    notes: a.notes,
    client_id: a.client?.id ?? null,
    process_id: a.process?.id ?? null,
  };
}

const timeLabel = (a: AppointmentItem) =>
  a.all_day ? "Dia inteiro" : `${timeInBrazil(a.starts_at)}${a.ends_at ? `–${timeInBrazil(a.ends_at)}` : ""}`;

export function AgendaCalendar({ view, date, days, appointments, deadlines, clients, processes }: Props) {
  const [creatingOn, setCreatingOn] = useState<string | null>(null);
  const [editing, setEditing] = useState<AppointmentFormData | null>(null);
  const today = todayISO();

  const byDay = new Map<string, AppointmentItem[]>();
  for (const a of appointments) {
    const key = isoDateInBrazil(a.starts_at);
    byDay.set(key, [...(byDay.get(key) ?? []), a]);
  }
  const deadlinesByDay = new Map<string, AgendaDeadline[]>();
  for (const d of deadlines) deadlinesByDay.set(d.due_date, [...(deadlinesByDay.get(d.due_date) ?? []), d]);

  /** Chip compacto de compromisso (mês e semana). */
  const chip = (a: AppointmentItem) => (
    <button
      key={a.id}
      type="button"
      onClick={() => setEditing(toFormData(a))}
      className={cn(
        "block w-full truncate rounded-[4px] border-l-2 px-1.5 py-0.5 text-left text-xs",
        KIND_STYLE[a.kind],
        a.status === "cancelado" && "line-through opacity-60",
      )}
      title={`${timeLabel(a)} ${a.title}`}
    >
      {!a.all_day && <span className="tabular font-medium">{timeInBrazil(a.starts_at)} </span>}
      {a.title}
    </button>
  );

  const deadlineChip = (d: AgendaDeadline) => (
    <Link
      key={d.id}
      href={d.process ? `/processos/${d.process.id}?aba=prazos` : "/prazos"}
      className={cn(
        "block truncate rounded-[4px] border border-dashed px-1.5 py-0.5 text-xs",
        d.status === "concluido"
          ? "border-line text-ink-3 line-through"
          : d.due_date < today
            ? "border-danger/50 text-danger"
            : "border-warning/50 text-warning",
      )}
      title={`Prazo: ${d.title}`}
    >
      Prazo: {d.title}
    </Link>
  );

  /** Lista detalhada de um dia (visões de dia e semana no celular). */
  const dayAgenda = (day: string, compact?: boolean) => {
    const items = byDay.get(day) ?? [];
    const dls = deadlinesByDay.get(day) ?? [];
    if (!items.length && !dls.length) {
      return compact ? <p className="px-5 py-3 text-sm text-ink-3">Nada agendado.</p> : (
        <EmptyState
          title="Nada agendado neste dia"
          action={
            <Button variant="secondary" onClick={() => setCreatingOn(day)}>
              <Plus className="size-4" aria-hidden />
              Agendar
            </Button>
          }
        />
      );
    }
    return (
      <ul className="divide-y divide-line">
        {dls.map((d) => (
          <li key={`d-${d.id}`} className="flex items-center gap-3 px-5 py-3">
            <span className="w-24 shrink-0 text-sm text-ink-3">Prazo</span>
            {deadlineChip(d)}
          </li>
        ))}
        {items.map((a) => (
          <li key={a.id} className="flex gap-3 px-5 py-3">
            <span className="tabular w-24 shrink-0 pt-0.5 text-sm text-ink-2">{timeLabel(a)}</span>
            <div className="min-w-0 flex-1">
              <button type="button" onClick={() => setEditing(toFormData(a))} className="text-left">
                <span className={cn("font-medium hover:text-brand hover:underline", a.status === "cancelado" && "text-ink-3 line-through")}>
                  {a.title}
                </span>
              </button>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-3">
                <Badge tone={a.kind === "audiencia" ? "brand" : a.kind === "reuniao" ? "info" : "neutral"}>{appointmentKindLabel[a.kind]}</Badge>
                {a.status !== "agendado" && <Badge>{appointmentStatusLabel[a.status]}</Badge>}
                {a.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden />
                    {a.location}
                  </span>
                )}
                {a.client && (
                  <Link href={`/clientes/${a.client.id}`} className="hover:text-brand hover:underline">
                    {a.client.name}
                  </Link>
                )}
                {a.process && (
                  <Link href={`/processos/${a.process.id}`} className="font-mono text-[13px] hover:text-brand hover:underline">
                    {a.process.number ?? "processo"}
                  </Link>
                )}
              </div>
            </div>
            <DeleteButton
              action={deleteAppointmentAction.bind(null, a.id)}
              title="Excluir compromisso?"
              description={`"${a.title}" será excluído da agenda.`}
              variant="ghost"
              size="sm"
              className="size-8 shrink-0 px-0"
              label={<Trash2 className="size-4" />}
              aria-label="Excluir compromisso"
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      <div className="flex items-center justify-end border-b border-line px-5 py-3">
        <Button size="sm" onClick={() => setCreatingOn(view === "dia" ? date : today)}>
          <Plus className="size-4" aria-hidden />
          Novo compromisso
        </Button>
      </div>

      {view === "mes" && (
        <div>
          <div className="grid grid-cols-7 border-b border-line bg-subtle text-center text-xs text-ink-3">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-2">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day, i) => {
              const items = byDay.get(day) ?? [];
              const dls = deadlinesByDay.get(day) ?? [];
              const inMonth = day.slice(0, 7) === date.slice(0, 7);
              const total = items.length + dls.length;
              return (
                <div
                  key={day}
                  className={cn(
                    "group relative min-h-16 border-line p-1 md:min-h-28 md:p-1.5",
                    i % 7 !== 6 && "border-r",
                    i < 35 && "border-b",
                    !inMonth && "bg-subtle/70",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/agenda?visao=dia&data=${day}`}
                      className={cn(
                        "tabular grid size-7 place-items-center rounded-full text-sm",
                        day === today ? "bg-brand font-semibold text-white" : inMonth ? "text-ink hover:bg-ink/5" : "text-ink-3",
                      )}
                      aria-label={labelLongDay(day)}
                    >
                      {dayOfMonth(day)}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCreatingOn(day)}
                      className="hidden size-6 place-items-center rounded-control text-ink-3 hover:bg-ink/5 hover:text-ink md:group-hover:grid md:focus-visible:grid"
                      aria-label={`Agendar em ${labelLongDay(day)}`}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  {/* Celular: só marcadores; toque no dia abre a visão do dia. */}
                  {total > 0 && (
                    <Link href={`/agenda?visao=dia&data=${day}`} className="mt-1 flex flex-wrap gap-0.5 px-1 md:hidden" aria-label={`${total} itens`}>
                      {dls.map((d) => (
                        <span key={d.id} className={cn("size-1.5 rounded-full", d.due_date < today && d.status === "pendente" ? "bg-danger" : "bg-warning")} />
                      ))}
                      {items.map((a) => (
                        <span key={a.id} className={cn("size-1.5 rounded-full", a.kind === "audiencia" ? "bg-brand" : "bg-info")} />
                      ))}
                    </Link>
                  )}
                  <div className="mt-1 hidden space-y-0.5 md:block">
                    {dls.slice(0, 2).map(deadlineChip)}
                    {items.slice(0, Math.max(0, 3 - Math.min(dls.length, 2))).map(chip)}
                    {total > 3 && (
                      <Link href={`/agenda?visao=dia&data=${day}`} className="block px-1.5 text-xs font-medium text-ink-3 hover:text-brand">
                        +{total - 3} mais
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "semana" && (
        <>
          <div className="hidden grid-cols-7 md:grid">
            {days.map((day, i) => {
              const items = byDay.get(day) ?? [];
              const dls = deadlinesByDay.get(day) ?? [];
              return (
                <div key={day} className={cn("min-h-64 border-line", i < 6 && "border-r")}>
                  <div className={cn("flex items-center justify-between border-b border-line px-2 py-2", day === today && "bg-brand-soft")}>
                    <Link href={`/agenda?visao=dia&data=${day}`} className="text-sm hover:text-brand">
                      <span className="text-ink-3">{labelWeekday(day)} </span>
                      <span className={cn("tabular font-semibold", day === today && "text-brand")}>{dayOfMonth(day)}</span>
                    </Link>
                    <button type="button" onClick={() => setCreatingOn(day)} className="grid size-6 place-items-center rounded-control text-ink-3 hover:bg-ink/5" aria-label={`Agendar em ${labelLongDay(day)}`}>
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1 p-1.5">
                    {dls.map(deadlineChip)}
                    {items.map(chip)}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="divide-y divide-line md:hidden">
            {days.map((day) => (
              <section key={day}>
                <h3 className={cn("bg-subtle px-5 py-2 text-sm font-medium", day === today && "text-brand")}>{labelLongDay(day)}</h3>
                {dayAgenda(day, true)}
              </section>
            ))}
          </div>
        </>
      )}

      {view === "dia" && dayAgenda(date)}

      <AppointmentModal open={creatingOn !== null} onClose={() => setCreatingOn(null)} clients={clients} processes={processes} defaultDate={creatingOn ?? undefined} />
      <AppointmentModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        clients={clients}
        processes={processes}
        appointment={editing ?? undefined}
      />
    </>
  );
}
