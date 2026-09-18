"use client";

import Link from "next/link";
import { useState } from "react";
import { FormMessage, SubmitButton } from "@/components/forms/form-parts";
import { useFormAction } from "@/components/forms/use-form-action";
import { FormSection } from "@/components/forms/form-section";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { formatCnj } from "@/lib/br";
import { processStatusLabel, type Process } from "@/lib/domain";
import type { FormState } from "@/lib/form-state";
import { PRACTICE_AREAS, PROCESS_STATUSES } from "@/lib/validation/process";

type ProcessFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  process?: Process;
  clients: { id: string; name: string; status: string }[];
  defaultClientId?: string;
  cancelHref: string;
  submitLabel: string;
};

const COURTS = ["TJSP", "TJRJ", "TJMG", "TJRS", "TJPR", "TRT-2", "TRT-15", "TRF-1", "TRF-3", "STJ", "STF", "TST", "JEF"];

export function ProcessForm({ action, process, clients, defaultClientId, cancelHref, submitLabel }: ProcessFormProps) {
  const { state, pending, formProps } = useFormAction(action);
  const errors = state.fieldErrors ?? {};
  const val = (key: keyof Process) => state.values?.[key] ?? (process?.[key] as string | null | undefined) ?? "";
  const [number, setNumber] = useState(process?.number ?? "");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form {...formProps} noValidate>
      <FormMessage state={state} className="mb-4" />
      <Card>
        <FormSection title="Processo">
          <Field label="Cliente" error={errors.client_id} required className="sm:col-span-2">
            {(p) => (
              <Select {...p} name="client_id" defaultValue={val("client_id") || defaultClientId || ""} required>
                <option value="" disabled>
                  Selecione o cliente
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.status === "inativo" ? " (inativo)" : ""}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Número (CNJ)" hint="Deixe em branco se ainda não foi distribuído." error={errors.number}>
            {(p) => (
              <Input
                {...p}
                name="number"
                inputMode="numeric"
                value={number}
                onChange={(e) => setNumber(formatCnj(e.target.value))}
                placeholder="0000000-00.0000.0.00.0000"
                className="font-mono text-[14px]"
              />
            )}
          </Field>
          <Field label="Status" error={errors.status}>
            {(p) => (
              <Select {...p} name="status" defaultValue={val("status") || "ativo"}>
                {PROCESS_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {processStatusLabel[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Parte contrária" error={errors.opposing_party} className="sm:col-span-2">
            {(p) => <Input {...p} name="opposing_party" defaultValue={val("opposing_party")} maxLength={200} />}
          </Field>
          <Field label="Área jurídica" error={errors.practice_area}>
            {(p) => (
              <Select {...p} name="practice_area" defaultValue={val("practice_area")}>
                <option value="">Selecione</option>
                {PRACTICE_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Tipo de ação" error={errors.action_type}>
            {(p) => <Input {...p} name="action_type" defaultValue={val("action_type")} maxLength={120} placeholder="Ex.: Ação de cobrança" />}
          </Field>
          <Field label="Data de entrada" error={errors.filed_at}>
            {(p) => <DateInput {...p} name="filed_at" defaultValue={val("filed_at")} max={today} />}
          </Field>
        </FormSection>

        <FormSection title="Juízo">
          <Field label="Tribunal" error={errors.court}>
            {(p) => <Input {...p} name="court" defaultValue={val("court")} maxLength={120} list="courts" placeholder="Ex.: TJSP" />}
          </Field>
          <datalist id="courts">
            {COURTS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Field label="Comarca" error={errors.district}>
            {(p) => <Input {...p} name="district" defaultValue={val("district")} maxLength={120} />}
          </Field>
          <Field label="Vara" error={errors.court_division} className="sm:col-span-2">
            {(p) => <Input {...p} name="court_division" defaultValue={val("court_division")} maxLength={120} placeholder="Ex.: 2ª Vara Cível" />}
          </Field>
        </FormSection>

        <FormSection title="Observações" description="Anotações internas sobre o caso.">
          <Field label="Observações" error={errors.notes} className="sm:col-span-2">
            {(p) => <Textarea {...p} name="notes" defaultValue={val("notes")} maxLength={5000} rows={4} />}
          </Field>
        </FormSection>
      </Card>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonClasses("secondary")}>
          Cancelar
        </Link>
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
