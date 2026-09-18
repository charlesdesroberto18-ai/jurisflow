-- =====================================================================
-- Fase 6 (Documentos)
-- O bucket "documents" já existe (privado, pasta raiz = office_id, políticas por escritório).
-- Aqui o Storage passa a recusar, no próprio servidor, tipos de arquivo não permitidos.
-- =====================================================================

update storage.buckets
set
  file_size_limit = 26214400, -- 25 MB
  allowed_mime_types = array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.oasis.opendocument.text',
    'application/vnd.oasis.opendocument.spreadsheet',
    'text/plain',
    'text/csv'
  ]
where id = 'documents';

-- Categoria é texto livre no banco, mas o app oferece uma lista fixa; índice para o filtro.
create index if not exists documents_name_trgm_idx on public.documents using gin (name extensions.gin_trgm_ops);
