// Validação de clientes e utilitários brasileiros. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCep, formatCnpj, formatCpf, formatPhone, isValidCnpj, isValidCpf, whatsappLink } from "../br.ts";
import { clientSchema } from "../validation/client.ts";

// Documentos fictícios com dígitos verificadores válidos (os mesmos da demonstração).
const CPF = "52601815906";
const CNPJ = "99351819000160";

test("CPF: aceita válido com ou sem máscara e rejeita inválidos", () => {
  assert.equal(isValidCpf(CPF), true);
  assert.equal(isValidCpf("526.018.159-06"), true);
  assert.equal(isValidCpf("52601815907"), false); // dígito errado
  assert.equal(isValidCpf("11111111111"), false); // repetido
  assert.equal(isValidCpf("123"), false);
});

test("CNPJ: aceita válido e rejeita inválidos", () => {
  assert.equal(isValidCnpj(CNPJ), true);
  assert.equal(isValidCnpj("99.351.819/0001-60"), true);
  assert.equal(isValidCnpj("99351819000161"), false);
  assert.equal(isValidCnpj("00000000000000"), false);
});

test("máscaras de CPF, CNPJ, telefone e CEP", () => {
  assert.equal(formatCpf(CPF), "526.018.159-06");
  assert.equal(formatCnpj(CNPJ), "99.351.819/0001-60");
  assert.equal(formatPhone("11987654321"), "(11) 98765-4321");
  assert.equal(formatPhone("1134567812"), "(11) 3456-7812");
  assert.equal(formatCep("04567010"), "04567-010");
  assert.equal(whatsappLink("(11) 98765-4321"), "https://wa.me/5511987654321");
});

const base = {
  name: "Ana Beatriz Moreira",
  type: "pf",
  status: "ativo",
  document: "",
  birth_date: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  city: "",
  state: "",
  zip_code: "",
  notes: "",
};

test("cliente mínimo: só o nome é obrigatório e vazios viram null", () => {
  const r = clientSchema.safeParse(base);
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.document, null);
    assert.equal(r.data.email, null);
    assert.equal(r.data.state, null);
  }
  assert.equal(clientSchema.safeParse({ ...base, name: " " }).success, false);
});

test("cliente normaliza máscaras para dígitos", () => {
  const r = clientSchema.safeParse({ ...base, document: "526.018.159-06", phone: "(11) 3456-7812", zip_code: "04567-010", state: "sp" });
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.document, CPF);
    assert.equal(r.data.phone, "1134567812");
    assert.equal(r.data.zip_code, "04567010");
    assert.equal(r.data.state, "SP");
  }
});

test("cliente rejeita documento incompatível com o tipo", () => {
  const pfComCnpj = clientSchema.safeParse({ ...base, document: CNPJ });
  assert.equal(pfComCnpj.success, false);
  const pjComCnpj = clientSchema.safeParse({ ...base, type: "pj", document: CNPJ });
  assert.equal(pjComCnpj.success, true);
});

test("cliente rejeita dados inválidos com mensagens por campo", () => {
  const r = clientSchema.safeParse({ ...base, email: "x@", phone: "123", state: "XX", birth_date: "2999-01-01", type: "zz" });
  assert.equal(r.success, false);
  if (!r.success) {
    const fields = new Set(r.error.issues.map((i) => i.path[0]));
    for (const f of ["email", "phone", "state", "birth_date", "type"]) assert.ok(fields.has(f), `esperava erro em ${f}`);
  }
});

test("pessoa jurídica descarta data de nascimento", () => {
  const r = clientSchema.safeParse({ ...base, type: "pj", birth_date: "1990-01-01" });
  assert.equal(r.success && r.data.birth_date, null);
});
