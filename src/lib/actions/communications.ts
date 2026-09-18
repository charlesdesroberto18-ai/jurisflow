"use server";

import { revalidatePath } from "next/cache";
import { todayISO } from "@/lib/dates";
import { fieldErrorsFrom, formValues, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { communicationSchema } from "@/lib/validation/communication";

const UUID = /^[0-9a-f-]{36}$/i;

export async function saveCommunicationAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return { status: "error", message: "Registro inválido." };
  const values = formValues(formData);
  const parsed = communicationSchema(todayISO()).safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();

  // O processo vinculado precisa ser do mesmo cliente do atendimento.
  if (parsed.data.process_id) {
    const { data: p } = await supabase.from("processes").select("client_id").eq("id", parsed.data.process_id).maybeSingle();
    if (!p) return { status: "error", fieldErrors: { process_id: "Processo não encontrado." }, values };
    if (p.client_id !== parsed.data.client_id) {
      return { status: "error", fieldErrors: { process_id: "Este processo é de outro cliente." }, values };
    }
  }

  const { data, error } = id
    ? await supabase.from("communications").update(parsed.data).eq("id", id).select("id")
    : await supabase.from("communications").insert(parsed.data).select("id");
  if (error?.code === "23503") return { status: "error", fieldErrors: { client_id: "Cliente ou processo não encontrado." }, values };
  if (error || !data?.length) return { status: "error", message: "Não foi possível salvar o atendimento. Tente novamente.", values };

  revalidatePath("/", "layout");
  return { status: "success", message: id ? "Atendimento atualizado." : "Atendimento registrado." };
}

export async function deleteCommunicationAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Registro inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("communications").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o atendimento." };
  revalidatePath("/", "layout");
  return { status: "success", message: "Atendimento excluído." };
}
