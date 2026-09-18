// Validação de documentos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { documentMetaSchema, fileProblem, MAX_FILE_BYTES, safeStorageName } from "../validation/document.ts";

test("nome seguro para o Storage remove acentos, espaços e símbolos", () => {
  assert.equal(safeStorageName("Procuração Ad Judicia (assinada).PDF"), "Procuracao-Ad-Judicia-assinada.pdf");
  assert.equal(safeStorageName("../../etc/passwd"), "passwd");
  assert.equal(safeStorageName("C:\\fakepath\\recibo.v2.png"), "recibo-v2.png");
  assert.equal(safeStorageName("###.docx"), "arquivo.docx");
  assert.equal(safeStorageName("sem-extensao"), "sem-extensao");
});

test("arquivo: tipo, tamanho e vazio", () => {
  assert.equal(fileProblem({ size: 1000, type: "application/pdf" }), null);
  assert.match(fileProblem({ size: 1000, type: "application/x-msdownload" }) ?? "", /não aceito/);
  assert.match(fileProblem({ size: MAX_FILE_BYTES + 1, type: "application/pdf" }) ?? "", /25 MB/);
  assert.match(fileProblem({ size: 0, type: "application/pdf" }) ?? "", /vazio/);
});

const office = "11111111-2222-3333-4444-555555555555";
const base = {
  name: "Procuração.pdf",
  category: "Procuração",
  client_id: "",
  process_id: "",
  contract_id: "",
  storage_path: `${office}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-Procuracao.pdf`,
  mime_type: "application/pdf",
  size_bytes: 1234,
};

test("metadados válidos e vínculos vazios viram null", () => {
  const r = documentMetaSchema.safeParse(base);
  assert.equal(r.success, true);
  assert.equal(r.success && r.data.client_id, null);
});

test("metadados rejeitam caminho fora do padrão, categoria e tipo inválidos", () => {
  for (const storage_path of ["../outro/arquivo.pdf", `${office}/arquivo.pdf`, `${office}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-a/b.pdf`]) {
    assert.equal(documentMetaSchema.safeParse({ ...base, storage_path }).success, false, storage_path);
  }
  assert.equal(documentMetaSchema.safeParse({ ...base, category: "Qualquer" }).success, false);
  assert.equal(documentMetaSchema.safeParse({ ...base, mime_type: "text/html" }).success, false);
  assert.equal(documentMetaSchema.safeParse({ ...base, size_bytes: MAX_FILE_BYTES + 1 }).success, false);
});
