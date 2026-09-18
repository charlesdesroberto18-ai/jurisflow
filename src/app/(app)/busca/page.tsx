import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";
import { formatDocument } from "@/lib/br";
import { listClients } from "@/lib/data/clients";
import { clientStatusLabel, clientStatusTone, clientTypeLabel } from "@/lib/domain";

export const metadata: Metadata = { title: "Busca" };

export default async function SearchPage({ searchParams }: PageProps<"/busca">) {
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, 80);
  const { clients, total } = query ? await listClients({ q: query }) : { clients: [], total: 0 };

  return (
    <>
      <PageHeader title="Busca" description={query ? `Resultados para “${query}”` : "Digite um termo na barra de busca."} />
      {query && total > 0 ? (
        <Card>
          <CardHeader
            title={`Clientes (${total})`}
            action={
              total > clients.length ? (
                <Link href={`/clientes?q=${encodeURIComponent(query)}`} className="text-sm font-medium text-brand hover:underline">
                  Ver todos
                </Link>
              ) : undefined
            }
          />
          <ul className="divide-y divide-line">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/clientes/${c.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-subtle">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.name}</p>
                    <p className="tabular truncate text-sm text-ink-3">
                      {c.document ? formatDocument(c.document, c.type) : clientTypeLabel[c.type]}
                    </p>
                  </div>
                  <Badge tone={clientStatusTone[c.status]}>{clientStatusLabel[c.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card>
          <EmptyState
            icon={Search}
            title={query ? "Nenhum resultado" : "Nada para buscar"}
            description={
              query
                ? "Nenhum cliente corresponde à busca. A busca por processos chega com o módulo de Processos."
                : "Busque por nome, CPF/CNPJ, telefone ou e-mail."
            }
          />
        </Card>
      )}
    </>
  );
}
