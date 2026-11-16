import { useEffect, useState } from 'react';

import type { BusRoute } from '@/domain/transit';
import { useServices } from '@/services/services-provider';

type RoutesState = { routes: readonly BusRoute[]; error: Error | null };

export function useRoutes(): RoutesState {
  const { routes: repository } = useServices();
  const [state, setState] = useState<RoutesState>({ routes: [], error: null });

  useEffect(() => {
    let cancelled = false;

    repository
      .listRoutes()
      .then((routes) => !cancelled && setState({ routes, error: null }))
      .catch(
        (error: unknown) =>
          !cancelled &&
          setState({ routes: [], error: error instanceof Error ? error : new Error(String(error)) })
      );

    return () => {
      cancelled = true;
    };
  }, [repository]);

  return state;
}
