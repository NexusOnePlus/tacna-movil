import { useDark } from '@/features/settings/settings-provider';
import { BlurView } from 'expo-blur';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { CloseIcon } from '@/components/icons/close-icon';

type GlassPanelProps = {
  title: string;
  onClose: () => void;
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
  children: ReactNode;
};

export function GlassPanel({ title, onClose, blurTarget, children }: GlassPanelProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  return (
    <Animated.View
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(160)}
      style={styles.panel}
    >
      <BlurView
        intensity={70}
        tint={dark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tint} pointerEvents="none" />

      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          hitSlop={8}
          onPress={onClose}
          style={styles.close}
        >
          <CloseIcon size={14} color={dark ? 'rgba(255,255,255,0.65)' : 'rgba(0, 0, 0, 0.55)'} />
        </Pressable>
      </View>

      {children}
    </Animated.View>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    panel: {
      alignSelf: 'stretch',
      borderRadius: 32,
      overflow: 'hidden',
      paddingHorizontal: 16,
      paddingTop: 18,
      paddingBottom: 16,
      gap: 14,
    },
    tint: {
      ...StyleSheet.absoluteFill,
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.35)',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 4,
    },
    title: {
      fontSize: 28,
      fontWeight: '700',
      color: dark ? '#F5F5F7' : '#010101',
    },
    close: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.07)',
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
