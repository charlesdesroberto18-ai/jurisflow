import { AppShell } from "@/components/layout/app-shell";
import { requireSession } from "@/lib/auth";
import { getAlerts } from "@/lib/data/alerts";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Segunda barreira além do proxy: sem sessão válida, redireciona ao login.
  const session = await requireSession();
  const alerts = await getAlerts();
  return (
    <AppShell user={{ name: session.fullName, email: session.email, officeName: session.officeName }} alerts={alerts}>
      {children}
    </AppShell>
  );
}
