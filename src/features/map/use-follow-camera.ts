import type { CameraRef } from '@maplibre/maplibre-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { LngLat } from '@/lib/geo';

import { CAMERA_DURATION, FOLLOW_ZOOM } from './constants';

export function useFollowCamera(target: LngLat | undefined) {
  const cameraRef = useRef<CameraRef>(null);
  const [following, setFollowing] = useState(true);

  const lng = target?.[0];
  const lat = target?.[1];

  useEffect(() => {
    if (!following || lng === undefined || lat === undefined) {
      return;
    }
    cameraRef.current?.easeTo({ center: [lng, lat], zoom: FOLLOW_ZOOM, duration: CAMERA_DURATION });
  }, [lng, lat, following]);

  // Los movimientos hechos por la app llegan con `userInteraction: false`.
  const onRegionIsChanging = useCallback(
    (event: { nativeEvent: { userInteraction: boolean } }) => {
      if (event.nativeEvent.userInteraction) {
        setFollowing(false);
      }
    },
    []
  );

  const retakeFollow = useCallback(() => {
    setFollowing(true);
    if (lng !== undefined && lat !== undefined) {
      cameraRef.current?.easeTo({ center: [lng, lat], zoom: FOLLOW_ZOOM, duration: 400 });
    }
  }, [lng, lat]);

  const startFollowing = useCallback(() => setFollowing(true), []);

  const focusOn = useCallback((location: LngLat) => {
    setFollowing(false);
    cameraRef.current?.easeTo({ center: location, zoom: FOLLOW_ZOOM, duration: 600 });
  }, []);

  return { cameraRef, following, onRegionIsChanging, retakeFollow, startFollowing, focusOn };
}
