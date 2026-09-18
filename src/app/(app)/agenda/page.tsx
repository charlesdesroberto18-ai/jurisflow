import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Agenda" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Agenda"
      description="Audiências, reuniões e compromissos do escritório."
      icon={CalendarDays}
      phase={5}
      features={[
        "Visualizações por dia, semana e mês",
        "Cadastro de audiências, reuniões, compromissos e outros eventos",
        "Vínculo opcional com cliente e processo",
      ]}
    />
  );
}
