"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/forms/form-parts";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { initialFormState } from "@/lib/form-state";
import { loadDemoData } from "./actions";

export function DemoDataCard() {
  const [state, action] = useActionState(loadDemoData, initialFormState);

  return (
    <Card>
      <CardHeader
        title="Dados de demonstração"
        description="Clientes, processos, prazos, agenda e lançamentos fictícios para conhecer o sistema."
      />
      <CardBody className="space-y-4">
        <FormMessage state={state} />
        <p className="text-sm text-ink-2">
          Disponível apenas enquanto o escritório não tiver clientes cadastrados. Nenhum dado real é usado.
        </p>
        <form action={action}>
          <SubmitButton variant="secondary" disabled={state.status === "success"}>
            Carregar dados de demonstração
          </SubmitButton>
        </form>
      </CardBody>
    </Card>
  );
}
