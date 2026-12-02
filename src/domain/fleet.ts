/** Tipos de vehículo que opera la flota urbana. */
export type BusType = 'combi' | 'micro' | 'coaster' | 'custer' | 'bus';

/** Sentido de la ruta: `ida` es el recorrido base y `vuelta` el regreso. */
export type Direction = 'ida' | 'vuelta';

export type FleetStatus = 'active' | 'inactive' | 'maintenance';

export const BUS_TYPE_LABEL: Record<BusType, string> = {
  combi: 'Combi',
  micro: 'Micro',
  coaster: 'Coaster',
  custer: 'Custer',
  bus: 'Bus',
};

export const DIRECTION_LABEL: Record<Direction, string> = {
  ida: 'Ida',
  vuelta: 'Vuelta',
};

export const FLEET_STATUS_LABEL: Record<FleetStatus, string> = {
  active: 'En servicio',
  inactive: 'Fuera de servicio',
  maintenance: 'Mantenimiento',
};

/**
 * Un bus de la flota (`public_buses`). No incluye `driver_id`: la vista pública
 * lo omite. Con sesión de conductor, el bus se resuelve con `my_bus`; sin sesión,
 * la app permite elegirlo en el dispositivo.
 */
export type FleetBus = {
  readonly id: string;
  readonly plate: string;
  /** `routes.id` de Supabase; `null` si el bus no tiene ruta asignada. */
  readonly routeId: string | null;
  readonly capacity: number;
  readonly status: FleetStatus;
  readonly busType: BusType | null;
  readonly direction: Direction;
};

export function isBusType(value: unknown): value is BusType {
  return (
    value === 'combi' ||
    value === 'micro' ||
    value === 'coaster' ||
    value === 'custer' ||
    value === 'bus'
  );
}

export function isDirection(value: unknown): value is Direction {
  return value === 'ida' || value === 'vuelta';
}
