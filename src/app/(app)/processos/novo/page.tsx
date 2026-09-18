import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";
import { listClientOptions } from "@/lib/data/clients";
import { createProcessAction } from "../actions";
import { ProcessForm } from "../process-form";

export const metadata: Metadata = { title: "Novo processo" };

export default async function NewProcessPage({ searchParams }: PageProps<"/processos/novo">) {
  const { cliente } = await searchParams;
  const clients = await listClientOptions();
  const defaultClientId = typeof cliente === "string" && clients.some((c) => c.id === cliente) ? cliente : undefined;
  const cancelHref = defaultClientId ? `/clientes/${defaultClientId}?aba=processos` : "/processos";

  return (
    <>
      <PageHeader title="Novo processo" description="Só o cliente é obrigatório; o número CNJ pode ser incluído depois." />
      {clients.length === 0 ? (
        <Card>
          <EmptyState
            title="Cadastre um cliente primeiro"
            description="Todo processo pertence a um cliente do escritório."
            action={<Link href="/clientes/novo" className={buttonClasses("primary")}>Novo cliente</Link>}
          />
        </Card>
      ) : (
        <ProcessForm
          action={createProcessAction}
          clients={clients}
          defaultClientId={defaultClientId}
          cancelHref={cancelHref}
          submitLabel="Cadastrar processo"
        />
      )}
    </>
  );
}
