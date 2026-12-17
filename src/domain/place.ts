import type { LngLat } from '@/lib/geo';
import { normalizeText } from '@/lib/text';

/** Categorías de lugares (POI), independientes de las rutas y sus paraderos. */
export type PlaceCategory =
  'terminal' | 'plaza' | 'mercado' | 'salud' | 'educacion' | 'banco' | 'ocio' | 'servicio';

export const PLACE_CATEGORY_LABEL: Record<PlaceCategory, string> = {
  terminal: 'Terminal',
  plaza: 'Plaza',
  mercado: 'Mercado',
  salud: 'Salud',
  educacion: 'Educación',
  banco: 'Banco',
  ocio: 'Ocio',
  servicio: 'Servicio',
};

/** Un lugar de la ciudad: destino u origen de un viaje, nunca una parada de ruta. */
export type Place = {
  readonly id: string;
  readonly name: string;
  readonly category: PlaceCategory;
  readonly location: LngLat;
  readonly address: string;
  readonly minZoom?: number;
};

export function matchesPlace(place: Place, query: string): boolean {
  const needle = normalizeText(query);
  if (!needle) return true;
  return normalizeText(
    `${place.name} ${place.address} ${PLACE_CATEGORY_LABEL[place.category]}`
  ).includes(needle);
}
