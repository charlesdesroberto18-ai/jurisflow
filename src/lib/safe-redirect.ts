/** Aceita só caminhos internos ("/algo"), evitando redirecionamento aberto para outro site. */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || value.length > 500) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  // Caracteres de controle (ex.: tab, quebra de linha) podem ser usados para burlar a checagem.
  if (/[\x00-\x1f\x7f]/.test(value)) return fallback;
  return value;
}
