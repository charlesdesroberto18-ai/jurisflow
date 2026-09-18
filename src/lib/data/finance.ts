import "server-only";
import { notFound } from "next/navigation";
import { addDays, todayISO } from "@/lib/dates";
import { periodRange, type PeriodKey } from "@/lib/periods";

import type { ContractStatus, TransactionKind, TransactionStatus } from "@/lib/domain";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export { PERIODS, periodRange, type PeriodKey } from "@/lib/periods";

const UUID = /^[0-9a-f-]{36}$/i;

// ---------------------------------------------------------------------
// Lançamentos
// ---------------------------------------------------------------------

export type TransactionItem = {
  id: string;
  kind: TransactionKind;
  description: string;
  amount: number;
  due_date: string;
  paid_on: string | null;
  status: TransactionStatus;
  installment_number: number | null;
  installment_total: number | null;
  notes: string | null;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null } | null;
  contract: { id: string; type: string } | null;
};

export type SituationFilter = "pendente" | "atrasado" | "pago" | "cancelado";

export type TransactionFilters = {
  period?: PeriodKey;
  clientId?: string;
  contractId?: string;
  kind?: TransactionKind;
  situation?: SituationFilter;
  q?: string;
};

const TX_SELECT =
  "id, kind, description, amount, due_date, paid_on, status, installment_number, installment_total, notes, client:clients(id, name), process:processes(id, number), contract:contracts(id, type)";

export async function listTransactions({ period = "mes", clientId, contractId, kind, situation, q }: TransactionFilters) {
  const supabase = await createClient();
  const today = todayISO();
  let query = supabase.from("financial_transactions").select(TX_SELECT).order("due_date").order("created_at").limit(1000);

  const range = periodRange(period, today);
  if (range) query = query.gte("due_date", range[0]).lte("due_date", range[1]);
  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);
  if (contractId && UUID.test(contractId)) query = query.eq("contract_id", contractId);
  if (kind) query = query.eq("kind", kind);
  if (situation === "pendente") query = query.eq("status", "pendente").gte("due_date", today);
  if (situation === "atrasado") query = query.eq("status", "pendente").lt("due_date", today);
  if (situation === "pago" || situation === "cancelado") query = query.eq("status", situation);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.ilike("description", `%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar lançamentos.");
  return (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) })) as unknown as TransactionItem[];
}

/**
 * Indicadores do escritório. "Recebido" e "despesas" usam a data de pagamento
 * dentro do período; "a receber" e "em atraso" consideram todos os pendentes.
 */
export async function financeSummary({ period = "mes", clientId }: { period?: PeriodKey; clientId?: string }) {
  const supabase = await createClient();
  const today = todayISO();
  let query = supabase.from("financial_transactions").select("kind, amount, status, due_date, paid_on").neq("status", "cancelado").limit(20000);
  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);
  const { data, error } = await query;
  if (error) throw new Error("Falha ao calcular os indicadores.");

  const range = periodRange(period, today);
  const inRange = (d: string | null) => d != null && (!range || (d >= range[0] && d <= range[1]));
  const next30 = addDays(today, 30);
  const sum = { received: 0, expenses: 0, receivable: 0, overdue: 0, overdueCount: 0, upcoming: 0, upcomingCount: 0 };

  for (const t of data ?? []) {
    const amount = Number(t.amount);
    const income = t.kind !== "despesa";
    if (t.status === "pago") {
      if (inRange(t.paid_on)) {
        if (income) sum.received += amount;
        else sum.expenses += amount;
      }
      continue;
    }
    // pendente
    if (!income) continue;
    sum.receivable += amount;
    if (t.due_date < today) {
      sum.overdue += amount;
      sum.overdueCount++;
    } else if (t.due_date <= next30) {
      sum.upcoming += amount;
      sum.upcomingCount++;
    }
  }
  return sum;
}

// ---------------------------------------------------------------------
// Contratos
// ---------------------------------------------------------------------

export type ContractItem = {
  id: string;
  type: string;
  start_date: string;
  end_date: string | null;
  amount: number | null;
  payment_method: string | null;
  status: ContractStatus;
  notes: string | null;
  client_id: string;
  process_id: string | null;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null } | null;
};

const CONTRACT_SELECT =
  "id, type, start_date, end_date, amount, payment_method, status, notes, client_id, process_id, client:clients(id, name), process:processes(id, number)";

export async function listContracts({ status, clientId, q }: { status?: ContractStatus; clientId?: string; q?: string }) {
  const supabase = await createClient();
  let query = supabase.from("contracts").select(CONTRACT_SELECT).order("start_date", { ascending: false }).limit(1000);
  if (status) query = query.eq("status", status);
  if (clientId && UUID.test(clientId)) query = query.eq("client_id", clientId);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.ilike("type", `%${term}%`);
  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar contratos.");
  return (data ?? []).map((c) => ({ ...c, amount: c.amount == null ? null : Number(c.amount) })) as unknown as ContractItem[];
}

export async function getContract(id: string): Promise<ContractItem> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").select(CONTRACT_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error("Falha ao carregar o contrato.");
  if (!data) notFound();
  return { ...data, amount: data.amount == null ? null : Number(data.amount) } as unknown as ContractItem;
}
