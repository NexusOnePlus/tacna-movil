import { useDark } from '@/features/settings/settings-provider';
import { Recent, remember } from '@/features/places/recent';
import * as Location from 'expo-location';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowLeftIcon } from '@/components/icons/arrow-left-icon';
import { LocateIcon } from '@/components/icons/locate-icon';
import { SearchIcon } from '@/components/icons/search-icon';
import { matchesPlace, PLACE_CATEGORY_LABEL, type Place, type PlaceCategory } from '@/domain/place';
import { planTrips, type Trip, type TripLeg } from '@/domain/trip-planner';
import {
  cancelMapPick,
  clearMapPick,
  startMapPick,
  useMapPick,
} from '@/features/places/map-pick';
import { useRoutes } from '@/features/transit/use-routes';
import { CALCULATING_MIN_MS, CalculatingRouteOverlay } from '@/features/trips/calculating-route';
import { openTrip } from '@/features/trips/trip-store';
import { readableInk } from '@/lib/color';
import { distanceBetween } from '@/lib/geo';
import { useServices } from '@/services/services-provider';

const ACCENT = '#1B63D6';

const CATEGORY_COLOR: Record<PlaceCategory, string> = {
  terminal: '#1B63D6',
  plaza: '#22A06B',
  mercado: '#D6801E',
  salud: '#D64545',
  educacion: '#6B4FD6',
  banco: '#0E8C8C',
  ocio: '#C24A9A',
  servicio: '#6B7280',
};

type Picking = 'origin' | 'destination' | null;

