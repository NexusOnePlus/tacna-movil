import { BusIcon } from '@/components/icons/bus-icon';
import { useDark } from '@/features/settings/settings-provider';
import { Dust } from '@/features/voice/voice-motion';
import { useEffect } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Tiempo mínimo visible para que el cálculo no sea solo un parpadeo. */
export const CALCULATING_MIN_MS = 1100;

/**
 * Pantalla de espera mientras se arma el viaje (voz o planificador).
 * Se usa sobre el mismo fondo del panel de voz.
 */
export function CalculatingRoute({ destination }: { destination?: string }) {
  const dark = useDark();
  const insets = useSafeAreaInsets();
  const styles = dark ? darkStyles : lightStyles;
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);
  const dots = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }),
      -1,
      false
    );
    dots.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.linear }),
      -1,
      false
    );
  }, [pulse, dots, reduced]);

  const ring = useAnimatedStyle(() => ({
    opacity: 1 - pulse.value,
    transform: [{ scale: 0.82 + pulse.value * 0.62 }],
  }));
  const dot0 = useAnimatedStyle(() => {
    const phase = dots.value % 1;
    return { opacity: 0.25 + 0.75 * (1 - Math.abs(phase * 2 - 1)) };
  });
  const dot1 = useAnimatedStyle(() => {
    const phase = (dots.value + 0.33) % 1;
    return { opacity: 0.25 + 0.75 * (1 - Math.abs(phase * 2 - 1)) };
  });
  const dot2 = useAnimatedStyle(() => {
    const phase = (dots.value + 0.66) % 1;
    return { opacity: 0.25 + 0.75 * (1 - Math.abs(phase * 2 - 1)) };
  });

  return (
    <View
      style={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <Text style={styles.eyebrow}>Buscando ruta</Text>
      <View style={styles.center}>
        <View style={styles.pulseWrap}>
          <Animated.View style={[styles.ring, ring]} />
          <View style={styles.badge}>
            <BusIcon
              size={36}
              color={dark ? '#F5F5F7' : '#FFFFFF'}
              detailColor={dark ? '#141417' : '#1B63D6'}
            />
          </View>
        </View>
        <Text style={styles.title}>Calculando ruta…</Text>
        <Text style={styles.subtitle}>
          {destination
            ? `Buscando los buses para llegar a ${destination}.`
            : 'Buscando los buses para tu viaje.'}
        </Text>
        <View style={styles.dots}>
          <Animated.View style={[styles.dot, dot0]} />
          <Animated.View style={[styles.dot, dot1]} />
          <Animated.View style={[styles.dot, dot2]} />
        </View>
      </View>
    </View>
  );
}

/** Versión modal para pantallas sin el fondo del panel de voz (planificador). */
export function CalculatingRouteOverlay({
  visible,
  destination,
}: {
  visible: boolean;
  destination?: string;
}) {
  const dark = useDark();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => {}}>
      <View style={[overlayStyles.backdrop, { backgroundColor: dark ? '#09090B' : '#F3F0EA' }]}>
        <Dust dark={dark} />
        <CalculatingRoute destination={destination} />
      </View>
    </Modal>
  );
}

const overlayStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
});

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    content: {
      flex: 1,
      paddingHorizontal: 24,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 14,
    },
    pulseWrap: {
      width: 108,
      height: 108,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    ring: {
      position: 'absolute',
      width: 108,
      height: 108,
      borderRadius: 54,
      borderWidth: 2,
      borderColor: '#1B63D6',
    },
    badge: {
      width: 76,
      height: 76,
      borderRadius: 38,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#1B63D6',
    },
    title: {
      fontSize: 26,
      fontWeight: '700',
      textAlign: 'center',
      color: dark ? '#F5F5F7' : '#010101',
    },
    subtitle: {
      maxWidth: 300,
      fontSize: 15,
      lineHeight: 21,
      textAlign: 'center',
      color: dark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.55)',
    },
    dots: {
      flexDirection: 'row',
      gap: 7,
      marginTop: 6,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#1B63D6',
    },
  });

const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
