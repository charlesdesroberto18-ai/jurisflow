"use client";

import { useState } from "react";
import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { ClientOptions, processLabel, type ClientOption, type ProcessOption } from "@/components/schedule/options";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveCommunicationAction } from "@/lib/actions/communications";
import { isoDateInBrazil, timeInBrazil, todayISO } from "@/lib/dates";
import { channelLabel } from "@/lib/domain";
import type { FormState } from "@/lib/form-state";
import { CHANNELS } from "@/lib/validation/communication";

export type CommunicationFormData = {
  id: string;
  client_id: string;
  process_id: string | null;
  channel: string;
  occurred_at: string;
  subject: string;
  description: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  processes: ProcessOption[];
  communication?: CommunicationFormData;
  defaultClientId?: string;
};

export function CommunicationModal(props: Props) {
  const { open, onClose, communication } = props;
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={communication ? "Editar atendimento" : "Registrar atendimento"}
      submitLabel={communication ? "Salvar" : "Registrar"}
      action={saveCommunicationAction.bind(null, communication?.id ?? null)}
    >
      {(state) => <CommunicationFields {...props} state={state} />}
    </FormModal>
  );
}

function CommunicationFields({ state, clients, processes, communication: c, defaultClientId }: Props & { state: FormState }) {
  const e = state.fieldErrors ?? {};
  const [clientId, setClientId] = useState(fieldValue(state, "client_id", c?.client_id ?? defaultClientId));
  const clientProcesses = processes.filter((p) => p.client_id === clientId);
  const now = new Date().toISOString();
  const today = todayISO();

  return (
    <>
      <Field label="Cliente" error={e.client_id} required>
        {(p) => (
          <Select {...p} name="client_id" value={clientId} onChange={(ev) => setClientId(ev.target.value)}>
            <option value="" disabled>
              Selecione o cliente
            </option>
            <ClientOptions clients={clients} />
          </Select>
        )}
      </Field>
      <Field label="Processo" hint={clientId && !clientProcesses.length ? "Este cliente não tem processos." : undefined} error={e.process_id}>
        {(p) => (
          <Select {...p} name="process_id" key={clientId} defaultValue={fieldValue(state, "process_id", c?.process_id)} disabled={!clientProcesses.length}>
            <option value="">Nenhum</option>
            {clientProcesses.map((proc) => (
              <option key={proc.id} value={proc.id}>
                {processLabel(proc)}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Tipo de contato" error={e.channel} required>
        {(p) => (
          <Select {...p} name="channel" defaultValue={fieldValue(state, "channel", c?.channel ?? "whatsapp")}>
            {CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {channelLabel[ch]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-[1fr_110px] gap-3">
        <Field label="Data" error={e.date} required>
          {(p) => <DateInput {...p} name="date" max={today} defaultValue={fieldValue(state, "date", c ? isoDateInBrazil(c.occurred_at) : today)} />}
        </Field>
        <Field label="Hora" error={e.time} required>
          {(p) => <Input {...p} type="time" name="time" defaultValue={fieldValue(state, "time", timeInBrazil(c?.occurred_at ?? now))} />}
        </Field>
      </div>
      <Field label="Assunto" error={e.subject} required className="sm:col-span-2">
        {(p) => <Input {...p} name="subject" maxLength={200} placeholder="Ex.: Dúvida sobre a audiência" defaultValue={fieldValue(state, "subject", c?.subject)} />}
      </Field>
      <Field label="Descrição" hint="O que foi conversado e combinado." error={e.description} className="sm:col-span-2">
        {(p) => <Textarea {...p} name="description" rows={4} maxLength={5000} defaultValue={fieldValue(state, "description", c?.description)} />}
      </Field>
    </>
  );
}
