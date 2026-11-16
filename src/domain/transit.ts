import type { LngLat } from '@/lib/geo';
import type { Degrees, EpochMs, KilometersPerHour, Meters } from '@/lib/units';

/** Equivale a `stops.txt` + `stop_times.txt` de GTFS. */
export type RouteStop = {
  readonly id: string;
  readonly name: string;
  readonly location: LngLat;
  readonly sequence: number;
  /** Distancia sobre el trazo hasta la parada (`shape_dist_traveled`). */
  readonly shapeDistance: Meters;
};

/** Equivale a `routes.txt` + `shapes.txt` de GTFS. */
export type BusRoute = {
  readonly id: string;
  readonly shortName: string;
  readonly longName: string;
  /** Circuito cerrado: el último punto repite el primero. Mínimo 2 puntos. */
  readonly shape: readonly LngLat[];
  /** Ordenadas por `shapeDistance`. Puede estar vacía. */
  readonly stops: readonly RouteStop[];
};

/** Equivale a `VehiclePosition` de GTFS Realtime. */
export type VehiclePosition = {
  readonly busId: string;
  readonly routeId: string;
  readonly location: LngLat;
  /** 0 es norte. */
  readonly bearing: Degrees;
  readonly speedKmh: KilometersPerHour;
  readonly timestamp: EpochMs;
};
