import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Processos" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Processos"
      description="Acompanhamento dos processos, com movimentações, prazos e audiências."
      icon={Scale}
      phase={4}
      features={[
        "Cadastro com número CNJ, tribunal, vara, comarca e área",
        "Página do processo com movimentações, prazos, audiências, tarefas e documentos",
        "Filtros por status, área e cliente",
      ]}
    />
  );
}
