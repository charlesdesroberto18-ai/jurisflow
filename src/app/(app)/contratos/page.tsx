import type { Metadata } from "next";
import { connection } from "next/server";
import { ContractList } from "@/components/finance/contract-list";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { listClientOptions } from "@/lib/data/clients";
import { listContracts } from "@/lib/data/finance";
import { listProcessOptions } from "@/lib/data/schedule";
import { contractStatusLabel, type ContractStatus } from "@/lib/domain";
import { CONTRACT_STATUSES } from "@/lib/validation/finance";

export const metadata: Metadata = { title: "Contratos" };

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function ContractsPage({ searchParams }: PageProps<"/contratos">) {
  await connection(); // alertas de vigência dependem da data de hoje
  const sp = await searchParams;
  const status = CONTRACT_STATUSES.includes(str(sp.status) as ContractStatus) ? (str(sp.status) as ContractStatus) : undefined;
  const clientId = str(sp.cliente);
  const q = str(sp.q)?.slice(0, 80) ?? "";

  const [contracts, clients, processes] = await Promise.all([
    listContracts({ status, clientId, q }),
    listClientOptions(),
    listProcessOptions(),
  ]);
  const hasFilters = Boolean(q || status || clientId);

  return (
    <>
      <PageHeader title="Contratos" description="Contratos de honorários e de prestação de serviços." />
      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar pelo tipo de contrato"
          clearHref="/contratos"
          hasActiveFilters={hasFilters}
          selects={[
            { name: "status", label: "Status", value: status, options: CONTRACT_STATUSES.map((s) => ({ value: s, label: contractStatusLabel[s] })) },
            { name: "cliente", label: "Cliente", value: clientId, options: clients.map((c) => ({ value: c.id, label: c.name })) },
          ]}
        />
        <ContractList
          contracts={contracts}
          clients={clients}
          processes={processes}
          defaultClientId={clientId}
          emptyTitle={hasFilters ? "Nenhum contrato encontrado" : "Nenhum contrato cadastrado"}
          emptyDescription={hasFilters ? "Revise a busca ou limpe os filtros." : "Cadastre os contratos de honorários para acompanhar vigência e pagamentos."}
        />
      </Card>
    </>
  );
}
