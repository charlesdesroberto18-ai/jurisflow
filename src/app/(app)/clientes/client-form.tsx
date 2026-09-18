"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { FormMessage, SubmitButton } from "@/components/forms/form-parts";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { formatCep, formatCnpj, formatCpf, formatPhone, UFS } from "@/lib/br";
import { cn } from "@/lib/cn";
import type { Client, ClientType } from "@/lib/domain";
import { initialFormState, type FormState } from "@/lib/form-state";

type ClientFormProps = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  client?: Client;
  cancelHref: string;
  submitLabel: string;
};

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-4 border-b border-line px-5 py-6 last:border-b-0 md:grid-cols-[200px_1fr]">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </div>
  );
}

export function ClientForm({ action, client, cancelHref, submitLabel }: ClientFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const errors = state.fieldErrors ?? {};
  const v = state.values;
  // Valor atual: o último enviado (após erro) ou o do cliente em edição.
  const val = (key: keyof Client) => v?.[key] ?? (client?.[key] as string | null | undefined) ?? "";

  const [type, setType] = useState<ClientType>((client?.type as ClientType) ?? "pf");
  const formatDoc = type === "pj" ? formatCnpj : formatCpf;
  const [documentValue, setDocumentValue] = useState(client?.document ? formatDoc(client.document) : "");
  const [phone, setPhone] = useState(formatPhone(client?.phone ?? ""));
  const [whatsapp, setWhatsapp] = useState(formatPhone(client?.whatsapp ?? ""));
  const [cep, setCep] = useState(formatCep(client?.zip_code ?? ""));

  return (
    <form action={formAction} noValidate>
      <FormMessage state={state} className="mb-4" />
      <Card>
        <Section title="Identificação">
          <fieldset className="sm:col-span-2">
            <legend className="mb-1.5 text-sm font-medium">Tipo</legend>
            <div className="inline-flex rounded-control border border-line-strong bg-subtle p-0.5">
              {(["pf", "pj"] as const).map((t) => (
                <label
                  key={t}
                  className={cn(
                    "cursor-pointer rounded-[5px] px-3.5 py-1.5 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand",
                    type === t ? "bg-surface font-medium text-ink shadow-[0_1px_2px_rgb(26_33_30/0.08)]" : "text-ink-2 hover:text-ink",
                  )}
                >
                  <input
                    type="radio"
                    name="type"
                    value={t}
                    checked={type === t}
                    onChange={() => {
                      setType(t);
                      setDocumentValue("");
                    }}
                    className="sr-only"
                  />
                  {t === "pf" ? "Pessoa física" : "Pessoa jurídica"}
                </label>
              ))}
            </div>
          </fieldset>

          <Field label={type === "pf" ? "Nome completo" : "Razão social"} error={errors.name} required className="sm:col-span-2">
            {(p) => <Input {...p} name="name" defaultValue={val("name")} maxLength={160} autoComplete="off" required />}
          </Field>

          <Field label={type === "pf" ? "CPF" : "CNPJ"} error={errors.document}>
            {(p) => (
              <Input
                {...p}
                name="document"
                inputMode="numeric"
                value={documentValue}
                onChange={(e) => setDocumentValue(formatDoc(e.target.value))}
                placeholder={type === "pf" ? "000.000.000-00" : "00.000.000/0000-00"}
              />
            )}
          </Field>

          {type === "pf" ? (
            <Field label="Data de nascimento" error={errors.birth_date}>
              {(p) => <DateInput {...p} name="birth_date" defaultValue={val("birth_date")} max={new Date().toISOString().slice(0, 10)} />}
            </Field>
          ) : (
            <div className="hidden sm:block" />
          )}

          <Field label="Status" error={errors.status}>
            {(p) => (
              <Select {...p} name="status" defaultValue={val("status") || "ativo"}>
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </Select>
            )}
          </Field>
        </Section>

        <Section title="Contato">
          <Field label="Telefone" error={errors.phone}>
            {(p) => (
              <Input {...p} name="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(00) 0000-0000" />
            )}
          </Field>
          <Field label="WhatsApp" error={errors.whatsapp}>
            {(p) => (
              <Input {...p} name="whatsapp" type="tel" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(formatPhone(e.target.value))} placeholder="(00) 00000-0000" />
            )}
          </Field>
          <Field label="E-mail" error={errors.email} className="sm:col-span-2">
            {(p) => <Input {...p} name="email" type="email" inputMode="email" defaultValue={val("email")} maxLength={160} />}
          </Field>
        </Section>

        <Section title="Endereço">
          <Field label="CEP" error={errors.zip_code}>
            {(p) => <Input {...p} name="zip_code" inputMode="numeric" value={cep} onChange={(e) => setCep(formatCep(e.target.value))} placeholder="00000-000" />}
          </Field>
          <div className="hidden sm:block" />
          <Field label="Endereço" hint="Rua, número e complemento" error={errors.address} className="sm:col-span-2">
            {(p) => <Input {...p} name="address" defaultValue={val("address")} maxLength={300} autoComplete="street-address" />}
          </Field>
          <Field label="Cidade" error={errors.city}>
            {(p) => <Input {...p} name="city" defaultValue={val("city")} maxLength={100} autoComplete="address-level2" />}
          </Field>
          <Field label="UF" error={errors.state}>
            {(p) => (
              <Select {...p} name="state" defaultValue={val("state")}>
                <option value="">Selecione</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </Section>

        <Section title="Observações" description="Informações internas; o cliente não vê.">
          <Field label="Observações" error={errors.notes} className="sm:col-span-2">
            {(p) => <Textarea {...p} name="notes" defaultValue={val("notes")} maxLength={5000} rows={4} />}
          </Field>
        </Section>
      </Card>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href={cancelHref} className={buttonClasses("secondary")}>
          Cancelar
        </Link>
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
