import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { DocumentList } from "@/components/documents/document-list";
import { TransactionList } from "@/components/finance/transaction-list";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireSession } from "@/lib/auth";
import { listClientOptions } from "@/lib/data/clients";
import { listContractOptions, listDocuments } from "@/lib/data/documents";
import { getContract, listTransactions } from "@/lib/data/finance";
import { listProcessOptions } from "@/lib/data/schedule";
import { contractStatusLabel, contractStatusTone } from "@/lib/domain";
import { formatCurrency, formatDate } from "@/lib/format";
import { ContractActions } from "./contract-actions";

export async function generateMetadata({ params }: PageProps<"/contratos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const c = await getContract(id);
  return { title: c.type };
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-sm text-ink-3">{label}</dt>
      <dd className="min-w-0 text-sm break-words text-ink">{children || "—"}</dd>
    </div>
  );
}

export default async function ContractPage({ params }: PageProps<"/contratos/[id]">) {
  const { id } = await params;
  const [contract, session, documents, transactions, clients, processes, contracts] = await Promise.all([
    getContract(id),
    requireSession(),
    listDocuments({ contractId: id }),
    listTransactions({ period: "tudo", contractId: id }),
    listClientOptions(),
    listProcessOptions(),
    listContractOptions(),
  ]);

  const income = transactions.filter((t) => t.kind !== "despesa" && t.status !== "cancelado");
  const paid = income.filter((t) => t.status === "pago").reduce((s, t) => s + t.amount, 0);
  const launched = income.reduce((s, t) => s + t.amount, 0);
  const pct = contract.amount ? Math.min(100, Math.round((paid / contract.amount) * 100)) : null;

  return (
    <>
      <Link href="/contratos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-3 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        Contratos
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-[-0.01em] break-words">{contract.type}</h1>
          <p className="mt-1 text-ink-2">
            {contract.client && (
              <Link href={`/clientes/${contract.client.id}?aba=contratos`} className="font-medium text-ink hover:text-brand hover:underline">
                {contract.client.name}
              </Link>
            )}
          </p>
          <div className="mt-2">
            <Badge tone={contractStatusTone[contract.status]}>{contractStatusLabel[contract.status]}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ContractActions
            contract={{
              id: contract.id,
              client_id: contract.client_id,
              process_id: contract.process_id,
              type: contract.type,
              start_date: contract.start_date,
              end_date: contract.end_date,
              amount: contract.amount,
              payment_method: contract.payment_method,
              status: contract.status,
              notes: contract.notes,
            }}
            clients={clients}
            processes={processes}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Dados do contrato" />
          <dl className="divide-y divide-line">
            <InfoRow label="Vigência">
              {formatDate(contract.start_date)} a {contract.end_date ? formatDate(contract.end_date) : "prazo indeterminado"}
            </InfoRow>
            <InfoRow label="Valor total">{contract.amount != null && <span className="tabular">{formatCurrency(contract.amount)}</span>}</InfoRow>
            <InfoRow label="Forma de pagamento">{contract.payment_method}</InfoRow>
            <InfoRow label="Processo">
              {contract.process && (
                <Link href={`/processos/${contract.process.id}`} className="font-mono text-[13px] text-brand hover:underline">
                  {contract.process.number ?? "Processo sem número"}
                </Link>
              )}
            </InfoRow>
            <InfoRow label="Observações">{contract.notes && <span className="whitespace-pre-line">{contract.notes}</span>}</InfoRow>
          </dl>
        </Card>

        <Card>
          <CardHeader title="Recebimento" description="Lançamentos de entrada vinculados a este contrato." />
          <div className="px-5 py-4">
            <p className="tabular text-2xl font-semibold tracking-[-0.01em]">{formatCurrency(paid)}</p>
            <p className="mt-0.5 text-sm text-ink-3">
              recebidos
              {contract.amount != null ? ` de ${formatCurrency(contract.amount)} do contrato` : ` de ${formatCurrency(launched)} lançados`}
            </p>
            {pct != null && (
              <div className="mt-4">
                <div
                  className="h-2 overflow-hidden rounded-full bg-ink/[0.06]"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Percentual recebido"
                >
                  <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                </div>
                <p className="tabular mt-1.5 text-sm text-ink-3">{pct}% recebido</p>
              </div>
            )}
            {contract.amount != null && launched < contract.amount && (
              <p className="mt-3 text-sm text-warning">
                Faltam {formatCurrency(contract.amount - launched)} para lançar. Use &ldquo;Parcelar&rdquo; abaixo para gerar as parcelas.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Documento do contrato" />
        <DocumentList
          documents={documents}
          officeId={session.officeId}
          clients={clients}
          processes={processes}
          contracts={contracts}
          defaults={{ contractId: contract.id, clientId: contract.client_id, processId: contract.process_id ?? undefined, category: "Contrato" }}
          hide={{ client: true }}
          emptyTitle="Nenhum documento anexado"
          emptyDescription="Envie o contrato assinado e aditivos."
        />
      </Card>

      <Card className="mt-6">
        <CardHeader title="Lançamentos" />
        <TransactionList
          transactions={transactions}
          clients={clients}
          processes={processes}
          contracts={contracts}
          defaults={{ contractId: contract.id, clientId: contract.client_id, processId: contract.process_id ?? undefined }}
          hide={{ client: true, contract: true }}
          emptyTitle="Nenhum lançamento neste contrato"
        />
      </Card>
    </>
  );
}
