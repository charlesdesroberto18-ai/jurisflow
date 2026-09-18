import type { Metadata } from "next";
import { connection } from "next/server";
import { TransactionList } from "@/components/finance/transaction-list";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { cn } from "@/lib/cn";
import { listClientOptions } from "@/lib/data/clients";
import { listContractOptions } from "@/lib/data/documents";
import { financeSummary, listTransactions, PERIODS, type PeriodKey, type SituationFilter } from "@/lib/data/finance";
import { listProcessOptions } from "@/lib/data/schedule";
import { transactionKindLabel, type TransactionKind } from "@/lib/domain";
import { formatCurrency } from "@/lib/format";
import { TRANSACTION_KINDS } from "@/lib/validation/finance";

export const metadata: Metadata = { title: "Financeiro" };

const SITUATIONS: { value: SituationFilter; label: string }[] = [
  { value: "pendente", label: "A vencer" },
  { value: "atrasado", label: "Atrasados" },
  { value: "pago", label: "Pagos" },
  { value: "cancelado", label: "Cancelados" },
];

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function FinancePage({ searchParams }: PageProps<"/financeiro">) {
  await connection(); // "atrasado" e os períodos dependem da data de hoje
  const sp = await searchParams;
  const period = (PERIODS.find((p) => p.key === sp.periodo)?.key ?? "mes") as PeriodKey;
  const clientId = str(sp.cliente);
  const kind = TRANSACTION_KINDS.includes(str(sp.tipo) as TransactionKind) ? (str(sp.tipo) as TransactionKind) : undefined;
  const situation = SITUATIONS.find((s) => s.value === sp.situacao)?.value;
  const q = str(sp.q)?.slice(0, 80) ?? "";

  const [transactions, summary, clients, processes, contracts] = await Promise.all([
    listTransactions({ period, clientId, kind, situation, q }),
    financeSummary({ period, clientId }),
    listClientOptions(),
    listProcessOptions(),
    listContractOptions(),
  ]);

  const periodLabel = PERIODS.find((p) => p.key === period)!.label.toLowerCase();
  const hrefFor = (key: string) => {
    const params = new URLSearchParams({ periodo: key });
    if (clientId) params.set("cliente", clientId);
    if (kind) params.set("tipo", kind);
    if (situation) params.set("situacao", situation);
    if (q) params.set("q", q);
    return `/financeiro?${params}`;
  };

  const kpis = [
    { label: `Recebido (${periodLabel})`, value: summary.received, tone: "" },
    { label: "A receber", value: summary.receivable, tone: "" },
    {
      label: summary.overdueCount === 1 ? "Em atraso (1 lançamento)" : `Em atraso (${summary.overdueCount} lançamentos)`,
      value: summary.overdue,
      tone: summary.overdue > 0 ? "text-danger" : "",
    },
    { label: "Vence em 30 dias", value: summary.upcoming, tone: "" },
    { label: `Despesas pagas (${periodLabel})`, value: summary.expenses, tone: "text-ink-2" },
  ];

  return (
    <>
      <PageHeader title="Financeiro" description="Honorários, parcelas, recebimentos e despesas do escritório." />

      <Card className="mb-6 overflow-hidden">
        <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-5">
          {kpis.map((k, i) => (
            <div key={k.label} className={cn("bg-surface px-5 py-4", i === 0 && "col-span-2 lg:col-span-1")}>
              <dt className="text-sm text-ink-3">{k.label}</dt>
              <dd className={cn("tabular mt-1 text-xl font-semibold tracking-[-0.01em] text-ink", k.tone)}>{formatCurrency(k.value)}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <div className="mb-4">
        <SegmentedLinks label="Período" active={period} items={PERIODS.map((p) => ({ key: p.key, label: p.label, href: hrefFor(p.key) }))} />
      </div>

      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar pela descrição"
          clearHref={`/financeiro?periodo=${period}`}
          hasActiveFilters={Boolean(q || clientId || kind || situation)}
          hidden={{ periodo: period }}
          selects={[
            { name: "cliente", label: "Cliente", value: clientId, options: clients.map((c) => ({ value: c.id, label: c.name })) },
            { name: "situacao", label: "Situação", value: situation, options: SITUATIONS },
            { name: "tipo", label: "Tipo", value: kind, options: TRANSACTION_KINDS.map((k) => ({ value: k, label: transactionKindLabel[k] })) },
          ]}
        />
        <TransactionList
          transactions={transactions}
          clients={clients}
          processes={processes}
          contracts={contracts}
          defaults={{ clientId }}
          emptyTitle="Nenhum lançamento no período"
          emptyDescription="Troque o período ou os filtros, ou cadastre um lançamento."
        />
      </Card>
    </>
  );
}
