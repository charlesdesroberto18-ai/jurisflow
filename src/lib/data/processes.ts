import "server-only";
import { notFound } from "next/navigation";
import { onlyDigits } from "@/lib/br";
import type { Process, ProcessStatus } from "@/lib/domain";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export const PROCESSES_PAGE_SIZE = 20;
const UUID = /^[0-9a-f-]{36}$/i;

export type ProcessFilters = {
  q?: string;
  status?: ProcessStatus;
  area?: string;
  clientId?: string;
  page?: number;
};

export type ProcessListItem = Pick<
  Process,
  "id" | "number" | "action_type" | "practice_area" | "court" | "court_division" | "district" | "opposing_party" | "status" | "updated_at"
> & { client: { id: string; name: string } | null };

export async function listProcesses({ q, status, area, clientId, page = 1 }: ProcessFilters) {
  const supabase = await createClient();
  const from = (page - 1) * PROCESSES_PAGE_SIZE;

  let query = supabase
    .from("processes")
    .select(
      "id, number, action_type, practice_area, court, court_division, district, opposing_party, status, updated_at, client:clients(id, name)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false })
    .range(from, from + PROCESSES_PAGE_SIZE - 1);

  if (status) query = query.eq("status", status);
  if (area) query = query.eq("practice_area", area);
  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);

  const term = q ? sanitizeSearch(q) : "";
  if (term) {
    const conditions = [`action_type.ilike."*${term}*"`, `opposing_party.ilike."*${term}*"`];
    const digits = onlyDigits(term);
    if (digits.length >= 4) conditions.push(`number_digits.like.*${digits}*`);

    // Nome do cliente fica em outra tabela: resolve os ids antes e inclui no OR.
    const { data: matchingClients } = await supabase.from("clients").select("id").ilike("name", `%${term}%`).limit(200);
    if (matchingClients?.length) conditions.push(`client_id.in.(${matchingClients.map((c) => c.id).join(",")})`);

    query = query.or(conditions.join(","));
  }

  const { data, count, error } = await query;
  if (error) throw new Error("Falha ao carregar processos.");
  return { processes: (data ?? []) as unknown as ProcessListItem[], total: count ?? 0 };
}

export type ProcessWithClient = Process & { client: { id: string; name: string } | null };

export async function getProcess(id: string): Promise<ProcessWithClient> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("processes").select("*, client:clients(id, name)").eq("id", id).maybeSingle();
  if (error) throw new Error("Falha ao carregar o processo.");
  if (!data) notFound();
  return data as unknown as ProcessWithClient;
}

/** Movimentações, prazos, audiências, tarefas e documentos do processo. */
export async function getProcessRelations(processId: string) {
  const supabase = await createClient();
  const [movements, deadlines, hearings, tasks, documents] = await Promise.all([
    supabase
      .from("process_movements")
      .select("id, occurred_on, description, created_at")
      .eq("process_id", processId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("deadlines")
      .select("id, title, description, due_date, priority, status")
      .eq("process_id", processId)
      .order("due_date"),
    supabase
      .from("appointments")
      .select("id, title, starts_at, ends_at, location, status")
      .eq("process_id", processId)
      .eq("kind", "audiencia")
      .order("starts_at", { ascending: false }),
    supabase
      .from("tasks")
      .select("id, title, due_date, priority, status")
      .eq("process_id", processId)
      .order("due_date", { nullsFirst: false }),
    supabase
      .from("documents")
      .select("id, name, category, size_bytes, created_at")
      .eq("process_id", processId)
      .order("created_at", { ascending: false }),
  ]);

  for (const r of [movements, deadlines, hearings, tasks, documents]) {
    if (r.error) throw new Error("Falha ao carregar os dados do processo.");
  }

  return {
    movements: movements.data ?? [],
    deadlines: deadlines.data ?? [],
    hearings: hearings.data ?? [],
    tasks: tasks.data ?? [],
    documents: documents.data ?? [],
  };
}
