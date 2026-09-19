import "server-only";
import { addDays, brazilDayStart, todayISO } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type Alert = { key: string; text: string; href: string; urgent: boolean };

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many.replace("#", String(n)));

/**
 * Alertas do sino de notificações: só contagens (consultas leves), carregadas no
 * layout da área logada e atualizadas a cada alteração de dados.
 */
export async function getAlerts(): Promise<Alert[]> {
  const supabase = await createClient();
  const today = todayISO();
  const head = { count: "exact" as const, head: true };

  const [overdueDl, todayDl, hearings, lateTasks, latePay] = await Promise.all([
    supabase.from("deadlines").select("id", head).eq("status", "pendente").lt("due_date", today),
    supabase.from("deadlines").select("id", head).eq("status", "pendente").eq("due_date", today),
    supabase
      .from("appointments")
      .select("id", head)
      .eq("kind", "audiencia")
      .eq("status", "agendado")
      .gte("starts_at", brazilDayStart(today))
      .lt("starts_at", brazilDayStart(addDays(today, 2))),
    supabase.from("tasks").select("id", head).neq("status", "concluida").lt("due_date", today),
    supabase.from("financial_transactions").select("id", head).eq("status", "pendente").neq("kind", "despesa").lt("due_date", today),
  ]);

  const alerts: Alert[] = [];
  const n = (r: { count: number | null }) => r.count ?? 0;

  if (n(overdueDl)) alerts.push({ key: "dl-late", urgent: true, href: "/prazos?situacao=vencidos", text: plural(n(overdueDl), "1 prazo vencido", "# prazos vencidos") });
  if (n(todayDl)) alerts.push({ key: "dl-today", urgent: true, href: "/prazos?situacao=proximos", text: plural(n(todayDl), "1 prazo vence hoje", "# prazos vencem hoje") });
  if (n(hearings)) alerts.push({ key: "hearings", urgent: false, href: "/agenda?visao=semana", text: plural(n(hearings), "1 audiência hoje ou amanhã", "# audiências hoje ou amanhã") });
  if (n(lateTasks)) alerts.push({ key: "tasks", urgent: false, href: "/tarefas?situacao=atrasadas", text: plural(n(lateTasks), "1 tarefa atrasada", "# tarefas atrasadas") });
  if (n(latePay)) alerts.push({ key: "pay", urgent: false, href: "/financeiro?periodo=tudo&situacao=atrasado", text: plural(n(latePay), "1 pagamento atrasado", "# pagamentos atrasados") });

  return alerts;
}
