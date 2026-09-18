import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type SessionContext = {
  userId: string;
  email: string;
  fullName: string;
  officeId: string;
  officeName: string;
  role: "owner" | "admin" | "member";
};

/**
 * Usuário logado + escritório atual. Memorizado por requisição (React cache),
 * então layout e páginas podem chamar sem repetir consultas.
 * Redireciona ao login se não houver sessão válida.
 */
export const requireSession = cache(async (): Promise<SessionContext> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("full_name, email").eq("id", userId).maybeSingle(),
    supabase
      .from("office_members")
      .select("role, office_id, offices(name)")
      .eq("user_id", userId)
      .order("created_at")
      .limit(1)
      .maybeSingle(),
  ]);

  if (!membership) {
    // Conta sem escritório não deveria existir (o trigger de cadastro cria um).
    throw new Error("Sua conta não está vinculada a nenhum escritório.");
  }

  const office = membership.offices as unknown as { name: string } | null;
  return {
    userId,
    email: profile?.email ?? String(claimsData?.claims?.email ?? ""),
    fullName: profile?.full_name ?? "",
    officeId: membership.office_id,
    officeName: office?.name ?? "",
    role: membership.role as SessionContext["role"],
  };
});
