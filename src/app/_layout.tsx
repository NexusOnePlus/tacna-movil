import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { MapPackProvider, useMapPack } from '@/features/map/map-pack';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { SettingsProvider, useDark } from '@/features/settings/settings-provider';
import { createServices } from '@/services/create-services';
import { ServicesProvider } from '@/services/services-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <SettingsProvider>
      <MapPackProvider>
        <Navigation />
      </MapPackProvider>
    </SettingsProvider>
  );
}

function Navigation() {
  const dark = useDark();
  const { places } = useMapPack();
  const services = useMemo(() => createServices(places), [places]);
  return (
    <ServicesProvider services={services}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }} />
        <AnimatedSplashOverlay />
      </ThemeProvider>
    </ServicesProvider>
  );
}
