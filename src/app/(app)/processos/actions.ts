"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrorsFrom, formValues, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { movementSchema, processSchema } from "@/lib/validation/process";

const UUID = /^[0-9a-f-]{36}$/i;

function processDbError(code: string | undefined, values: Record<string, string>): FormState {
  if (code === "23505") {
    return { status: "error", fieldErrors: { number: "Já existe um processo com este número no escritório." }, values };
  }
  if (code === "23503") {
    return { status: "error", fieldErrors: { client_id: "Cliente não encontrado." }, values };
  }
  return { status: "error", message: "Não foi possível salvar o processo. Tente novamente.", values };
}

export async function createProcessAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = processSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("processes").insert(parsed.data).select("id").single();
  if (error) return processDbError(error.code, values);

  revalidatePath("/processos");
  revalidatePath(`/clientes/${parsed.data.client_id}`);
  redirect(`/processos/${data.id}?aviso=processo-criado`);
}

export async function updateProcessAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Processo inválido." };
  const values = formValues(formData);
  const parsed = processSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("processes").update(parsed.data).eq("id", id).select("id");
  if (error) return processDbError(error.code, values);
  if (!data?.length) return { status: "error", message: "Processo não encontrado ou sem permissão.", values };

  revalidatePath("/processos");
  redirect(`/processos/${id}?aviso=processo-salvo`);
}

export async function deleteProcessAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Processo inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("processes").delete().eq("id", id).select("id");
  if (error) return { status: "error", message: "Não foi possível excluir o processo. Tente novamente." };
  if (!data?.length) return { status: "error", message: "Processo não encontrado ou sem permissão." };

  revalidatePath("/processos");
  redirect("/processos?aviso=processo-excluido");
}

// ---------- Movimentações ----------

export async function saveMovementAction(
  processId: string,
  movementId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!UUID.test(processId) || (movementId && !UUID.test(movementId))) {
    return { status: "error", message: "Registro inválido." };
  }
  const values = formValues(formData);
  const parsed = movementSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = movementId
    ? await supabase.from("process_movements").update(parsed.data).eq("id", movementId).eq("process_id", processId).select("id")
    : await supabase
        .from("process_movements")
        .insert({ ...parsed.data, process_id: processId })
        .select("id");

  if (error || !data?.length) {
    return { status: "error", message: "Não foi possível salvar a movimentação. Tente novamente.", values };
  }

  revalidatePath(`/processos/${processId}`);
  return { status: "success", message: movementId ? "Movimentação atualizada." : "Movimentação registrada." };
}

export async function deleteMovementAction(processId: string, movementId: string): Promise<FormState> {
  if (!UUID.test(processId) || !UUID.test(movementId)) return { status: "error", message: "Registro inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("process_movements")
    .delete()
    .eq("id", movementId)
    .eq("process_id", processId)
    .select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir a movimentação." };

  revalidatePath(`/processos/${processId}`);
  return { status: "success", message: "Movimentação excluída." };
}
