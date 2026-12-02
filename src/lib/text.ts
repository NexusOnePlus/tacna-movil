/** Normaliza para comparar: sin acentos, minúsculas y sin espacios sobrantes. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
