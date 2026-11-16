import type { Degrees, Meters } from './units';

/** `[longitud, latitud]`, el orden de MapLibre y GeoJSON. */
export type LngLat = [number, number];

const EARTH_RADIUS: Meters = 6_371_000;
const METERS_PER_DEGREE = (Math.PI / 180) * EARTH_RADIUS;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Distancia en metros (haversine). */
export function distanceBetween(from: LngLat, to: LngLat): Meters {
  const dLat = toRad(to[1] - from[1]);
  const dLon = toRad(to[0] - from[0]);
  const lat1 = toRad(from[1]);
  const lat2 = toRad(to[1]);

  const a =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Rumbo en grados: 0 norte, 90 este. */
export function bearingBetween(from: LngLat, to: LngLat): Degrees {
  const lat1 = toRad(from[1]);
  const lat2 = toRad(to[1]);
  const dLon = toRad(to[0] - from[0]);

  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function interpolate(a: LngLat, b: LngLat, t: number): LngLat {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

/**
 * Punto del segmento `a`-`b` más cercano a `point`: fracción `t` del segmento y
 * distancia en metros. Usa un plano local, suficiente a escala de ciudad.
 */
export function nearestOnSegment(
  point: LngLat,
  a: LngLat,
  b: LngLat
): { t: number; offset: Meters } {
  const scaleX = Math.cos(toRad(point[1])) * METERS_PER_DEGREE;

  const bx = (b[0] - a[0]) * scaleX;
  const by = (b[1] - a[1]) * METERS_PER_DEGREE;
  const px = (point[0] - a[0]) * scaleX;
  const py = (point[1] - a[1]) * METERS_PER_DEGREE;

  const lengthSq = bx * bx + by * by;
  const t = lengthSq > 0 ? Math.min(1, Math.max(0, (px * bx + py * by) / lengthSq)) : 0;

  return { t, offset: Math.hypot(px - bx * t, py - by * t) };
}
