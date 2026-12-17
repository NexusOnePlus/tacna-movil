import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Place } from '@/domain/place';
import { useDark } from '@/features/settings/settings-provider';

const key = 'tacna.recent.places';
const listeners = new Set<(ids: string[]) => void>();
let current: string[] = [];
const loaded = AsyncStorage.getItem(key)
  .then((raw) => {
    const ids = JSON.parse(raw ?? '[]');
    if (Array.isArray(ids)) current = ids.filter((id) => typeof id === 'string').slice(0, 6);
  })
  .catch(() => {});
async function save(id?: string) {
  await loaded;
  current = id ? [id, ...current.filter((other) => other !== id)].slice(0, 6) : [];
  listeners.forEach((fn) => fn(current));
  await AsyncStorage.setItem(key, JSON.stringify(current)).catch(() => {});
}
export const remember = (p: Place) => void save(p.id);
export function Recent({
  places,
  select,
}: {
  places: readonly Place[];
  select: (p: Place) => void;
}) {
  const dark = useDark();
  const [ids, setIds] = useState(current);
  useEffect(() => {
    listeners.add(setIds);
    void loaded.then(() => setIds(current));
    return () => {
      listeners.delete(setIds);
    };
  }, []);
  const items = ids.map((id) => places.find((p) => p.id === id)).filter((p): p is Place => !!p);
  if (!items.length) return null;
  const color = dark ? '#F5F5F7' : '#19191A';
  return (
    <View style={{ marginVertical: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
        <Text style={{ color, fontSize: 18, fontWeight: '700' }}>Recientes</Text>
        <Pressable hitSlop={10} onPress={() => void save()}>
          <Text style={{ color: dark ? '#64B5FF' : '#0063CC' }}>Borrar</Text>
        </Pressable>
      </View>
      {items.map((place) => (
        <Pressable
          key={place.id}
          onPress={() => select(place)}
          style={{ paddingVertical: 12, borderBottomWidth: 0.5, borderColor: '#85858955' }}
        >
          <Text numberOfLines={1} style={{ color, fontSize: 16 }}>
            ↶ {place.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
