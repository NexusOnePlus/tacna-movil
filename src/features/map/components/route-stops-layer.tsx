import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import type { BusRoute } from '@/domain/transit';

const ACCENT = '#1B63D6';

export function RouteStopsLayer({ route }: { route: BusRoute }) {
  const stops = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: route.stops.map((stop) => ({
        type: 'Feature' as const,
        properties: { name: stop.name },
        geometry: { type: 'Point' as const, coordinates: stop.location },
      })),
    }),
    [route.stops]
  );

  return (
    <GeoJSONSource id={`stops-${route.id}`} data={stops}>
      <Layer
        id={`stops-${route.id}-circle`}
        type="circle"
        paint={{
          'circle-radius': 7,
          'circle-color': '#FFFFFF',
          'circle-stroke-color': ACCENT,
          'circle-stroke-width': 3,
        }}
      />
    </GeoJSONSource>
  );
}
