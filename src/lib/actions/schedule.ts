"use server";

import { revalidatePath } from "next/cache";
import { fieldErrorsFrom, formValues, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { appointmentSchema, deadlineSchema, taskSchema, TASK_STATUSES } from "@/lib/validation/schedule";

const UUID = /^[0-9a-f-]{36}$/i;
const invalid: FormState = { status: "error", message: "Registro inválido." };

// Prazos, tarefas e compromissos aparecem em várias telas (listas, processo, agenda, dashboard).
const refresh = () => revalidatePath("/", "layout");

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Quando só o processo é informado, herda o cliente dele. */
async function withClientFromProcess<T extends { client_id: string | null; process_id: string | null }>(supabase: Supabase, data: T) {
  if (data.client_id || !data.process_id) return data;
  const { data: p } = await supabase.from("processes").select("client_id").eq("id", data.process_id).maybeSingle();
  return { ...data, client_id: p?.client_id ?? null };
}

async function save(table: string, id: string | null, payload: Record<string, unknown>, supabase: Supabase) {
  return id
    ? supabase.from(table).update(payload).eq("id", id).select("id")
    : supabase.from(table).insert(payload).select("id");
}

// ---------------------------------------------------------------------
// Prazos
// ---------------------------------------------------------------------

export async function saveDeadlineAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return invalid;
  const values = formValues(formData);
  const parsed = deadlineSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await save("deadlines", id, parsed.data, supabase);
  if (error || !data?.length) return { status: "error", message: "Não foi possível salvar o prazo. Tente novamente.", values };

  refresh();
  return { status: "success", message: id ? "Prazo atualizado." : "Prazo cadastrado." };
}

export async function setDeadlineDoneAction(id: string, done: boolean): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deadlines")
    .update({ status: done ? "concluido" : "pendente", completed_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível atualizar o prazo." };

  refresh();
  return { status: "success", message: done ? "Prazo concluído." : "Prazo reaberto." };
}

export async function deleteDeadlineAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase.from("deadlines").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o prazo." };

  refresh();
  return { status: "success", message: "Prazo excluído." };
}

// ---------------------------------------------------------------------
// Tarefas
// ---------------------------------------------------------------------

export async function saveTaskAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return invalid;
  const values = formValues(formData);
  const parsed = taskSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const payload = await withClientFromProcess(supabase, parsed.data);
  const { data, error } = await save(
    "tasks",
    id,
    { ...payload, completed_at: payload.status === "concluida" ? new Date().toISOString() : null },
    supabase,
  );
  if (error || !data?.length) return { status: "error", message: "Não foi possível salvar a tarefa. Tente novamente.", values };

  refresh();
  return { status: "success", message: id ? "Tarefa atualizada." : "Tarefa cadastrada." };
}

export async function setTaskStatusAction(id: string, status: string): Promise<FormState> {
  if (!UUID.test(id) || !(TASK_STATUSES as readonly string[]).includes(status)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status, completed_at: status === "concluida" ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível atualizar a tarefa." };

  refresh();
  return { status: "success", message: status === "concluida" ? "Tarefa concluída." : "Tarefa reaberta." };
}

export async function deleteTaskAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir a tarefa." };

  refresh();
  return { status: "success", message: "Tarefa excluída." };
}

// ---------------------------------------------------------------------
// Agenda
// ---------------------------------------------------------------------

export async function saveAppointmentAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return invalid;
  const values = formValues(formData);
  const parsed = appointmentSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const payload = await withClientFromProcess(supabase, parsed.data);
  const { data, error } = await save("appointments", id, payload, supabase);
  if (error || !data?.length) return { status: "error", message: "Não foi possível salvar o compromisso. Tente novamente.", values };

  refresh();
  return { status: "success", message: id ? "Compromisso atualizado." : "Compromisso agendado." };
}

export async function deleteAppointmentAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase.from("appointments").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o compromisso." };

  refresh();
  return { status: "success", message: "Compromisso excluído." };
}
