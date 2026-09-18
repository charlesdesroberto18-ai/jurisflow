"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, X, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";

type Toast = { id: number; message: string; tone: "success" | "error" };
type ToastContextValue = { show: (message: string, tone?: Toast["tone"]) => void };

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

export const useToast = () => useContext(ToastContext);

/** Mensagens disparadas por ?aviso=<chave> após um redirecionamento do servidor. */
const NOTICES: Record<string, string> = {
  "cliente-criado": "Cliente cadastrado.",
  "cliente-salvo": "Alterações salvas.",
  "cliente-excluido": "Cliente excluído.",
  "senha-alterada": "Senha alterada.",
  "processo-criado": "Processo cadastrado.",
  "processo-salvo": "Alterações salvas.",
  "processo-excluido": "Processo excluído.",
  "contrato-excluido": "Contrato excluído.",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (message: string, tone: Toast["tone"] = "success") => {
      const id = ++nextId.current;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {toasts.map((t) => {
          const Icon = t.tone === "success" ? CheckCircle2 : XCircle;
          return (
            <div
              key={t.id}
              role={t.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-panel border border-line bg-ink px-4 py-3 text-sm text-white shadow-[0_16px_32px_-12px_rgb(26_33_30/0.35)]"
            >
              <Icon className={cn("size-4 shrink-0", t.tone === "success" ? "text-[#7fd1a8]" : "text-[#f4a39b]")} aria-hidden />
              <p className="flex-1">{t.message}</p>
              <button type="button" onClick={() => dismiss(t.id)} className="text-white/60 hover:text-white" aria-label="Fechar aviso">
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/** Lê ?aviso=, mostra o toast correspondente e limpa o parâmetro da URL. */
export function NoticeFromQuery() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { show } = useToast();
  const notice = params.get("aviso") ?? params.get("senha");

  useEffect(() => {
    if (!notice) return;
    const key = params.get("senha") === "alterada" ? "senha-alterada" : notice;
    if (NOTICES[key]) show(NOTICES[key]);
    const rest = new URLSearchParams(params);
    rest.delete("aviso");
    rest.delete("senha");
    const qs = rest.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [notice, params, pathname, router, show]);

  return null;
}
