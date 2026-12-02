import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { BusIcon } from '@/components/icons/bus-icon';
import { CloseIcon } from '@/components/icons/close-icon';
import type { TrackedBus } from '@/domain/bus-tracker';
import { BUS_TYPE_LABEL } from '@/domain/fleet';
import type { BusRoute } from '@/domain/transit';

const ACCENT = '#1B63D6';

type BusCardPanelProps = {
  route: BusRoute;
  /** Bus en vivo de la ruta, si está reportando. */
  bus: TrackedBus | undefined;
  onStops: () => void;
  onFleet: () => void;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

/**
 * Reemplaza al buscador cuando hay un bus elegido en la pestaña Rutas.
 * Dos salidas: la lista de paraderos o el mapa con la flota en vivo.
 */
export function BusCardPanel({
  route,
  bus,
  onStops,
  onFleet,
  onClose,
  blurTarget,
}: BusCardPanelProps) {
  const color = route.color ?? ACCENT;

  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(160)}
      style={styles.panel}>
      <BlurView
        intensity={70}
        tint="light"
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tint} pointerEvents="none" />

      <View style={styles.content}>
        <View style={[styles.icon, { backgroundColor: color }]}>
          <BusIcon size={30} color="#FFFFFF" detailColor="#010101" />
        </View>

        <View style={styles.text}>
          <Text style={styles.eyebrow}>Bus en servicio</Text>
          <Text style={styles.title} numberOfLines={1}>
            {route.shortName} · {route.longName}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {bus
              ? [bus.plate, bus.busType ? BUS_TYPE_LABEL[bus.busType] : null]
                  .filter(Boolean)
                  .join(' · ')
              : 'Sin señal en vivo todavía'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar bus"
          hitSlop={8}
          onPress={onClose}
          style={styles.close}>
          <CloseIcon size={12} color="rgba(0, 0, 0, 0.5)" />
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onStops}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}>
          <Text style={styles.actionText}>Paraderos</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onFleet}
          style={({ pressed }) => [
            styles.action,
            styles.actionPrimary,
            pressed && styles.actionPressed,
          ]}>
          <Text style={[styles.actionText, styles.actionTextPrimary]}>Flota RT</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'stretch',
    borderRadius: 30,
    overflow: 'hidden',
    padding: 16,
    gap: 14,
  },
  tint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(0, 0, 0, 0.4)',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#010101',
  },
  meta: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  close: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.07)',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  action: {
    flex: 1,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.14)',
  },
  actionPrimary: {
    backgroundColor: '#010101',
    borderColor: '#010101',
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#010101',
  },
  actionTextPrimary: {
    color: '#FFFFFF',
  },
});
