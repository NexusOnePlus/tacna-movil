import { isBusType, isDirection } from '@/domain/fleet';
import type { VehiclePosition } from '@/domain/transit';
import { supabase } from '@/lib/supabase';

import type { BusPositionSource } from '../types';

/**
 * Feed en vivo del panel de despacho.
 *
 * El dashboard (`tacna-movil-web`) publica cada 3 s un evento de Supabase
 * Realtime Broadcast en el canal `buses-live`, evento `bus-location`, con el
 * formato `BusPosition` en snake_case:
 *
 * ```json
 * { "bus_id": "...", "route_id": "...", "plate": "V1-123",
 *   "lat": -17.98, "lng": -70.24, "heading": 90, "speed": 34,
 *   "updated_at": "2026-11-25T12:00:00.000Z" }
 * ```
 *
 * No usa `postgres_changes`: el canal es privado y no depende de la publicación
 * `supabase_realtime`. La lectura la autoriza la política de `realtime.messages`
 * para `public`; este cliente entra como `anon` y solo escucha.
 */
const TOPIC = 'buses-live';
const EVENT = 'bus-location';

type RawPayload = {
  bus_id?: unknown;
  route_id?: unknown;
  plate?: unknown;
  bus_type?: unknown;
  direction?: unknown;
  lat?: unknown;
  lng?: unknown;
  heading?: unknown;
  speed?: unknown;
  updated_at?: unknown;
};

export function createRealtimeBusSource(): BusPositionSource {
  return {
    subscribe(route, listener) {
      const channel = supabase.channel(TOPIC, { config: { private: true } });

      channel.on('broadcast', { event: EVENT }, ({ payload }) => {
        const position = toVehiclePosition(payload, route.id);
        if (!position || !belongsToRoute(position, route.externalId, route.id)) {
          return;
        }
        listener(position);
      });

      channel.subscribe((status, error) => {
        if (status === 'SUBSCRIBED') {
          console.log('[buses-live] Suscrito al canal privado.');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn(
            `[buses-live] ${status}: ${error?.message ?? 'sin detalle del servidor'}`
          );
        }
      });

      return () => {
        void supabase.removeChannel(channel);
      };
    },
  };
}

/**
 * Si la ruta local está casada con una fila de `routes`, el bus debe traer ese
 * `route_id`. Sin `externalId` (panel vacío o sin coincidencia) se acepta todo:
 * con una sola ruta dibujada es más útil mostrar el bus que descartarlo.
 */
function belongsToRoute(
  position: VehiclePosition,
  externalId: string | undefined,
  localId: string
): boolean {
  if (!externalId) {
    return true;
  }
  return position.routeId === externalId || position.routeId === localId;
}

function toVehiclePosition(raw: unknown, fallbackRouteId: string): VehiclePosition | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const payload = raw as RawPayload;
  const busId = asString(payload.bus_id);
  const lat = asNumber(payload.lat);
  const lng = asNumber(payload.lng);

  if (!busId || lat === null || lng === null) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }

  return {
    busId,
    routeId: asString(payload.route_id) ?? fallbackRouteId,
    location: [lng, lat],
    bearing: normalizeBearing(asNumber(payload.heading) ?? 0),
    speedKmh: Math.max(0, asNumber(payload.speed) ?? 0),
    timestamp: parseTimestamp(payload.updated_at),
    plate: asString(payload.plate) ?? undefined,
    busType: isBusType(payload.bus_type) ? payload.bus_type : null,
    direction: isDirection(payload.direction) ? payload.direction : null,
  };
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function normalizeBearing(degrees: number): number {
  return ((degrees % 360) + 360) % 360;
}

function parseTimestamp(value: unknown): number {
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}
