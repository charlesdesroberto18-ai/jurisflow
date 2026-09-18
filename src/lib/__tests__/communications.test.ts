// Registro de atendimento. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { communicationSchema } from "../validation/communication.ts";

const schema = communicationSchema("2026-09-18");
const base = {
  client_id: "b0477e8f-cfc0-4cdd-8823-7710f8c32429",
  process_id: "",
  channel: "whatsapp",
  date: "2026-09-18",
  time: "14:30",
  subject: "Dúvida sobre a audiência",
  description: "",
};

test("atendimento válido gera timestamp no fuso de Brasília", () => {
  const r = schema.safeParse(base);
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.occurred_at, "2026-09-18T14:30:00-03:00");
    assert.equal(r.data.process_id, null);
    assert.equal(r.data.description, null);
  }
});

test("processo ausente (campo desabilitado) é aceito", () => {
  const semProcesso: Partial<typeof base> = { ...base };
  delete semProcesso.process_id;
  assert.equal(schema.safeParse(semProcesso).success, true);
});

test("atendimento exige cliente, canal válido e assunto; não aceita data futura", () => {
  const r = schema.safeParse({ ...base, client_id: "", channel: "telegrama", subject: "", date: "2026-09-19", time: "25:00" });
  assert.equal(r.success, false);
  if (!r.success) {
    const fields = new Set(r.error.issues.map((i) => i.path[0]));
    for (const f of ["client_id", "channel", "subject", "date", "time"]) assert.ok(fields.has(f), `esperava erro em ${f}`);
  }
});
