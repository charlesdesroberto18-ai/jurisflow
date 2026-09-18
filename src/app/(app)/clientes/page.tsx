import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Clientes" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Clientes"
      description="Cadastro e histórico de cada cliente do escritório."
      icon={Users}
      phase={3}
      features={[
        "Cadastro de pessoa física e jurídica, com CPF/CNPJ validado",
        "Busca por nome, documento ou telefone e filtros por tipo",
        "Página do cliente com processos, documentos, contratos, financeiro e comunicação",
      ]}
    />
  );
}
