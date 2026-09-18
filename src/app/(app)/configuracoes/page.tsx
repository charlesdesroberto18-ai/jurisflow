import type { Metadata } from "next";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { requireSession } from "@/lib/auth";
import { DemoDataCard } from "./demo-data-card";

export const metadata: Metadata = { title: "Configurações" };

const roleLabel = { owner: "Proprietário", admin: "Administrador", member: "Membro" } as const;

export default async function SettingsPage() {
  const session = await requireSession();
  const rows: [string, string][] = [
    ["Nome", session.fullName || "—"],
    ["E-mail", session.email],
    ["Escritório", session.officeName],
    ["Seu papel", roleLabel[session.role]],
  ];

  return (
    <>
      <PageHeader title="Configurações" description="Dados da sua conta e do escritório." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Conta e escritório" />
          <dl className="divide-y divide-line">
            {rows.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:gap-4">
                <dt className="w-32 shrink-0 text-sm text-ink-3">{label}</dt>
                <dd className="min-w-0 text-sm break-words text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <DemoDataCard />
      </div>
    </>
  );
}
