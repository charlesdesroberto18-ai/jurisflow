// Agregações dos relatórios (funções puras, testadas em __tests__/reports.test.ts).
import { addMonths, startOfMonth } from "./dates.ts";

export type Bucket = { key: string; label: string; count: number };

/**
 * Conta itens por uma chave. `order` fixa a ordem e os rótulos das categorias
 * conhecidas (inclusive as com zero); chaves fora dela vão ao fim, por contagem.
 */
export function countBy<T>(
  items: T[],
  keyOf: (item: T) => string | null | undefined,
  order: { key: string; label: string }[] = [],
  emptyLabel = "Não informado",
): Bucket[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    const k = keyOf(item) || "";
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const known = order.map((o) => ({ key: o.key, label: o.label, count: counts.get(o.key) ?? 0 }));
  const knownKeys = new Set(order.map((o) => o.key));
  const rest = [...counts.entries()]
    .filter(([k]) => !knownKeys.has(k))
    .map(([k, count]) => ({ key: k, label: k || emptyLabel, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "pt-BR"));
  return [...known, ...rest];
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export type MonthTotal = { month: string; label: string; total: number };

/** Soma de valores por mês (AAAA-MM) nos últimos `months` meses até o mês de `today`, inclusive os meses zerados. */
export function monthlyTotals(rows: { date: string; amount: number }[], today: string, months = 12): MonthTotal[] {
  const first = addMonths(startOfMonth(today), -(months - 1));
  const buckets: MonthTotal[] = Array.from({ length: months }, (_, i) => {
    const m = addMonths(first, i).slice(0, 7);
    const year = m.slice(2, 4);
    return { month: m, label: `${MONTHS[Number(m.slice(5, 7)) - 1]}/${year}`, total: 0 };
  });
  const index = new Map(buckets.map((b, i) => [b.month, i]));
  for (const r of rows) {
    const i = index.get(r.date.slice(0, 7));
    if (i !== undefined) buckets[i].total = Math.round((buckets[i].total + r.amount) * 100) / 100;
  }
  return buckets;
}

/** Soma por chave com rótulo, ordenado do maior para o menor (ex.: pendências por cliente). */
export function sumBy<T>(items: T[], keyOf: (item: T) => { key: string; label: string } | null, valueOf: (item: T) => number, limit = 8) {
  const map = new Map<string, { key: string; label: string; total: number }>();
  for (const item of items) {
    const k = keyOf(item) ?? { key: "", label: "Sem cliente" };
    const cur = map.get(k.key) ?? { ...k, total: 0 };
    cur.total = Math.round((cur.total + valueOf(item)) * 100) / 100;
    map.set(k.key, cur);
  }
  return [...map.values()].sort((a, b) => b.total - a.total).slice(0, limit);
}
