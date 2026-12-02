import type { FleetBus } from '@/domain/fleet';
import type { Place } from '@/domain/place';
import type { BusRoute, VehiclePosition } from '@/domain/transit';

export type Unsubscribe = () => void;

export interface RouteRepository {
  /** `null` si no existe; lanza si no se pudo consultar. */
  getRoute(routeId: string): Promise<BusRoute | null>;
  listRoutes(): Promise<readonly BusRoute[]>;
}

export interface BusPositionSource {
  /**
   * No hay evento de desconexión: quien consume descarta los buses que dejan de reportar.
   *
   * Recibe la ruta completa (no solo su id) porque una fuente en vivo necesita
   * casar el `route_id` que publica el panel (`routes.id`) con la ruta local.
   */
  subscribe(route: BusRoute, listener: (position: VehiclePosition) => void): Unsubscribe;
}

/** Lugares de la ciudad (POI), separados de las rutas y sus paraderos. */
export interface PlaceRepository {
  listPlaces(): Promise<readonly Place[]>;
}

/** Flota registrada en el panel (`public_buses`). */
export interface FleetRepository {
  /** Lanza si no se pudo consultar. */
  listFleet(): Promise<readonly FleetBus[]>;
}

/** De dónde salen las posiciones; se muestra en Ajustes para no adivinar. */
export type DataSourceKind = 'live' | 'simulated';

export type Services = {
  routes: RouteRepository;
  fleet: FleetRepository;
  places: PlaceRepository;
  busPositions: BusPositionSource;
  dataSource: DataSourceKind;
};
