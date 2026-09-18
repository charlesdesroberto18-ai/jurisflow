import type { Metadata } from "next";
import Link from "next/link";
import { FormMessage } from "@/components/forms/form-parts";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, erro } = await searchParams;
  const safeNext = safeRedirectPath(next, "") || undefined;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">Entrar no JurisFlow</h1>
      <p className="mt-1 mb-6 text-ink-2">Use o e-mail e a senha cadastrados.</p>
      {erro === "link" && (
        <FormMessage
          className="mb-4"
          state={{ status: "error", message: "O link é inválido ou expirou. Entre com sua senha ou solicite um novo link." }}
        />
      )}
      <LoginForm next={safeNext} />
      <p className="mt-6 text-center text-sm text-ink-2">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-brand hover:underline">
          Criar conta
        </Link>
      </p>
    </>
  );
}
