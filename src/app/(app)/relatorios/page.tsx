import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { BarList } from "@/components/reports/bar-list";
import { MonthlyColumns } from "@/components/reports/monthly-columns";
import { PrintButton } from "@/components/reports/print-button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/cn";
import { getReports } from "@/lib/data/reports";
import { labelLongDay } from "@/lib/dates";
import { formatCurrency } from "@/lib/format";

export const metadata: Metadata = { title: "Relatórios" };

function Stat({ label, value, href, tone }: { label: string; value: string | number; href?: string; tone?: "danger" }) {
  const body = (
    <>
      <p className="text-sm text-ink-3">{label}</p>
      <p className={cn("tabular mt-1 text-xl font-semibold tracking-[-0.01em]", tone === "danger" ? "text-danger" : "text-ink")}>{value}</p>
    </>
  );
  return (
    <li className="bg-surface">
      {href ? (
        <Link href={href} className="block px-5 py-4 hover:bg-subtle">
          {body}
        </Link>
      ) : (
        <div className="px-5 py-4">{body}</div>
      )}
    </li>
  );
}

function Stats({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  return (
    <ul
      className={cn(
        "grid gap-px border-b border-line bg-line",
        cols === 2 && "grid-cols-2",
        cols === 3 && "grid-cols-2 sm:grid-cols-3",
        cols === 4 && "grid-cols-2 lg:grid-cols-4",
      )}
    >
      {children}
    </ul>
  );
}

export default async function ReportsPage() {
  await connection(); // "vencido", "este mês" e os últimos 12 meses dependem da data de hoje
  const r = await getReports();

  return (
    <>
      <PageHeader
        title="Relatórios"
        description={`Situação do escritório em ${labelLongDay(r.today).toLowerCase()}.`}
        actions={<PrintButton />}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Processos por status" description={`${r.processes.total} processos cadastrados.`} />
          <div className="px-5 py-4">
            <BarList rows={r.processes.byStatus.map((b) => ({ key: b.key, label: b.label, value: b.count }))} emptyText="Nenhum processo cadastrado." />
          </div>
        </Card>
        <Card>
          <CardHeader title="Processos por área" />
          <div className="px-5 py-4">
            <BarList rows={r.processes.byArea.map((b) => ({ key: b.key, label: b.label, value: b.count }))} emptyText="Nenhum processo cadastrado." />
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Clientes" />
        <Stats cols={4}>
          <Stat label="Clientes ativos" value={r.clients.active} href="/clientes?status=ativo" />
          <Stat label="Pessoas físicas ativas" value={r.clients.pf} href="/clientes?status=ativo&tipo=pf" />
          <Stat label="Pessoas jurídicas ativas" value={r.clients.pj} href="/clientes?status=ativo&tipo=pj" />
          <Stat label="Inativos" value={r.clients.inactive} href="/clientes?status=inativo" />
        </Stats>
      </Card>

      <Card className="mt-6">
        <CardHeader title="Honorários" description="Entradas (honorários, parcelas e recebimentos); despesas ficam de fora." />
        <Stats cols={4}>
          <Stat label="Recebido este mês" value={formatCurrency(r.fees.receivedThisMonth)} href="/financeiro?periodo=mes&situacao=pago" />
          <Stat label="Recebido em 12 meses" value={formatCurrency(r.fees.received12m)} />
          <Stat label="Pendente (total)" value={formatCurrency(r.fees.pendingTotal)} href="/financeiro?periodo=tudo&situacao=pendente" />
          <Stat
            label="Em atraso"
            value={formatCurrency(r.fees.overdueTotal)}
            href="/financeiro?periodo=tudo&situacao=atrasado"
            tone={r.fees.overdueTotal > 0 ? "danger" : undefined}
          />
        </Stats>
        <div className="grid gap-8 px-5 py-5 lg:grid-cols-2">
          <MonthlyColumns data={r.fees.monthly} title="Recebido por mês, últimos 12 meses" />
          <div>
            <p className="mb-4 text-sm text-ink-3">Pendente por cliente (maiores valores)</p>
            <BarList
              rows={r.fees.pendingByClient.map((c) => ({ key: c.key, label: c.label, value: c.total, display: formatCurrency(c.total) }))}
              emptyText="Nenhum valor pendente."
            />
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Prazos" />
          <Stats>
            <Stat label="Pendentes" value={r.deadlines.pending} href="/prazos?situacao=pendentes" />
            <Stat label="Vencidos" value={r.deadlines.overdue} href="/prazos?situacao=vencidos" tone={r.deadlines.overdue > 0 ? "danger" : undefined} />
            <Stat label="Concluídos no mês" value={r.deadlines.doneThisMonth} href="/prazos?situacao=concluidos" />
          </Stats>
          <div className="px-5 py-4">
            <p className="mb-3 text-sm text-ink-3">Pendentes por prioridade</p>
            <BarList rows={r.deadlines.byPriority.map((b) => ({ key: b.key, label: b.label, value: b.count }))} emptyText="Nenhum prazo pendente." />
          </div>
        </Card>
        <Card>
          <CardHeader title="Tarefas" />
          <Stats cols={2}>
            <Stat label="Cadastradas" value={r.tasks.total} href="/tarefas?situacao=todas" />
            <Stat label="Atrasadas" value={r.tasks.overdue} href="/tarefas?situacao=atrasadas" tone={r.tasks.overdue > 0 ? "danger" : undefined} />
          </Stats>
          <div className="px-5 py-4">
            <p className="mb-3 text-sm text-ink-3">Por status</p>
            <BarList rows={r.tasks.byStatus.map((b) => ({ key: b.key, label: b.label, value: b.count }))} emptyText="Nenhuma tarefa cadastrada." />
          </div>
        </Card>
      </div>
    </>
  );
}
