import type { BusRoute, VehiclePosition } from '@/domain/transit';

export type Unsubscribe = () => void;

export interface RouteRepository {
  /** `null` si no existe; lanza si no se pudo consultar. */
  getRoute(routeId: string): Promise<BusRoute | null>;
  listRoutes(): Promise<readonly BusRoute[]>;
}

export interface BusPositionSource {
  /** No hay evento de desconexión: quien consume descarta los buses que dejan de reportar. */
  subscribe(routeId: string, listener: (position: VehiclePosition) => void): Unsubscribe;
}

export type Services = {
  routes: RouteRepository;
  busPositions: BusPositionSource;
};
