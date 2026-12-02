import { isBusType, isDirection, type FleetBus, type FleetStatus } from '@/domain/fleet';
import { supabase } from '@/lib/supabase';

import type { FleetRepository } from '../types';

const COLUMNS = 'id, plate, route_id, capacity, status, bus_type, direction';

/**
 * Flota desde `public_buses`: la vista pública de `buses`, sin `driver_id`.
 * Si la migración `004_driver_fleet.sql` no se aplicó, la consulta falla y la
 * pantalla del conductor cae a la flota local.
 */
export function createSupabaseFleetRepository(): FleetRepository {
  return {
    async listFleet() {
      const { data, error } = await supabase.from('public_buses').select(COLUMNS).order('plate');

      if (error) {
        throw new Error(error.message);
      }

      return (data ?? []).flatMap((row) => {
        const bus = toFleetBus(row);
        return bus ? [bus] : [];
      });
    },
  };
}

function toFleetBus(row: Record<string, unknown>): FleetBus | null {
  const id = asString(row.id);
  const plate = asString(row.plate);
  if (!id || !plate) {
    return null;
  }

  return {
    id,
    plate,
    routeId: asString(row.route_id),
    capacity: asNumber(row.capacity) ?? 0,
    status: asStatus(row.status),
    busType: isBusType(row.bus_type) ? row.bus_type : null,
    direction: isDirection(row.direction) ? row.direction : 'ida',
  };
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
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

function asStatus(value: unknown): FleetStatus {
  return value === 'inactive' || value === 'maintenance' ? value : 'active';
}
