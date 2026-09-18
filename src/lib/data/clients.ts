import "server-only";
import { notFound } from "next/navigation";
import { onlyDigits } from "@/lib/br";
import type { Client, ClientStatus, ClientType } from "@/lib/domain";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export const CLIENTS_PAGE_SIZE = 20;

export type ClientFilters = {
  q?: string;
  type?: ClientType;
  status?: ClientStatus;
  page?: number;
};


export async function listClients({ q, type, status, page = 1 }: ClientFilters) {
  const supabase = await createClient();
  const from = (page - 1) * CLIENTS_PAGE_SIZE;

  let query = supabase
    .from("clients")
    .select("id, name, type, document, phone, whatsapp, email, city, state, status, updated_at", { count: "exact" })
    .order("name")
    .range(from, from + CLIENTS_PAGE_SIZE - 1);

  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);

  const term = q ? sanitizeSearch(q) : "";
  if (term) {
    const digits = onlyDigits(term);
    const conditions = [`name.ilike."*${term}*"`, `email.ilike."*${term}*"`];
    // Busca por documento ou telefone quando o termo tem números suficientes.
    if (digits.length >= 3) {
      conditions.push(`document.like.*${digits}*`, `phone.like.*${digits}*`, `whatsapp.like.*${digits}*`);
    }
    query = query.or(conditions.join(","));
  }

  const { data, count, error } = await query;
  if (error) throw new Error("Falha ao carregar clientes.");
  return { clients: (data ?? []) as Pick<Client, "id" | "name" | "type" | "document" | "phone" | "whatsapp" | "email" | "city" | "state" | "status" | "updated_at">[], total: count ?? 0 };
}

export async function getClient(id: string): Promise<Client> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Falha ao carregar o cliente.");
  if (!data) notFound();
  return data as Client;
}

/** Tudo o que se relaciona ao cliente, para as abas da página individual. */
export async function getClientRelations(clientId: string) {
  const supabase = await createClient();
  const [processes, documents, contracts, transactions, communications] = await Promise.all([
    supabase
      .from("processes")
      .select("id, number, action_type, practice_area, court, status, updated_at")
      .eq("client_id", clientId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id, name, category, size_bytes, created_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    supabase
      .from("contracts")
      .select("id, type, start_date, end_date, amount, status")
      .eq("client_id", clientId)
      .order("start_date", { ascending: false }),
    supabase
      .from("financial_transactions")
      .select("id, kind, description, amount, due_date, paid_on, status")
      .eq("client_id", clientId)
      .order("due_date", { ascending: false }),
    supabase
      .from("communications")
      .select("id, channel, occurred_at, subject, description")
      .eq("client_id", clientId)
      .order("occurred_at", { ascending: false }),
  ]);

  for (const r of [processes, documents, contracts, transactions, communications]) {
    if (r.error) throw new Error("Falha ao carregar os dados do cliente.");
  }

  return {
    processes: processes.data ?? [],
    documents: documents.data ?? [],
    contracts: contracts.data ?? [],
    transactions: transactions.data ?? [],
    communications: communications.data ?? [],
  };
}

/** Opções para selects de cliente (formulários de processo, contrato etc.). */
export async function listClientOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").select("id, name, status").order("name").limit(2000);
  if (error) throw new Error("Falha ao carregar clientes.");
  return (data ?? []) as { id: string; name: string; status: "ativo" | "inativo" }[];
}
