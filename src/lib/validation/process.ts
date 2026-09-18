import { z } from "zod";
import { formatCnj, isValidCnj, onlyDigits } from "../br.ts";

export const PRACTICE_AREAS = [
  "Cível",
  "Trabalhista",
  "Família",
  "Consumidor",
  "Previdenciário",
  "Criminal",
  "Tributário",
  "Empresarial",
  "Administrativo",
  "Imobiliário",
  "Outra",
] as const;

export const PROCESS_STATUSES = ["ativo", "suspenso", "arquivado", "encerrado"] as const;

const UUID = /^[0-9a-f-]{36}$/i;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} pode ter no máximo ${max} caracteres.`)
    .transform((v) => (v === "" ? null : v));

const isoDate = z
  .string()
  .trim()
  .refine((v) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Data inválida.")
  .refine((v) => v === "" || v >= "1950-01-01", "Data inválida.");

export const processSchema = z.object({
  client_id: z.string().refine((v) => UUID.test(v), "Escolha o cliente."),
  number: z
    .string()
    .trim()
    .refine((v) => v === "" || onlyDigits(v).length === 20, "Use o número no padrão CNJ (20 dígitos).")
    .refine((v) => v === "" || isValidCnj(v), "Número CNJ inválido: confira os dígitos.")
    .transform((v) => (v === "" ? null : formatCnj(v))),
  opposing_party: optionalText(200, "Parte contrária"),
  court: optionalText(120, "Tribunal"),
  court_division: optionalText(120, "Vara"),
  district: optionalText(120, "Comarca"),
  practice_area: z
    .string()
    .trim()
    .refine((v) => v === "" || (PRACTICE_AREAS as readonly string[]).includes(v), "Área inválida.")
    .transform((v) => (v === "" ? null : v)),
  action_type: optionalText(120, "Tipo de ação"),
  status: z.enum(PROCESS_STATUSES, { error: "Status inválido." }),
  filed_at: isoDate
    .refine((v) => v === "" || v <= new Date().toISOString().slice(0, 10), "A data de entrada não pode estar no futuro.")
    .transform((v) => (v === "" ? null : v)),
  notes: optionalText(5000, "Observações"),
});

export type ProcessInput = z.output<typeof processSchema>;

export const movementSchema = z.object({
  occurred_on: isoDate.refine((v) => v !== "", "Informe a data."),
  description: z.string().trim().min(1, "Descreva a movimentação.").max(5000, "Texto muito longo."),
});
