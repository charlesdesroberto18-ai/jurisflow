import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { AlarmClock, CalendarDays, CircleDollarSign, Gavel, ListTodo, Scale, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { getDashboard } from "@/lib/data/dashboard";
import { isoDateInBrazil, labelLongDay, relativeDay, timeInBrazil } from "@/lib/dates";
import { appointmentKindLabel, processStatusLabel, processStatusTone } from "@/lib/domain";
import { formatCurrency, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

function AttentionBlock({
  icon: Icon,
  title,
  total,
  href,
  emptyText,
  children,
}: {
  icon: LucideIcon;
  title: string;
  total: number;
  href: string;
  emptyText: string;
  children: ReactNode;
}) {
  const urgent = total > 0;
  return (
    <section className="px-5 py-4">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-control",
            urgent ? "bg-danger-soft text-danger" : "bg-subtle text-ink-3",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <h3 className="flex-1 text-sm font-semibold">{title}</h3>
        <Link href={href} className={cn("tabular text-sm font-medium hover:underline", urgent ? "text-danger" : "text-ink-3")}>
          {total}
        </Link>
      </div>
      {urgent ? <ul className="mt-2 space-y-1.5 pl-11">{children}</ul> : <p className="mt-1 pl-11 text-sm text-ink-3">{emptyText}</p>}
      {total > 5 && (
        <Link href={href} className="mt-2 block pl-11 text-sm font-medium text-brand hover:underline">
          Ver todos os {total}
        </Link>
      )}
    </section>
  );
}

function Item({ href, children, meta }: { href: string; children: ReactNode; meta: ReactNode }) {
  return (
    <li className="flex items-baseline justify-between gap-3 text-sm">
      <Link href={href} className="min-w-0 truncate text-ink hover:text-brand hover:underline">
        {children}
      </Link>
      <span className="tabular shrink-0 text-ink-3">{meta}</span>
    </li>
  );
}

export default async function DashboardPage() {
  await connection(); // tudo aqui depende da data de hoje
  const d = await getDashboard();
  const { attention: a } = d;

  const indicators = [
    { label: "Processos ativos", value: String(d.indicators.activeProcesses), href: "/processos?status=ativo" },
    { label: "Prazos em 7 dias", value: String(d.indicators.deadlinesNext7), href: "/prazos?situacao=proximos" },
    { label: "Audiências em 30 dias", value: String(d.indicators.hearingsNext30), href: "/agenda?visao=mes" },
    { label: "Tarefas pendentes", value: String(d.indicators.openTasks), href: "/tarefas" },
    { label: "Clientes ativos", value: String(d.indicators.activeClients), href: "/clientes?status=ativo" },
    { label: "A receber", value: formatCurrency(d.indicators.receivable), href: "/financeiro?periodo=tudo&situacao=pendente" },
  ];
  const attentionTotal = a.deadlines.total + a.hearings.total + a.tasks.total + a.payments.total;

  return (
    <>
      <PageHeader title="Visão geral" description={labelLongDay(d.today)} />

      <Card className="mb-6 overflow-hidden">
        <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-cols-6">
          {indicators.map((item) => (
            <li key={item.label} className="bg-surface">
              <Link href={item.href} className="group block px-5 py-4 transition-colors hover:bg-subtle">
                <p className="text-sm text-ink-3 group-hover:text-ink-2">{item.label}</p>
                <p className="tabular mt-1 truncate text-2xl font-semibold tracking-[-0.01em] text-ink">{item.value}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Atenção hoje"
            description={
              attentionTotal === 0 ? "Nada pendente para hoje." : "O que precisa de ação antes do fim do dia."
            }
          />
          <div className="divide-y divide-line">
            <AttentionBlock
              icon={AlarmClock}
              title="Prazos vencendo"
              total={a.deadlines.total}
              href="/prazos?situacao=vencidos"
              emptyText="Nenhum prazo vence hoje nem está vencido."
            >
              {a.deadlines.items.map((x) => (
                <Item
                  key={x.id}
                  href={x.process ? `/processos/${x.process.id}?aba=prazos` : "/prazos?situacao=vencidos"}
                  meta={x.due_date === d.today ? "hoje" : `venceu ${relativeDay(x.due_date, d.today)}`}
                >
                  {x.title}
                </Item>
              ))}
            </AttentionBlock>
            <AttentionBlock
              icon={Gavel}
              title="Audiências nos próximos 7 dias"
              total={a.hearings.total}
              href="/agenda?visao=semana"
              emptyText="Nenhuma audiência nos próximos 7 dias."
            >
              {a.hearings.items.map((x) => (
                <Item
                  key={x.id}
                  href={x.process ? `/processos/${x.process.id}?aba=audiencias` : `/agenda?visao=dia&data=${isoDateInBrazil(x.starts_at)}`}
                  meta={`${relativeDay(isoDateInBrazil(x.starts_at), d.today)}, ${timeInBrazil(x.starts_at)}`}
                >
                  {x.title}
                </Item>
              ))}
            </AttentionBlock>
            <AttentionBlock icon={ListTodo} title="Tarefas atrasadas" total={a.tasks.total} href="/tarefas?situacao=atrasadas" emptyText="Nenhuma tarefa atrasada.">
              {a.tasks.items.map((x) => (
                <Item key={x.id} href="/tarefas?situacao=atrasadas" meta={relativeDay(x.due_date, d.today)}>
                  {x.title}
                  {x.client && <span className="text-ink-3"> ({x.client.name})</span>}
                </Item>
              ))}
            </AttentionBlock>
            <AttentionBlock
              icon={CircleDollarSign}
              title={a.payments.total > 0 ? `Pagamentos atrasados: ${formatCurrency(a.payments.overdueAmount)}` : "Pagamentos atrasados"}
              total={a.payments.total}
              href="/financeiro?periodo=tudo&situacao=atrasado"
              emptyText="Nenhum pagamento em atraso."
            >
              {a.payments.items.map((x) => (
                <Item
                  key={x.id}
                  href={x.client ? `/clientes/${x.client.id}?aba=financeiro` : "/financeiro?periodo=tudo&situacao=atrasado"}
                  meta={formatCurrency(x.amount)}
                >
                  {x.description}
                  {x.client && <span className="text-ink-3"> ({x.client.name})</span>}
                </Item>
              ))}
            </AttentionBlock>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Próximos compromissos"
            action={
              <Link href="/agenda" className="text-sm font-medium text-brand hover:underline">
                Agenda
              </Link>
            }
          />
          {d.nextAppointments.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Agenda livre" description="Audiências e reuniões cadastradas na agenda aparecem aqui." />
          ) : (
            <ol className="divide-y divide-line">
              {d.nextAppointments.map((x) => {
                const day = isoDateInBrazil(x.starts_at);
                return (
                  <li key={x.id}>
                    <Link href={`/agenda?visao=dia&data=${day}`} className="block px-5 py-3 hover:bg-subtle">
                      <p className="tabular text-sm text-ink-3">
                        {relativeDay(day, d.today)}
                        {!x.all_day && `, ${timeInBrazil(x.starts_at)}`}
                      </p>
                      <p className="mt-0.5 font-medium">{x.title}</p>
                      <p className="mt-0.5 truncate text-sm text-ink-3">
                        {appointmentKindLabel[x.kind]}
                        {x.client && `, ${x.client.name}`}
                      </p>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="Processos recentes"
          description="Com movimentação ou alteração mais recente."
          action={
            <Link href="/processos" className="text-sm font-medium text-brand hover:underline">
              Todos
            </Link>
          }
        />
        {d.recentProcesses.length === 0 ? (
          <EmptyState icon={Scale} title="Nenhum processo cadastrado" description="Os processos cadastrados ou atualizados aparecem aqui." />
        ) : (
          <ul className="divide-y divide-line">
            {d.recentProcesses.map((p) => (
              <li key={p.id}>
                <Link href={`/processos/${p.id}`} className="grid gap-1 px-5 py-3 hover:bg-subtle sm:grid-cols-[230px_1fr_auto] sm:items-center sm:gap-4">
                  <span className="font-mono text-[13px] whitespace-nowrap text-ink">{p.number ?? "Sem número"}</span>
                  <span className="min-w-0 truncate text-sm">
                    {p.client?.name}
                    {p.action_type && <span className="text-ink-3"> ({p.action_type})</span>}
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular text-sm text-ink-3">{formatDate(p.updated_at)}</span>
                    <Badge tone={processStatusTone[p.status]}>{processStatusLabel[p.status]}</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
