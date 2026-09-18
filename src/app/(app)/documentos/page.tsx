import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Documentos" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Documentos"
      description="Arquivos organizados por cliente, processo, contrato e categoria."
      icon={FileText}
      phase={6}
      features={[
        "Upload para armazenamento privado (Supabase Storage)",
        "Visualização e download por link temporário",
        "Exclusão com confirmação",
      ]}
    />
  );
}
