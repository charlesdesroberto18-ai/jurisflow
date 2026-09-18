"use client";

import { useActionState } from "react";
import { FormMessage, PasswordInput, SubmitButton } from "@/components/forms/form-parts";
import { Field } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { updatePassword } from "../actions";

// Acessível só com sessão: chega-se aqui pelo link de recuperação (proxy exige login).
export default function ResetPasswordPage() {
  const [state, action] = useActionState(updatePassword, initialFormState);
  const errors = state.fieldErrors ?? {};

  return (
    <>
      <title>Nova senha · JurisFlow</title>
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">Criar nova senha</h1>
      <p className="mt-1 mb-6 text-ink-2">Escolha uma senha que você não use em outros sites.</p>
      <form action={action} noValidate className="space-y-4">
        <FormMessage state={state} />
        <Field label="Nova senha" hint="Mínimo de 8 caracteres, com letras e números." error={errors.password}>
          {(p) => <PasswordInput {...p} name="password" autoComplete="new-password" required />}
        </Field>
        <Field label="Confirme a nova senha" error={errors.confirmPassword}>
          {(p) => <PasswordInput {...p} name="confirmPassword" autoComplete="new-password" required />}
        </Field>
        <SubmitButton className="w-full">Salvar nova senha</SubmitButton>
      </form>
    </>
  );
}
