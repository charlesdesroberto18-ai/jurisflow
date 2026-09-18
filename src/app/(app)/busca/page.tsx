import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";
import { formatDocument } from "@/lib/br";
import { listClients } from "@/lib/data/clients";
import { listProcesses } from "@/lib/data/processes";
import { clientStatusLabel, clientStatusTone, clientTypeLabel, processStatusLabel, processStatusTone } from "@/lib/domain";

export const metadata: Metadata = { title: "Busca" };

export default async function SearchPage({ searchParams }: PageProps<"/busca">) {
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, 80);
  const [{ clients, total }, { processes, total: processTotal }] = query
    ? await Promise.all([listClients({ q: query }), listProcesses({ q: query })])
    : [
        { clients: [], total: 0 },
        { processes: [], total: 0 },
      ];

  return (
    <>
      <PageHeader title="Busca" description={query ? `Resultados para “${query}”` : "Digite um termo na barra de busca."} />
      {query && (total > 0 || processTotal > 0) ? (
        <div className="space-y-6">
          {processTotal > 0 && (
            <Card>
              <CardHeader
                title={`Processos (${processTotal})`}
                action={
                  processTotal > processes.length ? (
                    <Link href={`/processos?q=${encodeURIComponent(query)}`} className="text-sm font-medium text-brand hover:underline">
                      Ver todos
                    </Link>
                  ) : undefined
                }
              />
              <ul className="divide-y divide-line">
                {processes.map((p) => (
                  <li key={p.id}>
                    <Link href={`/processos/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-subtle">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[13px]">{p.number ?? "Sem número"}</p>
                        <p className="truncate text-sm text-ink-3">
                          {[p.client?.name, p.action_type].filter(Boolean).join(", ")}
                        </p>
                      </div>
                      <Badge tone={processStatusTone[p.status]}>{processStatusLabel[p.status]}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {total > 0 && (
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
          )}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Search}
            title={query ? "Nenhum resultado" : "Nada para buscar"}
            description={
              query
                ? "Nenhum cliente ou processo corresponde à busca."
                : "Busque por nome, CPF/CNPJ, telefone, e-mail ou número do processo."
            }
          />
        </Card>
      )}
    </>
  );
}
