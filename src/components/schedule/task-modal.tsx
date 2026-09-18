"use client";

import { fieldValue, FormModal } from "@/components/forms/form-modal";
import { DateInput, Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveTaskAction } from "@/lib/actions/schedule";
import { priorityLabel, taskStatusLabel } from "@/lib/domain";
import { PRIORITIES, TASK_STATUSES } from "@/lib/validation/schedule";
import { ClientOptions, ProcessOptions, type ClientOption, type ProcessOption } from "./options";

export type TaskFormData = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: string;
  status: string;
  client_id: string | null;
  process_id: string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  processes: ProcessOption[];
  task?: TaskFormData;
  defaultProcessId?: string;
  defaultClientId?: string;
};

export function TaskModal({ open, onClose, clients, processes, task, defaultProcessId, defaultClientId }: Props) {
  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={task ? "Editar tarefa" : "Nova tarefa"}
      description={task ? undefined : "Ao escolher só o processo, o cliente dele é vinculado automaticamente."}
      submitLabel={task ? "Salvar tarefa" : "Cadastrar tarefa"}
      action={saveTaskAction.bind(null, task?.id ?? null)}
    >
      {(state) => {
        const e = state.fieldErrors ?? {};
        return (
          <>
            <Field label="Tarefa" error={e.title} required className="sm:col-span-2">
              {(p) => <Input {...p} name="title" maxLength={200} placeholder="Ex.: Preparar testemunhas" defaultValue={fieldValue(state, "title", task?.title)} />}
            </Field>
            <Field label="Descrição" error={e.description} className="sm:col-span-2">
              {(p) => <Textarea {...p} name="description" rows={3} maxLength={5000} defaultValue={fieldValue(state, "description", task?.description)} />}
            </Field>
            <Field label="Cliente" error={e.client_id}>
              {(p) => (
                <Select {...p} name="client_id" defaultValue={fieldValue(state, "client_id", task?.client_id ?? defaultClientId)}>
                  <ClientOptions clients={clients} />
                </Select>
              )}
            </Field>
            <Field label="Processo" error={e.process_id}>
              {(p) => (
                <Select {...p} name="process_id" defaultValue={fieldValue(state, "process_id", task?.process_id ?? defaultProcessId)}>
                  <ProcessOptions processes={processes} />
                </Select>
              )}
            </Field>
            <Field label="Prazo" error={e.due_date}>
              {(p) => <DateInput {...p} name="due_date" defaultValue={fieldValue(state, "due_date", task?.due_date)} />}
            </Field>
            <Field label="Prioridade" error={e.priority}>
              {(p) => (
                <Select {...p} name="priority" defaultValue={fieldValue(state, "priority", task?.priority ?? "media")}>
                  {PRIORITIES.map((x) => (
                    <option key={x} value={x}>
                      {priorityLabel[x]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Status" error={e.status}>
              {(p) => (
                <Select {...p} name="status" defaultValue={fieldValue(state, "status", task?.status ?? "pendente")}>
                  {TASK_STATUSES.map((x) => (
                    <option key={x} value={x}>
                      {taskStatusLabel[x]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          </>
        );
      }}
    </FormModal>
  );
}
