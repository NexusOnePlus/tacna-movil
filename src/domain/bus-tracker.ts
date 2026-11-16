import type { LngLat } from '@/lib/geo';
import type { KilometersPerHour, Meters, Milliseconds, Minutes } from '@/lib/units';

import {
  nextStopAhead,
  pointAtDistance,
  projectOnRoute,
  type NextStop,
  type RouteGeometry,
} from './route-geometry';
import type { BusRoute, VehiclePosition } from './transit';

const STOPPED_SPEED: KilometersPerHour = 2;
// Más allá de esta distancia al trazo el bus se dibuja donde reporta el GPS: puede ir desviado.
const SNAP_THRESHOLD: Meters = 40;
const ASSUMED_SPEED: KilometersPerHour = 20;

export type TrackedBus = VehiclePosition & {
  readonly stopped: boolean;
  /** Distancia sobre el trazo; pista para la siguiente proyección. */
  readonly routeDistance: Meters;
  /** `null` si la ruta no tiene paradas. */
  readonly nextStop: NextStop | null;
  /** Hora local de llegada; evita depender del reloj del dispositivo del conductor. */
  readonly receivedAt: Milliseconds;
};

/** Ajusta la posición a la calle y calcula la próxima parada. `previousDistance` es el `routeDistance` anterior del mismo bus. */
export function trackBus(
  route: BusRoute,
  geometry: RouteGeometry,
  position: VehiclePosition,
  previousDistance?: Meters,
  receivedAt: Milliseconds = Date.now()
): TrackedBus {
  const projection = projectOnRoute(geometry, position.location, previousDistance);

  let location: LngLat = position.location;
  let bearing = position.bearing;
  if (projection.offset <= SNAP_THRESHOLD) {
    ({ location, bearing } = pointAtDistance(geometry, projection.distance));
  }

  return {
    ...position,
    location,
    bearing,
    stopped: position.speedKmh < STOPPED_SPEED,
    routeDistance: projection.distance,
    nextStop: nextStopAhead(route, geometry, projection.distance),
    receivedAt,
  };
}

export function estimateEtaMinutes(distance: Meters): Minutes {
  const metersPerMinute = (ASSUMED_SPEED * 1000) / 60;
  return Math.max(1, Math.round(distance / metersPerMinute));
}
