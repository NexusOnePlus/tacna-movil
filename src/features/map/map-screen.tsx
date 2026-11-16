import { Camera, Map } from '@maplibre/maplibre-react-native';
import { BlurTargetView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingNavBar } from '@/components/floating-nav-bar';
import { SearchBar } from '@/components/search-bar';
import type { RouteStop } from '@/domain/transit';
import { RoutesPanel } from '@/features/routes/routes-panel';
import { useSettings } from '@/features/settings/settings-provider';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { StopsPanel } from '@/features/stops/stops-panel';
import { useLiveBuses } from '@/features/transit/use-live-buses';
import { useRoute } from '@/features/transit/use-route';
import { useRoutes } from '@/features/transit/use-routes';
import type { LngLat } from '@/lib/geo';

import { BusMarker } from './components/bus-marker';
import { BusPopup } from './components/bus-popup';
import { BusRouteLine } from './components/bus-route-line';
import { FollowButton } from './components/follow-button';
import { RouteStopsLayer } from './components/route-stops-layer';
import { DEFAULT_ROUTE_ID, FOLLOW_ZOOM, TACNA } from './constants';
import { MAP_STYLE } from './map-style';
import { Tab } from './tabs';
import { useFollowCamera } from './use-follow-camera';

type OpenPopup = {
  busId: string;
  /** Queda fija donde se abrió aunque el bus siga avanzando. */
  anchor: LngLat;
};

export function MapScreen() {
  const insets = useSafeAreaInsets();
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const { settings } = useSettings();

  const [activeTab, setActiveTab] = useState<number>(Tab.Map);
  const [routeId, setRouteId] = useState(DEFAULT_ROUTE_ID);
  const [popup, setPopup] = useState<OpenPopup | null>(null);

  const { routes } = useRoutes();
  const { route, geometry } = useRoute(routeId);
  const buses = useLiveBuses(route, geometry);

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

  const closePanel = () => setActiveTab(Tab.Map);

  const selectRoute = (id: string) => {
    setRouteId(id);
    setPopup(null);
    startFollowing();
    setActiveTab(Tab.Map);
  };

  const selectStop = (stop: RouteStop) => {
    focusOn(stop.location);
    setActiveTab(Tab.Map);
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
      </BlurTargetView>

      <View
        style={[styles.overlay, { paddingBottom: insets.bottom + 16 }]}
        pointerEvents="box-none">
        {activeTab === Tab.Map && !following && <FollowButton onPress={retakeFollow} />}
        {activeTab === Tab.Map && <SearchBar blurTarget={blurTarget} />}

        {activeTab === Tab.Routes && (
          <RoutesPanel
            routes={routes}
            activeRouteId={routeId}
            onSelect={selectRoute}
            onClose={closePanel}
            blurTarget={blurTarget}
          />
        )}

        {activeTab === Tab.Stops && (
          <StopsPanel
            route={route}
            geometry={geometry}
            buses={buses}
            onSelectStop={selectStop}
            onClose={closePanel}
            blurTarget={blurTarget}
          />
        )}

        <FloatingNavBar blurTarget={blurTarget} activeIndex={activeTab} onSelect={setActiveTab} />
      </View>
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
  overlay: {
    position: 'absolute',
    left: 22,
    right: 22,
    bottom: 0,
    alignItems: 'center',
    gap: 26,
  },
});
