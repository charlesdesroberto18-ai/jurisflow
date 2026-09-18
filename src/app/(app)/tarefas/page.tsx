import type { Metadata } from "next";
import { CheckSquare } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Tarefas" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Tarefas"
      description="Tarefas internas ligadas a clientes e processos."
      icon={CheckSquare}
      phase={5}
      features={[
        "Criar, editar, concluir e excluir",
        "Prioridade, status e data limite",
        "Tarefas atrasadas destacadas",
      ]}
    />
  );
}
