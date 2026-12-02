import { useEffect, useMemo, useState } from 'react';

import { buildRouteGeometry, type RouteGeometry } from '@/domain/route-geometry';
import type { BusRoute } from '@/domain/transit';
import { useServices } from '@/services/services-provider';

type LoadedRoute = { routeId: string; route: BusRoute | null; error: Error | null };

type UseRouteResult = {
  route: BusRoute | null;
  geometry: RouteGeometry | null;
  loading: boolean;
  error: Error | null;
};

export function useRoute(routeId: string | null): UseRouteResult {
  const { routes } = useServices();
  const [loaded, setLoaded] = useState<LoadedRoute | null>(null);

  useEffect(() => {
    if (!routeId) {
      return;
    }

    let cancelled = false;

    routes
      .getRoute(routeId)
      .then((route) => !cancelled && setLoaded({ routeId, route, error: null }))
      .catch(
        (error: unknown) =>
          !cancelled &&
          setLoaded({
            routeId,
            route: null,
            error: error instanceof Error ? error : new Error(String(error)),
          })
      );

    return () => {
      cancelled = true;
    };
  }, [routes, routeId]);

  const current = routeId && loaded?.routeId === routeId ? loaded : null;
  const loadedRoute = current?.route ?? null;

  const built = useMemo(() => {
    if (!loadedRoute) {
      return { geometry: null, error: null };
    }
    try {
      return { geometry: buildRouteGeometry(loadedRoute.shape), error: null };
    } catch (error) {
      return { geometry: null, error: error instanceof Error ? error : new Error(String(error)) };
    }
  }, [loadedRoute]);

  return {
    route: built.geometry ? loadedRoute : null,
    geometry: built.geometry,
    loading: current === null,
    error: current?.error ?? built.error,
  };
}
