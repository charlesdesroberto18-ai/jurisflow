import { z } from "zod";
import { BRAZIL_OFFSET } from "./schedule.ts";

export const CHANNELS = ["whatsapp", "ligacao", "email", "reuniao", "outro"] as const;

const UUID = /^[0-9a-f-]{36}$/i;
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v >= "2000-01-01";
const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/**
 * Registro de atendimento. Data e hora são digitadas no fuso de Brasília;
 * `today` permite testar a regra "não pode estar no futuro".
 */
export function communicationSchema(today: string) {
  return z
    .object({
      client_id: z.string().refine((v) => UUID.test(v), "Escolha o cliente."),
      // Opcional: o campo fica desabilitado (e não é enviado) quando o cliente não tem processos.
      process_id: z
        .string()
        .optional()
        .transform((v) => v?.trim() || null)
        .refine((v) => v === null || UUID.test(v), "Processo inválido."),
      channel: z.enum(CHANNELS, { error: "Escolha o tipo de contato." }),
      date: z
        .string()
        .trim()
        .refine(isDate, "Informe a data.")
        .refine((v) => v <= today, "O atendimento não pode estar no futuro."),
      time: z.string().trim().refine(isTime, "Informe o horário."),
      subject: z.string().trim().min(2, "Informe o assunto.").max(200, "Assunto muito longo."),
      description: z
        .string()
        .trim()
        .max(5000, "Descrição muito longa.")
        .transform((v) => (v === "" ? null : v)),
    })
    .transform(({ date, time, ...rest }) => ({ ...rest, occurred_at: `${date}T${time}:00${BRAZIL_OFFSET}` }));
}
