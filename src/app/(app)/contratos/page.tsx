import type { Metadata } from "next";
import { FileSignature } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Contratos" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Contratos"
      description="Contratos de honorários e prestação de serviço."
      icon={FileSignature}
      phase={7}
      features={[
        "Cliente, tipo, vigência, valor e forma de pagamento",
        "Status do contrato",
        "Documento do contrato anexado",
      ]}
    />
  );
}
