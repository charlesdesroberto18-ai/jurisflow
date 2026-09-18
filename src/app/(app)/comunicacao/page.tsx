import type { Metadata } from "next";
import { connection } from "next/server";
import { CommunicationList } from "@/components/communications/communication-list";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { listClientOptions } from "@/lib/data/clients";
import { listCommunications } from "@/lib/data/communications";
import { listProcessOptions } from "@/lib/data/schedule";
import { channelLabel, type Channel } from "@/lib/domain";
import { CHANNELS } from "@/lib/validation/communication";

export const metadata: Metadata = { title: "Comunicação" };

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function CommunicationsPage({ searchParams }: PageProps<"/comunicacao">) {
  await connection(); // "Hoje" e "Ontem" dependem da data atual
  const sp = await searchParams;
  const clientId = str(sp.cliente);
  const channel = CHANNELS.includes(str(sp.canal) as Channel) ? (str(sp.canal) as Channel) : undefined;
  const q = str(sp.q)?.slice(0, 80) ?? "";

  const [communications, clients, processes] = await Promise.all([
    listCommunications({ clientId, channel, q }),
    listClientOptions(),
    listProcessOptions(),
  ]);
  const hasFilters = Boolean(q || clientId || channel);

  return (
    <>
      <PageHeader title="Comunicação" description="Histórico de atendimento: conversas, ligações, e-mails e reuniões com clientes." />
      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar no assunto ou na descrição"
          clearHref="/comunicacao"
          hasActiveFilters={hasFilters}
          selects={[
            { name: "cliente", label: "Cliente", value: clientId, options: clients.map((c) => ({ value: c.id, label: c.name })) },
            { name: "canal", label: "Tipo", value: channel, options: CHANNELS.map((c) => ({ value: c, label: channelLabel[c] })) },
          ]}
        />
        <CommunicationList
          communications={communications}
          clients={clients}
          processes={processes}
          defaultClientId={clientId}
          emptyTitle={hasFilters ? "Nenhum atendimento encontrado" : undefined}
          emptyDescription={hasFilters ? "Revise a busca ou limpe os filtros." : undefined}
        />
      </Card>
    </>
  );
}
