import { useDark } from '@/features/settings/settings-provider';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import { estimateEtaMinutes, type TrackedBus } from '@/domain/bus-tracker';
import { distanceAlongRoute, type RouteGeometry } from '@/domain/route-geometry';
import type { BusRoute, RouteStop } from '@/domain/transit';
import { readableInk } from '@/lib/color';

const ACCENT = '#1B63D6';
const ARRIVING_METERS = 40;

type StopsPanelProps = {
  route: BusRoute | null;
  geometry: RouteGeometry | null;
  buses: TrackedBus[];
  onSelectStop: (stop: RouteStop) => void;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

export function StopsPanel({
  route,
  geometry,
  buses,
  onSelectStop,
  onClose,
  blurTarget,
}: StopsPanelProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const { height } = useWindowDimensions();
  const stops = route?.stops ?? [];
  const color = route?.color ?? ACCENT;

  return (
    <GlassPanel title="Paraderos" onClose={onClose} blurTarget={blurTarget}>
      {route && (
        <View style={styles.routeChip}>
          <View style={[styles.badge, { backgroundColor: color }]}>
            <Text style={[styles.badgeText, { color: readableInk(color) }]}>{route.shortName}</Text>
          </View>
          <Text style={styles.routeName}>{route.longName}</Text>
        </View>
      )}

      <ScrollView style={[styles.list, { maxHeight: height * 0.38 }]} bounces={false}>
        {stops.map((stop, index) => (
          <StopRow
            key={stop.id}
            stop={stop}
            first={index === 0}
            last={index === stops.length - 1}
            color={color}
            distance={geometry ? nearestBusDistance(geometry, buses, stop) : null}
            onPress={() => onSelectStop(stop)}
          />
        ))}
      </ScrollView>

      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {buses.length === 1 ? '1 bus en ruta' : `${buses.length} buses en ruta`}
        </Text>
        <View style={styles.live}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>En vivo</Text>
        </View>
      </View>
    </GlassPanel>
  );
}

function nearestBusDistance(geometry: RouteGeometry, buses: TrackedBus[], stop: RouteStop) {
  if (buses.length === 0) {
    return null;
  }
  return Math.min(
    ...buses.map((bus) => distanceAlongRoute(geometry, bus.routeDistance, stop.shapeDistance))
  );
}

type StopRowProps = {
  stop: RouteStop;
  first: boolean;
  last: boolean;
  /** Color comercial de la ruta. */
  color: string;
  /** Metros hasta que llegue el bus más cercano, o `null` si no hay buses. */
  distance: number | null;
  onPress: () => void;
};

function StopRow({ stop, first, last, color, distance, onPress }: StopRowProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={stop.name}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.timeline}>
        {!first && <View style={[styles.line, styles.lineTop]} />}
        {!last && <View style={[styles.line, styles.lineBottom]} />}
        <View style={[styles.dot, { borderColor: color }]} />
      </View>

      <Text style={styles.stopName} numberOfLines={1}>
        {stop.name}
      </Text>

      <Text style={styles.eta}>{formatEta(distance)}</Text>
    </Pressable>
  );
}

function formatEta(meters: number | null) {
  if (meters === null) {
    return '-';
  }
  return meters <= ARRIVING_METERS ? 'Llegando' : `${estimateEtaMinutes(meters)} min`;
}

const ROW_HEIGHT = 52;

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    routeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 4,
    },
    badge: {
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 10,
      backgroundColor: ACCENT,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.3,
      color: '#FFFFFF',
    },
    routeName: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? 'rgba(255, 255, 255, 0.87)' : 'rgba(0, 0, 0, 0.6)',
    },
    list: {
      flexGrow: 0,
      borderRadius: 24,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.85)',
    },
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
    },
    rowPressed: {
      borderRadius: 14,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
    },
    timeline: {
      width: 20,
      height: ROW_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    line: {
      position: 'absolute',
      width: 3,
      borderRadius: 2,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.14)',
    },
    lineTop: {
      top: 0,
      height: ROW_HEIGHT / 2,
    },
    lineBottom: {
      bottom: 0,
      height: ROW_HEIGHT / 2,
    },
    dot: {
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 3,
      borderColor: ACCENT,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    stopName: {
      flex: 1,
      fontSize: 16,
      color: dark ? '#F5F5F7' : '#010101',
    },
    eta: {
      fontSize: 14,
      fontWeight: '600',
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    summary: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: 24,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.85)',
    },
    summaryText: {
      fontSize: 20,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    live: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 16,
      backgroundColor: '#22A06B',
    },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    liveText: {
      fontSize: 14,
      fontWeight: '700',
      color: '#FFFFFF',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
