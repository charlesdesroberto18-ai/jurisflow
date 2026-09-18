import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { createClientAction } from "../actions";
import { ClientForm } from "../client-form";

export const metadata: Metadata = { title: "Novo cliente" };

export default function NewClientPage() {
  return (
    <>
      <PageHeader title="Novo cliente" description="Só o nome é obrigatório; complete o restante quando tiver os dados." />
      <ClientForm action={createClientAction} cancelHref="/clientes" submitLabel="Cadastrar cliente" />
    </>
  );
}
