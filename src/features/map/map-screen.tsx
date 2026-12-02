import { Camera, Map } from '@maplibre/maplibre-react-native';
import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Dimensions, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingNavBar } from '@/components/floating-nav-bar';
import { MicIcon } from '@/components/icons/mic-icon';
import { SearchBar } from '@/components/search-bar';
import { TripBar } from '@/components/trip-bar';
import type { BusRoute } from '@/domain/transit';
import { PlacesScreen } from '@/features/places/places-screen';
import { BusCardPanel } from '@/features/routes/bus-card-panel';
import { RoutesPanel } from '@/features/routes/routes-panel';
import { useSettings } from '@/features/settings/settings-provider';
import { VoiceSheet } from '@/features/voice/voice-sheet';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { StopsPanel } from '@/features/stops/stops-panel';
import { useLiveBuses } from '@/features/transit/use-live-buses';
import { useRoute } from '@/features/transit/use-route';
import { useRoutes } from '@/features/transit/use-routes';
import type { LngLat } from '@/lib/geo';
import { normalizeText } from '@/lib/text';

import { BusMarker } from './components/bus-marker';
import { BusPopup } from './components/bus-popup';
import { BusRouteLine } from './components/bus-route-line';
import { FollowButton } from './components/follow-button';
import { RouteStopsLayer } from './components/route-stops-layer';
import { FOLLOW_ZOOM, TACNA } from './constants';
import { MAP_STYLE } from './map-style';
import { Tab } from './tabs';
import { useFollowCamera } from './use-follow-camera';

type OpenPopup = {
  busId: string;
  /** Queda fija donde se abrió aunque el bus siga avanzando. */
  anchor: LngLat;
};

export function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const windowHeight = useRef(Dimensions.get('window').height);
  const { settings } = useSettings();

  const [activeTab, setActiveTab] = useState<number>(Tab.Map);
  const [routeId, setRouteId] = useState<string | null>(null);
  /** El usuario eligió un bus en la pestaña Rutas: se muestra la card, no el buscador. */
  const [routePicked, setRoutePicked] = useState(false);
  const [showStops, setShowStops] = useState(false);
  const autoSelected = useRef(false);
  const [popup, setPopup] = useState<OpenPopup | null>(null);
  const [query, setQuery] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const { routes } = useRoutes();
  const { route, geometry } = useRoute(routeId);
  const buses = useLiveBuses(route, geometry);

  // La primera vez que llegan rutas se elige la primera; si el usuario la quita, no se vuelve a imponer.
  useEffect(() => {
    if (autoSelected.current || routeId !== null || routes.length === 0) {
      return;
    }
    autoSelected.current = true;
    setRouteId(routes[0].id);
  }, [routeId, routes]);

  const visibleRoutes = query.trim() ? routes.filter((item) => matchesQuery(item, query)) : routes;

  const popupBus = popup ? buses.find((bus) => bus.busId === popup.busId) : undefined;
  const followedBus = popupBus ?? buses[0];

  const { cameraRef, following, onRegionIsChanging, retakeFollow, startFollowing, focusOn } =
    useFollowCamera(followedBus?.location);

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
    setActiveTab(index);
  };

  const selectRoute = (id: string) => {
    Keyboard.dismiss();
    setQuery('');
    setRouteId(id);
    setRoutePicked(true);
    setPopup(null);
    startFollowing();
  };

  const clearPickedRoute = () => {
    setRoutePicked(false);
    setShowStops(false);
  };

  return (
    <View style={styles.screen}>
      {/* El mapa va dentro del BlurTargetView para que el blur capture el mapa real. */}
      <BlurTargetView ref={blurTarget} style={styles.screen}>
        <Map
          style={styles.screen}
          mapStyle={MAP_STYLE}
          androidView="texture"
          logo={false}
          attributionPosition={{ top: 8, right: 8 }}
          preferredFramesPerSecond={60}
          onPress={() => setPopup(null)}
          onRegionIsChanging={onRegionIsChanging}>
          <Camera
            ref={cameraRef}
            initialViewState={{ center: TACNA, zoom: FOLLOW_ZOOM }}
            minZoom={12}
            maxZoom={18}
          />

          {route && settings.showRoute && <BusRouteLine route={route} />}
          {route && settings.showStops && <RouteStopsLayer route={route} />}

          {buses.map((bus) => (
            <BusMarker
              key={bus.busId}
              position={bus.location}
              bearing={bus.bearing}
              stopped={bus.stopped}
              onPress={() => setPopup({ busId: bus.busId, anchor: bus.location })}
            />
          ))}

          {route && popup && popupBus && (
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
              focusOn(place.location);
              setActiveTab(Tab.Map);
            }}
          />
        )}
      </BlurTargetView>

      <View
        style={[styles.overlay, { paddingBottom: insets.bottom + 16 + keyboardInset }]}
        pointerEvents="box-none">
        {activeTab === Tab.Map && !following && <FollowButton onPress={retakeFollow} />}
        {activeTab === Tab.Map && (
          <TripBar blurTarget={blurTarget} onPress={() => router.push('/planificar')} />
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
              startFollowing();
              setActiveTab(Tab.Map);
            }}
            onClose={clearPickedRoute}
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

        {activeTab === Tab.Map && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buscar por voz"
            onPress={() => {
              Keyboard.dismiss();
              setVoiceOpen(true);
            }}
            style={styles.voice}>
            <MicIcon size={24} />
          </Pressable>
        )}

        {!keyboardVisible && (
          <FloatingNavBar blurTarget={blurTarget} activeIndex={activeTab} onSelect={changeTab} />
        )}
      </View>

      <VoiceSheet
        visible={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        blurTarget={blurTarget}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  voice: {
    alignSelf: 'flex-end',
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B63D6',
    shadowColor: '#000000',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  overlay: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: 0,
    alignItems: 'center',
    gap: 26,
  },
});

/** Coincidencia simple por código o nombre, sin acentos ni mayúsculas. */
function matchesQuery(route: BusRoute, query: string): boolean {
  const needle = normalizeText(query);
  if (!needle) {
    return true;
  }
  return normalizeText(`${route.shortName} ${route.longName}`).includes(needle);
}
