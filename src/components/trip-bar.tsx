import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SearchIcon } from '@/components/icons/search-icon';

type TripBarProps = {
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
  onPress: () => void;
};

/** Entrada al buscador origen → destino desde el mapa. */
export function TripBar({ blurTarget, onPress }: TripBarProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Buscar viaje por origen y destino"
      onPress={onPress}
      style={styles.container}>
      <BlurView
        intensity={70}
        tint="light"
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />

      <SearchIcon size={22} />

      <View style={styles.text}>
        <Text style={styles.title}>¿A dónde vas?</Text>
        <Text style={styles.subtitle}>Origen y destino · buses sugeridos</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 58,
    alignSelf: 'stretch',
    borderRadius: 20,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 9,
    paddingRight: 16,
    gap: 7,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#010101',
  },
  subtitle: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.5)',
  },
});
