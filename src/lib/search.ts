/**
 * Remove caracteres com significado na sintaxe de filtros do PostgREST (vírgula, parênteses,
 * aspas, curingas), evitando que o termo digitado altere a consulta.
 */
export function sanitizeSearch(q: string) {
  return q.replace(/[,()*%\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
