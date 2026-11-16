import {
  buildRouteGeometry,
  nextStopAhead,
  pointAtDistance,
  type RouteGeometry,
} from '@/domain/route-geometry';
import type { BusRoute, VehiclePosition } from '@/domain/transit';
import type { KilometersPerHour, Meters, Milliseconds } from '@/lib/units';

import type { BusPositionSource, RouteRepository } from '../types';

const TICK: Milliseconds = 1000;
const STOP_RADIUS: Meters = 30;
const DWELL: Milliseconds = 6000;

type SimulatedSourceOptions = {
  speedKmh?: KilometersPerHour;
  /** Se reparten a partes iguales por el circuito. */
  busCount?: number;
};

export function createSimulatedBusSource(
  routes: RouteRepository,
  { speedKmh = 42, busCount = 1 }: SimulatedSourceOptions = {}
): BusPositionSource {
  return {
    subscribe(routeId, listener) {
      let intervalId: ReturnType<typeof setInterval> | undefined;
      let cancelled = false;

      routes
        .getRoute(routeId)
        .then((route) => {
          if (cancelled || !route) {
            return;
          }

          const geometry = buildRouteGeometry(route.shape);
          const buses = Array.from(
            { length: busCount },
            (_, index) =>
              new SimulatedBus(`sim-${index + 1}`, route, geometry, speedKmh, index / busCount)
          );

          const emit = () => {
            const now = Date.now();
            for (const bus of buses) {
              listener(bus.tick(now));
            }
          };

          emit();
          intervalId = setInterval(emit, TICK);
        })
        .catch((error: unknown) => console.warn('No se pudo iniciar la simulación:', error));

      return () => {
        cancelled = true;
        if (intervalId) {
          clearInterval(intervalId);
        }
      };
    },
  };
}

class SimulatedBus {
  private distance: Meters;
  private dwellUntil: Milliseconds = 0;
  private lastStopId: string | null = null;

  constructor(
    private readonly id: string,
    private readonly route: BusRoute,
    private readonly geometry: RouteGeometry,
    private readonly cruiseSpeedKmh: KilometersPerHour,
    startFraction: number
  ) {
    this.distance = geometry.length * startFraction;
  }

  tick(now: number): VehiclePosition {
    if (now >= this.dwellUntil) {
      const stepMeters: Meters = ((this.cruiseSpeedKmh * 1000) / 3600) * (TICK / 1000);
      this.distance = (this.distance + stepMeters) % this.geometry.length;
      this.stopAtNearbyStop(now);
    }

    const { location, bearing } = pointAtDistance(this.geometry, this.distance);

    return {
      busId: this.id,
      routeId: this.route.id,
      location,
      bearing,
      speedKmh: now < this.dwellUntil ? 0 : this.cruiseSpeedKmh,
      timestamp: now,
    };
  }

  private stopAtNearbyStop(now: number) {
    const next = nextStopAhead(this.route, this.geometry, this.distance);

    if (next && next.stop.id !== this.lastStopId && next.distance <= STOP_RADIUS) {
      this.distance = (this.distance + next.distance) % this.geometry.length;
      this.lastStopId = next.stop.id;
      this.dwellUntil = now + DWELL;
    }
  }
}
