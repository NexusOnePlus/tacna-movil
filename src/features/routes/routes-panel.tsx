import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import type { BusRoute } from '@/domain/transit';

const ACCENT = '#1B63D6';

type RoutesPanelProps = {
  routes: readonly BusRoute[];
  activeRouteId: string;
  onSelect: (routeId: string) => void;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

export function RoutesPanel({
  routes,
  activeRouteId,
  onSelect,
  onClose,
  blurTarget,
}: RoutesPanelProps) {
  return (
    <GlassPanel title="Rutas" onClose={onClose} blurTarget={blurTarget}>
      <View style={styles.grid}>
        {routes.map((route) => {
          const active = route.id === activeRouteId;

          return (
            <Pressable
              key={route.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${route.shortName} ${route.longName}`}
              onPress={() => onSelect(route.id)}
              style={({ pressed }) => [
                styles.tile,
                active && styles.tileActive,
                pressed && styles.tilePressed,
              ]}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{route.shortName}</Text>
              </View>
              <Text style={styles.tileLabel} numberOfLines={2}>
                {route.longName}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '47.5%',
    aspectRatio: 1.15,
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  tileActive: {
    borderColor: ACCENT,
  },
  tilePressed: {
    opacity: 0.8,
  },
  badge: {
    alignSelf: 'flex-end',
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
  tileLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#010101',
  },
});
