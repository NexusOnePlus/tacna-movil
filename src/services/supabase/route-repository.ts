import { LINE_COLORS } from '../static/line-colors';
import { buildRouteGeometry, projectOnRoute, type RouteGeometry } from '@/domain/route-geometry';
import type { BusRoute, RouteStop } from '@/domain/transit';
import type { LngLat } from '@/lib/geo';
import { supabase } from '@/lib/supabase';

import type { RouteRepository } from '../types';

/**
 * Rutas desde Supabase con trazado real.
 *
 * Las vistas `routes_geojson` y `stops_geojson` ya entregan la geometría PostGIS
 * como GeoJSON; PostgREST not puede devolver WKB. El catálogo local queda
 * como respaldo para las rutas que aún not tengan forma o paradas cargadas.
 *
 * El factor de conversión es `short_code`: `R-1`, `r1` y `R 1` se normalizan
 * al mismo valor.
 */
type RouteRow = {
  id: string;
  short_code: string;
  name: string;
  color: string | null;
  geometry: LineGeometry | null;
};

type StopRow = {
  id: string;
  route_id: string;
  name: string;
  stop_order: number;
  geometry: PointGeometry | null;
};

type LineGeometry = { type: 'LineString'; coordinates: number[][] };
type PointGeometry = { type: 'Point'; coordinates: number[] };

/** PostgREST corta en 1000 filas por respuesta; hay ~6.400 paradas. */
const STOPS_PAGE_SIZE = 1000;

export function createSupabaseRouteRepository(localRoutes: readonly BusRoute[]): RouteRepository {
  let pending: Promise<readonly BusRoute[]> | null = null;

  /**
   * Se cachea también el fallo: si Supabase no responde, se usa el catálogo
   * local durante toda la sesión en vez de reintentar en cada pantalla.
   */
  function listRoutes(): Promise<readonly BusRoute[]> {
    pending ??= fetchMerged(localRoutes).catch((error: unknown) => {
      console.warn('[routes] No se pudo leer el panel; se usa el catálogo local.', error);
      return localRoutes;
    });
    return pending;
  }

  return {
    listRoutes,
    async getRoute(routeId) {
      const routes = await listRoutes();
      return routes.find((route) => route.id === routeId) ?? null;
    },
  };
}

async function fetchMerged(localRoutes: readonly BusRoute[]): Promise<readonly BusRoute[]> {
  // Las paradas son opcionales: si la vista not existe todavía, la ruta se dibuja igual.
  const [rows, stops] = await Promise.all([
    fetchRouteRows(),
    fetchStopRows().catch((error: unknown) => {
      console.warn('[routes] Sin paradas remotas; se dibuja solo el trazado.', error);
      return [] as StopRow[];
    }),
  ]);

  if (rows.length === 0) {
    return localRoutes;
  }

  const localByCode = new Map(localRoutes.map((route) => [normalizeCode(route.shortName), route]));
  const stopsByRoute = new Map<string, StopRow[]>();
  for (const stop of stops) {
    const list = stopsByRoute.get(stop.route_id);
    if (list) {
      list.push(stop);
    } else {
      stopsByRoute.set(stop.route_id, [stop]);
    }
  }

  const merged: BusRoute[] = [];
  const withoutShape: string[] = [];

  for (const row of rows) {
    const local = localByCode.get(normalizeCode(row.short_code));
    const route = buildRoute(row, stopsByRoute.get(row.id) ?? [], local);
    if (route) {
      merged.push(route);
    } else {
      withoutShape.push(row.short_code);
    }
  }

  if (withoutShape.length > 0) {
    console.info(
      `[routes] El panel tiene rutas sin trazado: ${withoutShape.join(', ')}. ` +
        'Carga su geometría en Supabase (routes.geometry).'
    );
  }

  return merged.length > 0 ? assignDistinctColors(merged) : localRoutes;
}

/** El seed repite colores; aquí cada ruta conserva el suyo o recibe un tono libre. */
function assignDistinctColors(routes: readonly BusRoute[]): BusRoute[] {
  const used = new Set<string>();

  return routes.map((route, index) => {
    if (route.color && !used.has(route.color)) {
      used.add(route.color);
      return route;
    }

    const color = nextFreeColor(used, index);
    return { ...route, color };
  });
}

