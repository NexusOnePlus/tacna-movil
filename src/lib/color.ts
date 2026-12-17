/** Utilidades de color para pintar cada ruta con su tono sin perder legibilidad. */

/** Texto blanco o casi negro según el contraste del fondo. */
export function readableInk(color: string): string {
  const value = color.replace('#', '');
  const channels = [0, 2, 4].map((start) => {
    const channel = Number.parseInt(value.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.5 ? '#010101' : '#FFFFFF';
}

/** Fondo muy claro del mismo tono (hex de 8 dígitos con alfa). */
export function tint(color: string): string {
  return `${color}1F`;
}

/** Mezcla un color hex con blanco (0 = igual, 1 = blanco). Útil sobre fondos oscuros. */
export function lighten(color: string, amount: number): string {
  const value = color.replace('#', '');
  const channels = [0, 2, 4].map((start) => {
    const channel = Number.parseInt(value.slice(start, start + 2), 16);
    return Math.round(channel + (255 - channel) * amount)
      .toString(16)
      .padStart(2, '0');
  });
  return `#${channels.join('')}`;
}
