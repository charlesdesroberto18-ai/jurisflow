"use client";

import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { ClientOptions, ProcessOptions, type ClientOption, type ProcessOption } from "@/components/schedule/options";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveContractAction } from "@/lib/actions/finance";
import { todayISO } from "@/lib/dates";
import { contractStatusLabel } from "@/lib/domain";
import { CONTRACT_STATUSES, moneyInputValue, PAYMENT_METHODS } from "@/lib/validation/finance";
import { MoneyInput } from "./money-input";

export type ContractFormData = {
  id: string;
  client_id: string;
  process_id: string | null;
  type: string;
  start_date: string;
  end_date: string | null;
  amount: number | null;
  payment_method: string | null;
  status: string;
  notes: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  processes: ProcessOption[];
  contract?: ContractFormData;
  defaultClientId?: string;
};

const CONTRACT_TYPES = [
  "Honorários contratuais",
  "Honorários de êxito",
  "Assessoria jurídica mensal",
  "Consultoria",
  "Prestação de serviços advocatícios",
];

export function ContractModal({ open, onClose, clients, processes, contract: c, defaultClientId }: Props) {
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={c ? "Editar contrato" : "Novo contrato"}
      submitLabel={c ? "Salvar contrato" : "Cadastrar contrato"}
      action={saveContractAction.bind(null, c?.id ?? null)}
      size="lg"
    >
      {(state) => {
        const e = state.fieldErrors ?? {};
        return (
          <>
            <Field label="Cliente" error={e.client_id} required>
              {(p) => (
                <Select {...p} name="client_id" defaultValue={fieldValue(state, "client_id", c?.client_id ?? defaultClientId)}>
                  <option value="" disabled>
                    Selecione o cliente
                  </option>
                  <ClientOptions clients={clients} />
                </Select>
              )}
            </Field>
            <Field label="Processo" hint="Opcional." error={e.process_id}>
              {(p) => (
                <Select {...p} name="process_id" defaultValue={fieldValue(state, "process_id", c?.process_id)}>
                  <ProcessOptions processes={processes} />
                </Select>
              )}
            </Field>
            <Field label="Tipo de contrato" error={e.type} required className="sm:col-span-2">
              {(p) => (
                <Input {...p} name="type" maxLength={120} list="contract-types" placeholder="Ex.: Honorários contratuais" defaultValue={fieldValue(state, "type", c?.type)} />
              )}
            </Field>
            <datalist id="contract-types">
              {CONTRACT_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <Field label="Início" error={e.start_date} required>
              {(p) => <DateInput {...p} name="start_date" defaultValue={fieldValue(state, "start_date", c?.start_date ?? todayISO())} />}
            </Field>
            <Field label="Fim" hint="Em branco para prazo indeterminado." error={e.end_date}>
              {(p) => <DateInput {...p} name="end_date" defaultValue={fieldValue(state, "end_date", c?.end_date)} />}
            </Field>
            <Field label="Valor total" error={e.amount}>
              {(p) => <MoneyInput {...p} name="amount" defaultValue={fieldValue(state, "amount", c?.amount != null ? moneyInputValue(c.amount) : "")} />}
            </Field>
            <Field label="Forma de pagamento" error={e.payment_method}>
              {(p) => (
                <Input {...p} name="payment_method" maxLength={120} list="payment-methods" placeholder="Ex.: 6 parcelas via Pix" defaultValue={fieldValue(state, "payment_method", c?.payment_method)} />
              )}
            </Field>
            <datalist id="payment-methods">
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <Field label="Status" error={e.status}>
              {(p) => (
                <Select {...p} name="status" defaultValue={fieldValue(state, "status", c?.status ?? "ativo")}>
                  {CONTRACT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {contractStatusLabel[s]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Observações" error={e.notes} className="sm:col-span-2">
              {(p) => <Textarea {...p} name="notes" rows={3} maxLength={5000} defaultValue={fieldValue(state, "notes", c?.notes)} />}
            </Field>
          </>
        );
      }}
    </FormModal>
  );
}
