import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { listProcesses, PROCESSES_PAGE_SIZE } from "@/lib/data/processes";
import { processStatusLabel, processStatusTone, type ProcessStatus } from "@/lib/domain";
import { PRACTICE_AREAS, PROCESS_STATUSES } from "@/lib/validation/process";

export const metadata: Metadata = { title: "Processos" };

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function ProcessesPage({ searchParams }: PageProps<"/processos">) {
  const sp = await searchParams;
  const q = str(sp.q)?.slice(0, 80) ?? "";
  const status = PROCESS_STATUSES.includes(str(sp.status) as ProcessStatus) ? (str(sp.status) as ProcessStatus) : undefined;
  const area = (PRACTICE_AREAS as readonly string[]).includes(str(sp.area) ?? "") ? str(sp.area) : undefined;
  const page = Math.max(1, Number.parseInt(str(sp.pagina) ?? "1", 10) || 1);

  const { processes, total } = await listProcesses({ q, status, area, page });
  const hasFilters = Boolean(q || status || area);

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (area) params.set("area", area);
    if (p > 1) params.set("pagina", String(p));
    const qs = params.toString();
    return qs ? `/processos?${qs}` : "/processos";
  };

  const newButton = (
    <Link href="/processos/novo" className={buttonClasses("primary")}>
      <Plus className="size-4" aria-hidden />
      Novo processo
    </Link>
  );

  return (
    <>
      <PageHeader title="Processos" description="Processos do escritório, do mais recentemente movimentado." actions={newButton} />

      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Nº CNJ, cliente, parte contrária ou ação"
          clearHref="/processos"
          hasActiveFilters={hasFilters}
          selects={[
            { name: "status", label: "Status", value: status, options: PROCESS_STATUSES.map((s) => ({ value: s, label: processStatusLabel[s] })) },
            { name: "area", label: "Área", value: area, options: PRACTICE_AREAS.map((a) => ({ value: a, label: a })) },
          ]}
        />

        {processes.length === 0 ? (
          hasFilters ? (
            <EmptyState
              title="Nenhum processo encontrado"
              description="Revise a busca ou limpe os filtros."
              action={<Link href="/processos" className={buttonClasses("secondary")}>Limpar filtros</Link>}
            />
          ) : (
            <EmptyState
              icon={Scale}
              title="Nenhum processo cadastrado"
              description="Cadastre um processo para acompanhar movimentações, prazos e audiências."
              action={newButton}
            />
          )
        ) : (
          <>
            <ul className="divide-y divide-line lg:hidden">
              {processes.map((p) => (
                <li key={p.id}>
                  <Link href={`/processos/${p.id}`} className="block px-5 py-4 active:bg-subtle">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-mono text-[13px] text-ink">{p.number ?? "Sem número"}</p>
                      <Badge tone={processStatusTone[p.status]}>{processStatusLabel[p.status]}</Badge>
                    </div>
                    <p className="mt-1 truncate font-medium">{p.client?.name}</p>
                    <p className="truncate text-sm text-ink-3">
                      {[p.action_type, p.practice_area].filter(Boolean).join(", ") || "Sem tipo de ação"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <THead>
                  <tr>
                    <TH>Número</TH>
                    <TH>Cliente</TH>
                    <TH>Ação</TH>
                    <TH>Juízo</TH>
                    <TH>Status</TH>
                  </tr>
                </THead>
                <TBody>
                  {processes.map((p) => (
                    <TR key={p.id} className="hover:bg-subtle">
                      <TD className="whitespace-nowrap">
                        <Link href={`/processos/${p.id}`} className="font-mono text-[13px] text-ink hover:text-brand hover:underline">
                          {p.number ?? "Sem número"}
                        </Link>
                      </TD>
                      <TD>
                        {p.client ? (
                          <Link href={`/clientes/${p.client.id}`} className="text-ink hover:text-brand hover:underline">
                            {p.client.name}
                          </Link>
                        ) : (
                          "—"
                        )}
                        {p.opposing_party && <p className="max-w-56 truncate text-xs text-ink-3">x {p.opposing_party}</p>}
                      </TD>
                      <TD>
                        <p className="max-w-56 truncate">{p.action_type ?? "—"}</p>
                        {p.practice_area && <p className="text-xs text-ink-3">{p.practice_area}</p>}
                      </TD>
                      <TD className="text-ink-2">
                        <p className="max-w-56 truncate">{p.court_division ?? p.court ?? "—"}</p>
                        {(p.court || p.district) && (
                          <p className="text-xs text-ink-3">{[p.court, p.district].filter(Boolean).join(", ")}</p>
                        )}
                      </TD>
                      <TD>
                        <Badge tone={processStatusTone[p.status]}>{processStatusLabel[p.status]}</Badge>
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
            <Pagination page={page} pageSize={PROCESSES_PAGE_SIZE} total={total} hrefFor={hrefFor} />
          </div>
        )}
      </Card>
    </>
  );
}
