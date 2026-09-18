import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Configurações" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Configurações"
      description="Dados do escritório e da sua conta."
      icon={Settings}
      phase={2}
      features={[
        "Perfil do usuário e dados do escritório",
        "Troca de senha",
        "Preparação para múltiplos usuários por escritório",
      ]}
    />
  );
}
