import AsyncStorage from '@react-native-async-storage/async-storage';
import * as fs from 'expo-file-system/legacy';
import { openDatabaseAsync } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import type { Place } from '@/domain/place';

const HOST = 'https://pub-8eaa4c90b43f4bf79f015b2052949994.r2.dev/';
const KEY = 'tacna.map.v1';
const FILES = ['tacna.pmtiles', 'places.sqlite', '0-255.pbf', '256-511.pbf'] as const;
type Manifest = { version: string; files: Record<string, { size: number; md5: string }> };
type Pack = { dir?: string; version?: string; places: readonly Place[] };
const initial: Pack = { places: [] };
const MapContext = createContext<Pack & { status: string; busy: boolean; refresh: () => void }>({
  ...initial,
  status: '',
  busy: false,
  refresh: () => {},
});
export const useMapPack = () => useContext(MapContext);
function directory(version: string) {
  if (!fs.documentDirectory || !/^\d{8}-\d+$/.test(version)) throw Error('Versión inválida');
  return fs.documentDirectory + 'maps/' + version + '/';
}
function fileUri(dir: string, name: string) {
  return dir + (name.endsWith('.pbf') ? 'Noto%20Sans%20Regular/' : '') + name;
}
async function load(manifest: Manifest): Promise<Pack> {
  const dir = directory(manifest.version);
  for (const name of FILES) {
    const info = await fs.getInfoAsync(fileUri(dir, name), { md5: true });
    const expected = manifest.files[name];
    if (!info.exists || info.size !== expected.size || info.md5 !== expected.md5) throw Error(name);
  }
  const db = await openDatabaseAsync('places.sqlite', {}, dir);
  try {
    const rows = await db.getAllAsync<Omit<Place, 'location'> & { lng: number; lat: number }>(
      'SELECT id, name, category, address, lng, lat, minZoom FROM places ORDER BY minZoom, name'
    );
    if (!rows.length) throw Error('Catálogo vacío');
    return {
      version: manifest.version,
      dir,
      places: rows.map(({ lng, lat, ...place }) => ({
        ...place,
        location: [lng, lat] as [number, number],
      })),
    };
  } finally {
    await db.closeAsync();
  }
}
export function MapPackProvider({ children }: { children: ReactNode }) {
  const [pack, setPack] = useState(initial);
  const [status, setStatus] = useState(Platform.OS === 'web' ? 'Solo móvil' : '');
  const [busy, setBusy] = useState(true);
  async function refresh(current: Pack) {
    setBusy(true);
    setStatus('Comprobando…');
    try {
      const res = await fetch(HOST + 'manifest.json', {
        headers: { 'User-Agent': 'TacnaMovil/1.0' },
        signal: AbortSignal.timeout?.(15000),
      });
      if (!res.ok) throw Error('Manifiesto');
      const manifest: Manifest = await res.json();
      if (manifest.version !== current.version) {
        const dir = directory(manifest.version);
        await fs.makeDirectoryAsync(dir + 'Noto%20Sans%20Regular/', { intermediates: true });
        const total = FILES.reduce((sum, name) => sum + manifest.files[name].size, 0);
        let done = 0;
        for (const name of FILES) {
          const task = fs.createDownloadResumable(
            HOST + name,
            fileUri(dir, name),
            { headers: { 'User-Agent': 'TacnaMovil/1.0' } },
            ({ totalBytesWritten }) =>
              setStatus(
                'Descargando ' +
                  Math.min(100, Math.floor((100 * (done + totalBytesWritten)) / total)) +
                  ' %'
              )
          );
          const result = await task.downloadAsync();
          if (result?.status !== 200) throw Error(name);
          done += manifest.files[name].size;
        }
        const next = await load(manifest);
        await AsyncStorage.setItem(KEY, JSON.stringify(manifest));
        setPack(next);
      }
      setStatus('Al día');
    } catch {
      setStatus(current.dir ? 'Sin actualizar' : 'Sin descarga');
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    async function start() {
      let current = initial;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) current = await load(JSON.parse(raw));
      } catch {
        /* Paquete dañado, se vuelve a descargar. */
      }
      if (!active) return;
      setPack(current);
      await refresh(current);
    }
    void start();
    return () => {
      active = false;
    };
  }, []);
  return (
    <MapContext.Provider value={{ ...pack, busy, status, refresh: () => void refresh(pack) }}>
      {children}
    </MapContext.Provider>
  );
}
