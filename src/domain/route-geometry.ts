import {
  bearingBetween,
  distanceBetween,
  interpolate,
  nearestOnSegment,
  type LngLat,
} from '@/lib/geo';
import type { Degrees, Meters } from '@/lib/units';

import type { BusRoute, RouteStop } from './transit';

export type RouteGeometry = {
  readonly shape: readonly LngLat[];
  /** Distancia desde el inicio hasta cada punto. */
  readonly cumulative: readonly Meters[];
  /** `bearings[i]` es el rumbo del tramo entre los puntos `i` e `i + 1`. */
  readonly bearings: readonly Degrees[];
  /** Siempre mayor que 0. */
  readonly length: Meters;
};

/** Lanza si el trazo no tiene al menos 2 puntos distintos: no hay recorrido que medir. */
export function buildRouteGeometry(shape: readonly LngLat[]): RouteGeometry {
  if (shape.length < 2) {
    throw new Error(`El trazo necesita al menos 2 puntos y tiene ${shape.length}.`);
  }

  const cumulative: Meters[] = [0];
  const bearings: Degrees[] = [];
  for (let i = 1; i < shape.length; i++) {
    cumulative.push(cumulative[i - 1] + distanceBetween(shape[i - 1], shape[i]));
    bearings.push(bearingBetween(shape[i - 1], shape[i]));
  }

  const length = cumulative[cumulative.length - 1];
  if (!(length > 0)) {
    throw new Error('El trazo tiene longitud cero: todos sus puntos coinciden.');
  }

  return { shape, cumulative, bearings, length };
}

/** El circuito es cerrado: la distancia da la vuelta. */
export function pointAtDistance(
  geometry: RouteGeometry,
  distance: Meters
): { location: LngLat; bearing: Degrees } {
  const { shape, cumulative, bearings, length } = geometry;
  const target = ((distance % length) + length) % length;

  let low = 0;
  let high = cumulative.length - 1;
  while (low < high - 1) {
    const mid = (low + high) >> 1;
    if (cumulative[mid] <= target) {
      low = mid;
    } else {
      high = mid;
    }
  }

  const segmentLength = cumulative[low + 1] - cumulative[low];
  const t = segmentLength > 0 ? (target - cumulative[low]) / segmentLength : 0;

  return { location: interpolate(shape[low], shape[low + 1], t), bearing: bearings[low] };
}

export type RouteProjection = {
  /** Distancia sobre el trazo. */
  readonly distance: Meters;
  /** Distancia entre el punto original y el trazo. */
  readonly offset: Meters;
};

const BACKWARD_WINDOW: Meters = 60;
const FORWARD_WINDOW: Meters = 400;
const OUT_OF_WINDOW_PENALTY: Meters = 250;
// Un bus avanza, así que a igual desvío retroceder cuesta mucho más que avanzar.
const FORWARD_WEIGHT = 0.01;
const BACKWARD_WEIGHT = 0.5;

/**
 * Proyecta un punto GPS sobre el trazo (map matching).
 *
 * El trazo pasa dos veces por varias calles, así que el punto más cercano puede ser
 * ambiguo. `hint` es la distancia de la proyección anterior del mismo bus: se
 * prefieren candidatos cercanos y por delante, sin impedir recuperarse de un salto.
 */
export function projectOnRoute(
  geometry: RouteGeometry,
  point: LngLat,
  hint?: Meters
): RouteProjection {
  const { shape, cumulative, length } = geometry;

  let best: RouteProjection = { distance: 0, offset: Infinity };
  let bestScore = Infinity;

  for (let i = 0; i < shape.length - 1; i++) {
    const { t, offset } = nearestOnSegment(point, shape[i], shape[i + 1]);
    const distance = cumulative[i] + t * (cumulative[i + 1] - cumulative[i]);
    const score = offset + hintCost(distance, hint, length);

    if (score < bestScore) {
      bestScore = score;
      best = { distance, offset };
    }
  }

  return {
    distance: best.distance >= length ? best.distance - length : best.distance,
    offset: best.offset,
  };
}

function hintCost(distance: Meters, hint: Meters | undefined, length: Meters): number {
  if (hint === undefined) {
    return 0;
  }

  const ahead = (((distance - hint) % length) + length) % length;
  const progress = ahead <= length / 2 ? ahead : ahead - length;
  const inWindow = progress <= FORWARD_WINDOW && progress >= -BACKWARD_WINDOW;
  const travel = progress >= 0 ? progress * FORWARD_WEIGHT : -progress * BACKWARD_WEIGHT;

  return (inWindow ? 0 : OUT_OF_WINDOW_PENALTY) + travel;
}

export function distanceAlongRoute(geometry: RouteGeometry, from: Meters, to: Meters): Meters {
  return (((to - from) % geometry.length) + geometry.length) % geometry.length;
}

export type NextStop = {
  readonly stop: RouteStop;
  /** Lo que falta para llegar. */
  readonly distance: Meters;
};

/** Tras la última parada vuelve a la primera. `null` si la ruta no tiene paradas. */
export function nextStopAhead(
  route: BusRoute,
  geometry: RouteGeometry,
  distance: Meters
): NextStop | null {
  const first = route.stops[0];
  if (!first) {
    return null;
  }

  const ahead = route.stops.find((stop) => stop.shapeDistance >= distance);
  if (ahead) {
    return { stop: ahead, distance: ahead.shapeDistance - distance };
  }

  return { stop: first, distance: first.shapeDistance + geometry.length - distance };
}
