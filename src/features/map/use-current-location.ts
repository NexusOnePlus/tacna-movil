import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { LngLat } from '@/lib/geo';

/** Ubicación del usuario para dibujarla en el mapa. */
export function useCurrentLocation(): LngLat | null {
  const [position, setPosition] = useState<LngLat | null>(null);

  useEffect(() => {
    let cancelled = false;
    let subscription: Location.LocationSubscription | null = null;

    void (async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted || cancelled) return;

      const next = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 15,
          timeInterval: 10_000,
        },
        (location) => {
          setPosition([location.coords.longitude, location.coords.latitude]);
        }
      );

      if (cancelled) {
        next.remove();
        return;
      }
      subscription = next;
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  return position;
}
