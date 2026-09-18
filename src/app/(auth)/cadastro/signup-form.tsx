"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, PasswordInput, SubmitButton } from "@/components/forms/form-parts";
import { Field, Input } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { signup } from "../actions";

export function SignupForm() {
  const [state, action] = useActionState(signup, initialFormState);
  const errors = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <FormMessage state={state} />
        <p className="text-sm text-ink-2">
          Não recebeu? Confira a caixa de spam ou{" "}
          <Link href="/login" className="font-medium text-brand hover:underline">
            volte para o login
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-4">
      <FormMessage state={state} />
      <Field label="Nome completo" error={errors.fullName} required>
        {(p) => <Input {...p} name="fullName" autoComplete="name" defaultValue={v.fullName} required />}
      </Field>
      <Field label="Nome do escritório" hint="Opcional. Você pode alterar depois." error={errors.officeName}>
        {(p) => <Input {...p} name="officeName" autoComplete="organization" defaultValue={v.officeName} />}
      </Field>
      <Field label="E-mail" error={errors.email} required>
        {(p) => (
          <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" defaultValue={v.email} required />
        )}
      </Field>
      <Field label="Senha" hint="Mínimo de 8 caracteres, com letras e números." error={errors.password} required>
        {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" required />}
      </Field>
      <Field label="Confirme a senha" error={errors.confirmPassword} required>
        {(p) => <PasswordInput {...p} name="confirmPassword" autoComplete="new-password" required />}
      </Field>
      <SubmitButton className="w-full">Criar conta</SubmitButton>
    </form>
  );
}
