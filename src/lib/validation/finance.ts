import { z } from "zod";

export const TRANSACTION_KINDS = ["honorario", "parcela", "recebimento", "despesa"] as const;
export const TRANSACTION_STATUSES = ["pendente", "pago", "cancelado"] as const;
export const CONTRACT_STATUSES = ["rascunho", "ativo", "encerrado", "cancelado"] as const;

export const PAYMENT_METHODS = ["Pix", "Boleto", "Transferência", "Cartão de crédito", "Dinheiro", "Cheque", "Outro"] as const;

export const MAX_AMOUNT = 99_999_999.99;
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Converte valor digitado em reais para número: aceita "1.234,56", "1234,56",
 * "1234.56" e "R$ 1.234,56". Retorna NaN se não for um valor válido.
 */
export function parseMoney(input: string): number {
  let s = input.replace(/R\$|\s/g, "");
  if (!s) return NaN;
  if (s.includes(",")) {
    // Formato brasileiro: milhares só em grupos de 3 ("1.234.567,89") ou sem separador ("1234567,89").
    if (!/^(\d{1,3}(\.\d{3})+|\d+),\d{1,2}$/.test(s)) return NaN;
    s = s.replace(/\./g, "").replace(",", ".");
  }
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

/** Formata número para edição num campo ("1234.5" -> "1.234,50"). */
export function moneyInputValue(value: number | string | null | undefined) {
  if (value == null || value === "") return "";
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value));
}

const money = (label: string) =>
  z
    .string()
    .trim()
    .refine((v) => v !== "", `Informe ${label}.`)
    .transform(parseMoney)
    .refine((n) => !Number.isNaN(n), "Valor inválido. Use o formato 1.234,56.")
    .refine((n) => n > 0, "O valor deve ser maior que zero.")
    .refine((n) => n <= MAX_AMOUNT, "Valor muito alto.");

const optionalMoney = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : parseMoney(v)))
  .refine((n) => n === null || !Number.isNaN(n), "Valor inválido. Use o formato 1.234,56.")
  .refine((n) => n === null || (n >= 0 && n <= MAX_AMOUNT), "Valor fora do limite.");

const optionalId = (message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || UUID.test(v), message)
    .transform((v) => (v === "" ? null : v));

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v >= "2000-01-01" && v <= "2100-12-31";
const date = (msg: string) => z.string().trim().refine(isDate, msg);
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || isDate(v), "Data inválida.")
  .transform((v) => (v === "" ? null : v));

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres.`)
    .transform((v) => (v === "" ? null : v));

export const transactionSchema = z
  .object({
    kind: z.enum(TRANSACTION_KINDS, { error: "Tipo inválido." }),
    description: z.string().trim().min(2, "Descreva o lançamento.").max(200, "Descrição muito longa."),
    amount: money("o valor"),
    due_date: date("Informe o vencimento."),
    status: z.enum(TRANSACTION_STATUSES, { error: "Situação inválida." }),
    paid_on: optionalDate,
    client_id: optionalId("Cliente inválido."),
    process_id: optionalId("Processo inválido."),
    contract_id: optionalId("Contrato inválido."),
    notes: optionalText(2000),
    /** Quantidade de parcelas mensais a gerar (só no cadastro). */
    installments: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? Number(v) : 1))
      .refine((n) => Number.isInteger(n) && n >= 1 && n <= 60, "Informe de 1 a 60 parcelas."),
  })
  .superRefine((d, ctx) => {
    if (d.status === "pago" && !d.paid_on) ctx.addIssue({ code: "custom", path: ["paid_on"], message: "Informe a data do pagamento." });
  })
  .transform((d) => ({ ...d, paid_on: d.status === "pago" ? d.paid_on : null }));

export type TransactionInput = z.output<typeof transactionSchema>;

export const contractSchema = z
  .object({
    client_id: z.string().refine((v) => UUID.test(v), "Escolha o cliente."),
    process_id: optionalId("Processo inválido."),
    type: z.string().trim().min(2, "Informe o tipo de contrato.").max(120, "Texto muito longo."),
    start_date: date("Informe a data inicial."),
    end_date: optionalDate,
    amount: optionalMoney,
    payment_method: optionalText(120),
    status: z.enum(CONTRACT_STATUSES, { error: "Status inválido." }),
    notes: optionalText(5000),
  })
  .superRefine((d, ctx) => {
    if (d.end_date && d.end_date < d.start_date) {
      ctx.addIssue({ code: "custom", path: ["end_date"], message: "A data final deve ser depois da inicial." });
    }
  });

export type ContractInput = z.output<typeof contractSchema>;
