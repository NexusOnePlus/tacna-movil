import { distanceBetween, type LngLat } from '@/lib/geo';
import type { Meters } from '@/lib/units';

import { buildRouteGeometry } from './route-geometry';
import type { BusRoute, RouteStop } from './transit';

/** Caminata máxima aceptada hasta el paradero. */
export const MAX_WALK_METERS: Meters = 700;
/** Caminata máxima entre paraderos de dos rutas. */
export const MAX_TRANSFER_METERS: Meters = 350;

type StopWithWalk = { stop: RouteStop; walk: Meters };

export type TripLeg = {
  readonly route: BusRoute;
  readonly board: RouteStop;
  readonly alight: RouteStop;
  /** Caminata a pie de este tramo. */
  readonly walk: Meters;
  /** Recorrido a bordo. */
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
 * - Primero intenta un viaje directo: una ruta con paraderos cerca de ambos puntos.
 * - Si no hay, prueba un transbordo: ruta A cerca del origen, ruta B cerca del
 *   destino y un paradero de cada una a menos de {@link MAX_TRANSFER_METERS}.
 *
 * Los circuitos son cerrados: si el paradero de bajada está antes que el de
 * subida en el trazado, el bus da la vuelta completa.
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

  const lengths = new Map<string, number>();
  const routeLength = (route: BusRoute): Meters => {
    const cached = lengths.get(route.id);
    if (cached !== undefined) return cached;

    let length = 0;
    try {
      length = buildRouteGeometry(route.shape).length;
    } catch {
      length = 0;
    }
    lengths.set(route.id, length);
    return length;
  };

  const origins = nearestByRoute(routes, origin);
  const destinations = nearestByRoute(routes, destination);

  if (origins.length === 0 || destinations.length === 0) {
    return [];
  }

  const direct: DirectTrip[] = [];
  for (const from of origins) {
    const to = destinations.find((candidate) => candidate.route.id === from.route.id);
    if (!to) continue;

    direct.push({
      kind: 'direct',
      leg: {
        route: from.route,
        board: from.stop,
        alight: to.stop,
        walk: from.walk + to.walk,
        rideMeters: rideMeters(from.route, from.stop, to.stop, routeLength),
      },
    });
  }

  direct.sort((a, b) => a.leg.walk - b.leg.walk || a.leg.rideMeters - b.leg.rideMeters);

  const transfers = direct.length > 0 ? [] : planTransfers(origins, destinations, routeLength);
  return [...direct, ...transfers].slice(0, limit);
}

function planTransfers(
  origins: readonly { route: BusRoute; stop: RouteStop; walk: Meters }[],
  destinations: readonly { route: BusRoute; stop: RouteStop; walk: Meters }[],
  routeLength: (route: BusRoute) => Meters
): TransferTrip[] {
  const destinationRoutes = new Map(destinations.map((item) => [item.route.id, item]));
  const grid = buildStopGrid(destinations.map((item) => item.route));
  const best = new Map<string, TransferTrip>();

  for (const from of origins) {
    if (from.route.stops.length === 0) continue;

    for (const boardStop of from.route.stops) {
      for (const nearby of stopsNear(grid, boardStop.location, MAX_TRANSFER_METERS)) {
        const target = destinationRoutes.get(nearby.route.id);
        if (!target || target.route.id === from.route.id) continue;

        const key = `${from.route.id}->${target.route.id}`;
        const candidate: TransferTrip = {
          kind: 'transfer',
          first: {
            route: from.route,
            board: from.stop,
            alight: boardStop,
            walk: from.walk,
            rideMeters: rideMeters(from.route, from.stop, boardStop, routeLength),
          },
          second: {
            route: target.route,
            board: nearby.stop,
            alight: target.stop,
            walk: target.walk,
            rideMeters: rideMeters(target.route, nearby.stop, target.stop, routeLength),
          },
          transferMeters: distanceBetween(boardStop.location, nearby.stop.location),
        };

        const current = best.get(key);
        if (!current || transferCost(candidate) < transferCost(current)) {
          best.set(key, candidate);
        }
      }
    }
  }

  return [...best.values()].sort((a, b) => transferCost(a) - transferCost(b));
}

function transferCost(trip: TransferTrip): Meters {
  return (
    trip.first.walk +
    trip.transferMeters +
    trip.second.walk +
    trip.first.rideMeters * 0.2 +
    trip.second.rideMeters * 0.2
  );
}

function nearestByRoute(
  routes: readonly BusRoute[],
  point: LngLat
): { route: BusRoute; stop: RouteStop; walk: Meters }[] {
  const result: { route: BusRoute; stop: RouteStop; walk: Meters }[] = [];

  for (const route of routes) {
    const nearest = nearestStop(route, point);
    if (nearest && nearest.walk <= MAX_WALK_METERS) {
      result.push({ route, stop: nearest.stop, walk: nearest.walk });
    }
  }

  return result;
}

function nearestStop(route: BusRoute, point: LngLat): StopWithWalk | null {
  let best: StopWithWalk | null = null;

  for (const stop of route.stops) {
    const walk = distanceBetween(point, stop.location);
    if (!best || walk < best.walk) {
      best = { stop, walk };
    }
  }

  return best;
}

function rideMeters(
  route: BusRoute,
  board: RouteStop,
  alight: RouteStop,
  routeLength: (route: BusRoute) => Meters
): Meters {
  if (alight.shapeDistance >= board.shapeDistance) {
    return alight.shapeDistance - board.shapeDistance;
  }
  // Circuito cerrado: el bus completa la vuelta.
  return Math.max(0, routeLength(route) - board.shapeDistance + alight.shapeDistance);
}

type Grid = Map<string, { route: BusRoute; stop: RouteStop }[]>;

const CELL_DEGREES = 0.001; // ~110 m en latitud.

function buildStopGrid(routes: readonly BusRoute[]): Grid {
  const grid: Grid = new Map();

  for (const route of routes) {
    for (const stop of route.stops) {
      const key = cellKey(stop.location);
      const bucket = grid.get(key);
      if (bucket) bucket.push({ route, stop });
      else grid.set(key, [{ route, stop }]);
    }
  }

  return grid;
}

function stopsNear(
  grid: Grid,
  point: LngLat,
  radius: Meters
): readonly { route: BusRoute; stop: RouteStop }[] {
  const found: { route: BusRoute; stop: RouteStop }[] = [];
  const [lng, lat] = point;
  const cells = Math.ceil(radius / 100 / 1.1) + 1;

  for (let dx = -cells; dx <= cells; dx++) {
    for (let dy = -cells; dy <= cells; dy++) {
      const bucket = grid.get(`${Math.round(lng / CELL_DEGREES) + dx},${Math.round(lat / CELL_DEGREES) + dy}`);
      if (!bucket) continue;

      for (const item of bucket) {
        if (distanceBetween(point, item.stop.location) <= radius) {
          found.push(item);
        }
      }
    }
  }

  return found;
}

function cellKey([lng, lat]: LngLat): string {
  return `${Math.round(lng / CELL_DEGREES)},${Math.round(lat / CELL_DEGREES)}`;
}
