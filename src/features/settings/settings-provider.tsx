import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import type { PlaceCategory } from '@/domain/place';
import {
  useEffect,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Settings = {
  showRoute: boolean;
  theme: 'system' | 'light' | 'dark';
  category: PlaceCategory | null;
  showPlaces: boolean;
};

type SettingsContextValue = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
};

const DEFAULT_SETTINGS: Settings = {
  showRoute: true,
  theme: 'system',
  category: null,
  showPlaces: true,
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [ready, setReady] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem('tacna.settings')
      .then((value) => {
        if (value) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(value) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready)
      void AsyncStorage.setItem('tacna.settings', JSON.stringify(settings)).catch(() => {});
  }, [settings, ready]);
  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) {
    throw new Error('useSettings debe usarse dentro de <SettingsProvider>.');
  }
  return value;
}

export function useDark() {
  const { settings } = useSettings();
  const scheme = useColorScheme();
  return settings.theme === 'system' ? scheme === 'dark' : settings.theme === 'dark';
}
