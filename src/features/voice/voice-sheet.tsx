import { useDark } from '@/features/settings/settings-provider';
import { remember } from '@/features/places/recent';
import { BlurView } from 'expo-blur';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import {
  useRef,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseIcon } from '@/components/icons/close-icon';
import { Wave, Dust } from './voice-motion';
import { MicIcon } from '@/components/icons/mic-icon';
import type { Place } from '@/domain/place';
import { planTrips } from '@/domain/trip-planner';
import { useRoutes } from '@/features/transit/use-routes';
import { CALCULATING_MIN_MS, CalculatingRoute } from '@/features/trips/calculating-route';
import { openTrip } from '@/features/trips/trip-store';
import { useServices } from '@/services/services-provider';

import { matchPlaces } from './match-place';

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
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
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
  /** Destino que se está calculando; mientras tanto se muestra la pantalla de espera. */
  const [calculating, setCalculating] = useState<Place | null>(null);

  const level = useSharedValue(0);
  useSpeechRecognitionEvent('volumechange', ({ value }) => {
    level.value = Math.min(1, Math.max(0, value / 9));
  });

  const session = useRef(0);
  const invalidate = useCallback(() => {
    session.current += 1;
  }, []);
  const start = useCallback(async () => {
    const attempt = ++session.current;
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (session.current !== attempt) return;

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
      volumeChangeEventOptions: { enabled: true },
      interimResults: true,
      continuous: false,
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
      invalidate();
      ExpoSpeechRecognitionModule.stop();
    };
  }, [visible, start, invalidate]);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript?.trim() ?? '';
    if (text) setTranscript(text);
    if (event.isFinal) {
      setListening(false);
      ExpoSpeechRecognitionModule.stop();
    }
  });
  useSpeechRecognitionEvent('error', (event) => {
    const code = String(event.error);
    setListening(false);
    if (code === 'no-speech' || code === 'aborted') return;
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
    if (calculating) return;
    ExpoSpeechRecognitionModule.stop();
    onClose();
  }

  const matches = useMemo(
    () => (listening ? [] : matchPlaces(transcript, places)),
    [listening, transcript, places]
  );
  const selected =
    matches.find((place) => place.id === selectedId) ?? (matches.length === 1 ? matches[0] : null);

  async function send() {
    if (!selected || calculating) return;
    remember(selected);
    ExpoSpeechRecognitionModule.stop();
    setCalculating(selected);
    const startedAt = Date.now();

    let origin: Place | null = null;
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.granted) {
      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        origin = {
          id: 'current-location',
          name: 'Mi ubicación',
          category: 'servicio',
          address: 'Ubicación actual',
          location: [position.coords.longitude, position.coords.latitude],
        };
      } catch {
        // Sin GPS se cae al formulario.
      }
    }

    const trips = origin ? planTrips(routes, origin.location, selected.location) : [];
    const remaining = Math.max(0, startedAt + CALCULATING_MIN_MS - Date.now());
    await new Promise<void>((resolve) => {
      setTimeout(resolve, remaining);
    });

    if (origin && trips.length > 0) {
      openTrip(origin, selected, trips);
    } else {
      router.push({ pathname: '/planificar', params: { destino: selected.id } });
    }
    onClose();
    setCalculating(null);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View style={styles.backdrop}>
        <BlurView
          intensity={60}
          tint={dark ? 'dark' : 'light'}
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={blurTarget}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.tint} pointerEvents="none" />
        {visible && <Dust dark={dark} />}

        {calculating ? (
          <CalculatingRoute destination={calculating.name} />
        ) : (
        <View
          style={[
            styles.content,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.eyebrow}>Buscar por voz</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={8}
              onPress={close}
              style={styles.close}
            >
              <CloseIcon
                size={13}
                color={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.55)'}
              />
            </Pressable>
          </View>

          <ScrollView nestedScrollEnabled contentContainerStyle={styles.body}>
            <Text style={styles.hint}>
              {listening
                ? 'Escuchando. Di el lugar.'
                : transcript
                  ? 'Destino detectado'
                  : 'Toca el micrófono y di a dónde vas.'}
            </Text>

            {transcript ? (
              <View
                accessible
                accessibilityLabel={transcript}
                style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}
              >
                {transcript.split(/\s+/).map((word, index) => (
                  <Animated.Text
                    key={index + '-' + word}
                    entering={FadeInUp.duration(230).delay(Math.min(index * 25, 150))}
                    style={styles.transcript}
                  >
                    {word + ' '}
                  </Animated.Text>
                ))}
              </View>
            ) : (
              <Text style={[styles.transcript, styles.transcriptEmpty]}>
                “Llévame a la plaza de armas”
              </Text>
            )}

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
              <Animated.View entering={FadeInUp.duration(260)} style={styles.matches}>
                <Text style={styles.matchesTitle}>
                  {matches.length === 1 ? 'Destino' : 'Elige tu destino'}
                </Text>
                <ScrollView nestedScrollEnabled style={styles.matchList} bounces={false}>
                  {matches.map((place) => {
                    const active = place.id === selected?.id;
                    return (
                      <Pressable
                        key={place.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        onPress={() => setSelectedId(place.id)}
                        style={[styles.match, active && styles.matchActive]}
                      >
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
              </Animated.View>
            )}

            {!listening && transcript.length > 0 && matches.length === 0 && (
              <Text style={styles.emptyMatch}>
                {places.length
                  ? 'No encontré ese lugar. Prueba con otro nombre.'
                  : 'Catálogo pendiente de descarga en Ajustes.'}
              </Text>
            )}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={listening ? 'Detener' : 'Hablar'}
            onPress={toggle}
            style={{
              alignSelf: 'center',
              alignItems: 'center',
              justifyContent: 'center',
              height: 68,
              width: 84,
              marginBottom: 12,
            }}
          >
            {listening ? (
              <Wave dark={dark} level={level} />
            ) : (
              <MicIcon size={30} color={dark ? 'white' : 'black'} />
            )}
          </Pressable>
          {matches.length > 0 && (
            <View style={styles.actions}>
              <Pressable
                onPress={() => void send()}
                disabled={!selected}
                style={[styles.primary, !selected && styles.primaryDisabled]}
              >
                <Text style={styles.primaryText}>Ver rutas</Text>
              </Pressable>
            </View>
          )}

          <Text style={styles.footnote}>
            Reconocimiento de voz del dispositivo. La disponibilidad sin conexión depende del
            dispositivo.
          </Text>
        </View>
        )}
      </View>
    </Modal>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
    },
    tint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: dark ? '#000000' : '#FFFFFF',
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
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    close: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.07)',
    },
    body: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      paddingVertical: 18,
    },
    hint: {
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    transcript: {
      fontSize: 26,
      fontWeight: '700',
      lineHeight: 32,
      textAlign: 'center',
      color: dark ? '#F5F5F7' : '#010101',
    },
    transcriptEmpty: {
      fontSize: 18,
      fontWeight: '500',
      lineHeight: 24,
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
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
      color: dark ? '#FFC46B' : '#8A4B00',
    },
    errorAction: {
      fontSize: 13,
      fontWeight: '700',
      color: dark ? '#FFC46B' : '#8A4B00',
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
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    matchList: {
      maxHeight: 190,
    },
    match: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.55)',
      marginBottom: 6,
    },
    matchActive: {
      backgroundColor: dark ? '#F5F5F7' : '#010101',
    },
    matchName: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    matchNameActive: {
      color: dark ? '#09090B' : '#FFFFFF',
    },
    matchMeta: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    matchMetaActive: {
      color: dark ? '#555555' : 'rgba(255, 255, 255, 0.7)',
    },
    emptyMatch: {
      fontSize: 13,
      textAlign: 'center',
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    actions: {
      flexDirection: 'row',
      gap: 10,
    },
    primary: {
      flex: 1,
      height: 50,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#F5F5F7' : '#010101',
    },
    primaryDisabled: {
      opacity: 0.35,
    },
    primaryText: {
      fontSize: 15,
      fontWeight: '700',
      color: dark ? '#09090B' : '#FFFFFF',
    },
    footnote: {
      paddingTop: 10,
      fontSize: 11,
      textAlign: 'center',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
