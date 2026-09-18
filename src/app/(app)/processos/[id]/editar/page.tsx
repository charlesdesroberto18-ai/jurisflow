import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { listClientOptions } from "@/lib/data/clients";
import { getProcess } from "@/lib/data/processes";
import { updateProcessAction } from "../../actions";
import { ProcessForm } from "../../process-form";

export const metadata: Metadata = { title: "Editar processo" };

export default async function EditProcessPage({ params }: PageProps<"/processos/[id]/editar">) {
  const { id } = await params;
  const [process, clients] = await Promise.all([getProcess(id), listClientOptions()]);

  return (
    <>
      <PageHeader title="Editar processo" description={process.number ?? process.action_type ?? "Processo sem número"} />
      <ProcessForm
        action={updateProcessAction.bind(null, process.id)}
        process={process}
        clients={clients}
        cancelHref={`/processos/${process.id}`}
        submitLabel="Salvar alterações"
      />
    </>
  );
}
