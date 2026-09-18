// Períodos dos filtros financeiros (datas AAAA-MM-DD, fuso de Brasília).
import { addDays, addMonths, startOfMonth, todayISO } from "./dates.ts";

export const PERIODS = [
  { key: "mes", label: "Este mês" },
  { key: "mes-anterior", label: "Mês passado" },
  { key: "proximo-mes", label: "Próximo mês" },
  { key: "90-dias", label: "Últimos 90 dias" },
  { key: "ano", label: "Este ano" },
  { key: "tudo", label: "Todo o período" },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["key"];

/** Intervalo [de, até] inclusivo do período, ou null para "tudo". */
export function periodRange(key: PeriodKey, today = todayISO()): [string, string] | null {
  const month = startOfMonth(today);
  switch (key) {
    case "mes":
      return [month, addDays(addMonths(month, 1), -1)];
    case "mes-anterior":
      return [addMonths(month, -1), addDays(month, -1)];
    case "proximo-mes":
      return [addMonths(month, 1), addDays(addMonths(month, 2), -1)];
    case "90-dias":
      return [addDays(today, -89), today];
    case "ano":
      return [`${today.slice(0, 4)}-01-01`, `${today.slice(0, 4)}-12-31`];
    default:
      return null;
  }
}

