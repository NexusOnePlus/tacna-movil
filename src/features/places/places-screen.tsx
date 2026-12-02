import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchIcon } from '@/components/icons/search-icon';
import {
  matchesPlace,
  PLACE_CATEGORY_LABEL,
  type Place,
  type PlaceCategory,
} from '@/domain/place';
import { useServices } from '@/services/services-provider';

const ACCENT = '#1B63D6';

const CATEGORY_COLOR: Record<PlaceCategory, string> = {
  terminal: '#1B63D6',
  plaza: '#22A06B',
  mercado: '#D6801E',
  salud: '#D64545',
  educacion: '#6B4FD6',
  banco: '#0E8C8C',
  ocio: '#C24A9A',
  servicio: '#6B7280',
};

/**
 * Tercera pestaña: lugares de la ciudad (POI). No lista paraderos ni rutas;
 * solo destinos ú orígenes para el buscador.
 */
export function PlacesScreen({ onSelect }: { onSelect: (place: Place) => void }) {
  const insets = useSafeAreaInsets();
  const { places: repository } = useServices();

  const [places, setPlaces] = useState<readonly Place[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PlaceCategory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    repository
      .listPlaces()
      .then((items) => !cancelled && setPlaces(items))
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      });

    return () => {
      cancelled = true;
    };
  }, [repository]);

  const categories = useMemo(
    () => [...new Set(places.map((place) => place.category))],
    [places]
  );

  const visible = useMemo(
    () =>
      places.filter(
        (place) => (!category || place.category === category) && matchesPlace(place, query)
      ),
    [places, category, query]
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 120 },
        ]}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Lugares</Text>
        <Text style={styles.subtitle}>Destinos de la ciudad, no paraderos de ruta.</Text>

        <View style={styles.search}>
          <SearchIcon size={20} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar lugar o dirección"
            placeholderTextColor="rgba(0, 0, 0, 0.4)"
            selectionColor="rgba(0, 0, 0, 0.5)"
            autoCorrect={false}
            returnKeyType="search"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}>
          <Chip label="Todos" active={category === null} onPress={() => setCategory(null)} />
          {categories.map((item) => (
            <Chip
              key={item}
              label={PLACE_CATEGORY_LABEL[item]}
              active={category === item}
              onPress={() => setCategory(category === item ? null : item)}
            />
          ))}
        </ScrollView>

        {error && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>No se pudieron cargar los lugares: {error}</Text>
          </View>
        )}

        <Text style={styles.count}>
          {visible.length} {visible.length === 1 ? 'lugar' : 'lugares'}
        </Text>

        <View style={styles.card}>
          {visible.length === 0 ? (
            <Text style={styles.empty}>Ningún lugar coincide con la búsqueda.</Text>
          ) : (
            visible.map((place) => (
              <Pressable
                key={place.id}
                accessibilityRole="button"
                accessibilityLabel={place.name}
                onPress={() => onSelect(place)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
                <View
                  style={[styles.dot, { backgroundColor: CATEGORY_COLOR[place.category] }]}
                />
                <View style={styles.rowText}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {place.address} · {PLACE_CATEGORY_LABEL[place.category]}
                  </Text>
                </View>
                <Text style={styles.rowAction}>Ver</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#F3F0EA',
  },
  content: {
    paddingHorizontal: 22,
    gap: 14,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#010101',
  },
  subtitle: {
    marginTop: -8,
    fontSize: 14,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  search: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#010101',
    paddingVertical: 0,
    includeFontPadding: false,
  },
  chips: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: '#010101',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#010101',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  notice: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(214, 128, 30, 0.12)',
  },
  noticeText: {
    fontSize: 13,
    color: '#8A4B00',
  },
  count: {
    paddingHorizontal: 6,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: 'rgba(0, 0, 0, 0.4)',
  },
  card: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowPressed: {
    opacity: 0.55,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#010101',
  },
  rowMeta: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.5)',
  },
  rowAction: {
    fontSize: 13,
    fontWeight: '600',
    color: ACCENT,
  },
  empty: {
    paddingVertical: 18,
    fontSize: 14,
    color: 'rgba(0, 0, 0, 0.5)',
  },
});