function nextFreeColor(used: Set<string>, seed: number): string {
  for (let step = 0; step < 360; step += 1) {
    // Ángulo áureo: tonos bien separados incluso con muchas rutas.
    const hue = (seed * 47 + step * 137.508) % 360;
    const color = hslToHex(hue, 62, 44);
    if (!used.has(color)) {
      used.add(color);
      return color;
    }
  }

  return '#1B63D6';
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100;
  const l = lightness / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;

  const [r, g, b] =
    hue < 60
      ? [c, x, 0]
      : hue < 120
        ? [x, c, 0]
        : hue < 180
          ? [0, c, x]
          : hue < 240
            ? [0, x, c]
            : hue < 300
              ? [x, 0, c]
              : [c, 0, x];

  const channel = (value: number) =>
    Math.round((value + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

async function fetchRouteRows(): Promise<RouteRow[]> {
  const { data, error } = await supabase
    .from('routes_geojson')
    .select('id,short_code,name,color,geometry')
    .eq('is_active', true)
    .order('short_code');

  if (error) {
    throw new Error(`routes_geojson: ${error.message}`);
  }

  return (data ?? []) as RouteRow[];
}

async function fetchStopRows(): Promise<StopRow[]> {
  const rows: StopRow[] = [];

  for (let from = 0; ; from += STOPS_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('stops_geojson')
      .select('id,route_id,name,stop_order,geometry')
      .order('route_id')
      .order('stop_order')
      .range(from, from + STOPS_PAGE_SIZE - 1);

    if (error) {
      throw new Error(`stops_geojson: ${error.message}`);
    }

    const page = (data ?? []) as StopRow[];
    rows.push(...page);
    if (page.length < STOPS_PAGE_SIZE) {
      return rows;
    }
  }
}

function buildRoute(
  row: RouteRow,
  stopRows: readonly StopRow[],
  local: BusRoute | undefined
): BusRoute | null {
  const remoteShape = toShape(row.geometry);
  const shape = remoteShape ?? local?.shape;
  if (!shape) {
    return null;
  }

  let geometry: RouteGeometry;
  try {
    geometry = buildRouteGeometry(shape);
  } catch (error) {
    console.warn(`[routes] Trazado inválido para ${row.short_code}.`, error);
    return null;
  }

  const stops = toStops(stopRows, geometry) ?? (remoteShape ? [] : (local?.stops ?? []));

  return {
    id: local?.id ?? row.id,
    externalId: row.id,
    shortName: row.short_code.trim() || local?.shortName || row.id,
    longName: row.name.trim() || local?.longName || row.short_code,
    color:
      normalizeColor(row.color) ??
      LINE_COLORS[normalizeCode(row.short_code).toUpperCase()] ??
      local?.color,
    shape,
    stops,
  };
}

/** Acepta `#RRGGBB` o `#RGB`; cualquier otra cosa se ignora. */
function normalizeColor(color: string | null): string | undefined {
  if (!color) {
    return undefined;
  }

  const value = color.trim().replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(value)) {
    return `#${value.toUpperCase()}`;
  }
  if (/^[0-9a-f]{3}$/i.test(value)) {
    return `#${value
      .split('')
      .map((part) => part + part)
      .join('')
      .toUpperCase()}`;
  }
  return undefined;
}

function toStops(rows: readonly StopRow[], geometry: RouteGeometry): RouteStop[] | null {
  if (rows.length === 0) {
    return null;
  }

  // `stop_order` manda: la proyección solo calcula la distancia. Sin esto, una
  // parada sobre una calle que el circuito recorre dos veces puede saltar al
  // otro paso y romper el sentido del viaje.
  const ordered = [...rows].sort((a, b) => a.stop_order - b.stop_order);
  const stops: RouteStop[] = [];
  let previous = 0;

  for (const row of ordered) {
    const location = toPoint(row.geometry?.coordinates);
    if (!location) {
      continue;
    }

    const projection = projectOnRoute(geometry, location, previous);
    const distance = Math.max(projection.distance, previous);
    previous = distance;

    stops.push({
      id: row.id,
      name: row.name,
      location,
      sequence: row.stop_order,
      shapeDistance: distance,
    });
  }

  return stops;
}

function toShape(geometry: LineGeometry | null): LngLat[] | null {
  const coordinates = geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }

  const shape: LngLat[] = [];
  for (const coordinate of coordinates) {
    const point = toPoint(coordinate);
    if (point) {
      shape.push(point);
    }
  }

  return shape.length >= 2 ? shape : null;
}

function toPoint(coordinate: readonly number[] | null | undefined): LngLat | null {
  if (!Array.isArray(coordinate) || coordinate.length < 2) {
    return null;
  }

  const lng = Number(coordinate[0]);
  const lat = Number(coordinate[1]);
  return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : null;
}

function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
