import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDocument, formatPhone } from "@/lib/br";
import { CLIENTS_PAGE_SIZE, listClients } from "@/lib/data/clients";
import { clientStatusLabel, clientStatusTone, clientTypeLabel, type ClientStatus, type ClientType } from "@/lib/domain";

export const metadata: Metadata = { title: "Clientes" };

const pick = <T extends string>(value: unknown, allowed: readonly T[]) =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;

export default async function ClientsPage({ searchParams }: PageProps<"/clientes">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const type = pick<ClientType>(sp.tipo, ["pf", "pj"]);
  const status = pick<ClientStatus>(sp.status, ["ativo", "inativo"]);
  const page = Math.max(1, Number.parseInt(typeof sp.pagina === "string" ? sp.pagina : "1", 10) || 1);

  const { clients, total } = await listClients({ q, type, status, page });
  const hasFilters = Boolean(q || type || status);

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (type) params.set("tipo", type);
    if (status) params.set("status", status);
    if (p > 1) params.set("pagina", String(p));
    const qs = params.toString();
    return qs ? `/clientes?${qs}` : "/clientes";
  };

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Pessoas e empresas atendidas pelo escritório."
        actions={
          <Link href="/clientes/novo" className={buttonClasses("primary")}>
            <Plus className="size-4" aria-hidden />
            Novo cliente
          </Link>
        }
      />

      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Nome, CPF/CNPJ, telefone ou e-mail"
          clearHref="/clientes"
          hasActiveFilters={hasFilters}
          selects={[
            { name: "tipo", label: "Tipo", value: type, options: [{ value: "pf", label: "Pessoa física" }, { value: "pj", label: "Pessoa jurídica" }] },
            { name: "status", label: "Status", value: status, options: [{ value: "ativo", label: "Ativos" }, { value: "inativo", label: "Inativos" }] },
          ]}
        />

        {clients.length === 0 ? (
          hasFilters ? (
            <EmptyState
              title="Nenhum cliente encontrado"
              description="Revise a busca ou limpe os filtros."
              action={<Link href="/clientes" className={buttonClasses("secondary")}>Limpar filtros</Link>}
            />
          ) : (
            <EmptyState
              icon={Users}
              title="Nenhum cliente cadastrado"
              description="Cadastre o primeiro cliente para vincular processos, contratos e documentos."
              action={
                <Link href="/clientes/novo" className={buttonClasses("primary")}>
                  <Plus className="size-4" aria-hidden />
                  Novo cliente
                </Link>
              }
            />
          )
        ) : (
          <>
            {/* Celular: lista empilhada */}
            <ul className="divide-y divide-line md:hidden">
              {clients.map((c) => (
                <li key={c.id}>
                  <Link href={`/clientes/${c.id}`} className="flex items-start justify-between gap-3 px-5 py-4 active:bg-subtle">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{c.name}</p>
                      <p className="tabular truncate text-sm text-ink-3">
                        {c.document ? formatDocument(c.document, c.type) : clientTypeLabel[c.type]}
                      </p>
                      {(c.whatsapp || c.phone) && (
                        <p className="tabular text-sm text-ink-3">{formatPhone(c.whatsapp || c.phone || "")}</p>
                      )}
                    </div>
                    <Badge tone={clientStatusTone[c.status]}>{clientStatusLabel[c.status]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Tablet e desktop: tabela */}
            <div className="hidden md:block">
              <Table>
                <THead>
                  <tr>
                    <TH>Cliente</TH>
                    <TH>CPF/CNPJ</TH>
                    <TH>Contato</TH>
                    <TH>Cidade</TH>
                    <TH>Status</TH>
                  </tr>
                </THead>
                <TBody>
                  {clients.map((c) => (
                    <TR key={c.id} className="hover:bg-subtle">
                      <TD>
                        <Link href={`/clientes/${c.id}`} className="font-medium text-ink hover:text-brand hover:underline">
                          {c.name}
                        </Link>
                        <p className="text-xs text-ink-3">{clientTypeLabel[c.type]}</p>
                      </TD>
                      <TD className="tabular text-ink-2">{c.document ? formatDocument(c.document, c.type) : "—"}</TD>
                      <TD className="text-ink-2">
                        <p className="tabular">{c.whatsapp || c.phone ? formatPhone(c.whatsapp || c.phone || "") : "—"}</p>
                        {c.email && <p className="max-w-56 truncate text-xs text-ink-3">{c.email}</p>}
                      </TD>
                      <TD className="text-ink-2">{c.city ? `${c.city}${c.state ? `/${c.state}` : ""}` : "—"}</TD>
                      <TD>
                        <Badge tone={clientStatusTone[c.status]}>{clientStatusLabel[c.status]}</Badge>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </>
        )}

        {total > 0 && (
          <div className="border-t border-line">
            <Pagination page={page} pageSize={CLIENTS_PAGE_SIZE} total={total} hrefFor={hrefFor} />
          </div>
        )}
      </Card>
    </>
  );
}