/** Buscador completo: origen, destino y qué buses tomar. */
export function TripPlannerScreen() {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { places: repository } = useServices();
  const { destino } = useLocalSearchParams<{ destino?: string }>();
  const { routes } = useRoutes();

  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const autoLocated = useRef(false);
  const autoSearched = useRef(false);
  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [picking, setPicking] = useState<Picking>(null);
  const [limit, setLimit] = useState(40);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<readonly Trip[] | null>(null);
  const [searched, setSearched] = useState(false);
  /** Flujo de voz: se muestra "Calculando ruta" hasta abrir el viaje o fallar. */
  const [calculating, setCalculating] = useState(Boolean(destino));
  const [placesLoaded, setPlacesLoaded] = useState(false);
  const voiceStartedAt = useRef(0);
  const alive = useRef(true);
  const mapPick = useMapPick();

  /* eslint-disable react-hooks/set-state-in-effect -- aplicar el punto elegido en el mapa es una respuesta externa */
  useEffect(() => {
    if (!mapPick.picked) return;
    const { field, place } = mapPick.picked;
    if (field === 'origin') setOrigin(place);
    else setDestination(place);
    setPicking(null);
    setQuery('');
    setResults(null);
    setSearched(false);
    clearMapPick();
  }, [mapPick.picked]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Al salir del buscador se descarta cualquier punto pendiente del mapa.
  useEffect(() => {
    alive.current = true;
    voiceStartedAt.current = Date.now();
    return () => {
      alive.current = false;
      cancelMapPick();
      clearMapPick();
    };
  }, []);

  const pickOnMap = (field: Exclude<Picking, null>) => {
    Keyboard.dismiss();
    startMapPick(field);
    router.push('/');
  };

  useEffect(() => {
    let cancelled = false;

    repository
      .listPlaces()
      .then((items) => {
        if (cancelled) return;
        setPlaces(items);
        setPlacesLoaded(true);
        if (destino) {
          const place = items.find((item) => item.id === destino);
          if (place) setDestination(place);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setPlacesLoaded(true);
        setPlacesError(cause instanceof Error ? cause.message : String(cause));
      });

    return () => {
      cancelled = true;
    };
  }, [repository, destino]);

  const pickerPlaces = useMemo(
    () => (picking ? places.filter((place) => matchesPlace(place, query)) : []),
    [places, picking, query]
  );

  const selectPlace = (place: Place) => {
    remember(place);
    if (picking === 'origin') setOrigin(place);
    if (picking === 'destination') setDestination(place);
    setPicking(null);
    setQuery('');
    setResults(null);
    setSearched(false);
  };

  const openingPicker = (field: Exclude<Picking, null>) => {
    setLimit(40);
    setPicking(field);
    setQuery('');
  };

  const locate = useCallback(async (auto = false) => {
    setLocating(true);
    setLocationError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationError('Necesito permiso de ubicación para usar tu posición.');
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const place: Place = {
        id: 'current-location',
        name: 'Mi ubicación',
        category: 'servicio',
        address: 'Ubicación actual',
        location: [position.coords.longitude, position.coords.latitude],
      };

      setOrigin((current) => (auto && current ? current : place));
      setResults(null);
      setSearched(false);
    } catch {
      setLocationError('No se pudo obtener la ubicación. Revisa el GPS.');
    } finally {
      setLocating(false);
    }
  }, []);

  // Al abrir el planificador, el origen es la ubicación actual.
  useEffect(() => {
    if (autoLocated.current) return;
    autoLocated.current = true;
    // El setState de locate() ocurre después del permiso, no en el cuerpo del efecto.
    void locate(true);
  }, [locate]);

  const swap = () => {
    setOrigin(destination);
    setDestination(origin);
    setResults(null);
    setSearched(false);
  };

  const search = useCallback(() => {
    if (!origin || !destination) return;

    const trips = planTrips(routes, origin.location, destination.location);
    setResults(trips);
    setSearched(true);

    if (trips.length > 0) {
      openTrip(origin, destination, trips);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  }, [origin, destination, routes, router]);

  // Voz: destino + ubicación actual -> calcular y abrir el viaje sin pasar por el formulario.
  useEffect(() => {
    if (autoSearched.current || !destino || !origin || !destination) return;
    autoSearched.current = true;
    setCalculating(true);
    const trips = planTrips(routes, origin.location, destination.location);
    const remaining = Math.max(0, voiceStartedAt.current + CALCULATING_MIN_MS - Date.now());
    setTimeout(() => {
      if (!alive.current) return;
      if (trips.length > 0) {
        openTrip(origin, destination, trips);
        if (router.canGoBack()) router.back();
        else router.replace('/');
        return;
      }
      setResults(trips);
      setSearched(true);
      setCalculating(false);
    }, remaining);
  }, [destino, origin, destination, routes, router]);

  const samePlace = Boolean(origin && destination && origin.id === destination.id);
  const routesWithStops = routes.filter((route) => route.stops.length > 0).length;
  const showCalculating =
    calculating && !placesError && !locationError && !(placesLoaded && !destination);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={8}
            onPress={() => router.back()}
            style={styles.back}
          >
            <ArrowLeftIcon />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>Buscador</Text>
            <Text style={styles.title}>¿A dónde vas?</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Field
            label="Origen"
            value={origin?.name}
            placeholder="Elige el punto de partida"
            accent="#22A06B"
            onPress={() => openingPicker('origin')}
            onPickOnMap={() => pickOnMap('origin')}
          />
          <View style={styles.divider} />
          <Field
            label="Destino"
            value={destination?.name}
            placeholder="Elige a dónde vas"
            accent="#D64545"
            onPress={() => openingPicker('destination')}
            onPickOnMap={() => pickOnMap('destination')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Usar mi ubicación como origen"
          onPress={() => locate()}
          disabled={locating}
          style={({ pressed }) => [styles.locate, pressed && styles.rowPressed]}
        >
          <Text style={styles.locateText}>
            {locating ? 'Buscando tu ubicación…' : 'Usar mi ubicación como origen'}
          </Text>
        </Pressable>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Invertir origen y destino"
            onPress={swap}
            style={styles.secondary}
          >
            <Text style={styles.secondaryText}>Invertir</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buscar rutas"
            disabled={!origin || !destination || samePlace}
            onPress={search}
            style={({ pressed }) => [
              styles.primary,
              (!origin || !destination || samePlace) && styles.primaryDisabled,
              pressed && styles.primaryPressed,
            ]}
          >
            <Text style={styles.primaryText}>Buscar rutas</Text>
          </Pressable>
        </View>

        {placesError && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>No se pudieron cargar los lugares: {placesError}</Text>
          </View>
        )}

        {locationError && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{locationError}</Text>
          </View>
        )}

        {picking ? (
          <View style={styles.picker}>
            <View style={styles.search}>
              <SearchIcon size={20} />
              <TextInput
                style={styles.searchInput}
                value={query}
                onChangeText={(text) => {
                  setLimit(40);
                  setQuery(text);
                }}
                placeholder={picking === 'origin' ? 'Buscar origen' : 'Buscar destino'}
                placeholderTextColor={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.4)'}
                selectionColor={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.5)'}
                autoCorrect={false}
                autoFocus
                returnKeyType="search"
              />
            </View>

            <View style={styles.card}>
              {!query.trim() && <Recent places={places} select={selectPlace} />}
              {pickerPlaces.length === 0 ? (
                <Text style={styles.empty}>
                  {places.length
                    ? 'Ningún lugar coincide.'
                    : 'Catálogo pendiente de descarga en Ajustes.'}
                </Text>
              ) : (
                pickerPlaces.slice(0, limit).map((place) => (
                  <Pressable
                    key={place.id}
                    accessibilityRole="button"
                    accessibilityLabel={place.name}
                    onPress={() => selectPlace(place)}
                    style={({ pressed }) => [styles.placeRow, pressed && styles.rowPressed]}
                  >
                    <View
                      style={[styles.dot, { backgroundColor: CATEGORY_COLOR[place.category] }]}
                    />
                    <View style={styles.placeText}>
                      <Text style={styles.placeName} numberOfLines={1}>
                        {place.name}
                      </Text>
                      <Text style={styles.placeMeta} numberOfLines={1}>
                        {place.address ? place.address + ' ·' : ''}{' '}
                        {PLACE_CATEGORY_LABEL[place.category]}
                      </Text>
                    </View>
                  </Pressable>
                ))
              )}
              {pickerPlaces.length > limit && (
                <Pressable style={{ padding: 18 }} onPress={() => setLimit(limit + 40)}>
                  <Text style={styles.placeName}>Mostrar más</Text>
                </Pressable>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.results}>
            {!searched ? (
              <Text style={styles.hint}>
                Elige un origen y un destino para ver qué buses tomar.
              </Text>
            ) : samePlace ? (
              <Text style={styles.hint}>El origen y el destino son el mismo lugar.</Text>
            ) : results && results.length > 0 && origin && destination ? (
              results.map((trip, index) => (
                <TripCard
                  key={`${trip.kind}-${index}`}
                  trip={trip}
                  origin={origin}
                  destination={destination}
                />
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Sin viaje directo</Text>
                <Text style={styles.emptyText}>
                  {routesWithStops === 0
                    ? 'Las rutas no tienen paradas cargadas. Ejecuta schema/003_mobile_views.sql en Supabase y recarga la app completa.'
                    : `Hay ${routesWithStops} rutas con paradas, pero ninguna llega del origen al destino en su sentido de circulación. Prueba otro origen o destino.`}
                </Text>
              </View>
            )}
          </View>
        )}

        {!picking && (
          <Text style={styles.footnote}>
            {routes.length} {routes.length === 1 ? 'ruta cargada' : 'rutas cargadas'} · paraderos a
            menos de 700 m y transbordos a menos de 350 m.
          </Text>
        )}
      </ScrollView>
      <CalculatingRouteOverlay visible={showCalculating} destination={destination?.name} />
    </View>
  );
}

function Field({
  label,
  value,
  placeholder,
  accent,
  onPress,
  onPickOnMap,
}: {
  label: string;
  value?: string;
  placeholder: string;
  accent: string;
  onPress: () => void;
  onPickOnMap: () => void;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.fieldRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [styles.field, pressed && styles.rowPressed]}
      >
        <View style={[styles.dot, { backgroundColor: accent }]} />
        <View style={styles.fieldText}>
          <Text style={styles.fieldLabel}>{label}</Text>
          <Text style={[styles.fieldValue, !value && styles.fieldPlaceholder]} numberOfLines={1}>
            {value ?? placeholder}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Elegir ${label.toLowerCase()} en el mapa`}
        hitSlop={8}
        onPress={onPickOnMap}
        style={({ pressed }) => [styles.pickOnMap, pressed && styles.rowPressed]}
      >
        <LocateIcon size={20} color={dark ? '#64B5FF' : '#1B63D6'} />
      </Pressable>
    </View>
  );
}

function TripCard({
  trip,
  origin,
  destination,
}: {
  trip: Trip;
  origin: Place;
  destination: Place;
}) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  if (trip.kind === 'direct') {
    const walkToBoard = distanceBetween(origin.location, trip.leg.board.location);
    const walkFromAlight = distanceBetween(trip.leg.alight.location, destination.location);

    return (
      <View style={styles.card}>
        <View style={styles.tripHeader}>
          <RouteBadge leg={trip.leg} />
          <Text style={styles.tripKind}>Directo</Text>
        </View>
        <Text style={styles.tripStops} numberOfLines={3}>
          Camina {formatMeters(walkToBoard)} a {trip.leg.board.name} · sube · baja en{' '}
          {trip.leg.alight.name} · camina {formatMeters(walkFromAlight)}
        </Text>
        <Text style={styles.tripMeta}>
          {formatWalk(walkToBoard + walkFromAlight)} a pie · {formatMeters(trip.leg.rideMeters)} a
          bordo
        </Text>
      </View>
    );
  }

  const walkToFirst = distanceBetween(origin.location, trip.first.board.location);
  const walkToSecond = distanceBetween(trip.first.alight.location, trip.second.board.location);
  const walkFromSecond = distanceBetween(trip.second.alight.location, destination.location);
  const totalWalk = walkToFirst + walkToSecond + walkFromSecond;

  return (
    <View style={styles.card}>
      <View style={styles.tripHeader}>
        <RouteBadge leg={trip.first} />
        <Text style={styles.plus}>+</Text>
        <RouteBadge leg={trip.second} />
        <Text style={styles.tripKind}>Con transbordo</Text>
      </View>
      <Text style={styles.tripStops} numberOfLines={3}>
        Camina {formatMeters(walkToFirst)} a {trip.first.board.name} · {trip.first.route.shortName}{' '}
        hasta {trip.first.alight.name} · camina {formatMeters(walkToSecond)} ·{' '}
        {trip.second.route.shortName} hasta {trip.second.alight.name} · camina{' '}
        {formatMeters(walkFromSecond)}
      </Text>
      <Text style={styles.tripMeta}>
        {formatWalk(totalWalk)} a pie ·{' '}
        {formatMeters(trip.first.rideMeters + trip.second.rideMeters)} a bordo
      </Text>
    </View>
  );
}

function RouteBadge({ leg }: { leg: TripLeg }) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const color = leg.route.color ?? ACCENT;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={[styles.badgeText, { color: readableInk(color) }]}>{leg.route.shortName}</Text>
    </View>
  );
}

function formatMeters(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

function formatWalk(meters: number): string {
  return `${Math.max(1, Math.round(meters / 80))} min`;
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: dark ? '#000000' : '#F3F0EA',
    },
    content: {
      paddingHorizontal: 20,
      gap: 16,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 4,
    },
    back: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    headerText: {
      flex: 1,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    title: {
      fontSize: 30,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    card: {
      borderRadius: 22,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
      paddingHorizontal: 16,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    field: {
      flex: 1,
      minHeight: 62,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    pickOnMap: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
    },
    fieldText: {
      flex: 1,
      gap: 2,
    },
    fieldLabel: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    fieldValue: {
      fontSize: 16,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    fieldPlaceholder: {
      fontWeight: '400',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.17)' : 'rgba(0, 0, 0, 0.12)',
    },
    locate: {
      height: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.14)',
    },
    locateText: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? '#64ACFF' : ACCENT,
    },
    actions: {
      flexDirection: 'row',
      gap: 10,
    },
    secondary: {
      height: 46,
      paddingHorizontal: 18,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    secondaryText: {
      fontSize: 14,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    primary: {
      flex: 1,
      height: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? '#1265D6' : '#010101',
    },
    primaryDisabled: {
      opacity: 0.35,
    },
    primaryPressed: {
      opacity: 0.8,
    },
    primaryText: {
      fontSize: 15,
      fontWeight: '700',
      color: '#FFFFFF',
    },
    notice: {
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: 16,
      backgroundColor: 'rgba(214, 128, 30, 0.12)',
    },
    noticeText: {
      fontSize: 13,
      color: dark ? '#FFC46B' : '#8A4B00',
    },
    picker: {
      gap: 12,
    },
    search: {
      height: 50,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 14,
      borderRadius: 18,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: dark ? '#F5F5F7' : '#010101',
      paddingVertical: 0,
      includeFontPadding: false,
    },
    placeRow: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    rowPressed: {
      opacity: 0.55,
    },
    placeText: {
      flex: 1,
      gap: 2,
    },
    placeName: {
      fontSize: 15,
      fontWeight: '600',
      color: dark ? '#F5F5F7' : '#010101',
    },
    placeMeta: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    results: {
      gap: 10,
    },
    hint: {
      paddingHorizontal: 6,
      fontSize: 14,
      lineHeight: 20,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    emptyCard: {
      padding: 16,
      borderRadius: 22,
      backgroundColor: dark ? '#1C1C1E' : '#FFFFFF',
      gap: 6,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    emptyText: {
      fontSize: 13,
      lineHeight: 19,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    empty: {
      paddingVertical: 18,
      fontSize: 14,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
    tripHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingTop: 14,
      paddingBottom: 8,
    },
    badge: {
      minWidth: 40,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 10,
      alignItems: 'center',
    },
    badgeText: {
      fontSize: 13,
      fontWeight: '700',
    },
    plus: {
      fontSize: 14,
      fontWeight: '700',
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
    tripKind: {
      flex: 1,
      textAlign: 'right',
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.45)',
    },
    tripStops: {
      fontSize: 14,
      lineHeight: 20,
      color: dark ? '#F5F5F7' : '#010101',
      paddingBottom: 4,
    },
    tripMeta: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
      paddingBottom: 14,
    },
    footnote: {
      paddingHorizontal: 6,
      fontSize: 11,
      lineHeight: 16,
      color: dark ? 'rgba(255, 255, 255, 0.58)' : 'rgba(0, 0, 0, 0.4)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
