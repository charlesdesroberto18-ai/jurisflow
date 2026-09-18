import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { getClient } from "@/lib/data/clients";
import { updateClientAction } from "../../actions";
import { ClientForm } from "../../client-form";

export const metadata: Metadata = { title: "Editar cliente" };

export default async function EditClientPage({ params }: PageProps<"/clientes/[id]/editar">) {
  const { id } = await params;
  const client = await getClient(id);

  return (
    <>
      <PageHeader title="Editar cliente" description={client.name} />
      <ClientForm
        action={updateClientAction.bind(null, client.id)}
        client={client}
        cancelHref={`/clientes/${client.id}`}
        submitLabel="Salvar alterações"
      />
    </>
  );
}
