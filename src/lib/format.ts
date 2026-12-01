/** Formata números no padrão brasileiro: 8.6 → "8,6" · 26.4 → "26" · 1980 → "1.980" */
export function num(n: number): string {
  if (Math.abs(n) >= 10) return Math.round(n).toLocaleString('pt-BR');
  const r = Math.round(n * 10) / 10;
  return String(r).replace('.', ',');
}
