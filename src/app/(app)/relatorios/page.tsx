import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Relatórios" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Relatórios"
      description="Visão consolidada do escritório."
      icon={BarChart3}
      phase={10}
      features={[
        "Processos por status e por área",
        "Clientes ativos e honorários recebidos e pendentes",
        "Resumo de prazos e tarefas",
      ]}
    />
  );
}
