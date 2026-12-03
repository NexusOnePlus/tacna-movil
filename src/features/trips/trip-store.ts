import { useSyncExternalStore } from 'react';

import type { Place } from '@/domain/place';
import type { Trip } from '@/domain/trip-planner';

export type ActiveTrip = {
  readonly origin: Place;
  readonly destination: Place;
  readonly trips: readonly Trip[];
  readonly selected: number;
};

let state: ActiveTrip | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function openTrip(origin: Place, destination: Place, trips: readonly Trip[]): void {
  if (trips.length === 0) return;
  state = { origin, destination, trips, selected: 0 };
  emit();
}

export function closeTrip(): void {
  state = null;
  emit();
}

export function selectTrip(index: number): void {
  if (!state) return;
  state = { ...state, selected: index };
  emit();
}

export function useActiveTrip(): ActiveTrip | null {
  return useSyncExternalStore(
    (callback) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    () => state,
    () => state
  );
}
