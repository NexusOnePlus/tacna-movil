import { distanceBetween, type LngLat } from '@/lib/geo';
import type { Meters } from '@/lib/units';

import type { BusRoute, RouteStop } from './transit';

/** Caminata máxima aceptada hasta el paradero. */
export const MAX_WALK_METERS: Meters = 700;
/** Caminata máxima entre paraderos de dos rutas. */
export const MAX_TRANSFER_METERS: Meters = 350;

const CANDIDATES = 3;

type StopWalk = { stop: RouteStop; walk: Meters };

export type TripLeg = {
  readonly route: BusRoute;
  readonly board: RouteStop;
  readonly alight: RouteStop;
  /** Caminata a pie de este tramo. */
  readonly walk: Meters;
  /** Recorrido a bordo, siempre hacia adelante. */
  readonly rideMeters: Meters;
};

export type DirectTrip = { readonly kind: 'direct'; readonly leg: TripLeg };

export type TransferTrip = {
  readonly kind: 'transfer';
  readonly first: TripLeg;
  readonly second: TripLeg;
  readonly transferMeters: Meters;
};

export type Trip = DirectTrip | TransferTrip;

/**
 * Busca cómo llegar de `origin` a `destination` usando las rutas cargadas.
 *
 * Cada ruta es un circuito de un solo sentido con inicio y fin: solo se puede
 * subir antes de bajar. Si el destino quedó antes que la subida, la ruta no
 * sirve; no se da la vuelta completa.
 *
 * - Viaje directo: una ruta con la bajada después de la subida.
 * - Un transbordo: ruta A hasta una parada de enlace y ruta B desde ahí,
 *   también con la bajada después de la subida.
 */
export function planTrips(
  routes: readonly BusRoute[],
  origin: LngLat,
  destination: LngLat,
  limit = 4
): Trip[] {
  if (distanceBetween(origin, destination) < 250) {
    return [];
  }

  const origins = new Map<string, StopWalk[]>();
  const destinations = new Map<string, StopWalk[]>();

  for (const route of routes) {
    const from = stopsWithin(route.stops, origin);
    const to = stopsWithin(route.stops, destination);
    if (from.length > 0) origins.set(route.id, from);
    if (to.length > 0) destinations.set(route.id, to);
  }

  const direct: DirectTrip[] = [];
  for (const route of routes) {
    const from = origins.get(route.id);
    const to = destinations.get(route.id);
    if (!from || !to) continue;

    const leg = bestDirectLeg(route, from, to);
    if (leg) direct.push({ kind: 'direct', leg });
  }

  direct.sort((a, b) => directCost(a.leg) - directCost(b.leg));
  if (direct.length > 0) return direct.slice(0, limit);

  return planTransfers(routes, origins, destinations).slice(0, limit);
}

function bestDirectLeg(
  route: BusRoute,
  origins: readonly StopWalk[],
  destinations: readonly StopWalk[]
): TripLeg | null {
  let best: TripLeg | null = null;

  for (const from of origins) {
    for (const to of destinations) {
      const rideMeters = forwardRide(from.stop, to.stop);
      if (rideMeters === null) continue;

      const walk = from.walk + to.walk;
      const candidate: TripLeg = { route, board: from.stop, alight: to.stop, walk, rideMeters };
      if (!best || directCost(candidate) < directCost(best)) {
        best = candidate;
      }
    }
  }

  return best;
}

function planTransfers(
  routes: readonly BusRoute[],
  origins: Map<string, StopWalk[]>,
  destinations: Map<string, StopWalk[]>
): TransferTrip[] {
  const destinationRoutes = routes.filter((route) => destinations.has(route.id));
  const grids = new Map<string, Grid>();
  const best = new Map<string, TransferTrip>();

  for (const firstRoute of routes) {
    const froms = origins.get(firstRoute.id);
    if (!froms) continue;

    for (const secondRoute of destinationRoutes) {
      if (secondRoute.id === firstRoute.id) continue;
      const tos = destinations.get(secondRoute.id);
      if (!tos) continue;

      let grid = grids.get(secondRoute.id);
      if (!grid) {
        grid = buildGrid(secondRoute.stops);
        grids.set(secondRoute.id, grid);
      }

      const candidate = bestTransfer(firstRoute, secondRoute, froms, tos, grid);
      if (candidate) best.set(`${firstRoute.id}->${secondRoute.id}`, candidate);
    }
  }

  return [...best.values()].sort((a, b) => transferCost(a) - transferCost(b));
}

