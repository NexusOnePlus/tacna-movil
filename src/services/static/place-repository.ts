import type { PlaceRepository } from '../types';
import { TACNA_PLACES } from './places';

/**
 * Lugares curados de Tacna. No dependen de Supabase: el buscador origen → destino
 * tiene que funcionar incluso con el panel caído o sin credenciales.
 */
export function createStaticPlaceRepository(): PlaceRepository {
  return {
    async listPlaces() {
      return TACNA_PLACES;
    },
  };
}
