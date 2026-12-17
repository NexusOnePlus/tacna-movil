import { useSyncExternalStore } from 'react';

import type { Place } from '@/domain/place';
import { distanceBetween, type LngLat } from '@/lib/geo';

export type PickField = 'origin' | 'destination';

type MapPickState = {
  /** El mapa espera un toque para fijar este campo. */
  readonly picking: PickField | null;
  /** Punto confirmado en el mapa, pendiente de aplicar en el buscador. */
  readonly picked: { readonly field: PickField; readonly place: Place } | null;
};

const NEARBY_RADIUS_METERS = 150;

let state: MapPickState = { picking: null, picked: null };
const listeners = new Set<() => void>();

function set(next: MapPickState): void {
  state = next;
  for (const listener of listeners) listener();
}

export function startMapPick(field: PickField): void {
  set({ picking: field, picked: null });
}

export function cancelMapPick(): void {
  if (state.picking) set({ ...state, picking: null });
}

/** Crea el lugar para un punto del mapa; referencia el lugar conocido más cercano. */
export function pickPointOnMap(
  field: PickField,
  [lng, lat]: LngLat,
  nearby: readonly Place[] = []
): Place {
  let closest: Place | null = null;
  let closestMeters = NEARBY_RADIUS_METERS;
  for (const candidate of nearby) {
    const meters = distanceBetween([lng, lat], candidate.location);
    if (meters < closestMeters) {
      closest = candidate;
      closestMeters = meters;
    }
  }
  const place: Place = {
    id: `map:${lng.toFixed(5)},${lat.toFixed(5)}`,
    name: closest ? `Cerca de ${closest.name}` : 'Punto en el mapa',
    category: closest?.category ?? 'servicio',
    address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    location: [lng, lat],
  };
  set({ picking: null, picked: { field, place } });
  return place;
}

export function clearMapPick(): void {
  if (state.picked) set({ ...state, picked: null });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMapPick(): MapPickState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );
}
