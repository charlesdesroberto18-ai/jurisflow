// Valores em reais, lançamentos, contratos e períodos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { periodRange } from "../periods.ts";
import { contractSchema, moneyInputValue, parseMoney, transactionSchema } from "../validation/finance.ts";

test("valor em reais: formatos brasileiro e internacional", () => {
  assert.equal(parseMoney("1.234,56"), 1234.56);
  assert.equal(parseMoney("R$ 1.234,5"), 1234.5);
  assert.equal(parseMoney("1234,56"), 1234.56);
  assert.equal(parseMoney("1234.56"), 1234.56);
  assert.equal(parseMoney("1.000"), 1000);
  assert.equal(parseMoney("0,1"), 0.1);
  for (const bad of ["", "abc", "1,2,3", "12,345", "-10", "1.2.3,4.5"]) assert.ok(Number.isNaN(parseMoney(bad)), bad);
  assert.equal(moneyInputValue(1234.5), "1.234,50");
});

const tx = {
  kind: "honorario",
  description: "Honorários iniciais",
  amount: "1.500,00",
  due_date: "2026-09-30",
  status: "pendente",
  paid_on: "",
  client_id: "",
  process_id: "",
  contract_id: "",
  notes: "",
};

test("lançamento válido; pago exige data de pagamento", () => {
  const ok = transactionSchema.safeParse(tx);
  assert.equal(ok.success && ok.data.amount, 1500);
  assert.equal(ok.success && ok.data.installments, 1);
  const semData = transactionSchema.safeParse({ ...tx, status: "pago" });
  assert.equal(!semData.success && semData.error.issues[0].path[0], "paid_on");
  const pago = transactionSchema.safeParse({ ...tx, status: "pago", paid_on: "2026-09-18" });
  assert.equal(pago.success && pago.data.paid_on, "2026-09-18");
  // Data de pagamento é descartada quando não está pago.
  const pend = transactionSchema.safeParse({ ...tx, paid_on: "2026-09-18" });
  assert.equal(pend.success && pend.data.paid_on, null);
});

test("lançamento rejeita valor zero, inválido e parcelas fora do limite", () => {
  assert.equal(transactionSchema.safeParse({ ...tx, amount: "0" }).success, false);
  assert.equal(transactionSchema.safeParse({ ...tx, amount: "dez reais" }).success, false);
  assert.equal(transactionSchema.safeParse({ ...tx, installments: "61" }).success, false);
  assert.equal(transactionSchema.safeParse({ ...tx, installments: "6" }).success, true);
});

const contract = {
  client_id: "b0477e8f-cfc0-4cdd-8823-7710f8c32429",
  process_id: "",
  type: "Honorários contratuais",
  start_date: "2026-01-01",
  end_date: "",
  amount: "",
  payment_method: "",
  status: "ativo",
  notes: "",
};

test("contrato: valor opcional, fim depois do início", () => {
  const ok = contractSchema.safeParse(contract);
  assert.equal(ok.success && ok.data.amount, null);
  assert.equal(contractSchema.safeParse({ ...contract, amount: "6.000,00" }).success, true);
  const r = contractSchema.safeParse({ ...contract, end_date: "2025-12-31" });
  assert.equal(!r.success && r.error.issues[0].path[0], "end_date");
  assert.equal(contractSchema.safeParse({ ...contract, client_id: "" }).success, false);
});

test("períodos do financeiro", () => {
  assert.deepEqual(periodRange("mes", "2026-09-18"), ["2026-09-01", "2026-09-30"]);
  assert.deepEqual(periodRange("mes-anterior", "2026-03-10"), ["2026-02-01", "2026-02-28"]);
  assert.deepEqual(periodRange("proximo-mes", "2026-12-05"), ["2027-01-01", "2027-01-31"]);
  assert.deepEqual(periodRange("ano", "2026-09-18"), ["2026-01-01", "2026-12-31"]);
  assert.equal(periodRange("tudo", "2026-09-18"), null);
});
