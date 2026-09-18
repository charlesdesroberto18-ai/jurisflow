"use client";

import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveDeadlineAction } from "@/lib/actions/schedule";
import { priorityLabel } from "@/lib/domain";
import { PRIORITIES } from "@/lib/validation/schedule";
import { ProcessOptions, type ProcessOption } from "./options";

export type DeadlineFormData = {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  priority: string;
  process_id: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  processes: ProcessOption[];
  deadline?: DeadlineFormData;
  defaultProcessId?: string;
  defaultDate?: string;
};

export function DeadlineModal({ open, onClose, processes, deadline, defaultProcessId, defaultDate }: Props) {
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={deadline ? "Editar prazo" : "Novo prazo"}
      submitLabel={deadline ? "Salvar prazo" : "Cadastrar prazo"}
      action={saveDeadlineAction.bind(null, deadline?.id ?? null)}
    >
      {(state) => {
        const e = state.fieldErrors ?? {};
        return (
          <>
            <Field label="Prazo" error={e.title} required className="sm:col-span-2">
              {(p) => (
                <Input {...p} name="title" maxLength={200} placeholder="Ex.: Réplica à contestação" defaultValue={fieldValue(state, "title", deadline?.title)} />
              )}
            </Field>
            <Field label="Processo" error={e.process_id} className="sm:col-span-2">
              {(p) => (
                <Select {...p} name="process_id" defaultValue={fieldValue(state, "process_id", deadline?.process_id ?? defaultProcessId)}>
                  <ProcessOptions processes={processes} />
                </Select>
              )}
            </Field>
            <Field label="Data final" error={e.due_date} required>
              {(p) => <DateInput {...p} name="due_date" defaultValue={fieldValue(state, "due_date", deadline?.due_date ?? defaultDate)} />}
            </Field>
            <Field label="Prioridade" error={e.priority}>
              {(p) => (
                <Select {...p} name="priority" defaultValue={fieldValue(state, "priority", deadline?.priority ?? "media")}>
                  {PRIORITIES.map((x) => (
                    <option key={x} value={x}>
                      {priorityLabel[x]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Descrição" error={e.description} className="sm:col-span-2">
              {(p) => <Textarea {...p} name="description" rows={3} maxLength={5000} defaultValue={fieldValue(state, "description", deadline?.description)} />}
            </Field>
          </>
        );
      }}
    </FormModal>
  );
}
