import type { Metadata } from "next";
import { MessagesSquare } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Comunicação" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Comunicação"
      description="Histórico de atendimento e contatos com clientes."
      icon={MessagesSquare}
      phase={8}
      features={[
        "Registro por WhatsApp, ligação, e-mail, reunião ou outro",
        "Data, assunto e descrição",
        "Histórico visível na página do cliente",
      ]}
    />
  );
}
