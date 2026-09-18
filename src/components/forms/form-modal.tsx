"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import type { FormState } from "@/lib/form-state";
import { FormMessage, SubmitButton } from "./form-parts";
import { useFormAction } from "./use-form-action";

type FormModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  submitLabel: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  /** Recebe o estado atual (erros por campo e valores enviados) para montar os campos. */
  children: (state: FormState) => ReactNode;
  size?: "sm" | "md" | "lg";
};

/** Formulário em janela modal: fecha e avisa por toast quando a ação dá certo. */
export function FormModal({ open, onClose, title, description, size = "md", ...rest }: FormModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size={size}>
      {/* O Modal só monta o conteúdo aberto: cada abertura começa com o formulário limpo. */}
      <FormModalBody onClose={onClose} {...rest} />
    </Modal>
  );
}

function FormModalBody({
  onClose,
  submitLabel,
  action,
  children,
}: Pick<FormModalProps, "onClose" | "submitLabel" | "action" | "children">) {
  const { show } = useToast();
  const { state, pending, formProps } = useFormAction(async (prev: FormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.status === "success") {
      show(result.message ?? "Salvo.");
      onClose();
    }
    return result;
  });

  return (
    <form {...formProps} noValidate>
      {state.status === "error" && state.message && <FormMessage state={state} className="mb-4" />}
      <div className="grid gap-4 sm:grid-cols-2">{children(state)}</div>
      <div className="sticky bottom-0 -mx-5 -mb-4 mt-6 flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 py-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

/** Valor para repopular um campo após erro, ou o valor inicial do registro. */
export function fieldValue(state: FormState, key: string, initial: string | null | undefined) {
  return state.status === "error" && state.values ? (state.values[key] ?? "") : (initial ?? "");
}
