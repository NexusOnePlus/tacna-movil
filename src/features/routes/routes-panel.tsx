import { useDark } from '@/features/settings/settings-provider';
import { LineImage } from './bus-image';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { GlassPanel } from '@/components/glass-panel';
import type { BusRoute } from '@/domain/transit';
import { readableInk, tint } from '@/lib/color';

const FALLBACK_COLOR = '#1B63D6';

type RoutesPanelProps = {
  routes: readonly BusRoute[];
  recent: string[];
  clearRecent: () => void;
  activeRouteId: string | null;
  onSelect: (routeId: string) => void;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

export function RoutesPanel({
  routes,
  recent,
  clearRecent,
  activeRouteId,
  onSelect,
  onClose,
  blurTarget,
}: RoutesPanelProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const { height } = useWindowDimensions();

  return (
    <GlassPanel title="Rutas" onClose={onClose} blurTarget={blurTarget}>
      {recent.some((id) => routes.some((r) => r.id === id)) && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ alignItems: 'center', gap: 10 }}
        >
          <Text style={styles.hint}>Recientes</Text>
          {recent.map((id) => {
            const route = routes.find((r) => r.id === id);
            if (!route) return null;
            const color = route.color ?? FALLBACK_COLOR;
            return (
              <Pressable
                key={id}
                onPress={() => onSelect(id)}
                style={{
                  backgroundColor: color,
                  padding: 10,
                  minWidth: 42,
                  alignItems: 'center',
                  borderRadius: 16,
                }}
              >
                <Text style={{ color: readableInk(color), fontWeight: '700' }}>
                  {route.shortName}
                </Text>
              </Pressable>
            );
          })}
          <Pressable hitSlop={8} onPress={clearRecent}>
            <Text style={styles.hint}>Borrar</Text>
          </Pressable>
        </ScrollView>
      )}
      {activeRouteId && (
        <Text style={styles.hint}>Toca la ruta activa otra vez para quitarla.</Text>
      )}
      <ScrollView
        style={[styles.scroll, { maxHeight: height * 0.42 }]}
        contentContainerStyle={styles.grid}
        bounces={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {routes.length === 0 && <Text style={styles.empty}>Sin rutas que coincidan.</Text>}
        {routes.map((route) => {
          const active = route.id === activeRouteId;
          const color = route.color ?? FALLBACK_COLOR;

          return (
            <Pressable
              key={route.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${route.shortName} ${route.longName}`}
              onPress={() => onSelect(route.id)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: dark ? color + '44' : tint(color) },
                active && { borderColor: color },
                pressed && styles.tilePressed,
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <LineImage line={route.shortName} color={color} size={42} />
                <View style={[styles.badge, { backgroundColor: color }]}>
                  <Text style={[styles.badgeText, { color: readableInk(color) }]}>
                    {route.shortName}
                  </Text>
                </View>
              </View>
              <Text style={styles.tileLabel} numberOfLines={2}>
                {route.longName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </GlassPanel>
  );
}

/** Panel de rutas: tiles con el color comercial de cada ruta. */
const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    scroll: {
      flexGrow: 0,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      paddingBottom: 2,
    },
    tile: {
      width: '47.5%',
      minHeight: 116,
      gap: 10,
      justifyContent: 'space-between',
      padding: 12,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    tilePressed: {
      opacity: 0.8,
    },
    badge: {
      alignSelf: 'flex-end',
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 10,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.3,
    },
    tileLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    empty: {
      width: '100%',
      paddingVertical: 24,
      textAlign: 'center',
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    hint: {
      paddingHorizontal: 4,
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
