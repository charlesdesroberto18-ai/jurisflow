import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="tabular text-sm font-medium text-brand">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Página não encontrada</h1>
        <p className="mt-2 text-ink-2">O endereço pode ter mudado ou o registro foi excluído.</p>
        <Link href="/dashboard" className={buttonClasses("primary", "md", "mt-6")}>
          Ir para o dashboard
        </Link>
      </div>
    </main>
  );
}
