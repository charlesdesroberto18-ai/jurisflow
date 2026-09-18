"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { initialFormState, type FormState } from "@/lib/form-state";

/**
 * Envia um formulário por Server Action sem o reset automático do React 19.
 *
 * O reset padrão devolve os <select> ao valor inicial quando a validação falha,
 * fazendo a pessoa perder o que escolheu (e salvar o valor errado no reenvio).
 * Com JavaScript, o envio é interceptado e o formulário fica como estava;
 * sem JavaScript, o envio nativo pelo `action` continua funcionando.
 */
export function useFormAction(action: (prev: FormState, formData: FormData) => Promise<FormState>) {
  const [state, formAction, pending] = useActionState(action, initialFormState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return { state, pending, formProps: { action: formAction, onSubmit } };
}
