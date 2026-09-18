"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, PasswordInput, SubmitButton } from "@/components/forms/form-parts";
import { Field, Input } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { login } from "../actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="space-y-4">
      <FormMessage state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <Field label="E-mail" error={errors.email}>
        {(p) => (
          <Input {...p} name="email" type="email" autoComplete="email" inputMode="email" defaultValue={state.values?.email} required />
        )}
      </Field>
      <Field label="Senha" error={errors.password}>
        {(p) => <PasswordInput {...p} name="password" autoComplete="current-password" required />}
      </Field>
      <div className="flex justify-end">
        <Link href="/recuperar-senha" className="text-sm font-medium text-brand hover:underline">
          Esqueci minha senha
        </Link>
      </div>
      <SubmitButton className="w-full">Entrar</SubmitButton>
    </form>
  );
}
