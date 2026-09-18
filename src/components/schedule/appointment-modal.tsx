"use client";

import { useState } from "react";
import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveAppointmentAction } from "@/lib/actions/schedule";
import { appointmentKindLabel, appointmentStatusLabel } from "@/lib/domain";
import { isoDateInBrazil, timeInBrazil } from "@/lib/dates";
import { APPOINTMENT_KINDS, APPOINTMENT_STATUSES } from "@/lib/validation/schedule";
import { ClientOptions, ProcessOptions, type ClientOption, type ProcessOption } from "./options";

export type AppointmentFormData = {
  id: string;
  kind: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  location: string | null;
  status: string;
  notes: string | null;
  client_id: string | null;
  process_id: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  processes: ProcessOption[];
  appointment?: AppointmentFormData;
  defaultDate?: string;
  defaultKind?: string;
  defaultProcessId?: string;
};

export function AppointmentModal(props: Props) {
  const { open, onClose, appointment } = props;
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={appointment ? "Editar compromisso" : "Novo compromisso"}
      description={appointment ? undefined : "Horários no fuso de Brasília."}
      submitLabel={appointment ? "Salvar" : "Agendar"}
      action={saveAppointmentAction.bind(null, appointment?.id ?? null)}
    >
      {(state) => <AppointmentFields {...props} state={state} />}
    </FormModal>
  );
}

function AppointmentFields({
  state,
  clients,
  processes,
  appointment: a,
  defaultDate,
  defaultKind,
  defaultProcessId,
}: Props & { state: Parameters<typeof fieldValue>[0] }) {
  const e = state.fieldErrors ?? {};
  const [allDay, setAllDay] = useState(
    state.status === "error" && state.values ? state.values.all_day === "on" : (a?.all_day ?? false),
  );

  return (
    <>
      <Field label="Tipo" error={e.kind}>
        {(p) => (
          <Select {...p} name="kind" defaultValue={fieldValue(state, "kind", a?.kind ?? defaultKind ?? "compromisso")}>
            {APPOINTMENT_KINDS.map((k) => (
              <option key={k} value={k}>
                {appointmentKindLabel[k]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Situação" error={e.status}>
        {(p) => (
          <Select {...p} name="status" defaultValue={fieldValue(state, "status", a?.status ?? "agendado")}>
            {APPOINTMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {appointmentStatusLabel[s]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Título" error={e.title} required className="sm:col-span-2">
        {(p) => <Input {...p} name="title" maxLength={200} placeholder="Ex.: Audiência de conciliação" defaultValue={fieldValue(state, "title", a?.title)} />}
      </Field>
      <Field label="Data" error={e.date} required>
        {(p) => <DateInput {...p} name="date" defaultValue={fieldValue(state, "date", a ? isoDateInBrazil(a.starts_at) : defaultDate)} />}
      </Field>
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm">
        <input
          type="checkbox"
          name="all_day"
          checked={allDay}
          onChange={(ev) => setAllDay(ev.target.checked)}
          className="size-4 accent-brand"
        />
        Dia inteiro
      </label>
      {!allDay && (
        <>
          <Field label="Início" error={e.start_time} required>
            {(p) => (
              <Input {...p} type="time" name="start_time" defaultValue={fieldValue(state, "start_time", a && !a.all_day ? timeInBrazil(a.starts_at) : "09:00")} />
            )}
          </Field>
          <Field label="Fim" error={e.end_time}>
            {(p) => <Input {...p} type="time" name="end_time" defaultValue={fieldValue(state, "end_time", a?.ends_at ? timeInBrazil(a.ends_at) : "")} />}
          </Field>
        </>
      )}
      {allDay && (
        <>
          <input type="hidden" name="start_time" value="" />
          <input type="hidden" name="end_time" value="" />
        </>
      )}
      <Field label="Local" error={e.location} className="sm:col-span-2">
        {(p) => <Input {...p} name="location" maxLength={300} placeholder="Fórum, sala, videochamada…" defaultValue={fieldValue(state, "location", a?.location)} />}
      </Field>
      <Field label="Cliente" error={e.client_id}>
        {(p) => (
          <Select {...p} name="client_id" defaultValue={fieldValue(state, "client_id", a?.client_id)}>
            <ClientOptions clients={clients} />
          </Select>
        )}
      </Field>
      <Field label="Processo" error={e.process_id}>
        {(p) => (
          <Select {...p} name="process_id" defaultValue={fieldValue(state, "process_id", a?.process_id ?? defaultProcessId)}>
            <ProcessOptions processes={processes} />
          </Select>
        )}
      </Field>
      <Field label="Observações" error={e.notes} className="sm:col-span-2">
        {(p) => <Textarea {...p} name="notes" rows={3} maxLength={5000} defaultValue={fieldValue(state, "notes", a?.notes)} />}
      </Field>
    </>
  );
}
