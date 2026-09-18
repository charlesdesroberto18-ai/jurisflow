import "server-only";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

export type DocumentItem = {
  id: string;
  name: string;
  category: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null; action_type: string | null } | null;
  contract: { id: string; type: string } | null;
};

export type DocumentFilters = {
  q?: string;
  category?: string;
  clientId?: string;
  processId?: string;
  contractId?: string;
};

export async function listDocuments({ q, category, clientId, processId, contractId }: DocumentFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("documents")
    .select(
      "id, name, category, mime_type, size_bytes, created_at, client:clients(id, name), process:processes(id, number, action_type), contract:contracts(id, type)",
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (category) query = query.eq("category", category);
  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);
  if (processId && UUID.test(processId)) query = query.eq("process_id", processId);
  if (contractId && UUID.test(contractId)) query = query.eq("contract_id", contractId);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.ilike("name", `%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar documentos.");
  return (data ?? []) as unknown as DocumentItem[];
}

export type ContractOption = { id: string; type: string; client_id: string; client_name: string };

export async function listContractOptions(): Promise<ContractOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("id, type, client_id, client:clients(name)")
    .order("start_date", { ascending: false })
    .limit(1000);
  if (error) throw new Error("Falha ao carregar contratos.");
  return (data ?? []).map((c) => ({
    id: c.id,
    type: c.type,
    client_id: c.client_id,
    client_name: (c.client as unknown as { name: string } | null)?.name ?? "",
  }));
}
