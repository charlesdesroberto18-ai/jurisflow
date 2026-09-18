"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addMonths, todayISO } from "@/lib/dates";
import { fieldErrorsFrom, formValues, type FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { contractSchema, transactionSchema } from "@/lib/validation/finance";

const UUID = /^[0-9a-f-]{36}$/i;
const invalid: FormState = { status: "error", message: "Registro inválido." };
const refresh = () => revalidatePath("/", "layout");

// ---------------------------------------------------------------------
// Lançamentos
// ---------------------------------------------------------------------

export async function saveTransactionAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return invalid;
  const values = formValues(formData);
  const parsed = transactionSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const { installments, ...data } = parsed.data;
  const supabase = await createClient();

  // Processo ou contrato sem cliente: herda o cliente deles.
  let clientId = data.client_id;
  if (!clientId && data.contract_id) {
    const { data: c } = await supabase.from("contracts").select("client_id").eq("id", data.contract_id).maybeSingle();
    clientId = c?.client_id ?? null;
  }
  if (!clientId && data.process_id) {
    const { data: p } = await supabase.from("processes").select("client_id").eq("id", data.process_id).maybeSingle();
    clientId = p?.client_id ?? null;
  }
  const row = { ...data, client_id: clientId };

  if (id) {
    const { data: updated, error } = await supabase.from("financial_transactions").update(row).eq("id", id).select("id");
    if (error || !updated?.length) return { status: "error", message: "Não foi possível salvar o lançamento.", values };
    refresh();
    return { status: "success", message: "Lançamento atualizado." };
  }

  // Parcelamento: uma linha por mês, a partir do primeiro vencimento, todas pendentes.
  const rows =
    installments > 1
      ? Array.from({ length: installments }, (_, i) => ({
          ...row,
          kind: "parcela" as const,
          description: `${row.description} (${i + 1}/${installments})`,
          due_date: addMonths(row.due_date, i),
          status: "pendente" as const,
          paid_on: null,
          installment_number: i + 1,
          installment_total: installments,
        }))
      : [row];

  const { error } = await supabase.from("financial_transactions").insert(rows);
  if (error) return { status: "error", message: "Não foi possível salvar o lançamento. Tente novamente.", values };

  refresh();
  return { status: "success", message: installments > 1 ? `${installments} parcelas lançadas.` : "Lançamento cadastrado." };
}

export async function setTransactionPaidAction(id: string, paid: boolean): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("financial_transactions")
    .update(paid ? { status: "pago", paid_on: todayISO() } : { status: "pendente", paid_on: null })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível atualizar o lançamento." };
  refresh();
  return { status: "success", message: paid ? "Pagamento registrado." : "Lançamento reaberto." };
}

export async function deleteTransactionAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase.from("financial_transactions").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o lançamento." };
  refresh();
  return { status: "success", message: "Lançamento excluído." };
}

// ---------------------------------------------------------------------
// Contratos
// ---------------------------------------------------------------------

export async function saveContractAction(id: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  if (id && !UUID.test(id)) return invalid;
  const values = formValues(formData);
  const parsed = contractSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("contracts").update(parsed.data).eq("id", id).select("id")
    : await supabase.from("contracts").insert(parsed.data).select("id");
  if (error?.code === "23503") return { status: "error", fieldErrors: { client_id: "Cliente ou processo não encontrado." }, values };
  if (error || !data?.length) return { status: "error", message: "Não foi possível salvar o contrato. Tente novamente.", values };

  refresh();
  return { status: "success", message: id ? "Contrato atualizado." : "Contrato cadastrado." };
}

export async function deleteContractAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return invalid;
  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").delete().eq("id", id).select("id");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o contrato." };
  refresh();
  redirect("/contratos?aviso=contrato-excluido");
}
