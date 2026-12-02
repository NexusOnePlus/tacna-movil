import type { FleetBus } from '@/domain/fleet';
import type { BusRoute } from '@/domain/transit';

import type { FleetRepository } from '../types';

/**
 * Flota de demostración: un bus por ruta del catálogo local.
 * Se usa sin credenciales, con `EXPO_PUBLIC_DATA_SOURCE=simulated` o cuando
 * `public_buses` no está disponible.
 */
export function buildDemoFleet(routes: readonly BusRoute[]): readonly FleetBus[] {
  return routes.map((route, index) => ({
    id: `demo-${route.id}`,
    plate: `SIM-${String(index + 1).padStart(3, '0')}`,
    routeId: route.externalId ?? route.id,
    capacity: 40,
    status: 'active',
    busType: 'combi',
    direction: 'ida',
  }));
}

export function createStaticFleetRepository(routes: readonly BusRoute[]): FleetRepository {
  const fleet = buildDemoFleet(routes);

  return {
    async listFleet() {
      return fleet;
    },
  };
}
