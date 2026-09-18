import type { Metadata } from "next";
import { DocumentList } from "@/components/documents/document-list";
import { Card } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import { requireSession } from "@/lib/auth";
import { listClientOptions } from "@/lib/data/clients";
import { listContractOptions, listDocuments } from "@/lib/data/documents";
import { listProcessOptions } from "@/lib/data/schedule";
import { DOCUMENT_CATEGORIES } from "@/lib/validation/document";

export const metadata: Metadata = { title: "Documentos" };

const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default async function DocumentsPage({ searchParams }: PageProps<"/documentos">) {
  const sp = await searchParams;
  const q = str(sp.q)?.slice(0, 80) ?? "";
  const category = (DOCUMENT_CATEGORIES as readonly string[]).includes(str(sp.categoria) ?? "") ? str(sp.categoria) : undefined;
  const clientId = str(sp.cliente);
  const processId = str(sp.processo);

  const [session, documents, clients, processes, contracts] = await Promise.all([
    requireSession(),
    listDocuments({ q, category, clientId, processId }),
    listClientOptions(),
    listProcessOptions(),
    listContractOptions(),
  ]);
  const hasFilters = Boolean(q || category || clientId || processId);

  return (
    <>
      <PageHeader title="Documentos" description="Arquivos do escritório, guardados com acesso restrito à sua equipe." />
      <Card>
        <FilterBar
          query={q}
          searchPlaceholder="Buscar pelo nome do documento"
          clearHref="/documentos"
          hasActiveFilters={hasFilters}
          selects={[
            { name: "categoria", label: "Categoria", value: category, options: DOCUMENT_CATEGORIES.map((c) => ({ value: c, label: c })) },
            { name: "cliente", label: "Cliente", value: clientId, options: clients.map((c) => ({ value: c.id, label: c.name })) },
            {
              name: "processo",
              label: "Processo",
              value: processId,
              options: processes.map((p) => ({ value: p.id, label: p.number ?? p.action_type ?? "Sem número" })),
            },
          ]}
        />
        <DocumentList
          documents={documents}
          officeId={session.officeId}
          clients={clients}
          processes={processes}
          contracts={contracts}
          defaults={{ clientId, processId }}
          emptyTitle={hasFilters ? "Nenhum documento encontrado" : "Nenhum documento enviado"}
          emptyDescription={hasFilters ? "Revise a busca ou limpe os filtros." : undefined}
        />
      </Card>
    </>
  );
}
