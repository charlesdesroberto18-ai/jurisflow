import "server-only";
import { addDays, brazilDayStart, todayISO } from "@/lib/dates";
import type { AppointmentKind, Priority, ProcessStatus, TransactionKind } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import { financeSummary } from "./finance";

const LIST_LIMIT = 5;

type Named = { id: string; name: string } | null;
type ProcessRef = { id: string; number: string | null } | null;

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

/** Tudo o que a página inicial mostra, calculado a partir do banco. */
export async function getDashboard() {
  const supabase = await createClient();
  const today = todayISO();
  const nowISO = new Date().toISOString();
  const in7 = addDays(today, 7);
  const count = { count: "exact" as const, head: true };

  const [
    activeProcesses,
    deadlinesNext7,
    hearingsNext30,
    openTasks,
    activeClients,
    finance,
    dueDeadlines,
    upcomingHearings,
    lateTasks,
    latePayments,
    nextAppointments,
    recentProcesses,
  ] = await Promise.all([
    supabase.from("processes").select("id", count).eq("status", "ativo"),
    supabase.from("deadlines").select("id", count).eq("status", "pendente").gte("due_date", today).lte("due_date", in7),
    supabase
      .from("appointments")
      .select("id", count)
      .eq("kind", "audiencia")
      .eq("status", "agendado")
      .gte("starts_at", nowISO)
      .lt("starts_at", brazilDayStart(addDays(today, 31))),
    supabase.from("tasks").select("id", count).neq("status", "concluida"),
    supabase.from("clients").select("id", count).eq("status", "ativo"),
    financeSummary({ period: "mes" }),

    // Atenção hoje: prazos vencidos ou que vencem hoje.
    supabase
      .from("deadlines")
      .select("id, title, due_date, priority, process:processes(id, number)", { count: "exact" })
      .eq("status", "pendente")
      .lte("due_date", today)
      .order("due_date")
      .limit(LIST_LIMIT),
    // Audiências dos próximos 7 dias.
    supabase
      .from("appointments")
      .select("id, title, starts_at, location, process:processes(id, number)", { count: "exact" })
      .eq("kind", "audiencia")
      .eq("status", "agendado")
      .gte("starts_at", nowISO)
      .lt("starts_at", brazilDayStart(addDays(today, 8)))
      .order("starts_at")
      .limit(LIST_LIMIT),
    supabase
      .from("tasks")
      .select("id, title, due_date, priority, client:clients(id, name)", { count: "exact" })
      .neq("status", "concluida")
      .lt("due_date", today)
      .order("due_date")
      .limit(LIST_LIMIT),
    supabase
      .from("financial_transactions")
      .select("id, description, amount, due_date, kind, client:clients(id, name)", { count: "exact" })
      .eq("status", "pendente")
      .neq("kind", "despesa")
      .lt("due_date", today)
      .order("due_date")
      .limit(LIST_LIMIT),

    // Próximos compromissos (qualquer tipo).
    supabase
      .from("appointments")
      .select("id, kind, title, starts_at, all_day, location, client:clients(id, name), process:processes(id, number)")
      .eq("status", "agendado")
      .gte("starts_at", brazilDayStart(today))
      .order("starts_at")
      .limit(6),
    // Processos com atividade mais recente.
    supabase
      .from("processes")
      .select("id, number, action_type, status, updated_at, client:clients(id, name)")
      .order("updated_at", { ascending: false })
      .limit(LIST_LIMIT),
  ]);

  const failed = [activeProcesses, deadlinesNext7, hearingsNext30, openTasks, activeClients, dueDeadlines, upcomingHearings, lateTasks, latePayments, nextAppointments, recentProcesses].find(
    (r) => r.error,
  );
  if (failed) throw new Error("Falha ao carregar o dashboard.");

  return {
    today,
    indicators: {
      activeProcesses: activeProcesses.count ?? 0,
      deadlinesNext7: deadlinesNext7.count ?? 0,
      hearingsNext30: hearingsNext30.count ?? 0,
      openTasks: openTasks.count ?? 0,
      activeClients: activeClients.count ?? 0,
      receivable: finance.receivable,
    },
    attention: {
      deadlines: {
        total: dueDeadlines.count ?? 0,
        items: (dueDeadlines.data ?? []) as unknown as { id: string; title: string; due_date: string; priority: Priority; process: ProcessRef }[],
      },
      hearings: {
        total: upcomingHearings.count ?? 0,
        items: (upcomingHearings.data ?? []) as unknown as { id: string; title: string; starts_at: string; location: string | null; process: ProcessRef }[],
      },
      tasks: {
        total: lateTasks.count ?? 0,
        items: (lateTasks.data ?? []) as unknown as { id: string; title: string; due_date: string; priority: Priority; client: Named }[],
      },
      payments: {
        total: latePayments.count ?? 0,
        overdueAmount: finance.overdue,
        items: (latePayments.data ?? []).map((t) => ({ ...t, amount: Number(t.amount) })) as unknown as {
          id: string;
          description: string;
          amount: number;
          due_date: string;
          kind: TransactionKind;
          client: Named;
        }[],
      },
    },
    nextAppointments: (nextAppointments.data ?? []) as unknown as {
      id: string;
      kind: AppointmentKind;
      title: string;
      starts_at: string;
      all_day: boolean;
      location: string | null;
      client: Named;
      process: ProcessRef;
    }[],
    recentProcesses: (recentProcesses.data ?? []) as unknown as {
      id: string;
      number: string | null;
      action_type: string | null;
      status: ProcessStatus;
      updated_at: string;
      client: Named;
    }[],
  };
}
