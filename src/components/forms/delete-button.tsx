"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type { FormState } from "@/lib/form-state";

type DeleteButtonProps = {
  /** Server Action já vinculada ao registro. Em sucesso pode redirecionar ou retornar uma mensagem. */
  action: () => Promise<FormState | void>;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  label?: ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  "aria-label"?: string;
};

/** Botão de exclusão com confirmação obrigatória e feedback por toast. */
export function DeleteButton({
  action,
  title,
  description,
  confirmLabel = "Excluir",
  label = (
    <>
      <Trash2 className="size-4" aria-hidden />
      Excluir
    </>
  ),
  variant = "secondary",
  size = "md",
  className,
  "aria-label": ariaLabel,
}: DeleteButtonProps) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { show } = useToast();

  function confirm() {
    startTransition(async () => {
      const result = await action();
      setOpen(false);
      if (result?.message) show(result.message, result.status === "error" ? "error" : "success");
    });
  }

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)} aria-label={ariaLabel}>
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        loading={pending}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
      />
    </>
  );
}
