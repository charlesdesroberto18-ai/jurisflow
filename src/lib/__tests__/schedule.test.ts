// Datas do calendário e validação de prazos, tarefas e compromissos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonths, diffDays, isoDateInBrazil, monthGrid, relativeDay, startOfWeek, timeInBrazil, weekDays } from "../dates.ts";
import { appointmentSchema, deadlineSchema, taskSchema } from "../validation/schedule.ts";

test("aritmética de datas atravessa meses e anos", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28"); // fim de mês é ajustado
  assert.equal(addMonths("2026-01-15", -1), "2025-12-15");
  assert.equal(diffDays("2026-09-18", "2026-09-21"), 3);
});

test("semana começa no domingo e grade do mês cobre 6 semanas", () => {
  assert.equal(startOfWeek("2026-09-18"), "2026-09-13"); // sexta -> domingo anterior
  assert.equal(weekDays("2026-09-18").length, 7);
  const grid = monthGrid("2026-09-18");
  assert.equal(grid.length, 42);
  assert.equal(grid[0], "2026-08-30");
  assert.ok(grid.includes("2026-09-01") && grid.includes("2026-09-30"));
});

test("timestamp é lido no fuso de Brasília", () => {
  // 01:30 UTC ainda é o dia anterior em Brasília (22:30).
  assert.equal(isoDateInBrazil("2026-09-19T01:30:00Z"), "2026-09-18");
  assert.equal(timeInBrazil("2026-09-19T01:30:00Z"), "22:30");
});

test("dia relativo", () => {
  assert.equal(relativeDay("2026-09-18", "2026-09-18"), "Hoje");
  assert.equal(relativeDay("2026-09-19", "2026-09-18"), "Amanhã");
  assert.equal(relativeDay("2026-09-23", "2026-09-18"), "em 5 dias");
  assert.equal(relativeDay("2026-09-15", "2026-09-18"), "há 3 dias");
});

test("prazo exige título e data válida", () => {
  const ok = deadlineSchema.safeParse({ title: "Réplica", description: "", process_id: "", due_date: "2026-09-21", priority: "alta" });
  assert.equal(ok.success, true);
  assert.equal(ok.success && ok.data.process_id, null);
  assert.equal(deadlineSchema.safeParse({ title: "Réplica", description: "", process_id: "", due_date: "", priority: "alta" }).success, false);
  assert.equal(deadlineSchema.safeParse({ title: "Réplica", description: "", process_id: "x", due_date: "2026-09-21", priority: "alta" }).success, false);
});

test("tarefa aceita prazo vazio e rejeita status inválido", () => {
  const base = { title: "Revisar laudo", description: "", client_id: "", process_id: "", due_date: "", priority: "media", status: "pendente" };
  const ok = taskSchema.safeParse(base);
  assert.equal(ok.success && ok.data.due_date, null);
  assert.equal(taskSchema.safeParse({ ...base, status: "feita" }).success, false);
});

const appt = {
  kind: "audiencia",
  title: "Audiência de conciliação",
  date: "2026-09-24",
  start_time: "14:00",
  end_time: "15:30",
  location: "",
  client_id: "",
  process_id: "",
  status: "agendado",
  notes: "",
};

test("compromisso converte data e hora de Brasília para timestamp", () => {
  const r = appointmentSchema.safeParse(appt);
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.starts_at, "2026-09-24T14:00:00-03:00");
    assert.equal(r.data.ends_at, "2026-09-24T15:30:00-03:00");
    assert.equal(r.data.all_day, false);
  }
});

test("compromisso de dia inteiro ignora horários", () => {
  const r = appointmentSchema.safeParse({ ...appt, all_day: "on", start_time: "", end_time: "" });
  assert.equal(r.success && r.data.starts_at, "2026-09-24T00:00:00-03:00");
  assert.equal(r.success && r.data.ends_at, null);
});

test("compromisso rejeita fim antes do início e início ausente", () => {
  const r = appointmentSchema.safeParse({ ...appt, end_time: "13:00" });
  assert.equal(!r.success && r.error.issues[0].path[0], "end_time");
  const r2 = appointmentSchema.safeParse({ ...appt, start_time: "" });
  assert.equal(!r2.success && r2.error.issues[0].path[0], "start_time");
});
