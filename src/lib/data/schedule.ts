import "server-only";
import { addDays, brazilDayStart, todayISO } from "@/lib/dates";
import type { AppointmentKind, AppointmentStatus, Priority, TaskStatus } from "@/lib/domain";
import { sanitizeSearch } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

export type ProcessOption = { id: string; number: string | null; action_type: string | null; client_id: string; client_name: string };

/** Processos para selects: número (ou tipo de ação) e cliente. */
export async function listProcessOptions(): Promise<ProcessOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("processes")
    .select("id, number, action_type, client_id, status, client:clients(name)")
    .order("updated_at", { ascending: false })
    .limit(2000);
  if (error) throw new Error("Falha ao carregar processos.");
  return (data ?? []).map((p) => ({
    id: p.id,
    number: p.number,
    action_type: p.action_type,
    client_id: p.client_id,
    client_name: (p.client as unknown as { name: string } | null)?.name ?? "",
  }));
}

// ---------------------------------------------------------------------
// Prazos
// ---------------------------------------------------------------------

export type DeadlineSituationFilter = "vencidos" | "proximos" | "pendentes" | "concluidos" | "todos";

export type DeadlineItem = {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  priority: Priority;
  status: "pendente" | "concluido";
  completed_at: string | null;
  process: { id: string; number: string | null; action_type: string | null; client: { id: string; name: string } | null } | null;
};

const DEADLINE_SELECT =
  "id, title, description, due_date, priority, status, completed_at, process:processes(id, number, action_type, client:clients(id, name))";

export async function listDeadlines({
  situacao = "pendentes",
  priority,
  q,
  processId,
}: {
  situacao?: DeadlineSituationFilter;
  priority?: Priority;
  q?: string;
  processId?: string;
}) {
  const supabase = await createClient();
  const today = todayISO();
  let query = supabase.from("deadlines").select(DEADLINE_SELECT).limit(300);

  switch (situacao) {
    case "vencidos":
      query = query.eq("status", "pendente").lt("due_date", today).order("due_date");
      break;
    case "proximos":
      query = query.eq("status", "pendente").gte("due_date", today).lte("due_date", addDays(today, 7)).order("due_date");
      break;
    case "pendentes":
      query = query.eq("status", "pendente").order("due_date");
      break;
    case "concluidos":
      query = query.eq("status", "concluido").order("completed_at", { ascending: false });
      break;
    default:
      // Dentro de um processo, a leitura natural é cronológica.
      query = query.order("due_date", { ascending: Boolean(processId) });
  }
  if (processId) query = query.eq("process_id", processId);
  if (priority) query = query.eq("priority", priority);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.ilike("title", `%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar prazos.");
  return (data ?? []) as unknown as DeadlineItem[];
}

/** Contagens para os atalhos de situação. */
export async function countDeadlines() {
  const supabase = await createClient();
  const today = todayISO();
  const base = () => supabase.from("deadlines").select("id", { count: "exact", head: true }).eq("status", "pendente");
  const [vencidos, proximos, pendentes] = await Promise.all([
    base().lt("due_date", today),
    base().gte("due_date", today).lte("due_date", addDays(today, 7)),
    base(),
  ]);
  return { vencidos: vencidos.count ?? 0, proximos: proximos.count ?? 0, pendentes: pendentes.count ?? 0 };
}

// ---------------------------------------------------------------------
// Tarefas
// ---------------------------------------------------------------------

export type TaskSituationFilter = "abertas" | "atrasadas" | "concluidas" | "todas";

export type TaskItem = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: Priority;
  status: TaskStatus;
  completed_at: string | null;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null; action_type: string | null } | null;
};

const TASK_SELECT =
  "id, title, description, due_date, priority, status, completed_at, client:clients(id, name), process:processes(id, number, action_type)";

export async function listTasks({
  situacao = "abertas",
  priority,
  q,
  processId,
}: {
  situacao?: TaskSituationFilter;
  priority?: Priority;
  q?: string;
  processId?: string;
}) {
  const supabase = await createClient();
  const today = todayISO();
  let query = supabase.from("tasks").select(TASK_SELECT).limit(300);

  switch (situacao) {
    case "abertas":
      query = query.neq("status", "concluida").order("due_date", { nullsFirst: false });
      break;
    case "atrasadas":
      query = query.neq("status", "concluida").lt("due_date", today).order("due_date");
      break;
    case "concluidas":
      query = query.eq("status", "concluida").order("completed_at", { ascending: false });
      break;
    default:
      query = processId ? query.order("due_date", { nullsFirst: false }) : query.order("created_at", { ascending: false });
  }
  if (processId) query = query.eq("process_id", processId);
  if (priority) query = query.eq("priority", priority);
  const term = q ? sanitizeSearch(q) : "";
  if (term) query = query.ilike("title", `%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error("Falha ao carregar tarefas.");
  return (data ?? []) as unknown as TaskItem[];
}

export async function countTasks() {
  const supabase = await createClient();
  const today = todayISO();
  const base = () => supabase.from("tasks").select("id", { count: "exact", head: true }).neq("status", "concluida");
  const [abertas, atrasadas] = await Promise.all([base(), base().lt("due_date", today)]);
  return { abertas: abertas.count ?? 0, atrasadas: atrasadas.count ?? 0 };
}

// ---------------------------------------------------------------------
// Agenda
// ---------------------------------------------------------------------

export type AppointmentItem = {
  id: string;
  kind: AppointmentKind;
  title: string;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  location: string | null;
  status: AppointmentStatus;
  notes: string | null;
  client: { id: string; name: string } | null;
  process: { id: string; number: string | null } | null;
};

/** Compromissos e prazos pendentes entre duas datas (inclusive), no fuso de Brasília. */
export async function listAgenda(fromISO: string, toISO: string) {
  const supabase = await createClient();
  const [appointments, deadlines] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, kind, title, starts_at, ends_at, all_day, location, status, notes, client:clients(id, name), process:processes(id, number)")
      .gte("starts_at", brazilDayStart(fromISO))
      .lt("starts_at", brazilDayStart(addDays(toISO, 1)))
      .order("starts_at"),
    supabase
      .from("deadlines")
      .select("id, title, due_date, priority, status, process:processes(id, number)")
      .gte("due_date", fromISO)
      .lte("due_date", toISO)
      .order("due_date"),
  ]);
  if (appointments.error || deadlines.error) throw new Error("Falha ao carregar a agenda.");
  return {
    appointments: (appointments.data ?? []) as unknown as AppointmentItem[],
    deadlines: (deadlines.data ?? []) as unknown as {
      id: string;
      title: string;
      due_date: string;
      priority: Priority;
      status: "pendente" | "concluido";
      process: { id: string; number: string | null } | null;
    }[],
  };
}

/** Audiências de um processo (compromissos do tipo "audiencia"). */
export async function listProcessHearings(processId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("id, kind, title, starts_at, ends_at, all_day, location, status, notes, client:clients(id, name), process:processes(id, number)")
    .eq("process_id", processId)
    .eq("kind", "audiencia")
    .order("starts_at", { ascending: false });
  if (error) throw new Error("Falha ao carregar audiências.");
  return (data ?? []) as unknown as AppointmentItem[];
}
