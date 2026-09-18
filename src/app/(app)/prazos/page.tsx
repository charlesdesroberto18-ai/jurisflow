import type { Metadata } from "next";
import { Hourglass } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Prazos" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Prazos"
      description="Controle de prazos processuais, com alertas de vencimento."
      icon={Hourglass}
      phase={5}
      features={[
        "Cadastro, edição, conclusão e exclusão",
        "Status pendente, concluído e vencido",
        "Destaque visual para prazos próximos e vencidos",
      ]}
    />
  );
}
