import { z } from "zod";

// Prazos, tarefas e compromissos da agenda.

export const PRIORITIES = ["baixa", "media", "alta", "urgente"] as const;
export const TASK_STATUSES = ["pendente", "em_andamento", "concluida"] as const;
export const APPOINTMENT_KINDS = ["audiencia", "reuniao", "compromisso", "outro"] as const;
export const APPOINTMENT_STATUSES = ["agendado", "realizado", "cancelado"] as const;

const UUID = /^[0-9a-f-]{36}$/i;

/** UUID opcional vindo de um <select>: vazio vira null. */
const optionalId = (message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || UUID.test(v), message)
    .transform((v) => (v === "" ? null : v));

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} pode ter no máximo ${max} caracteres.`)
    .transform((v) => (v === "" ? null : v));

const title = z.string().trim().min(2, "Informe o título.").max(200, "Título muito longo.");

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v >= "2000-01-01" && v <= "2100-12-31";
const isTime = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export const deadlineSchema = z.object({
  title,
  description: optionalText(5000, "Descrição"),
  process_id: optionalId("Processo inválido."),
  due_date: z.string().trim().refine(isDate, "Informe uma data válida."),
  priority: z.enum(PRIORITIES, { error: "Prioridade inválida." }),
});

export const taskSchema = z.object({
  title,
  description: optionalText(5000, "Descrição"),
  client_id: optionalId("Cliente inválido."),
  process_id: optionalId("Processo inválido."),
  due_date: z
    .string()
    .trim()
    .refine((v) => v === "" || isDate(v), "Data inválida.")
    .transform((v) => (v === "" ? null : v)),
  priority: z.enum(PRIORITIES, { error: "Prioridade inválida." }),
  status: z.enum(TASK_STATUSES, { error: "Status inválido." }),
});

/**
 * Horários são digitados no fuso de Brasília. O Brasil não tem horário de verão
 * desde 2019, então o deslocamento fixo -03:00 é seguro.
 */
export const BRAZIL_OFFSET = "-03:00";

export const appointmentSchema = z
  .object({
    kind: z.enum(APPOINTMENT_KINDS, { error: "Tipo inválido." }),
    title,
    date: z.string().trim().refine(isDate, "Informe uma data válida."),
    all_day: z
      .string()
      .optional()
      .transform((v) => v === "on" || v === "true"),
    start_time: z.string().trim(),
    end_time: z.string().trim(),
    location: optionalText(300, "Local"),
    client_id: optionalId("Cliente inválido."),
    process_id: optionalId("Processo inválido."),
    status: z.enum(APPOINTMENT_STATUSES, { error: "Status inválido." }),
    notes: optionalText(5000, "Observações"),
  })
  .superRefine((d, ctx) => {
    if (d.all_day) return;
    if (!isTime(d.start_time)) ctx.addIssue({ code: "custom", path: ["start_time"], message: "Informe o horário de início." });
    if (d.end_time && !isTime(d.end_time)) ctx.addIssue({ code: "custom", path: ["end_time"], message: "Horário inválido." });
    if (isTime(d.start_time) && isTime(d.end_time) && d.end_time <= d.start_time) {
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "O fim deve ser depois do início." });
    }
  })
  .transform(({ date, all_day, start_time, end_time, ...rest }) => ({
    ...rest,
    all_day,
    starts_at: `${date}T${all_day ? "00:00" : start_time}:00${BRAZIL_OFFSET}`,
    ends_at: !all_day && end_time ? `${date}T${end_time}:00${BRAZIL_OFFSET}` : null,
  }));

export type AppointmentInput = z.output<typeof appointmentSchema>;
