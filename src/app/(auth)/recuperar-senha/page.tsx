"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/forms/form-parts";
import { Field, Input } from "@/components/ui/field";
import { initialFormState } from "@/lib/form-state";
import { requestPasswordReset } from "../actions";

export default function ForgotPasswordPage() {
  const [state, action] = useActionState(requestPasswordReset, initialFormState);

  return (
    <>
      <title>Recuperar senha · JurisFlow</title>
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">Recuperar senha</h1>
      <p className="mt-1 mb-6 text-ink-2">Enviaremos um link para você criar uma nova senha.</p>
      {state.status === "success" ? (
        <FormMessage state={state} />
      ) : (
        <form action={action} noValidate className="space-y-4">
          <FormMessage state={state} />
          <Field label="E-mail" error={state.fieldErrors?.email}>
            {(p) => (
              <Input
                {...p}
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                defaultValue={state.values?.email}
                required
              />
            )}
          </Field>
          <SubmitButton className="w-full">Enviar link</SubmitButton>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-ink-2">
        <Link href="/login" className="font-medium text-brand hover:underline">
          Voltar para o login
        </Link>
      </p>
    </>
  );
}
