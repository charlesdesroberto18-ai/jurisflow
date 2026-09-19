// Agregações dos relatórios. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { countBy, monthlyTotals, sumBy } from "../reports.ts";

test("countBy mantém a ordem das categorias conhecidas, inclusive zeradas", () => {
  const items = [{ s: "ativo" }, { s: "ativo" }, { s: "encerrado" }];
  const r = countBy(items, (x) => x.s, [
    { key: "ativo", label: "Ativo" },
    { key: "suspenso", label: "Suspenso" },
    { key: "encerrado", label: "Encerrado" },
  ]);
  assert.deepEqual(
    r.map((b) => [b.label, b.count]),
    [
      ["Ativo", 2],
      ["Suspenso", 0],
      ["Encerrado", 1],
    ],
  );
});

test("countBy sem ordem: maior primeiro e vazio vira rótulo próprio", () => {
  const items = [{ a: "Cível" }, { a: null }, { a: "Família" }, { a: "Cível" }];
  const r = countBy(items, (x) => x.a, [], "Área não informada");
  assert.deepEqual(
    r.map((b) => [b.label, b.count]),
    [
      ["Cível", 2],
      ["Área não informada", 1],
      ["Família", 1],
    ],
  );
});

test("monthlyTotals cobre 12 meses, inclusive zerados, e ignora fora do intervalo", () => {
  const r = monthlyTotals(
    [
      { date: "2026-09-10", amount: 1000 },
      { date: "2026-09-18", amount: 500.1 },
      { date: "2026-01-05", amount: 300 },
      { date: "2025-09-30", amount: 999 }, // fora: 12 meses vão de out/25 a set/26
    ],
    "2026-09-19",
  );
  assert.equal(r.length, 12);
  assert.equal(r[0].month, "2025-10");
  assert.equal(r[0].label, "out/25");
  assert.equal(r[11].month, "2026-09");
  assert.equal(r[11].total, 1500.1);
  assert.equal(r.find((m) => m.month === "2026-01")?.total, 300);
  assert.equal(r.reduce((s, m) => s + m.total, 0), 1800.1);
});

test("sumBy soma por cliente e ordena do maior para o menor", () => {
  const rows = [
    { c: { key: "a", label: "Ana" }, v: 1000 },
    { c: { key: "b", label: "Padaria" }, v: 1800 },
    { c: { key: "a", label: "Ana" }, v: 1000 },
    { c: null, v: 50 },
  ];
  const r = sumBy(rows, (x) => x.c, (x) => x.v);
  assert.deepEqual(
    r.map((x) => [x.label, x.total]),
    [
      ["Ana", 2000],
      ["Padaria", 1800],
      ["Sem cliente", 50],
    ],
  );
});
