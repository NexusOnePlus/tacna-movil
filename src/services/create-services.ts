import { createSimulatedBusSource } from './simulated/bus-position-source';
import { R1_CENTRO } from './static/r1-centro';
import { createStaticRouteRepository } from './static/route-repository';
import type { Services } from './types';

export function createServices(): Services {
  const routes = createStaticRouteRepository([R1_CENTRO]);

  return {
    routes,
    busPositions: createSimulatedBusSource(routes),
  };
}
