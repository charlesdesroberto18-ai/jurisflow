const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

export function formatCurrency(value: number | null | undefined) {
  return value == null ? "—" : brl.format(value);
}

/** Datas "YYYY-MM-DD" vindas do banco são tratadas em UTC para não mudar de dia no fuso local. */
export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value.length === 10 ? `${value}T00:00:00Z` : value) : value;
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}
