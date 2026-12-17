import AsyncStorage from '@react-native-async-storage/async-storage';
import { Camera, Images, Map } from '@maplibre/maplibre-react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  BackHandler,
  Dimensions,
  Keyboard,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingNavBar } from '@/components/floating-nav-bar';
import { CompassIcon } from '@/components/icons/compass-icon';
import { LocateIcon } from '@/components/icons/locate-icon';
import { MicIcon } from '@/components/icons/mic-icon';
import { SearchBar } from '@/components/search-bar';
import { TripBar } from '@/components/trip-bar';
import type { BusRoute } from '@/domain/transit';
import { PlacesScreen } from '@/features/places/places-screen';
import {
  cancelMapPick,
  pickPointOnMap,
  useMapPick,
} from '@/features/places/map-pick';
import { BusCardPanel } from '@/features/routes/bus-card-panel';
import { RoutesPanel } from '@/features/routes/routes-panel';
import { useSettings, useDark } from '@/features/settings/settings-provider';
import { useCurrentLocation } from './use-current-location';
import { UserMarker } from './components/user-marker';
import { TripOverlay } from '@/features/trips/trip-overlay';
import { TripPanel } from '@/features/trips/trip-panel';
import { closeTrip, useActiveTrip } from '@/features/trips/trip-store';
import { VoiceSheet } from '@/features/voice/voice-sheet';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { StopsPanel } from '@/features/stops/stops-panel';
import { useLiveBuses } from '@/features/transit/use-live-buses';
import { useRoute } from '@/features/transit/use-route';
import { useRoutes } from '@/features/transit/use-routes';
import type { LngLat } from '@/lib/geo';
import { NO_ROUTE, readRouteSelection, writeRouteSelection } from '@/lib/route-selection';
import { normalizeText } from '@/lib/text';

import { BusMarker } from './components/bus-marker';
import { BusPopup } from './components/bus-popup';
import { BusRouteLine } from './components/bus-route-line';
import { FOLLOW_ZOOM, TACNA } from './constants';

import { NAV_BAR_HEIGHT } from '@/components/icons/nav-icons';

import type { Place } from '@/domain/place';
import { useMapPack } from './map-pack';
import { Points, PlaceFilter } from './points';
import { mapStyle } from './local-style';
import { ROUTE_ARROW_IMAGE } from './route-arrows';
import { Tab } from './tabs';
import { useFollowCamera } from './use-follow-camera';

type OpenPopup = {
  busId: string;
  /** Queda fija donde se abrió aunque el bus siga avanzando. */
  anchor: LngLat;
};

/** Imágenes de estilo que usa el mapa (flechas de dirección de las rutas). */
const MAP_IMAGES = {
  [ROUTE_ARROW_IMAGE]: { source: require('@/assets/route-arrow.png'), sdf: true },
};

