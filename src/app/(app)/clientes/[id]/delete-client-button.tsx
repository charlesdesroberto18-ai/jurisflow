"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { deleteClientAction } from "../actions";

export function DeleteClientButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { show } = useToast();

  function confirm() {
    startTransition(async () => {
      // Em caso de sucesso a action redireciona; só retorna quando há erro.
      const result = await deleteClientAction(id);
      if (result?.status === "error") {
        setOpen(false);
        show(result.message ?? "Não foi possível excluir o cliente.", "error");
      }
    });
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Trash2 className="size-4" aria-hidden />
        Excluir
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        loading={pending}
        title="Excluir cliente?"
        description={
          <>
            <strong className="font-medium text-ink">{name}</strong> e o histórico de comunicação serão excluídos
            definitivamente. Clientes com processos ou contratos não podem ser excluídos.
          </>
        }
        confirmLabel="Excluir cliente"
      />
    </>
  );
}
