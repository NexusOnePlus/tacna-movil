import { useDark } from '@/features/settings/settings-provider';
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
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Buscar viaje por origen y destino"
      onPress={onPress}
      style={styles.container}
    >
      <BlurView
        intensity={70}
        tint={dark ? 'dark' : 'light'}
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

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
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
      color: dark ? '#F5F5F7' : '#010101',
    },
    subtitle: {
      fontSize: 12,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
