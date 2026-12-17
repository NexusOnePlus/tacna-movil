import { GeoJSONSource, Images, Layer, Marker } from '@maplibre/maplibre-react-native';
import { memo, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { PLACE_CATEGORY_LABEL, type Place, type PlaceCategory } from '@/domain/place';
import { CATEGORY_COLOR } from '@/features/places/places-screen';
import { lighten } from '@/lib/color';
import { mapLabel } from '@/lib/text';
import { useDark, useSettings } from '@/features/settings/settings-provider';
import { useMapPack } from './map-pack';

/** Iconos SDF por categoría: se registran en el mapa y se tiñen con el color del lugar. */
const PLACE_IMAGES = {
  'place-icon-terminal': { source: require('@/assets/place-icons/terminal.png'), sdf: true },
  'place-icon-plaza': { source: require('@/assets/place-icons/plaza.png'), sdf: true },
  'place-icon-mercado': { source: require('@/assets/place-icons/mercado.png'), sdf: true },
  'place-icon-salud': { source: require('@/assets/place-icons/salud.png'), sdf: true },
  'place-icon-educacion': { source: require('@/assets/place-icons/educacion.png'), sdf: true },
  'place-icon-banco': { source: require('@/assets/place-icons/banco.png'), sdf: true },
  'place-icon-ocio': { source: require('@/assets/place-icons/ocio.png'), sdf: true },
  'place-icon-servicio': { source: require('@/assets/place-icons/servicio.png'), sdf: true },
};

export const Points = memo(function Points({ selected }: { selected: Place | null }) {
  const { places } = useMapPack();
  const {
    settings: { category, showPlaces },
  } = useSettings();
  const dark = useDark();
  const data = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: places
        .filter((p) => !category || category === p.category)
        .map((p) => {
          const color = CATEGORY_COLOR[p.category];
          return {
            type: 'Feature' as const,
            geometry: { type: 'Point' as const, coordinates: [...p.location] },
            properties: {
              name: mapLabel(p.name) || 'Lugar',
              icon: `place-icon-${p.category}`,
              color: dark ? lighten(color, 0.35) : color,
              level: Math.max(12, (p.minZoom ?? 12) - (category ? 2 : 0)),
            },
          };
        }),
    }),
    [places, category, dark]
  );
  if (!showPlaces) return null;
  return (
    <>
      <Images images={PLACE_IMAGES} />
      <GeoJSONSource id="places" data={data}>
        {[12, 13, 14, 15, 16, 17].map((level) => (
          <Layer
            key={level}
            id={'place-' + level}
            type="symbol"
            minzoom={level}
            filter={['==', ['get', 'level'], level]}
            layout={{
              'icon-image': ['get', 'icon'],
              'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.17, 16, 0.21, 19, 0.27],
              'icon-anchor': 'bottom',
              'text-field': ['get', 'name'],
              'text-anchor': 'top',
              'text-offset': [0, 0.14],
              'text-font': ['Noto Sans Regular'],
              'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 18, 14],
              'text-max-width': 10,
              'text-padding': category ? 6 : 12,
              'text-allow-overlap': false,
            }}
            paint={{
              'icon-color': ['get', 'color'],
              'icon-halo-color': dark ? '#181A20' : '#FFFFFF',
              'icon-halo-width': 1.4,
              'text-color': dark ? '#ECECF1' : ['get', 'color'],
              'text-halo-width': 1.6,
              'text-halo-color': dark ? '#181A20' : '#FFFFFF',
            }}
          />
        ))}
      </GeoJSONSource>
      {selected && (!category || category === selected.category) && (
        <Marker lngLat={selected.location} anchor="bottom">
          <View
            style={{
              backgroundColor: CATEGORY_COLOR[selected.category],
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 18,
              borderColor: 'white',
              borderWidth: 2,
              maxWidth: 240,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '700' }}>{selected.name}</Text>
          </View>
        </Marker>
      )}
    </>
  );
});

export function PlaceFilter({ top }: { top: number }) {
  const [open, setOpen] = useState(false);
  const {
    settings: { category, showPlaces },
    update,
  } = useSettings();
  const dark = useDark();
  const ink = dark ? '#F5F5F7' : '#18181B',
    panel = dark ? '#1C1C1E' : '#FFFFFF';
  const active = category || !showPlaces;
  const keys = Object.keys(PLACE_CATEGORY_LABEL) as PlaceCategory[];
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Filtrar lugares"
        style={{
          position: 'absolute',
          top,
          right: 18,
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? '#126BDD' : panel,
          elevation: 4,
        }}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path
            d="M3 6h18M6 12h12M10 18h4"
            stroke={active ? 'white' : ink}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: '#0004' }]}
            onPress={() => setOpen(false)}
            accessibilityLabel="Cerrar filtros"
          />
          <ScrollView
            style={{
              flexGrow: 0,
              maxHeight: '80%',
              backgroundColor: panel,
              borderTopLeftRadius: 30,
              borderTopRightRadius: 30,
            }}
            contentContainerStyle={{ padding: 22, paddingBottom: 42, gap: 14 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontSize: 23, fontWeight: '700', color: ink }}>Lugares</Text>
              <Pressable hitSlop={12} onPress={() => setOpen(false)}>
                <Text
                  style={{ color: dark ? '#64B5FF' : '#0063CC', fontSize: 17, fontWeight: '600' }}
                >
                  Listo
                </Text>
              </Pressable>
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text style={{ fontSize: 17, color: ink }}>Mostrar en el mapa</Text>
              <Switch value={showPlaces} onValueChange={(value) => update({ showPlaces: value })} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {[null, ...keys].map((key) => {
                const selected = showPlaces && key === category;
                const color = key ? CATEGORY_COLOR[key] : '#126BDD';
                return (
                  <Pressable
                    key={key ?? 'all'}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      update({ category: key, showPlaces: true });
                      setOpen(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      minHeight: 46,
                      borderRadius: 23,
                      paddingHorizontal: 16,
                      backgroundColor: selected ? color : dark ? '#303034' : '#F2F2F7',
                    }}
                  >
                    <View
                      style={{
                        width: 11,
                        height: 11,
                        borderRadius: 6,
                        backgroundColor: selected ? 'white' : color,
                      }}
                    />
                    <Text
                      style={{ color: selected ? 'white' : ink, fontWeight: '600', fontSize: 16 }}
                    >
                      {key ? PLACE_CATEGORY_LABEL[key] : 'Todos'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
