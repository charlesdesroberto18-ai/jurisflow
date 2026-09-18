"use client";

import { useState } from "react";
import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { ClientOptions, ProcessOptions, type ClientOption, type ProcessOption } from "@/components/schedule/options";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveTransactionAction } from "@/lib/actions/finance";
import type { ContractOption } from "@/lib/data/documents";
import { todayISO } from "@/lib/dates";
import { transactionKindLabel } from "@/lib/domain";
import type { FormState } from "@/lib/form-state";
import { moneyInputValue, TRANSACTION_KINDS } from "@/lib/validation/finance";
import { MoneyInput } from "./money-input";

export type TransactionFormData = {
  id: string;
  kind: string;
  description: string;
  amount: number;
  due_date: string;
  status: string;
  paid_on: string | null;
  notes: string | null;
  client_id: string | null;
  process_id: string | null;
  contract_id: string | null;
};

export type TransactionDefaults = { clientId?: string; processId?: string; contractId?: string; kind?: string; installments?: boolean };

type Props = {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  processes: ProcessOption[];
  contracts: ContractOption[];
  transaction?: TransactionFormData;
  defaults?: TransactionDefaults;
};

const STATUS_LABEL = { pendente: "Pendente", pago: "Pago", cancelado: "Cancelado" } as const;

export function TransactionModal(props: Props) {
  const { open, onClose, transaction } = props;
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={transaction ? "Editar lançamento" : "Novo lançamento"}
      submitLabel={transaction ? "Salvar" : "Lançar"}
      action={saveTransactionAction.bind(null, transaction?.id ?? null)}
    >
      {(state) => <TransactionFields {...props} state={state} />}
    </FormModal>
  );
}

function TransactionFields({ state, clients, processes, contracts, transaction: t, defaults }: Props & { state: FormState }) {
  const e = state.fieldErrors ?? {};
  const [status, setStatus] = useState(fieldValue(state, "status", t?.status ?? "pendente"));
  const [installments, setInstallments] = useState(defaults?.installments ? "2" : "1");
  const parcelado = !t && Number(installments) > 1;

  return (
    <>
      <Field label="Tipo" error={e.kind}>
        {(p) => (
          <Select {...p} name="kind" defaultValue={fieldValue(state, "kind", t?.kind ?? defaults?.kind ?? "honorario")} disabled={parcelado}>
            {TRANSACTION_KINDS.map((k) => (
              <option key={k} value={k}>
                {transactionKindLabel[k]}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {parcelado && <input type="hidden" name="kind" value="parcela" />}
      {!t ? (
        <Field label="Parcelas" hint="1 = lançamento único; mais de 1 gera parcelas mensais." error={e.installments}>
          {(p) => (
            <Input {...p} name="installments" type="number" min={1} max={60} value={installments} onChange={(ev) => setInstallments(ev.target.value)} />
          )}
        </Field>
      ) : (
        <div className="hidden sm:block" />
      )}
      <Field label="Descrição" error={e.description} required className="sm:col-span-2">
        {(p) => <Input {...p} name="description" maxLength={200} placeholder="Ex.: Honorários iniciais" defaultValue={fieldValue(state, "description", t?.description)} />}
      </Field>
      <Field label={parcelado ? "Valor de cada parcela" : "Valor"} error={e.amount} required>
        {(p) => <MoneyInput {...p} name="amount" defaultValue={fieldValue(state, "amount", t ? moneyInputValue(t.amount) : "")} />}
      </Field>
      <Field label={parcelado ? "Primeiro vencimento" : "Vencimento"} error={e.due_date} required>
        {(p) => <DateInput {...p} name="due_date" defaultValue={fieldValue(state, "due_date", t?.due_date ?? todayISO())} />}
      </Field>
      {!parcelado && (
        <Field label="Situação" error={e.status}>
          {(p) => (
            <Select {...p} name="status" value={status} onChange={(ev) => setStatus(ev.target.value)}>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          )}
        </Field>
      )}
      {parcelado && <input type="hidden" name="status" value="pendente" />}
      {!parcelado && status === "pago" ? (
        <Field label="Pago em" error={e.paid_on} required>
          {(p) => <DateInput {...p} name="paid_on" defaultValue={fieldValue(state, "paid_on", t?.paid_on ?? todayISO())} />}
        </Field>
      ) : (
        <input type="hidden" name="paid_on" value="" />
      )}
      <Field label="Cliente" error={e.client_id}>
        {(p) => (
          <Select {...p} name="client_id" defaultValue={fieldValue(state, "client_id", t?.client_id ?? defaults?.clientId)}>
            <ClientOptions clients={clients} />
          </Select>
        )}
      </Field>
      <Field label="Processo" error={e.process_id}>
        {(p) => (
          <Select {...p} name="process_id" defaultValue={fieldValue(state, "process_id", t?.process_id ?? defaults?.processId)}>
            <ProcessOptions processes={processes} />
          </Select>
        )}
      </Field>
      <Field label="Contrato" error={e.contract_id} className="sm:col-span-2">
        {(p) => (
          <Select {...p} name="contract_id" defaultValue={fieldValue(state, "contract_id", t?.contract_id ?? defaults?.contractId)}>
            <option value="">Nenhum</option>
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.type} ({c.client_name})
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field label="Observações" error={e.notes} className="sm:col-span-2">
        {(p) => <Textarea {...p} name="notes" rows={2} maxLength={2000} defaultValue={fieldValue(state, "notes", t?.notes)} />}
      </Field>
    </>
  );
}
