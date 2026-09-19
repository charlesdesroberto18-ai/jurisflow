import "server-only";
import { addMonths, startOfMonth, todayISO } from "@/lib/dates";
import { priorityLabel, processStatusLabel, taskStatusLabel } from "@/lib/domain";
import { countBy, monthlyTotals, sumBy } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";
import { PROCESS_STATUSES } from "@/lib/validation/process";
import { PRIORITIES, TASK_STATUSES } from "@/lib/validation/schedule";

const MAX = 20000;

export async function getReports() {
  const supabase = await createClient();
  const today = todayISO();
  const since12m = addMonths(startOfMonth(today), -11);

  const [processes, clients, received, pending, deadlines, tasks] = await Promise.all([
    supabase.from("processes").select("status, practice_area").limit(MAX),
    supabase.from("clients").select("status, type").limit(MAX),
    supabase
      .from("financial_transactions")
      .select("amount, paid_on")
      .eq("status", "pago")
      .neq("kind", "despesa")
      .gte("paid_on", since12m)
      .limit(MAX),
    supabase
      .from("financial_transactions")
      .select("amount, due_date, client:clients(id, name)")
      .eq("status", "pendente")
      .neq("kind", "despesa")
      .limit(MAX),
    supabase.from("deadlines").select("status, due_date, priority, completed_at").limit(MAX),
    supabase.from("tasks").select("status, due_date").limit(MAX),
  ]);
  for (const r of [processes, clients, received, pending, deadlines, tasks]) {
    if (r.error) throw new Error("Falha ao carregar os relatórios.");
  }

  const p = processes.data ?? [];
  const c = clients.data ?? [];
  const rec = (received.data ?? []).map((t) => ({ date: t.paid_on as string, amount: Number(t.amount) }));
  const pend = (pending.data ?? []).map((t) => ({
    amount: Number(t.amount),
    due_date: t.due_date,
    client: t.client as unknown as { id: string; name: string } | null,
  }));
  const dl = deadlines.data ?? [];
  const tk = tasks.data ?? [];
  const monthStart = startOfMonth(today);

  const pendingDeadlines = dl.filter((d) => d.status === "pendente");

  return {
    today,
    processes: {
      total: p.length,
      byStatus: countBy(p, (x) => x.status, PROCESS_STATUSES.map((s) => ({ key: s, label: processStatusLabel[s] }))),
      byArea: countBy(p, (x) => x.practice_area, [], "Área não informada"),
    },
    clients: {
      total: c.length,
      active: c.filter((x) => x.status === "ativo").length,
      inactive: c.filter((x) => x.status === "inativo").length,
      pf: c.filter((x) => x.type === "pf" && x.status === "ativo").length,
      pj: c.filter((x) => x.type === "pj" && x.status === "ativo").length,
    },
    fees: {
      monthly: monthlyTotals(rec, today, 12),
      received12m: rec.reduce((s, r) => s + r.amount, 0),
      receivedThisMonth: rec.filter((r) => r.date >= monthStart).reduce((s, r) => s + r.amount, 0),
      pendingTotal: pend.reduce((s, r) => s + r.amount, 0),
      overdueTotal: pend.filter((r) => r.due_date < today).reduce((s, r) => s + r.amount, 0),
      pendingByClient: sumBy(
        pend,
        (r) => (r.client ? { key: r.client.id, label: r.client.name } : null),
        (r) => r.amount,
      ),
    },
    deadlines: {
      pending: pendingDeadlines.length,
      overdue: pendingDeadlines.filter((d) => d.due_date < today).length,
      doneThisMonth: dl.filter((d) => d.status === "concluido" && d.completed_at && d.completed_at.slice(0, 10) >= monthStart).length,
      byPriority: countBy(pendingDeadlines, (d) => d.priority, PRIORITIES.map((x) => ({ key: x, label: priorityLabel[x] }))),
    },
    tasks: {
      total: tk.length,
      overdue: tk.filter((t) => t.status !== "concluida" && t.due_date && t.due_date < today).length,
      byStatus: countBy(tk, (t) => t.status, TASK_STATUSES.map((s) => ({ key: s, label: taskStatusLabel[s] }))),
    },
  };
}

export type ReportsData = Awaited<ReturnType<typeof getReports>>;
