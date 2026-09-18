"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { ContractModal, type ContractFormData } from "@/components/finance/contract-modal";
import { DeleteButton } from "@/components/forms/delete-button";
import { Button } from "@/components/ui/button";
import type { ClientOption, ProcessOption } from "@/components/schedule/options";
import { deleteContractAction } from "@/lib/actions/finance";

type Props = { contract: ContractFormData; clients: ClientOption[]; processes: ProcessOption[] };

export function ContractActions({ contract, clients, processes }: Props) {
  const [editing, setEditing] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setEditing(true)}>
        <Pencil className="size-4" aria-hidden />
        Editar
      </Button>
      <DeleteButton
        action={deleteContractAction.bind(null, contract.id)}
        title="Excluir contrato?"
        description="O contrato será excluído definitivamente. Documentos e lançamentos continuam existindo, sem vínculo com ele."
        confirmLabel="Excluir contrato"
      />
      <ContractModal open={editing} onClose={() => setEditing(false)} clients={clients} processes={processes} contract={contract} />
    </>
  );
}
