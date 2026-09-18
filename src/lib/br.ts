// Utilitários para dados brasileiros: CPF, CNPJ, telefone e CEP.

export const onlyDigits = (value: string) => value.replace(/\D/g, "");

function allSameDigits(d: string) {
  return /^(\d)\1+$/.test(d);
}

export function isValidCpf(value: string) {
  const d = onlyDigits(value);
  if (d.length !== 11 || allSameDigits(d)) return false;
  for (const len of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const check = ((sum * 10) % 11) % 10;
    if (check !== Number(d[len])) return false;
  }
  return true;
}

export function isValidCnpj(value: string) {
  const d = onlyDigits(value);
  if (d.length !== 14 || allSameDigits(d)) return false;
  const weights = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (const len of [12, 13]) {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * weights[weights.length - len + i];
    const rest = sum % 11;
    const check = rest < 2 ? 0 : 11 - rest;
    if (check !== Number(d[len])) return false;
  }
  return true;
}

export function formatCpf(value: string) {
  const d = onlyDigits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export function formatCnpj(value: string) {
  const d = onlyDigits(value).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}

export function formatDocument(value: string | null | undefined, type?: "pf" | "pj") {
  if (!value) return "";
  const kind = type ?? (onlyDigits(value).length > 11 ? "pj" : "pf");
  return kind === "pj" ? formatCnpj(value) : formatCpf(value);
}

/** (11) 98765-4321 ou (11) 3456-7812 */
export function formatPhone(value: string) {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function formatCep(value: string) {
  const d = onlyDigits(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** Link wa.me para o número (adiciona o DDI 55 quando ausente). */
export function whatsappLink(value: string) {
  const d = onlyDigits(value);
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`;
}

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

// Número único de processo (Resolução CNJ 65/2008): NNNNNNN-DD.AAAA.J.TR.OOOO

export function formatCnj(value: string) {
  const d = onlyDigits(value).slice(0, 20);
  const parts = [d.slice(0, 7), d.slice(7, 9), d.slice(9, 13), d.slice(13, 14), d.slice(14, 16), d.slice(16, 20)];
  const seps = ["", "-", ".", ".", ".", "."];
  return parts.reduce((acc, part, i) => (part ? acc + seps[i] + part : acc), "");
}

/** Valida os dígitos verificadores (módulo 97, ISO 7064). */
export function isValidCnj(value: string) {
  const d = onlyDigits(value);
  if (d.length !== 20) return false;
  const n = d.slice(0, 7);
  const dv = d.slice(7, 9);
  const rest = d.slice(9); // AAAA J TR OOOO
  return BigInt(`${n}${rest}${dv}`) % BigInt(97) === BigInt(1);
}
