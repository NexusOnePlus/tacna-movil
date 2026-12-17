import { useDark } from '@/features/settings/settings-provider';
import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { CloseIcon } from '@/components/icons/close-icon';
import type { Place } from '@/domain/place';
import type { Trip, TripLeg } from '@/domain/trip-planner';
import { readableInk } from '@/lib/color';
import { distanceBetween } from '@/lib/geo';

import { selectTrip, type ActiveTrip } from './trip-store';

const BUS_SPEED_M_PER_MIN = 333.3; // 20 km/h
const WALK_SPEED_M_PER_MIN = 80;
const TRANSFER_MINUTES = 3;

type TripPanelProps = {
  trip: ActiveTrip;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

/** Panel flotante con las opciones del viaje calculado. */
export function TripPanel({ trip, onClose, blurTarget }: TripPanelProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const selected = trip.trips[trip.selected];

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(160)}
      style={styles.panel}
    >
      <BlurView
        intensity={70}
        tint={dark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tint} pointerEvents="none" />

      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>Viaje</Text>
          <Text style={styles.title} numberOfLines={1}>
            {trip.origin.name} → {trip.destination.name}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar viaje"
          hitSlop={8}
          onPress={onClose}
          style={styles.close}
        >
          <CloseIcon size={12} color={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.5)'} />
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.options}
      >
        {trip.trips.map((option, index) => (
          <Option
            key={index}
            option={option}
            origin={trip.origin}
            destination={trip.destination}
            active={index === trip.selected}
            onPress={() => selectTrip(index)}
          />
        ))}
      </ScrollView>

      {selected && <Detail option={selected} origin={trip.origin} destination={trip.destination} />}
    </Animated.View>
  );
}

function Option({
  option,
  origin,
  destination,
  active,
  onPress,
}: {
  option: Trip;
  origin: Place;
  destination: Place;
  active: boolean;
  onPress: () => void;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const totals = tripTotals(option, origin, destination);

  return (
    <Pressable
      onPress={onPress}
      accessibilityState={{ selected: active }}
      style={[styles.option, active && styles.optionActive]}
    >
      <View style={styles.badges}>
        {option.kind === 'direct' ? (
          <Badge route={option.leg} />
        ) : (
          <>
            <Badge route={option.first} />
            <Text style={[styles.plus, active && styles.textActive]}>+</Text>
            <Badge route={option.second} />
          </>
        )}
      </View>
      <Text style={[styles.optionKind, active && styles.textActive]}>
        {option.kind === 'direct' ? 'Directo' : 'Transbordo'}
      </Text>
      <Text style={[styles.optionTime, active && styles.textActive]}>≈ {totals.minutes} min</Text>
    </Pressable>
  );
}

function Badge({ route }: { route: TripLeg }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const color = route.route.color ?? '#1B63D6';
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={[styles.badgeText, { color: readableInk(color) }]}>{route.route.shortName}</Text>
    </View>
  );
}

function Detail({
  option,
  origin,
  destination,
}: {
  option: Trip;
  origin: Place;
  destination: Place;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const totals = tripTotals(option, origin, destination);

  if (option.kind === 'direct') {
    return (
      <View style={styles.detail}>
        <Text style={styles.step} numberOfLines={2}>
          Camina {formatMeters(totals.walkToBoard)} a {option.leg.board.name} · ruta{' '}
          {option.leg.route.shortName} · baja en {option.leg.alight.name} · camina{' '}
          {formatMeters(totals.walkFromAlight)}
        </Text>
        <Text style={styles.total}>
          ≈ {totals.minutes} min · {formatKm(totals.walk + totals.ride)} · sin espera
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.detail}>
      <Text style={styles.step} numberOfLines={3}>
        Camina {formatMeters(totals.walkToBoard)} a {option.first.board.name} ·{' '}
        {option.first.route.shortName} hasta {option.first.alight.name} · camina{' '}
        {formatMeters(totals.walkToSecond)} · {option.second.route.shortName} hasta{' '}
        {option.second.alight.name} · camina {formatMeters(totals.walkFromAlight)}
      </Text>
      <Text style={styles.total}>
        ≈ {totals.minutes} min · {formatKm(totals.walk + totals.ride)} · 1 transbordo
      </Text>
    </View>
  );
}

function tripTotals(trip: Trip, origin: Place, destination: Place) {
  if (trip.kind === 'direct') {
    const walkToBoard = distanceBetween(origin.location, trip.leg.board.location);
    const walkFromAlight = distanceBetween(trip.leg.alight.location, destination.location);
    const walk = walkToBoard + walkFromAlight;
    return {
      walkToBoard,
      walkFromAlight,
      walkToSecond: 0,
      walk,
      ride: trip.leg.rideMeters,
      minutes: minutes(walk, trip.leg.rideMeters, 0),
    };
  }

  const walkToBoard = distanceBetween(origin.location, trip.first.board.location);
  const walkToSecond = distanceBetween(trip.first.alight.location, trip.second.board.location);
  const walkFromAlight = distanceBetween(trip.second.alight.location, destination.location);
  const walk = walkToBoard + walkToSecond + walkFromAlight;
  const ride = trip.first.rideMeters + trip.second.rideMeters;

  return {
    walkToBoard,
    walkFromAlight,
    walkToSecond,
    walk,
    ride,
    minutes: minutes(walk, ride, 1),
  };
}

function minutes(walk: number, ride: number, transfers: number): number {
  return Math.max(
    1,
    Math.round(
      walk / WALK_SPEED_M_PER_MIN + ride / BUS_SPEED_M_PER_MIN + transfers * TRANSFER_MINUTES
    )
  );
}

function formatMeters(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatKm(meters: number): string {
  return `${(meters / 1000).toFixed(1)} km`;
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    panel: {
      alignSelf: 'stretch',
      borderRadius: 28,
      overflow: 'hidden',
      padding: 14,
      gap: 10,
    },
    tint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.45)',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    headerText: {
      flex: 1,
      gap: 1,
    },
    eyebrow: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    title: {
      fontSize: 16,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    close: {
      width: 30,
      height: 30,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.07)',
    },
    options: {
      gap: 8,
      paddingVertical: 2,
    },
    option: {
      width: 132,
      padding: 10,
      borderRadius: 16,
      gap: 4,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.65)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(0, 0, 0, 0.12)',
    },
    optionActive: {
      backgroundColor: dark ? '#1265D6' : '#010101',
      borderColor: dark ? '#F5F5F7' : '#010101',
    },
    badges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    badge: {
      minWidth: 30,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
      alignItems: 'center',
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '700',
    },
    plus: {
      fontSize: 11,
      fontWeight: '700',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    optionKind: {
      fontSize: 11,
      fontWeight: '600',
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    optionTime: {
      fontSize: 14,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    textActive: {
      color: '#FFFFFF',
    },
    detail: {
      gap: 4,
    },
    step: {
      fontSize: 12,
      lineHeight: 17,
      color: dark ? 'rgba(255, 255, 255, 0.94)' : 'rgba(0, 0, 0, 0.65)',
    },
    total: {
      fontSize: 12,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
