import { z } from "zod";

export const DOCUMENT_CATEGORIES = [
  "Petição",
  "Procuração",
  "Contrato",
  "Documento pessoal",
  "Comprovante",
  "Decisão ou sentença",
  "Laudo ou perícia",
  "Correspondência",
  "Outro",
] as const;

export const MAX_FILE_BYTES = 25 * 1024 * 1024;

/** Tipos aceitos (espelha allowed_mime_types do bucket). */
export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/webp": "WEBP",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "application/vnd.oasis.opendocument.text": "ODT",
  "application/vnd.oasis.opendocument.spreadsheet": "ODS",
  "text/plain": "TXT",
  "text/csv": "CSV",
};

export const ACCEPT_ATTR = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.odt,.ods,.txt,.csv";

/** Tipos que o navegador consegue exibir numa aba (os demais só baixam). */
export const PREVIEWABLE_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"]);

/** Motivo de recusa de um arquivo, ou null se ele pode ser enviado. */
export function fileProblem(file: { size: number; type: string }) {
  if (file.size === 0) return "O arquivo está vazio.";
  if (file.size > MAX_FILE_BYTES) return "O arquivo passa do limite de 25 MB.";
  if (!ALLOWED_TYPES[file.type]) return "Tipo de arquivo não aceito. Envie PDF, imagem, Word, Excel, ODT/ODS, TXT ou CSV.";
  return null;
}

/** Nome seguro para o caminho no Storage: sem acentos, espaços ou símbolos. */
export function safeStorageName(fullName: string) {
  const name = fullName.split(/[\\/]/).pop() ?? ""; // só o nome final, sem pastas
  const lastDot = name.lastIndexOf(".");
  const dot = lastDot > 0 && /^[a-zA-Z0-9]{1,8}$/.test(name.slice(lastDot + 1)) ? lastDot : -1;
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) : "";
  return `${base || "arquivo"}${ext ? `.${ext}` : ""}`;
}

const UUID = /^[0-9a-f-]{36}$/i;
const optionalId = z
  .string()
  .trim()
  .refine((v) => v === "" || UUID.test(v), "Vínculo inválido.")
  .transform((v) => (v === "" ? null : v));

/** Metadados registrados depois que o arquivo já foi enviado ao Storage. */
export const documentMetaSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do documento.").max(255, "Nome muito longo."),
  category: z
    .string()
    .trim()
    .refine((v) => v === "" || (DOCUMENT_CATEGORIES as readonly string[]).includes(v), "Categoria inválida.")
    .transform((v) => (v === "" ? null : v)),
  client_id: optionalId,
  process_id: optionalId,
  contract_id: optionalId,
  storage_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}-[a-zA-Z0-9_.-]{1,100}$/i, "Caminho de arquivo inválido."),
  mime_type: z.string().refine((v) => Boolean(ALLOWED_TYPES[v]), "Tipo de arquivo não aceito."),
  size_bytes: z.number().int().positive().max(MAX_FILE_BYTES, "Arquivo acima de 25 MB."),
});

export type DocumentMeta = z.input<typeof documentMetaSchema>;
