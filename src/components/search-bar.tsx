import { useDark } from '@/features/settings/settings-provider';
import { BlurView } from 'expo-blur';
import type { ComponentRef, RefObject } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { SearchIcon } from '@/components/icons/search-icon';

type SearchBarProps = {
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
  value?: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
};

export function SearchBar({
  blurTarget,
  value,
  onChangeText,
  placeholder = 'UNJBG',
}: SearchBarProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <View style={styles.container}>
      <BlurView
        intensity={70}
        tint={dark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />

      <SearchIcon size={22} />

      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.5)'}
        selectionColor={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.5)'}
        returnKeyType="search"
        autoCorrect={false}
      />
    </View>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    container: {
      height: 52,
      alignSelf: 'stretch',
      borderRadius: 20,
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: 9,
      paddingRight: 16,
      gap: 7,
    },
    input: {
      flex: 1,
      fontSize: 20,
      color: dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.5)',
      paddingVertical: 0,
      includeFontPadding: false,
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
