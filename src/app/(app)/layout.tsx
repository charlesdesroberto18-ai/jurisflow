import { AppShell } from "@/components/layout/app-shell";
import { requireSession } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Segunda barreira além do proxy: sem sessão válida, redireciona ao login.
  const session = await requireSession();
  return (
    <AppShell user={{ name: session.fullName, email: session.email, officeName: session.officeName }}>{children}</AppShell>
  );
}
