import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import type { BusRoute } from '@/domain/transit';

import { routeArrowLayout, routeArrowPaint } from '../route-arrows';

const LINE = '#1B63D6';

export function BusRouteLine({ route }: { route: BusRoute }) {
  const color = route.color ?? LINE;

  const feature = useMemo(
    () => ({
      type: 'Feature' as const,
      properties: {},
      geometry: { type: 'LineString' as const, coordinates: [...route.shape] },
    }),
    [route.shape]
  );

  return (
    <GeoJSONSource id={`route-${route.id}`} data={feature}>
      <Layer
        id={`route-${route.id}-halo`}
        type="line"
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': '#FFFFFF', 'line-width': 9, 'line-opacity': 0.9 }}
      />
      <Layer
        id={`route-${route.id}-line`}
        type="line"
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': color, 'line-width': 4.5, 'line-opacity': 0.85 }}
      />
      <Layer
        id={`route-${route.id}-arrows`}
        type="symbol"
        minzoom={11}
        layout={routeArrowLayout}
        paint={routeArrowPaint(color)}
      />
    </GeoJSONSource>
  );
}
