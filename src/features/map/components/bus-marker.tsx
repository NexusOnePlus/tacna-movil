import { Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

import { BusIcon } from '@/components/icons/bus-icon';
import type { LngLat } from '@/lib/geo';

type BusMarkerProps = {
  position: LngLat;
  bearing: number;
  stopped: boolean;
  onPress?: () => void;
};

const BADGE_SIZE = 46;

export function BusMarker({ position, bearing, stopped, onPress }: BusMarkerProps) {
  return (
    <Marker lngLat={position} anchor="center" onPress={onPress}>
      <View style={styles.wrapper}>
        <View style={[styles.needleLayer, { transform: [{ rotate: `${bearing}deg` }] }]}>
          <View style={styles.needle} />
        </View>

        <View style={[styles.badge, stopped && styles.badgeStopped]}>
          <BusIcon size={24} color="#FFFFFF" detailColor="#1B63D6" />
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleLayer: {
    position: 'absolute',
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
  },
  needle: {
    marginTop: -13,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#1B63D6',
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    backgroundColor: '#1B63D6',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',

    shadowColor: '#000000',
    shadowOpacity: 0.22,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  badgeStopped: {
    backgroundColor: '#0F4FB0',
  },
});
