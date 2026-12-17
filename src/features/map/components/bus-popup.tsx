import { useDark } from '@/features/settings/settings-provider';
import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { CloseIcon } from '@/components/icons/close-icon';
import { estimateEtaMinutes, type TrackedBus } from '@/domain/bus-tracker';
import type { BusRoute } from '@/domain/transit';
import { readableInk } from '@/lib/color';
import type { LngLat } from '@/lib/geo';
import type { Meters } from '@/lib/units';

type BusPopupProps = {
  anchor: LngLat;
  route: Pick<BusRoute, 'shortName' | 'longName' | 'color'>;
  bus: TrackedBus;
  onClose: () => void;
};

export function BusPopup({ anchor, route, bus, onClose }: BusPopupProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const color = route.color ?? '#1B63D6';

  return (
    // Los hijos de un Marker se añaden como vistas nativas fuera del ShadowTree
    // de React Native, así que el sistema de punteros nunca los elige como
    // destino: un Pressable aquí dentro no recibe toques. El clic llega por
    // `onPress` del Marker (mismo camino que usa el marcador del bus), así que
    // tocar la tarjeta (incluida la X) la descarta.
    <Marker lngLat={anchor} anchor="bottom" offset={[0, -34]} onPress={onClose}>
      <View
        style={styles.wrapper}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`${route.shortName}, ${route.longName}`}
        accessibilityHint="Cierra la tarjeta del bus"
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={[styles.lineBadge, { backgroundColor: color }]}>
              <Text style={[styles.lineBadgeText, { color: readableInk(color) }]}>
                {route.shortName}
              </Text>
            </View>
            <Text style={styles.title}>{route.longName}</Text>
            <View style={styles.close}>
              <CloseIcon />
            </View>
          </View>

          <View style={styles.statusRow}>
            <View style={[styles.dot, bus.stopped && styles.dotStopped]} />
            <Text style={styles.status}>
              {bus.stopped ? 'Detenido' : `En ruta · ${Math.round(bus.speedKmh)} km/h`}
            </Text>
          </View>

          {bus.nextStop && (
            <>
              <View style={styles.divider} />

              <View style={styles.stopRow}>
                <Text style={styles.stopLabel}>Próxima parada</Text>
                <Text style={styles.stopName} numberOfLines={1}>
                  {bus.nextStop.stop.name}
                </Text>
              </View>

              <Text style={styles.distance}>
                {formatDistance(bus.nextStop.distance)} ·{' '}
                {estimateEtaMinutes(bus.nextStop.distance)} min aprox.
              </Text>
            </>
          )}
        </View>

        <View style={styles.caret} />
      </View>
    </Marker>
  );
}

function formatDistance(meters: Meters) {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`;
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    wrapper: {
      alignItems: 'center',
    },
    card: {
      width: 236,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 20,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.97)',
      shadowColor: '#000000',
      shadowOpacity: 0.18,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    lineBadge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 7,
      backgroundColor: dark ? '#64ACFF' : '#1B63D6',
    },
    lineBadgeText: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.3,
      color: '#FFFFFF',
    },
    title: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    close: {
      padding: 2,
    },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 8,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#22A06B',
    },
    dotStopped: {
      backgroundColor: '#E08A00',
    },
    status: {
      fontSize: 12.5,
      color: dark ? 'rgba(255, 255, 255, 0.8)' : 'rgba(0, 0, 0, 0.55)',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(0, 0, 0, 0.12)',
      marginVertical: 10,
    },
    stopRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 10,
    },
    stopLabel: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    stopName: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    distance: {
      marginTop: 2,
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    caret: {
      width: 16,
      height: 16,
      marginTop: -8,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.97)',
      transform: [{ rotate: '45deg' }],
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
