import type { z } from "zod";

/** Resultado padrão das Server Actions de formulário. */
export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Valores enviados, para repovoar o formulário após erro (nunca senhas). */
  values?: Record<string, string>;
};

export const initialFormState: FormState = { status: "idle" };

/** Converte erros do zod em { campo: primeira mensagem }. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (key && !out[key]) out[key] = issue.message;
  }
  return out;
}

/** Lê campos de texto do FormData, descartando os informados em `omit` (ex.: senhas). */
export function formValues(formData: FormData, omit: string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$") && !omit.includes(key)) out[key] = value;
  }
  return out;
}
