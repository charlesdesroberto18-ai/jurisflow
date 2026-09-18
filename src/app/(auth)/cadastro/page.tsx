import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">Criar conta</h1>
      <p className="mt-1 mb-6 text-ink-2">Seu escritório é criado junto com a conta.</p>
      <SignupForm />
      <p className="mt-6 text-center text-sm text-ink-2">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
