"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Eye, EyeOff, XCircle } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { FormState } from "@/lib/form-state";

/**
 * Botão de envio que mostra carregamento enquanto a Server Action roda.
 * `pending` explícito é usado com `useFormAction` (envio interceptado, fora do useFormStatus).
 */
export function SubmitButton({ children, pending: pendingProp, ...props }: ButtonProps & { pending?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pendingProp ?? pending} {...props}>
      {children}
    </Button>
  );
}

/** Mensagem geral do formulário (erro ou sucesso), anunciada por leitores de tela. */
export function FormMessage({ state, className }: { state: FormState; className?: string }) {
  if (!state.message) return null;
  const isError = state.status === "error";
  const Icon = isError ? XCircle : CheckCircle2;
  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex gap-2.5 rounded-control px-3 py-2.5 text-sm",
        isError ? "bg-danger-soft text-danger" : "bg-success-soft text-success",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{state.message}</p>
    </div>
  );
}

export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-control text-ink-3 hover:text-ink"
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
