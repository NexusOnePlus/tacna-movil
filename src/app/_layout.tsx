import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { SettingsProvider } from '@/features/settings/settings-provider';
import { createServices } from '@/services/create-services';
import { ServicesProvider } from '@/services/services-provider';

SplashScreen.preventAutoHideAsync();

const services = createServices();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ServicesProvider services={services}>
      <SettingsProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </SettingsProvider>
    </ServicesProvider>
  );
}
