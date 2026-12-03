import { BlurView } from 'expo-blur';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseIcon } from '@/components/icons/close-icon';
import { MicIcon } from '@/components/icons/mic-icon';
import type { Place } from '@/domain/place';
import { planTrips } from '@/domain/trip-planner';
import { useRoutes } from '@/features/transit/use-routes';
import { openTrip } from '@/features/trips/trip-store';
import { useServices } from '@/services/services-provider';

import { matchPlaces } from './match-place';

const ACCENT = '#1B63D6';

type VoiceSheetProps = {
  visible: boolean;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

/**
 * Panel de voz a pantalla completa. Usa el reconocimiento del dispositivo,
 * transcribe en vivo y propone lugares de Tacna para abrir el planificador.
 */
export function VoiceSheet({ visible, onClose, blurTarget }: VoiceSheetProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { places: repository } = useServices();
  const { routes } = useRoutes();

  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pulse = useSharedValue(1);

  const start = useCallback(async () => {
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();

    setTranscript('');
    setError(null);
    setSelectedId(null);
    setPermissionDenied(false);

    if (!permission.granted) {
      setPermissionDenied(true);
      setError('Necesito permiso para usar el micrófono.');
      return;
    }

    ExpoSpeechRecognitionModule.start({
      lang: 'es-PE',
      interimResults: true,
      continuous: true,
      maxAlternatives: 1,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    repository
      .listPlaces()
      .then((items) => !cancelled && setPlaces(items))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [repository]);

  useEffect(() => {
    if (!visible) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }

    // El setState de start() ocurre después del permiso, no en el cuerpo del efecto.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void start();

    return () => {
      ExpoSpeechRecognitionModule.stop();
    };
  }, [visible, start]);

  useEffect(() => {
    pulse.value = listening
      ? withRepeat(withTiming(1.3, { duration: 900 }), -1, true)
      : withTiming(1, { duration: 200 });
  }, [listening, pulse]);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript?.trim() ?? '';
    if (text) setTranscript(text);
  });
  useSpeechRecognitionEvent('error', (event) => {
    const code = String(event.error);
    if (code === 'no-speech' || code === 'aborted') return;
    setListening(false);
    setError(event.message || 'No se pudo escuchar. Intenta de nuevo.');
  });

  function toggle() {
    if (listening) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    void start();
  }

  function close() {
    ExpoSpeechRecognitionModule.stop();
    onClose();
  }

  const matches = useMemo(() => matchPlaces(transcript, places), [transcript, places]);
  const selected = matches.find((place) => place.id === selectedId) ?? matches[0] ?? null;

  async function send() {
    if (!selected) return;
    ExpoSpeechRecognitionModule.stop();
    onClose();

    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.granted) {
      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const origin: Place = {
          id: 'current-location',
          name: 'Mi ubicación',
          category: 'servicio',
          address: 'Ubicación actual',
          location: [position.coords.longitude, position.coords.latitude],
        };
        const trips = planTrips(routes, origin.location, selected.location);
        if (trips.length > 0) {
          openTrip(origin, selected, trips);
          return;
        }
      } catch {
        // Sin GPS se cae al formulario.
      }
    }

    router.push({ pathname: '/planificar', params: { destino: selected.id } });
  }

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: listening ? 0.35 : 0,
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={styles.backdrop}>
        <BlurView
          intensity={60}
          tint="light"
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={blurTarget}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tint} pointerEvents="none" />

        <View
          style={[
            styles.content,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 },
          ]}>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Buscar por voz</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              onPress={close}
              style={styles.close}>
              <CloseIcon size={13} color="rgba(0, 0, 0, 0.55)" />
            </Pressable>
          </View>

          <View style={styles.body}>
            <View style={styles.micWrap}>
              <Animated.View style={[styles.pulse, pulseStyle]} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={listening ? 'Detener' : 'Hablar'}
                onPress={toggle}
                style={styles.mic}>
                <MicIcon size={32} />
              </Pressable>
            </View>

            <Text style={styles.hint}>
              {listening
                ? 'Escuchando. Di el lugar.'
                : transcript
                  ? 'Esto entendí:'
                  : 'Toca el micrófono y di a dónde vas.'}
            </Text>

            <Text style={[styles.transcript, !transcript && styles.transcriptEmpty]}>
              {transcript || 'Por ejemplo: “llévame a la plaza de armas”'}
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
                {permissionDenied && (
                  <Pressable onPress={() => Linking.openSettings()}>
                    <Text style={styles.errorAction}>Abrir ajustes</Text>
                  </Pressable>
                )}
              </View>
            )}

            {matches.length > 0 && (
              <View style={styles.matches}>
                <Text style={styles.matchesTitle}>¿A cuál te refieres?</Text>
                <ScrollView style={styles.matchList} bounces={false}>
                  {matches.map((place) => {
                    const active = place.id === selected?.id;
                    return (
                      <Pressable
                        key={place.id}
                        onPress={() => setSelectedId(place.id)}
                        style={[styles.match, active && styles.matchActive]}>
                        <Text style={[styles.matchName, active && styles.matchNameActive]}>
                          {place.name}
                        </Text>
                        <Text style={[styles.matchMeta, active && styles.matchMetaActive]}>
                          {place.address}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {!listening && transcript.length > 0 && matches.length === 0 && (
              <Text style={styles.emptyMatch}>No encontré ese lugar. Prueba con otro nombre.</Text>
            )}
          </View>

          <View style={styles.actions}>
            <Pressable onPress={close} style={styles.secondary}>
              <Text style={styles.secondaryText}>Cancelar</Text>
            </Pressable>
            <Pressable
              onPress={() => void send()}
              disabled={!selected}
              style={[styles.primary, !selected && styles.primaryDisabled]}>
              <Text style={styles.primaryText}>Enviar</Text>
            </Pressable>
          </View>

          <Text style={styles.footnote}>
            Reconocimiento de voz del dispositivo. La transcripción no sale de tu teléfono.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  tint: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(245, 244, 240, 0.72)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: 'rgba(0, 0, 0, 0.45)',
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.07)',
  },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
  },
  micWrap: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pulse: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: ACCENT,
  },
  mic: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
  },
  hint: {
    fontSize: 14,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  transcript: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    textAlign: 'center',
    color: '#010101',
  },
  transcriptEmpty: {
    fontSize: 18,
    fontWeight: '500',
    lineHeight: 24,
    color: 'rgba(0, 0, 0, 0.4)',
  },
  errorBox: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(214, 128, 30, 0.14)',
  },
  errorText: {
    fontSize: 13,
    textAlign: 'center',
    color: '#8A4B00',
  },
  errorAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#8A4B00',
  },
  matches: {
    alignSelf: 'stretch',
    gap: 6,
    marginTop: 4,
  },
  matchesTitle: {
    paddingHorizontal: 8,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: 'rgba(0, 0, 0, 0.4)',
  },
  matchList: {
    maxHeight: 190,
  },
  match: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    marginBottom: 6,
  },
  matchActive: {
    backgroundColor: '#010101',
  },
  matchName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#010101',
  },
  matchNameActive: {
    color: '#FFFFFF',
  },
  matchMeta: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  matchMetaActive: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  emptyMatch: {
    fontSize: 13,
    textAlign: 'center',
    color: 'rgba(0, 0, 0, 0.5)',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondary: {
    height: 50,
    paddingHorizontal: 22,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  secondaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#010101',
  },
  primary: {
    flex: 1,
    height: 50,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#010101',
  },
  primaryDisabled: {
    opacity: 0.35,
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footnote: {
    paddingTop: 10,
    fontSize: 11,
    textAlign: 'center',
    color: 'rgba(0, 0, 0, 0.4)',
  },
});
