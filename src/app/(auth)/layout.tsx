import { Brand } from "@/components/layout/sidebar-nav";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Brand />
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </main>
        <p className="text-sm text-ink-3">Seus dados ficam isolados por escritório e protegidos por criptografia.</p>
      </div>

      <aside className="relative hidden overflow-hidden bg-brand lg:block" aria-hidden>
        {/* Motivo gráfico: pauta de autos, linhas finas como folhas de processo empilhadas. */}
        <div className="absolute inset-0 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,rgb(255_255_255/0.06)_31px,rgb(255_255_255/0.06)_32px)]" />
        <div className="absolute inset-y-0 left-16 w-px bg-white/10" />
        <div className="relative flex h-full flex-col justify-end p-16 text-white">
          <p className="max-w-md text-[28px] leading-[1.25] font-medium tracking-[-0.01em]">
            Prazos, processos e honorários do escritório em um só lugar.
          </p>
          <p className="mt-4 max-w-md text-white/70">
            Feito para advogados autônomos e pequenos escritórios que precisam saber, todo dia, o que vence e o que falta receber.
          </p>
        </div>
      </aside>
    </div>
  );
}
