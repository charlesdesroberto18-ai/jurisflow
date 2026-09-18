import { AppShell } from "@/components/layout/app-shell";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // Fase 2: o usuário virá da sessão do Supabase e rotas sem sessão serão redirecionadas ao login.
  return <AppShell user={null}>{children}</AppShell>;
}