function bestTransfer(
  firstRoute: BusRoute,
  secondRoute: BusRoute,
  origins: readonly StopWalk[],
  destinations: readonly StopWalk[],
  grid: Grid
): TransferTrip | null {
  let best: TransferTrip | null = null;

  for (const from of origins) {
    for (const to of destinations) {
      for (const alightFirst of firstRoute.stops) {
        const rideFirst = forwardRide(from.stop, alightFirst);
        if (rideFirst === null) continue;

        for (const nearby of stopsNear(grid, alightFirst.location)) {
          const rideSecond = forwardRide(nearby.stop, to.stop);
          if (rideSecond === null) continue;

          const trip: TransferTrip = {
            kind: 'transfer',
            first: {
              route: firstRoute,
              board: from.stop,
              alight: alightFirst,
              walk: from.walk,
              rideMeters: rideFirst,
            },
            second: {
              route: secondRoute,
              board: nearby.stop,
              alight: to.stop,
              walk: to.walk,
              rideMeters: rideSecond,
            },
            transferMeters: distanceBetween(alightFirst.location, nearby.stop.location),
          };

          if (!best || transferCost(trip) < transferCost(best)) best = trip;
        }
      }
    }
  }

  return best;
}

function directCost(leg: TripLeg): Meters {
  return leg.walk + leg.rideMeters * 0.2;
}

function transferCost(trip: TransferTrip): Meters {
  return (
    trip.first.walk +
    trip.transferMeters +
    trip.second.walk +
    (trip.first.rideMeters + trip.second.rideMeters) * 0.2
  );
}

/** Solo cuenta si la bajada está después de la subida. */
function forwardRide(board: RouteStop, alight: RouteStop): Meters | null {
  return alight.shapeDistance > board.shapeDistance
    ? alight.shapeDistance - board.shapeDistance
    : null;
}

function stopsWithin(
  stops: readonly RouteStop[],
  point: LngLat,
  limit = CANDIDATES
): StopWalk[] {
  return stops
    .map((stop) => ({ stop, walk: distanceBetween(point, stop.location) }))
    .filter((item) => item.walk <= MAX_WALK_METERS)
    .sort((a, b) => a.walk - b.walk)
    .slice(0, limit);
}

type Grid = Map<string, RouteStop[]>;

const CELL_DEGREES = 0.001; // ~110 m en latitud.

function buildGrid(stops: readonly RouteStop[]): Grid {
  const grid: Grid = new Map();

  for (const stop of stops) {
    const key = cellKey(stop.location);
    const bucket = grid.get(key);
    if (bucket) bucket.push(stop);
    else grid.set(key, [stop]);
  }

  return grid;
}

function stopsNear(grid: Grid, point: LngLat): readonly { stop: RouteStop }[] {
  const found: { stop: RouteStop }[] = [];
  const [lng, lat] = point;
  const cells = Math.ceil(MAX_TRANSFER_METERS / 100 / 1.1) + 1;

  for (let dx = -cells; dx <= cells; dx++) {
    for (let dy = -cells; dy <= cells; dy++) {
      const bucket = grid.get(
        `${Math.round(lng / CELL_DEGREES) + dx},${Math.round(lat / CELL_DEGREES) + dy}`
      );
      if (!bucket) continue;

      for (const stop of bucket) {
        if (distanceBetween(point, stop.location) <= MAX_TRANSFER_METERS) {
          found.push({ stop });
        }
      }
    }
  }

  return found;
}

function cellKey([lng, lat]: LngLat): string {
  return `${Math.round(lng / CELL_DEGREES)},${Math.round(lat / CELL_DEGREES)}`;
}
