"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import type { FormState } from "@/lib/form-state";
import { fieldErrorsFrom } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { documentMetaSchema, type DocumentMeta } from "@/lib/validation/document";

const BUCKET = "documents";
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Registra os metadados de um arquivo que o navegador já enviou ao Storage.
 * Confere se o caminho é da pasta do escritório e se o arquivo existe; se o
 * registro falhar, remove o arquivo para não deixar órfãos.
 */
export async function registerDocumentAction(meta: DocumentMeta): Promise<FormState> {
  const session = await requireSession();
  const parsed = documentMetaSchema.safeParse(meta);
  const supabase = await createClient();

  const discard = () => supabase.storage.from(BUCKET).remove([meta.storage_path]);

  if (!parsed.success) {
    await discard();
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error), message: "Revise os dados do documento." };
  }
  const data = parsed.data;
  if (!data.storage_path.startsWith(`${session.officeId}/`)) {
    return { status: "error", message: "Arquivo fora da pasta do escritório." };
  }

  // Confirma que o objeto existe no Storage (e é visível pelas políticas do escritório).
  const [folder, file] = data.storage_path.split("/");
  const { data: listed } = await supabase.storage.from(BUCKET).list(folder, { search: file, limit: 1 });
  if (!listed?.some((o) => o.name === file)) {
    return { status: "error", message: "O envio do arquivo não foi concluído. Tente novamente." };
  }

  // Processo informado sem cliente: herda o cliente do processo.
  let clientId = data.client_id;
  if (!clientId && data.process_id) {
    const { data: p } = await supabase.from("processes").select("client_id").eq("id", data.process_id).maybeSingle();
    clientId = p?.client_id ?? null;
  }

  // O nome exibido mantém a extensão do arquivo, para o download abrir no programa certo.
  const ext = data.storage_path.includes(".") ? data.storage_path.slice(data.storage_path.lastIndexOf(".") + 1) : "";
  const name = ext && !data.name.toLowerCase().endsWith(`.${ext}`) ? `${data.name}.${ext}` : data.name;

  const { error } = await supabase
    .from("documents")
    .insert({ ...data, name, client_id: clientId, office_id: session.officeId });
  if (error) {
    await discard();
    return { status: "error", message: "Não foi possível registrar o documento. Tente novamente." };
  }

  revalidatePath("/", "layout");
  return { status: "success", message: "Documento enviado." };
}

export async function deleteDocumentAction(id: string): Promise<FormState> {
  if (!UUID.test(id)) return { status: "error", message: "Documento inválido." };
  const supabase = await createClient();

  const { data, error } = await supabase.from("documents").delete().eq("id", id).select("storage_path");
  if (error || !data?.length) return { status: "error", message: "Não foi possível excluir o documento." };

  // Remove o arquivo depois do registro: se falhar, o arquivo fica invisível (sem registro), nunca o contrário.
  await supabase.storage.from(BUCKET).remove(data.map((d) => d.storage_path));

  revalidatePath("/", "layout");
  return { status: "success", message: "Documento excluído." };
}
