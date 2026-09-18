// Datas de calendário (AAAA-MM-DD) no fuso de Brasília.
// A aritmética usa meia-noite UTC como âncora, então não depende do fuso do servidor.

const TZ = "America/Sao_Paulo";

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function isISODate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

const toUTC = (iso: string) => new Date(`${iso}T00:00:00Z`);
const fromUTC = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const d = toUTC(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUTC(d);
}

export function addMonths(iso: string, months: number) {
  const d = toUTC(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fromUTC(d);
}

/** Diferença em dias inteiros (b - a). */
export function diffDays(a: string, b: string) {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

/** Domingo da semana da data (calendários brasileiros começam no domingo). */
export function startOfWeek(iso: string) {
  return addDays(iso, -toUTC(iso).getUTCDay());
}

export function startOfMonth(iso: string) {
  return `${iso.slice(0, 7)}-01`;
}

/** 42 dias (6 semanas) cobrindo o mês inteiro, começando no domingo. */
export function monthGrid(iso: string) {
  const first = startOfWeek(startOfMonth(iso));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export function weekDays(iso: string) {
  const first = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** Data (AAAA-MM-DD) de um timestamp, no fuso de Brasília. */
export function isoDateInBrazil(timestamp: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(timestamp));
}

/** Hora (HH:mm) de um timestamp, no fuso de Brasília. */
export function timeInBrazil(timestamp: string) {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(timestamp));
}

/** Início do dia em Brasília como timestamp ISO (Brasil sem horário de verão: -03:00). */
export function brazilDayStart(iso: string) {
  return `${iso}T00:00:00-03:00`;
}

const monthYear = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const longDay = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const shortDay = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });
const weekdayShort = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" });

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const labelMonth = (iso: string) => capitalize(monthYear.format(toUTC(iso)));
export const labelLongDay = (iso: string) => capitalize(longDay.format(toUTC(iso)));
export const labelShortDay = (iso: string) => shortDay.format(toUTC(iso)).replace(".", "");
export const labelWeekday = (iso: string) => capitalize(weekdayShort.format(toUTC(iso)).replace(".", ""));
export const dayOfMonth = (iso: string) => toUTC(iso).getUTCDate();

/** "Hoje", "Amanhã", "Ontem", "em 5 dias", "há 3 dias". */
export function relativeDay(iso: string, today = todayISO()) {
  const d = diffDays(today, iso);
  if (d === 0) return "Hoje";
  if (d === 1) return "Amanhã";
  if (d === -1) return "Ontem";
  return d > 0 ? `em ${d} dias` : `há ${-d} dias`;
}
