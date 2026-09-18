import type { Metadata } from "next";
import { connection } from "next/server";
import { AlarmClock, CalendarClock, CalendarDays, CircleDollarSign, Gavel, ListTodo, Scale } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Dashboard" };

const today = () =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );

// Fase 9: os valores passam a ser calculados a partir do banco.
const indicators = [
  { label: "Processos ativos", value: null },
  { label: "Prazos nos próximos 7 dias", value: null },
  { label: "Audiências próximas", value: null },
  { label: "Tarefas pendentes", value: null },
  { label: "Clientes ativos", value: null },
  { label: "A receber", value: null },
];

const attention: { label: string; icon: LucideIcon; empty: string }[] = [
  { label: "Prazos vencendo", icon: AlarmClock, empty: "Nenhum prazo vence hoje." },
  { label: "Audiências próximas", icon: Gavel, empty: "Nenhuma audiência nos próximos dias." },
  { label: "Tarefas atrasadas", icon: ListTodo, empty: "Nenhuma tarefa atrasada." },
  { label: "Pagamentos atrasados", icon: CircleDollarSign, empty: "Nenhum pagamento em atraso." },
];

export default async function DashboardPage() {
  await connection();
  const date = today();
  return (
    <>
      <PageHeader title="Visão geral" description={date.charAt(0).toUpperCase() + date.slice(1)} />

      <Card className="mb-6 overflow-hidden">
        {/* gap-px sobre fundo de linha desenha as divisórias em qualquer quantidade de colunas. */}
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-cols-6">
          {indicators.map((item) => (
            <div key={item.label} className="bg-surface px-5 py-4">
              <dt className="text-sm text-ink-3">{item.label}</dt>
              <dd className="tabular mt-1 text-2xl font-semibold tracking-[-0.01em] text-ink">{item.value ?? "—"}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Atenção hoje" description="O que precisa de ação antes do fim do dia." />
          <ul className="divide-y divide-line">
            {attention.map(({ label, icon: Icon, empty }) => (
              <li key={label} className="flex items-center gap-4 px-5 py-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-subtle text-ink-3">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{label}</p>
                  <p className="text-sm text-ink-3">{empty}</p>
                </div>
                <span className="tabular text-sm font-medium text-ink-3">0</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Próximos compromissos" />
          <EmptyState
            icon={CalendarDays}
            title="Agenda livre"
            description="Audiências e reuniões cadastradas na agenda aparecem aqui."
          />
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Processos recentes" />
        <EmptyState
          icon={Scale}
          title="Nenhum processo cadastrado"
          description="Os últimos processos cadastrados ou atualizados aparecem aqui."
        />
      </Card>

      <p className="mt-6 flex items-center gap-2 text-sm text-ink-3">
        <CalendarClock className="size-4" aria-hidden />
        Os indicadores passam a refletir os dados do escritório conforme os módulos forem ativados.
      </p>
    </>
  );
}
