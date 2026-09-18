import { z } from "zod";
import { isValidCnpj, isValidCpf, onlyDigits, UFS } from "../br.ts";

/** Campo de texto opcional: string vazia vira null. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} pode ter no máximo ${max} caracteres.`)
    .transform((v) => (v === "" ? null : v));

const optionalPhone = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => onlyDigits(v))
    .refine((d) => d === "" || d.length === 10 || d.length === 11, `${label} deve ter DDD + número.`)
    .transform((d) => (d === "" ? null : d));

export const clientSchema = z
  .object({
    name: z.string().trim().min(2, "Informe o nome do cliente.").max(160, "Nome muito longo."),
    type: z.enum(["pf", "pj"], { error: "Escolha pessoa física ou jurídica." }),
    status: z.enum(["ativo", "inativo"], { error: "Status inválido." }),
    document: z.string().trim().transform((v) => onlyDigits(v)),
    birth_date: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Data inválida.")
      .refine((v) => v === "" || v <= new Date().toISOString().slice(0, 10), "A data não pode estar no futuro.")
      .refine((v) => v === "" || v >= "1900-01-01", "Data inválida.")
      .transform((v) => (v === "" ? null : v)),
    phone: optionalPhone("Telefone"),
    whatsapp: optionalPhone("WhatsApp"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(160, "E-mail muito longo.")
      .refine((v) => v === "" || z.email().safeParse(v).success, "E-mail inválido.")
      .transform((v) => (v === "" ? null : v)),
    address: optionalText(300, "Endereço"),
    city: optionalText(100, "Cidade"),
    state: z
      .string()
      .trim()
      .toUpperCase()
      .refine((v) => v === "" || (UFS as readonly string[]).includes(v), "UF inválida.")
      .transform((v) => (v === "" ? null : v)),
    zip_code: z
      .string()
      .trim()
      .transform((v) => onlyDigits(v))
      .refine((d) => d === "" || d.length === 8, "CEP deve ter 8 dígitos.")
      .transform((d) => (d === "" ? null : d)),
    notes: optionalText(5000, "Observações"),
  })
  .superRefine((data, ctx) => {
    const d = data.document;
    if (!d) return;
    const valid = data.type === "pf" ? isValidCpf(d) : isValidCnpj(d);
    if (!valid) {
      ctx.addIssue({ code: "custom", path: ["document"], message: data.type === "pf" ? "CPF inválido." : "CNPJ inválido." });
    }
  })
  .transform((data) => ({
    ...data,
    document: data.document === "" ? null : data.document,
    // Data de nascimento só faz sentido para pessoa física.
    birth_date: data.type === "pf" ? data.birth_date : null,
  }));

export type ClientInput = z.output<typeof clientSchema>;
