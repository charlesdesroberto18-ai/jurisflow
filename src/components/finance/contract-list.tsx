"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import type { ClientOption, ProcessOption } from "@/components/schedule/options";
import type { ContractItem } from "@/lib/data/finance";
import { addDays, todayISO } from "@/lib/dates";
import { contractStatusLabel, contractStatusTone } from "@/lib/domain";
import { formatCurrency, formatDate } from "@/lib/format";
import { ContractModal } from "./contract-modal";

type Props = {
  contracts: ContractItem[];
  clients: ClientOption[];
  processes: ProcessOption[];
  defaultClientId?: string;
  hideClient?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

export function ContractList({ contracts, clients, processes, defaultClientId, hideClient, emptyTitle, emptyDescription }: Props) {
  const [creating, setCreating] = useState(false);
  const today = todayISO();

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{contracts.length === 1 ? "1 contrato" : `${contracts.length} contratos`}</p>
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus className="size-4" aria-hidden />
          Novo contrato
        </Button>
      </div>

      {contracts.length === 0 ? (
        <EmptyState title={emptyTitle ?? "Nenhum contrato"} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-line">
          {contracts.map((c) => {
            const ending = c.status === "ativo" && c.end_date && c.end_date >= today && c.end_date <= addDays(today, 30);
            const expired = c.status === "ativo" && c.end_date && c.end_date < today;
            return (
              <li key={c.id}>
                <Link href={`/contratos/${c.id}`} className="grid gap-1 px-5 py-3.5 hover:bg-subtle md:grid-cols-[1fr_160px_140px] md:items-center md:gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink">{c.type}</p>
                      <Badge tone={contractStatusTone[c.status]}>{contractStatusLabel[c.status]}</Badge>
                      {ending && <Badge tone="warning">Termina em breve</Badge>}
                      {expired && <Badge tone="danger">Vigência encerrada</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-ink-3">
                      {!hideClient && c.client && <span className="text-ink-2">{c.client.name}</span>}
                      {!hideClient && c.client && c.payment_method && <span>, </span>}
                      {c.payment_method}
                    </p>
                  </div>
                  <p className="tabular text-sm text-ink-2">
                    {formatDate(c.start_date)} a {c.end_date ? formatDate(c.end_date) : "indeterminado"}
                  </p>
                  <p className="tabular font-semibold md:text-right">{c.amount != null ? formatCurrency(c.amount) : "—"}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <ContractModal open={creating} onClose={() => setCreating(false)} clients={clients} processes={processes} defaultClientId={defaultClientId} />
    </>
  );
}

