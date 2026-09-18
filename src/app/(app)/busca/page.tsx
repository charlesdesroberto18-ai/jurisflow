import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Busca" };

export default async function SearchPage({ searchParams }: PageProps<"/busca">) {
  const { q } = await searchParams;
  const query = (typeof q === "string" ? q : "").trim().slice(0, 100);

  return (
    <>
      <PageHeader title="Busca" description={query ? `Resultados para “${query}”` : "Digite um termo na barra de busca."} />
      <Card>
        <EmptyState
          icon={Search}
          title="Nenhum resultado"
          description="A busca vai cobrir clientes e processos assim que esses módulos estiverem ativos."
        />
      </Card>
    </>
  );
}
