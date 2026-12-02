import { isSupabaseConfigured } from '@/lib/supabase';

import { createSimulatedBusSource } from './simulated/bus-position-source';
import { createStaticFleetRepository } from './static/fleet-repository';
import { createStaticPlaceRepository } from './static/place-repository';
import { R1_CENTRO } from './static/r1-centro';
import { createStaticRouteRepository } from './static/route-repository';
import { createRealtimeBusSource } from './supabase/bus-position-source';
import { createSupabaseFleetRepository } from './supabase/fleet-repository';
import { createSupabaseRouteRepository } from './supabase/route-repository';
import type { Services } from './types';

const LOCAL_ROUTES = [R1_CENTRO] as const;

/**
 * Conecta la app con el panel de despacho.
 *
 * - Con `EXPO_PUBLIC_SUPABASE_URL`/`_ANON_KEY` definidas, las posiciones llegan
 *   por Realtime (`buses-live`) y los metadatos de ruta salen de `routes`.
 * - `EXPO_PUBLIC_DATA_SOURCE=simulated` fuerza el bus simulado aunque haya
 *   credenciales (útil sin el panel abierto o sin red).
 * - Sin credenciales la app arranca igual, con el catálogo local y simulación.
 */
export function createServices(): Services {
  const useLive = isSupabaseConfigured && process.env.EXPO_PUBLIC_DATA_SOURCE !== 'simulated';

  const routes = useLive
    ? createSupabaseRouteRepository(LOCAL_ROUTES)
    : createStaticRouteRepository(LOCAL_ROUTES);

  return {
    routes,
    fleet: useLive
      ? createSupabaseFleetRepository()
      : createStaticFleetRepository(LOCAL_ROUTES),
    places: createStaticPlaceRepository(),
    busPositions: useLive ? createRealtimeBusSource() : createSimulatedBusSource(),
    dataSource: useLive ? 'live' : 'simulated',
  };
}
