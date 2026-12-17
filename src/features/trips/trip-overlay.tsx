import { useDark } from '@/features/settings/settings-provider';
import { GeoJSONSource, Layer, Marker } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { routeArrowLayout, routeArrowPaint } from '@/features/map/route-arrows';
import { buildRouteGeometry, pointAtDistance } from '@/domain/route-geometry';
import type { TripLeg } from '@/domain/trip-planner';
import { distanceBetween, type LngLat } from '@/lib/geo';

import type { ActiveTrip } from './trip-store';

const WALK = '#1B63D6';

/** Recorrido del viaje elegido sobre el mapa. */
export function TripOverlay({ trip }: { trip: ActiveTrip }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const selected = trip.trips[trip.selected];

  const legs = useMemo(() => {
    if (!selected) return [];
    return (selected.kind === 'direct' ? [selected.leg] : [selected.first, selected.second])
      .map((leg) => ({ leg, coordinates: legCoordinates(leg) }))
      .filter((item) => item.coordinates.length >= 2);
  }, [selected]);

  const walking = useMemo(() => {
    if (!selected) return [];
    const points = [trip.origin.location, trip.destination.location];
    const lines: { from: LngLat; to: LngLat }[] = [];
    if (selected.kind === 'direct') {
      lines.push({ from: trip.origin.location, to: selected.leg.board.location });
      lines.push({ from: selected.leg.alight.location, to: trip.destination.location });
      points.push(selected.leg.board.location, selected.leg.alight.location);
    } else {
      lines.push({ from: trip.origin.location, to: selected.first.board.location });
      lines.push({ from: selected.first.alight.location, to: selected.second.board.location });
      lines.push({ from: selected.second.alight.location, to: trip.destination.location });
      points.push(
        selected.first.board.location,
        selected.first.alight.location,
        selected.second.alight.location
      );
    }
    return lines.filter((line) => distanceBetween(line.from, line.to) > 4);
  }, [selected, trip.origin.location, trip.destination.location]);

  if (!selected) return null;

  return (
    <>
      {walking.length > 0 && (
        <GeoJSONSource
          id="trip-walk"
          data={{
            type: 'FeatureCollection',
            features: walking.map((line) => ({
              type: 'Feature' as const,
              properties: {},
              geometry: { type: 'LineString' as const, coordinates: [line.from, line.to] },
            })),
          }}
        >
          <Layer
            id="trip-walk-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': WALK,
              'line-width': 3,
              'line-opacity': 0.75,
              'line-dasharray': [2, 2],
            }}
          />
        </GeoJSONSource>
      )}

      {legs.map(({ leg, coordinates }, index) => (
        <GeoJSONSource
          key={`trip-leg-${index}`}
          id={`trip-leg-${index}`}
          data={{
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates },
          }}
        >
          <Layer
            id={`trip-leg-${index}-halo`}
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#FFFFFF', 'line-width': 9, 'line-opacity': 0.9 }}
          />
          <Layer
            id={`trip-leg-${index}-line`}
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': leg.route.color ?? WALK,
              'line-width': 5,
              'line-opacity': 0.95,
            }}
          />
          <Layer
            id={`trip-leg-${index}-arrows`}
            type="symbol"
            minzoom={11}
            layout={routeArrowLayout}
            paint={routeArrowPaint(leg.route.color ?? WALK)}
          />
        </GeoJSONSource>
      ))}

      <Marker lngLat={trip.origin.location} anchor="center">
        <View style={[styles.dot, styles.origin]} />
      </Marker>
      <Marker lngLat={trip.destination.location} anchor="center">
        <View style={[styles.dot, styles.destination]} />
      </Marker>
    </>
  );
}

function legCoordinates(leg: TripLeg): LngLat[] {
  if (leg.alight.shapeDistance <= leg.board.shapeDistance) return [];

  let geometry;
  try {
    geometry = buildRouteGeometry(leg.route.shape);
  } catch {
    return [];
  }

  const points: LngLat[] = [pointAtDistance(geometry, leg.board.shapeDistance).location];
  for (let i = 0; i < geometry.shape.length; i++) {
    const distance = geometry.cumulative[i];
    if (distance > leg.board.shapeDistance && distance < leg.alight.shapeDistance) {
      points.push(geometry.shape[i]);
    }
  }
  points.push(pointAtDistance(geometry, leg.alight.shapeDistance).location);
  return points;
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    dot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 3,
      borderColor: '#FFFFFF',
    },
    origin: {
      backgroundColor: '#22A06B',
    },
    destination: {
      backgroundColor: dark ? '#FF7373' : '#D64545',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
