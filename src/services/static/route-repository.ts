import type { BusRoute } from '@/domain/transit';

import type { RouteRepository } from '../types';

export function createStaticRouteRepository(routes: readonly BusRoute[]): RouteRepository {
  const byId = new Map(routes.map((route) => [route.id, route]));

  return {
    async getRoute(routeId) {
      return byId.get(routeId) ?? null;
    },
    async listRoutes() {
      return routes;
    },
  };
}
