import type { LngLat } from '@/lib/geo';
import type { Degrees, EpochMs, KilometersPerHour, Meters } from '@/lib/units';

import type { BusType, Direction } from './fleet';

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
  /**
   * `id` de la ruta en Supabase (`routes.id`), si se pudo casar por `short_code`.
   * El feed en vivo etiqueta cada bus con ese id, no con el id local.
   */
  readonly externalId?: string;
  readonly shortName: string;
  readonly longName: string;
  /** Color comercial de la ruta en formato `#RRGGBB`; `undefined` si el panel no lo trae. */
  readonly color?: string;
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
  /** Placa que publica el panel; sirve para casar el evento con la flota. */
  readonly plate?: string;
  /** Tipo de bus y sentido, si el panel los envía. */
  readonly busType?: BusType | null;
  readonly direction?: Direction | null;
};
