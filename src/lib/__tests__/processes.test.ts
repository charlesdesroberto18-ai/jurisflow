// Número CNJ e validação de processos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCnj, isValidCnj } from "../br.ts";
import { movementSchema, processSchema } from "../validation/process.ts";

const VALID = "1034567-60.2025.8.26.0100"; // número fictício com dígitos verificadores corretos

test("CNJ: valida dígitos verificadores (módulo 97)", () => {
  assert.equal(isValidCnj(VALID), true);
  assert.equal(isValidCnj("10345676020258260100"), true);
  assert.equal(isValidCnj("1034567-12.2025.8.26.0100"), false); // dígito errado
  assert.equal(isValidCnj("1234"), false);
});

test("CNJ: máscara progressiva", () => {
  assert.equal(formatCnj("10345676020258260100"), VALID);
  assert.equal(formatCnj("103456760"), "1034567-60");
  assert.equal(formatCnj("1034567602025"), "1034567-60.2025");
});

const base = {
  client_id: "b0477e8f-cfc0-4cdd-8823-7710f8c32429",
  number: "",
  opposing_party: "",
  court: "",
  court_division: "",
  district: "",
  practice_area: "",
  action_type: "",
  status: "ativo",
  filed_at: "",
  notes: "",
};

test("processo mínimo: só o cliente é obrigatório", () => {
  const r = processSchema.safeParse(base);
  assert.equal(r.success, true);
  assert.equal(r.success && r.data.number, null);
  assert.equal(processSchema.safeParse({ ...base, client_id: "" }).success, false);
});

test("processo normaliza o número digitado sem pontuação", () => {
  const r = processSchema.safeParse({ ...base, number: "10345676020258260100" });
  assert.equal(r.success && r.data.number, VALID);
});

test("processo rejeita número fora do padrão, área e status inválidos, data futura", () => {
  const r = processSchema.safeParse({
    ...base,
    number: "1034567-12.2025.8.26.0100",
    practice_area: "Astrologia",
    status: "perdido",
    filed_at: "2999-01-01",
  });
  assert.equal(r.success, false);
  if (!r.success) {
    const fields = new Set(r.error.issues.map((i) => i.path[0]));
    for (const f of ["number", "practice_area", "status", "filed_at"]) assert.ok(fields.has(f), `esperava erro em ${f}`);
  }
  const short = processSchema.safeParse({ ...base, number: "123" });
  assert.equal(!short.success && short.error.issues[0].message, "Use o número no padrão CNJ (20 dígitos).");
});

test("movimentação exige data e descrição", () => {
  assert.equal(movementSchema.safeParse({ occurred_on: "2026-09-18", description: "Juntada de petição." }).success, true);
  assert.equal(movementSchema.safeParse({ occurred_on: "", description: "x" }).success, false);
  assert.equal(movementSchema.safeParse({ occurred_on: "2026-09-18", description: "   " }).success, false);
});
