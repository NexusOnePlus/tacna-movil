import { useEffect, useMemo, useState } from 'react';

import { trackBus, type TrackedBus } from '@/domain/bus-tracker';
import type { RouteGeometry } from '@/domain/route-geometry';
import type { BusRoute } from '@/domain/transit';
import { useServices } from '@/services/services-provider';

const STALE_AFTER_MS = 30_000;
const SWEEP_EVERY_MS = 5_000;

type BusesByRoute = { routeId: string; byId: Record<string, TrackedBus> };

export function useLiveBuses(route: BusRoute | null, geometry: RouteGeometry | null): TrackedBus[] {
  const { busPositions } = useServices();
  const [state, setState] = useState<BusesByRoute | null>(null);

  useEffect(() => {
    if (!route || !geometry) {
      return;
    }

    const unsubscribe = busPositions.subscribe(route.id, (position) => {
      setState((previous) => {
        const byId = previous?.routeId === route.id ? previous.byId : {};
        const tracked = trackBus(route, geometry, position, byId[position.busId]?.routeDistance);
        return { routeId: route.id, byId: { ...byId, [position.busId]: tracked } };
      });
    });

    const sweep = setInterval(() => {
      setState((previous) => (previous ? dropStale(previous, Date.now() - STALE_AFTER_MS) : previous));
    }, SWEEP_EVERY_MS);

    return () => {
      unsubscribe();
      clearInterval(sweep);
    };
  }, [busPositions, route, geometry]);

  return useMemo(
    () => (state && route && state.routeId === route.id ? Object.values(state.byId) : []),
    [state, route]
  );
}

function dropStale(state: BusesByRoute, olderThan: number): BusesByRoute {
  const entries = Object.entries(state.byId);
  const fresh = entries.filter(([, bus]) => bus.receivedAt >= olderThan);


  return fresh.length === entries.length ? state : { ...state, byId: Object.fromEntries(fresh) };
}
