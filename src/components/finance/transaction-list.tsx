"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import type { ClientOption, ProcessOption } from "@/components/schedule/options";
import { deleteTransactionAction, setTransactionPaidAction } from "@/lib/actions/finance";
import { cn } from "@/lib/cn";
import type { ContractOption } from "@/lib/data/documents";
import type { TransactionItem } from "@/lib/data/finance";
import { transactionKindLabel, transactionSituation } from "@/lib/domain";
import { formatCurrency, formatDate } from "@/lib/format";
import { TransactionModal, type TransactionDefaults, type TransactionFormData } from "./transaction-modal";

type Props = {
  transactions: TransactionItem[];
  clients: ClientOption[];
  processes: ProcessOption[];
  contracts: ContractOption[];
  defaults?: TransactionDefaults;
  hide?: { client?: boolean; contract?: boolean };
  emptyTitle?: string;
  emptyDescription?: string;
};

function PayToggle({ t }: { t: TransactionItem }) {
  const [pending, start] = useTransition();
  const { show } = useToast();
  if (t.status === "cancelado") return null;
  const paid = t.status === "pago";
  return (
    <Button
      variant={paid ? "ghost" : "secondary"}
      size="sm"
      loading={pending}
      aria-label={paid ? "Reabrir lançamento" : t.kind === "despesa" ? "Marcar despesa como paga" : "Registrar pagamento"}
      onClick={() =>
        start(async () => {
          const r = await setTransactionPaidAction(t.id, !paid);
          if (r.message) show(r.message, r.status === "error" ? "error" : "success");
        })
      }
    >
      {!pending && (paid ? <RotateCcw className="size-4" /> : <Check className="size-4" />)}
      <span className="hidden sm:inline">{paid ? "Reabrir" : t.kind === "despesa" ? "Paga" : "Recebido"}</span>
    </Button>
  );
}

export function TransactionList({ transactions, clients, processes, contracts, defaults, hide, emptyTitle, emptyDescription }: Props) {
  const [creating, setCreating] = useState<TransactionDefaults | null>(null);
  const [editing, setEditing] = useState<TransactionFormData | null>(null);

  const totals = transactions.reduce(
    (acc, t) => {
      if (t.status === "cancelado") return acc;
      if (t.kind === "despesa") acc.out += t.amount;
      else acc.in += t.amount;
      return acc;
    },
    { in: 0, out: 0 },
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">
          {transactions.length === 1 ? "1 lançamento" : `${transactions.length} lançamentos`}
          {transactions.length > 0 && (
            <>
              : <span className="tabular text-ink-2">{formatCurrency(totals.in)}</span> de entradas
              {totals.out > 0 && (
                <>
                  , <span className="tabular text-ink-2">{formatCurrency(totals.out)}</span> de despesas
                </>
              )}
            </>
          )}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setCreating({ ...defaults, kind: "parcela", installments: true })}>
            Parcelar
          </Button>
          <Button size="sm" onClick={() => setCreating(defaults ?? {})}>
            <Plus className="size-4" aria-hidden />
            Novo lançamento
          </Button>
        </div>
      </div>

      {transactions.length === 0 ? (
        <EmptyState title={emptyTitle ?? "Nenhum lançamento"} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-line">
          {transactions.map((t) => {
            const s = transactionSituation(t.status, t.due_date);
            const expense = t.kind === "despesa";
            return (
              <li key={t.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[88px_1fr_140px_auto]">
                <span className="tabular hidden pt-0.5 text-sm text-ink-2 md:block">{formatDate(t.due_date)}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={cn("font-medium", t.status === "cancelado" && "text-ink-3 line-through")}>{t.description}</p>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </div>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-ink-3">
                    <span className="tabular md:hidden">{formatDate(t.due_date)}</span>
                    <span>{transactionKindLabel[t.kind]}</span>
                    {t.status === "pago" && t.paid_on && <span className="tabular">pago em {formatDate(t.paid_on)}</span>}
                    {!hide?.client && t.client && (
                      <Link href={`/clientes/${t.client.id}?aba=financeiro`} className="text-ink-2 hover:text-brand hover:underline">
                        {t.client.name}
                      </Link>
                    )}
                    {!hide?.contract && t.contract && (
                      <Link href={`/contratos/${t.contract.id}`} className="text-ink-2 hover:text-brand hover:underline">
                        {t.contract.type}
                      </Link>
                    )}
                  </p>
                </div>
                <p
                  className={cn(
                    "tabular text-right font-semibold whitespace-nowrap md:pt-0.5",
                    expense ? "text-ink-2" : "text-ink",
                    t.status === "cancelado" && "text-ink-3 line-through",
                  )}
                >
                  {expense ? "− " : ""}
                  {formatCurrency(t.amount)}
                </p>
                <div className="col-span-2 flex items-center justify-end gap-1 md:col-span-1">
                  <PayToggle t={t} />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Editar lançamento"
                    onClick={() =>
                      setEditing({
                        id: t.id,
                        kind: t.kind,
                        description: t.description,
                        amount: t.amount,
                        due_date: t.due_date,
                        status: t.status,
                        paid_on: t.paid_on,
                        notes: t.notes,
                        client_id: t.client?.id ?? null,
                        process_id: t.process?.id ?? null,
                        contract_id: t.contract?.id ?? null,
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <DeleteButton
                    action={deleteTransactionAction.bind(null, t.id)}
                    title="Excluir lançamento?"
                    description={`"${t.description}" (${formatCurrency(t.amount)}) será excluído definitivamente.`}
                    variant="ghost"
                    size="icon"
                    label={<Trash2 className="size-4" />}
                    aria-label="Excluir lançamento"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TransactionModal
        open={creating !== null}
        onClose={() => setCreating(null)}
        clients={clients}
        processes={processes}
        contracts={contracts}
        defaults={creating ?? undefined}
      />
      <TransactionModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        clients={clients}
        processes={processes}
        contracts={contracts}
        transaction={editing ?? undefined}
      />
    </>
  );
}
