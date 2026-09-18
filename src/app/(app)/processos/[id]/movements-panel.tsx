"use client";

import { useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { FormMessage, SubmitButton } from "@/components/forms/form-parts";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { DateInput, Field, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { deleteMovementAction, saveMovementAction } from "../actions";

export type Movement = { id: string; occurred_on: string; description: string };

function MovementForm({
  processId,
  movement,
  onDone,
  onCancel,
}: {
  processId: string;
  movement?: Movement;
  onDone?: () => void;
  onCancel?: () => void;
}) {
  const { show } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, formProps } = useFormAction(async (prev: FormState, formData: FormData) => {
    const result = await saveMovementAction(processId, movement?.id ?? null, prev, formData);
    if (result.status === "success") {
      show(result.message ?? "Salvo.");
      if (!movement) formRef.current?.reset(); // pronto para a próxima movimentação
      onDone?.();
    }
    return result;
  });
  const errors = state.fieldErrors ?? {};
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  return (
    <form ref={formRef} {...formProps} noValidate className="space-y-3">
      {state.status === "error" && <FormMessage state={state} />}
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <Field label="Data" error={errors.occurred_on}>
          {(p) => (
            <DateInput
              {...p}
              name="occurred_on"
              defaultValue={state.status === "error" ? state.values?.occurred_on : (movement?.occurred_on ?? today)}
              required
            />
          )}
        </Field>
        <Field label="Movimentação" error={errors.description}>
          {(p) => (
            <Textarea
              {...p}
              name="description"
              rows={movement ? 3 : 2}
              maxLength={5000}
              placeholder="Ex.: Juntada de contestação pela parte ré."
              defaultValue={state.status === "error" ? state.values?.description : movement?.description}
              required
            />
          )}
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <SubmitButton size="sm" pending={pending}>
          {movement ? "Salvar" : "Registrar movimentação"}
        </SubmitButton>
      </div>
    </form>
  );
}

function MovementItem({ processId, movement }: { processId: string; movement: Movement }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="px-5 py-4">
        <MovementForm processId={processId} movement={movement} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  return (
    <li className="group grid gap-1 px-5 py-4 sm:grid-cols-[110px_1fr_auto] sm:gap-4">
      <time dateTime={movement.occurred_on} className="tabular text-sm text-ink-3">
        {formatDate(movement.occurred_on)}
      </time>
      <p className="text-sm whitespace-pre-line text-ink">{movement.description}</p>
      <div className="flex gap-1 sm:opacity-60 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label="Editar movimentação">
          <Pencil className="size-4" />
        </Button>
        <DeleteButton
          action={deleteMovementAction.bind(null, processId, movement.id)}
          title="Excluir movimentação?"
          description={`A movimentação de ${formatDate(movement.occurred_on)} será excluída definitivamente.`}
          variant="ghost"
          size="icon"
          label={<Trash2 className="size-4" />}
          aria-label="Excluir movimentação"
        />
      </div>
    </li>
  );
}

export function MovementsPanel({ processId, movements }: { processId: string; movements: Movement[] }) {
  return (
    <Card>
      <CardHeader title="Movimentações" description="Andamentos do processo, do mais recente para o mais antigo." />
      <div className="border-b border-line bg-subtle px-5 py-4">
        <MovementForm processId={processId} />
      </div>
      {movements.length === 0 ? (
        <EmptyState title="Nenhuma movimentação registrada" description="Registre acima o primeiro andamento do processo." />
      ) : (
        <ol className="divide-y divide-line">
          {movements.map((m) => (
            <MovementItem key={m.id} processId={processId} movement={m} />
          ))}
        </ol>
      )}
    </Card>
  );
}
