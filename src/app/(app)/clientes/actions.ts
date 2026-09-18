"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldErrorsFrom, formValues, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { clientSchema } from "@/lib/validation/client";

const UUID = /^[0-9a-f-]{36}$/i;

function dbErrorState(code: string | undefined, values: Record<string, string>): FormState {
  if (code === "23505") {
    return {
      status: "error",
      fieldErrors: { document: "Já existe um cliente com este documento no escritório." },
      values,
    };
  }
  return { status: "error", message: "Não foi possível salvar o cliente. Tente novamente.", values };
}

export async function createClientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").insert(parsed.data).select("id").single();
  if (error) return dbErrorState(error.code, values);

  revalidatePath("/clientes");
  redirect(`/clientes/${data.id}?aviso=cliente-criado`);
}

export async function updateClientAction(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Cliente inválido." };
  const values = formValues(formData);
  const parsed = clientSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").update(parsed.data).eq("id", id).select("id");
  if (error) return dbErrorState(error.code, values);
  if (!data?.length) return { status: "error", message: "Cliente não encontrado ou sem permissão.", values };

  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  redirect(`/clientes/${id}?aviso=cliente-salvo`);
}

export async function deleteClientAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Cliente inválido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").delete().eq("id", id).select("id");

  if (error?.code === "23503") {
    return {
      status: "error",
      message: "Este cliente tem processos ou contratos vinculados. Exclua-os antes, ou marque o cliente como inativo.",
    };
  }
  if (error) return { status: "error", message: "Não foi possível excluir o cliente. Tente novamente." };
  if (!data?.length) return { status: "error", message: "Cliente não encontrado ou sem permissão." };

  revalidatePath("/clientes");
  redirect("/clientes?aviso=cliente-excluido");
}
