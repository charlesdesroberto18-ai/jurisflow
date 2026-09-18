"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, ExternalLink, FileImage, FileSpreadsheet, FileText, Trash2, Upload } from "lucide-react";
import { DeleteButton } from "@/components/forms/delete-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";
import type { ClientOption, ProcessOption } from "@/components/schedule/options";
import { deleteDocumentAction } from "@/lib/actions/documents";
import type { ContractOption, DocumentItem } from "@/lib/data/documents";
import { formatBytes, formatDate } from "@/lib/format";
import { ALLOWED_TYPES, PREVIEWABLE_TYPES } from "@/lib/validation/document";
import { UploadModal } from "./upload-modal";

type Props = {
  documents: DocumentItem[];
  officeId: string;
  clients: ClientOption[];
  processes: ProcessOption[];
  contracts: ContractOption[];
  defaults?: { clientId?: string; processId?: string; contractId?: string; category?: string };
  /** Esconde vínculos redundantes (ex.: o cliente, dentro da página do cliente). */
  hide?: { client?: boolean; process?: boolean };
  emptyTitle?: string;
  emptyDescription?: string;
};

function FileIcon({ mime }: { mime: string | null }) {
  const Icon = mime?.startsWith("image/") ? FileImage : mime?.includes("sheet") || mime?.includes("excel") || mime === "text/csv" ? FileSpreadsheet : FileText;
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-control border border-line bg-subtle text-ink-3">
      <Icon className="size-5" aria-hidden />
    </span>
  );
}

export function DocumentList({ documents, officeId, clients, processes, contracts, defaults, hide, emptyTitle, emptyDescription }: Props) {
  const [uploading, setUploading] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="text-sm text-ink-3">{documents.length === 1 ? "1 documento" : `${documents.length} documentos`}</p>
        <Button size="sm" onClick={() => setUploading(true)}>
          <Upload className="size-4" aria-hidden />
          Enviar documentos
        </Button>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          title={emptyTitle ?? "Nenhum documento"}
          description={emptyDescription ?? "Envie petições, procurações, comprovantes e outros arquivos."}
        />
      ) : (
        <ul className="divide-y divide-line">
          {documents.map((d) => {
            const href = `/documentos/${d.id}/arquivo`;
            const previewable = d.mime_type ? PREVIEWABLE_TYPES.has(d.mime_type) : false;
            return (
              <li key={d.id} className="flex items-start gap-3 px-5 py-3.5">
                <FileIcon mime={d.mime_type} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={previewable ? href : `${href}?baixar=1`}
                      target={previewable ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="min-w-0 font-medium break-all text-ink hover:text-brand hover:underline"
                    >
                      {d.name}
                    </a>
                    {d.category && <Badge>{d.category}</Badge>}
                  </div>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-ink-3">
                    <span className="tabular">
                      {(d.mime_type && ALLOWED_TYPES[d.mime_type]) || "Arquivo"}, {formatBytes(d.size_bytes)}, {formatDate(d.created_at)}
                    </span>
                    {!hide?.client && d.client && (
                      <Link href={`/clientes/${d.client.id}?aba=documentos`} className="text-ink-2 hover:text-brand hover:underline">
                        {d.client.name}
                      </Link>
                    )}
                    {!hide?.process && d.process && (
                      <Link
                        href={`/processos/${d.process.id}?aba=documentos`}
                        className="font-mono text-[13px] whitespace-nowrap text-ink-2 hover:text-brand hover:underline"
                      >
                        {d.process.number ?? d.process.action_type ?? "Processo"}
                      </Link>
                    )}
                    {d.contract && <span className="text-ink-2">{d.contract.type}</span>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {previewable && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "icon")} aria-label={`Abrir ${d.name}`}>
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  <a href={`${href}?baixar=1`} className={buttonClasses("ghost", "icon")} aria-label={`Baixar ${d.name}`}>
                    <Download className="size-4" />
                  </a>
                  <DeleteButton
                    action={deleteDocumentAction.bind(null, d.id)}
                    title="Excluir documento?"
                    description={`"${d.name}" será excluído definitivamente, junto com o arquivo.`}
                    variant="ghost"
                    size="icon"
                    label={<Trash2 className="size-4" />}
                    aria-label={`Excluir ${d.name}`}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <UploadModal
        open={uploading}
        onClose={() => setUploading(false)}
        officeId={officeId}
        clients={clients}
        processes={processes}
        contracts={contracts}
        defaults={defaults}
      />
    </>
  );
}
