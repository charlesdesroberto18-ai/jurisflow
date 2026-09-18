import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { ModulePlaceholder } from "@/components/layout/module-placeholder";

export const metadata: Metadata = { title: "Financeiro" };

export default function Page() {
  return (
    <ModulePlaceholder
      title="Financeiro"
      description="Honorários, parcelas, recebimentos e despesas."
      icon={Wallet}
      phase={7}
      features={[
        "Indicadores de recebido, a receber, em atraso e próximos vencimentos",
        "Lançamentos de honorários, parcelas, recebimentos e despesas",
        "Filtros por período, cliente, status e tipo",
      ]}
    />
  );
}
