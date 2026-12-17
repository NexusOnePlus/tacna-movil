/** Normaliza para comparar: sin acentos, minúsculas y sin espacios sobrantes. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Deja un texto apto para etiquetas del mapa local: el paquete solo trae los
 * glifos Latin-1 (0-255 y 256-511) de Noto Sans Regular. NFKC convierte las
 * letras decorativas (matemáticas, anchas) a normales; las comillas, guiones y
 * viñetas tipográficas se cambian por su equivalente Latin-1 y se quita lo que
 * no tiene glifo (ceros de ancho, emoji, símbolos).
 */
export function mapLabel(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u02BC]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u30FB]/g, '·')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[^\u0020-\u007E\u00A0-\u00FF]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