export function MapScreen() {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const windowHeight = useRef(Dimensions.get('window').height);
  const { settings, update } = useSettings();
  const { dir, places: placesCatalog } = useMapPack();
  const mapPick = useMapPick();
  const pickingField = mapPick.picking;

  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const base = useMemo(() => mapStyle(dark, dir), [dark, dir]);

  // Si se sale del mapa sin elegir (botón atrás), no dejar el modo de selección activo.
  useFocusEffect(
    useCallback(() => {
      return () => cancelMapPick();
    }, [])
  );

  const [activeTab, setActiveTab] = useState<number>(Tab.Map);
  const [routeId, setRouteId] = useState<string | null>(null);
  /** El usuario eligió un bus en la pestaña Rutas: se muestra la card, no el buscador. */
  const [routePicked, setRoutePicked] = useState(false);
  const [showStops, setShowStops] = useState(false);
  const autoSelected = useRef(false);
  const [popup, setPopup] = useState<OpenPopup | null>(null);
  /** Rumbo del mapa; la brújula propia gira con él. */
  const [bearing, setBearing] = useState(0);
  /** Último centro y zoom conocidos, para volver al norte sin mover el resto de la cámara. */
  const viewRef = useRef({ center: TACNA, zoom: FOLLOW_ZOOM });
  const [query, setQuery] = useState('');
  const [recentRoutes, setRecentRoutes] = useState<string[]>([]);
  useEffect(() => {
    void AsyncStorage.getItem('tacna.route.history')
      .then((raw) => {
        if (raw) {
          const ids = JSON.parse(raw);
          if (Array.isArray(ids)) setRecentRoutes(ids);
        }
      })
      .catch(() => {});
  }, []);
  const saveRoutes = (ids: string[]) => {
    setRecentRoutes(ids);
    void AsyncStorage.setItem('tacna.route.history', JSON.stringify(ids)).catch(() => {});
  };
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [storedSelection, setStoredSelection] = useState<string | null | undefined>(undefined);
  const trip = useActiveTrip();
  const userLocation = useCurrentLocation();

  const { routes } = useRoutes();
  const { route, geometry } = useRoute(routeId);
  const buses = useLiveBuses(route, geometry);

  useEffect(() => {
    let cancelled = false;
    void readRouteSelection().then((value) => {
      if (!cancelled) setStoredSelection(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Respeta la última elección: si el usuario quitó la ruta, no se vuelve a imponer.
  /* eslint-disable react-hooks/set-state-in-effect -- restaurar la selección guardada es una inicialización */
  useEffect(() => {
    if (storedSelection === undefined) return;
    if (storedSelection === NO_ROUTE) return;

    if (storedSelection) {
      if (routes.some((route) => route.id === storedSelection)) {
        setRouteId(storedSelection);
        setRoutePicked(true);
      } else if (!autoSelected.current && routes.length > 0) {
        autoSelected.current = true;
        setRouteId(routes[0].id);
      }
      return;
    }

    if (autoSelected.current || routeId !== null || routes.length === 0) return;
    autoSelected.current = true;
    setRouteId(routes[0].id);
  }, [storedSelection, routes, routeId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const visibleRoutes = query.trim() ? routes.filter((item) => matchesQuery(item, query)) : routes;

  const popupBus = popup ? buses.find((bus) => bus.busId === popup.busId) : undefined;
  const followedBus = popupBus ?? buses[0];

  const { cameraRef, onRegionIsChanging, startFollowing, focusOn } = useFollowCamera(
    trip ? undefined : followedBus?.location
  );

  useEffect(() => {
    if (!trip) return;
    const selected = trip.trips[trip.selected];
    if (!selected) return;

    const points = [trip.origin.location, trip.destination.location];
    const legs = selected.kind === 'direct' ? [selected.leg] : [selected.first, selected.second];
    for (const leg of legs) points.push(leg.board.location, leg.alight.location);

    const lngs = points.map((point) => point[0]);
    const lats = points.map((point) => point[1]);
    cameraRef.current?.fitBounds(
      [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
      { padding: { top: 110, bottom: 360, left: 48, right: 48 }, duration: 700 }
    );
  }, [trip, cameraRef]);

  useEffect(() => {
    if (activeTab === Tab.Map) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setActiveTab(Tab.Map);
      return true;
    });
    return () => subscription.remove();
  }, [activeTab]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      // Si la ventana ya se encogió (adjustResize), solo falta descontar
      // Con edge-to-edge en Android 15 la ventana se encoge y hay que subir todo.
      const shrunk = Math.max(0, windowHeight.current - Dimensions.get('window').height);
      setKeyboardInset(Math.max(0, event.endCoordinates.height - shrunk));
      setKeyboardVisible(true);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardVisible(false);
      setKeyboardInset(0);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const closePanel = () => setActiveTab(Tab.Map);

  const changeTab = (index: number) => {
    Keyboard.dismiss();
    setShowStops(false);
    if (index !== Tab.Map && trip) closeTrip();
    setActiveTab(index);
  };

  const selectRoute = (id: string) => {
    saveRoutes([id, ...recentRoutes.filter((old) => id !== old)].slice(0, 5));
    Keyboard.dismiss();
    setQuery('');
    if (trip) closeTrip();
    autoSelected.current = true;
    setRouteId(id);
    setRoutePicked(true);
    setPopup(null);
    startFollowing();
    setStoredSelection(id);
    void writeRouteSelection(id);
  };

  const compassVisible = Math.min(Math.abs(bearing % 360), 360 - Math.abs(bearing % 360)) > 1.5;

  const deselectRoute = () => {
    autoSelected.current = true;
    setRouteId(null);
    setRoutePicked(false);
    setShowStops(false);
    setPopup(null);
    setStoredSelection(NO_ROUTE);
    void writeRouteSelection(null);
    if (userLocation) focusOn(userLocation);
  };

  return (
    <View style={styles.screen}>
      {/* El mapa va dentro del BlurTargetView para que el blur capture el mapa real. */}
      <BlurTargetView ref={blurTarget} style={styles.screen}>
        <Map
          style={styles.screen}
          mapStyle={base}
          androidView="texture"
          logo={false}
          compass={false}
          attributionPosition={{ top: 8, left: 8 }}
          preferredFramesPerSecond={60}
          onPress={(event) => {
            if (pickingField) {
              pickPointOnMap(pickingField, event.nativeEvent.lngLat, placesCatalog);
              router.back();
              return;
            }
            setPopup(null);
            setSelectedPlace(null);
          }}
          onRegionIsChanging={(event) => {
            viewRef.current = {
              center: event.nativeEvent.center,
              zoom: event.nativeEvent.zoom,
            };
            setBearing(event.nativeEvent.bearing);
            onRegionIsChanging(event);
          }}
          onRegionDidChange={(event) => {
            viewRef.current = {
              center: event.nativeEvent.center,
              zoom: event.nativeEvent.zoom,
            };
            setBearing(event.nativeEvent.bearing);
          }}
        >
          <Images images={MAP_IMAGES} />
          <Camera
            ref={cameraRef}
            initialViewState={{ center: TACNA, zoom: FOLLOW_ZOOM }}
            minZoom={7}
            maxZoom={18}
          />

          {!trip && <Points selected={pickingField ? null : selectedPlace} />}
          {route && settings.showRoute && !trip && !pickingField && <BusRouteLine route={route} />}
          {trip && !pickingField && <TripOverlay trip={trip} />}

          {!trip &&
            !pickingField &&
            buses.map((bus) => (
              <BusMarker
                key={bus.busId}
                position={bus.location}
                bearing={bus.bearing}
                stopped={bus.stopped}
                onPress={() => setPopup({ busId: bus.busId, anchor: bus.location })}
              />
            ))}

          {userLocation && <UserMarker position={userLocation} />}

          {route && popup && popupBus && !trip && !pickingField && (
            <BusPopup
              anchor={popup.anchor}
              route={route}
              bus={popupBus}
              onClose={() => setPopup(null)}
            />
          )}
        </Map>

        <LinearGradient
          colors={['rgba(255, 255, 255, 0.06)', 'rgba(0, 0, 0, 0.3)']}
          style={styles.gradient}
          pointerEvents="none"
        />

        {activeTab === Tab.Settings && <SettingsScreen />}

        {activeTab === Tab.Places && (
          <PlacesScreen
            onSelect={(place) => {
              Keyboard.dismiss();
              update({ showPlaces: true });
              setSelectedPlace(place);
              focusOn(place.location, Math.min(18, Math.max(15.5, (place.minZoom ?? 15) + 1)));
              setActiveTab(Tab.Map);
            }}
          />
        )}
      </BlurTargetView>

      {!pickingField && (
        <View
          style={[styles.overlay, { paddingBottom: insets.bottom + 16 + keyboardInset }]}
          pointerEvents="box-none"
        >
          {activeTab === Tab.Map && !trip && (
            <TripBar blurTarget={blurTarget} onPress={() => router.push('/planificar')} />
          )}

        {activeTab === Tab.Map && trip && (
          <TripPanel trip={trip} onClose={closeTrip} blurTarget={blurTarget} />
        )}
        {activeTab === Tab.Routes && !routePicked && (
          <SearchBar
            blurTarget={blurTarget}
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar ruta"
          />
        )}

        {activeTab === Tab.Routes && !routePicked && (
          <RoutesPanel
            routes={visibleRoutes}
            recent={query.trim() ? [] : recentRoutes}
            clearRecent={() => saveRoutes([])}
            activeRouteId={routeId}
            onSelect={selectRoute}
            onClose={closePanel}
            blurTarget={blurTarget}
          />
        )}

        {activeTab === Tab.Routes && routePicked && route && !showStops && (
          <BusCardPanel
            route={route}
            bus={buses[0]}
            onStops={() => setShowStops(true)}
            onFleet={() => {
              if (trip) closeTrip();
              startFollowing();
              setActiveTab(Tab.Map);
            }}
            onClose={deselectRoute}
            blurTarget={blurTarget}
          />
        )}

        {activeTab === Tab.Routes && routePicked && route && showStops && (
          <StopsPanel
            route={route}
            geometry={geometry}
            buses={buses}
            onSelectStop={(stop) => {
              Keyboard.dismiss();
              focusOn(stop.location);
              setShowStops(false);
              setActiveTab(Tab.Map);
            }}
            onClose={() => setShowStops(false)}
            blurTarget={blurTarget}
          />
        )}

        {!keyboardVisible && (
          <View style={styles.bottomRow}>
            <FloatingNavBar blurTarget={blurTarget} activeIndex={activeTab} onSelect={changeTab} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buscar por voz"
              onPress={() => {
                Keyboard.dismiss();
                setVoiceOpen(true);
              }}
              style={styles.voice}
            >
              <BlurView
                intensity={70}
                tint={dark ? 'dark' : 'light'}
                blurMethod="dimezisBlurViewSdk31Plus"
                blurTarget={blurTarget}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View style={styles.voiceTint} pointerEvents="none" />
              <MicIcon size={28} color={dark ? '#FFFFFF' : '#010101'} />
            </Pressable>
          </View>
        )}
        </View>
      )}

      {pickingField && (
        <View style={[styles.pickBanner, { top: insets.top + 12 }]}>
          <View style={styles.pickIcon}>
            <LocateIcon size={20} color={dark ? '#FFFFFF' : '#010101'} />
          </View>
          <View style={styles.pickText}>
            <Text style={styles.pickTitle}>
              {pickingField === 'origin' ? 'Elige el origen' : 'Elige el destino'}
            </Text>
            <Text style={styles.pickHint}>Toca un punto en el mapa</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancelar elegir en el mapa"
            hitSlop={8}
            onPress={() => {
              cancelMapPick();
              router.back();
            }}
            style={({ pressed }) => [styles.pickCancel, pressed && styles.pickCancelPressed]}
          >
            <Text style={styles.pickCancelText}>Cancelar</Text>
          </Pressable>
        </View>
      )}

      {activeTab === Tab.Map && !trip && !pickingField && (
        <PlaceFilter top={insets.top + 66} />
      )}
      {activeTab === Tab.Map && !pickingField && compassVisible && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver al norte"
          onPress={() =>
            cameraRef.current?.easeTo({
              center: viewRef.current.center,
              zoom: viewRef.current.zoom,
              bearing: 0,
              duration: 400,
            })
          }
          style={[styles.compass, { top: insets.top + 66 }]}
        >
          <View style={{ transform: [{ rotate: `${-bearing}deg` }] }}>
            <CompassIcon size={22} />
          </View>
        </Pressable>
      )}
      {activeTab === Tab.Map && !pickingField && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            userLocation ? 'Centrar en mi ubicación' : 'Abrir ajustes de ubicación'
          }
          onPress={() => {
            if (userLocation) focusOn(userLocation);
            else void Linking.openSettings();
          }}
          style={[styles.location, { top: insets.top + 12 }]}
        >
          <LocateIcon size={20} color={userLocation ? '#298AFF' : dark ? '#BEBEC5' : '#777777'} />
        </Pressable>
      )}

      {!pickingField && (
        <VoiceSheet visible={voiceOpen} onClose={() => setVoiceOpen(false)} blurTarget={blurTarget} />
      )}
    </View>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    gradient: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 212,
    },
    bottomRow: {
      alignSelf: 'stretch',
      marginHorizontal: -14,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    voice: {
      width: NAV_BAR_HEIGHT,
      height: NAV_BAR_HEIGHT,
      borderRadius: NAV_BAR_HEIGHT / 2,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderWidth: 0,
      borderColor: dark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.55)',
      shadowColor: '#000000',
      shadowOpacity: 0.18,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 5,
    },
    voiceTint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.68)',
    },
    location: {
      position: 'absolute',
      right: 18,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.92)',
      shadowColor: '#000000',
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 5,
    },
    compass: {
      position: 'absolute',
      left: 18,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.92)',
      shadowColor: '#000000',
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 5,
    },
    overlay: {
      position: 'absolute',
      left: 22,
      right: 22,
      bottom: 0,
      alignItems: 'center',
      gap: 26,
    },
    pickBanner: {
      position: 'absolute',
      left: 18,
      right: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.94)' : 'rgba(255, 255, 255, 0.96)',
      shadowColor: '#000000',
      shadowOpacity: 0.18,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
    pickIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
    },
    pickText: {
      flex: 1,
    },
    pickTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    pickHint: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.65)' : 'rgba(0, 0, 0, 0.5)',
    },
    pickCancel: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)',
    },
    pickCancelPressed: {
      opacity: 0.7,
    },
    pickCancelText: {
      fontSize: 13,
      fontWeight: '600',
      color: dark ? '#64B5FF' : '#0063CC',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);

/** Coincidencia simple por código o nombre, sin acentos ni mayúsculas. */
function matchesQuery(route: BusRoute, query: string): boolean {
  const needle = normalizeText(query);
  if (!needle) {
    return true;
  }
  return normalizeText(`${route.shortName} ${route.longName}`).includes(needle);
}
