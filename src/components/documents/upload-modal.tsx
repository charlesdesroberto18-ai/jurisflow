"use client";

import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { FileUp, X } from "lucide-react";
import { FormMessage } from "@/components/forms/form-parts";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { ClientOptions, ProcessOptions, type ClientOption, type ProcessOption } from "@/components/schedule/options";
import { registerDocumentAction } from "@/lib/actions/documents";
import { cn } from "@/lib/cn";
import type { ContractOption } from "@/lib/data/documents";
import { formatBytes } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { ACCEPT_ATTR, DOCUMENT_CATEGORIES, fileProblem, safeStorageName } from "@/lib/validation/document";

const MAX_FILES = 10;

type Props = {
  open: boolean;
  onClose: () => void;
  officeId: string;
  clients: ClientOption[];
  processes: ProcessOption[];
  contracts: ContractOption[];
  defaults?: { clientId?: string; processId?: string; contractId?: string; category?: string };
};

export function UploadModal(props: Props) {
  return (
    <Modal open={props.open} onClose={props.onClose} title="Enviar documentos" description="PDF, imagens, Word, Excel e texto, até 25 MB cada.">
      <UploadForm {...props} />
    </Modal>
  );
}

function UploadForm({ onClose, officeId, clients, processes, contracts, defaults }: Props) {
  const { show } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const incoming = Array.from(list);
    const problems = incoming.map((f) => [f.name, fileProblem(f)] as const).filter(([, p]) => p);
    const ok = incoming.filter((f) => !fileProblem(f));
    const next = [...files, ...ok].slice(0, MAX_FILES);
    setFiles(next);
    if (next.length === 1 && !name) setName(next[0].name);
    setError(
      problems.length
        ? `${problems.map(([n, p]) => `${n}: ${p}`).join(" ")}`
        : files.length + ok.length > MAX_FILES
          ? `Envie no máximo ${MAX_FILES} arquivos por vez.`
          : null,
    );
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!files.length) {
      setError("Escolha pelo menos um arquivo.");
      return;
    }
    const form = new FormData(e.currentTarget);
    const meta = {
      category: String(form.get("category") ?? ""),
      client_id: String(form.get("client_id") ?? ""),
      process_id: String(form.get("process_id") ?? ""),
      contract_id: String(form.get("contract_id") ?? ""),
    };

    setSending(true);
    setError(null);
    const supabase = createClient();
    const failed: string[] = [];

    for (const file of files) {
      const path = `${officeId}/${crypto.randomUUID()}-${safeStorageName(file.name)}`;
      const { error: upErr } = await supabase.storage.from("documents").upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) {
        failed.push(file.name);
        continue;
      }
      const result = await registerDocumentAction({
        ...meta,
        name: files.length === 1 && name.trim() ? name.trim() : file.name,
        storage_path: path,
        mime_type: file.type,
        size_bytes: file.size,
      });
      if (result.status === "error") failed.push(file.name);
    }

    setSending(false);
    if (failed.length === files.length) {
      setError("Não foi possível enviar os arquivos. Verifique a conexão e tente novamente.");
      return;
    }
    show(failed.length ? `Enviados ${files.length - failed.length} de ${files.length}. Falharam: ${failed.join(", ")}.` : files.length === 1 ? "Documento enviado." : `${files.length} documentos enviados.`, failed.length ? "error" : "success");
    onClose();
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      {error && <FormMessage state={{ status: "error", message: error }} className="mb-4" />}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center rounded-panel border-2 border-dashed px-4 py-6 text-center transition-colors",
          dragging ? "border-brand bg-brand-soft" : "border-line-strong bg-subtle",
        )}
      >
        <FileUp className="size-6 text-ink-3" aria-hidden />
        <p className="mt-2 text-sm text-ink-2">Arraste os arquivos para cá ou</p>
        <Button variant="secondary" size="sm" className="mt-2" onClick={() => inputRef.current?.click()} disabled={sending}>
          Escolher arquivos
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
          aria-label="Escolher arquivos"
        />
      </div>

      {files.length > 0 && (
        <ul className="mt-3 divide-y divide-line rounded-control border border-line">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="tabular shrink-0 text-ink-3">{formatBytes(f.size)}</span>
              <button
                type="button"
                onClick={() => setFiles(files.filter((_, j) => j !== i))}
                disabled={sending}
                className="grid size-6 place-items-center rounded-control text-ink-3 hover:bg-ink/5 hover:text-ink"
                aria-label={`Remover ${f.name}`}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {files.length === 1 && (
          <Field label="Nome do documento" className="sm:col-span-2">
            {(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} maxLength={255} />}
          </Field>
        )}
        <Field label="Categoria">
          {(p) => (
            <Select {...p} name="category" defaultValue={defaults?.category ?? ""}>
              <option value="">Sem categoria</option>
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Cliente">
          {(p) => (
            <Select {...p} name="client_id" defaultValue={defaults?.clientId ?? ""}>
              <ClientOptions clients={clients} />
            </Select>
          )}
        </Field>
        <Field label="Processo">
          {(p) => (
            <Select {...p} name="process_id" defaultValue={defaults?.processId ?? ""}>
              <ProcessOptions processes={processes} />
            </Select>
          )}
        </Field>
        <Field label="Contrato">
          {(p) => (
            <Select {...p} name="contract_id" defaultValue={defaults?.contractId ?? ""}>
              <option value="">Nenhum</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.type} ({c.client_name})
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <div className="sticky bottom-0 -mx-5 -mb-4 mt-6 flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 py-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={sending}>
          Cancelar
        </Button>
        <Button type="submit" loading={sending} disabled={!files.length}>
          {sending ? "Enviando…" : files.length > 1 ? `Enviar ${files.length} arquivos` : "Enviar"}
        </Button>
      </div>
    </form>
  );
}
