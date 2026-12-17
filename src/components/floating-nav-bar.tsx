import { useDark } from '@/features/settings/settings-provider';
import { BlurView } from 'expo-blur';
import { useEffect, type ComponentRef, type RefObject } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { NAV_BAR_HEIGHT, NAV_BAR_WIDTH, NavIcons } from '@/components/icons/nav-icons';

const ITEM_WIDTH = 49;
const ITEM_HEIGHT = 46;
const ITEM_GAP = 21;
const EDGE_PADDING = 9;
const TOP_PADDING = 9;
const BAR_RADIUS = 24.6;

const ITEMS = [
  { key: 'mapa', label: 'Mapa' },
  { key: 'rutas', label: 'Rutas' },
  { key: 'lugares', label: 'Lugares' },
  { key: 'ajustes', label: 'Ajustes' },
] as const;

type FloatingNavBarProps = {
  activeIndex: number;
  onSelect: (index: number) => void;

  blurTarget: RefObject<ComponentRef<typeof View> | null>;
};

export function FloatingNavBar({ activeIndex, onSelect, blurTarget }: FloatingNavBarProps) {
  const dark = useDark();
  const styles = dark ? darkStyles : lightStyles;
  const width = Math.min(NAV_BAR_WIDTH, useWindowDimensions().width - 92);
  const scale = width / NAV_BAR_WIDTH;
  const offset = useSharedValue(activeIndex);

  useEffect(() => {
    offset.value = withSpring(activeIndex, { damping: 20, stiffness: 200, mass: 0.6 });
  }, [activeIndex, offset]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value * (ITEM_WIDTH + ITEM_GAP) * scale }],
  }));

  return (
    <View style={[styles.bar, { width }]}>
      <BlurView
        intensity={70}
        tint={dark ? 'dark' : 'light'}
        blurMethod="dimezisBlurViewSdk31Plus"
        blurTarget={blurTarget}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[styles.pill, { left: EDGE_PADDING * scale, width: ITEM_WIDTH * scale }, pillStyle]}
      />

      <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]} pointerEvents="none">
        <NavIcons width={width} />
      </View>

      <View
        style={[styles.items, { paddingHorizontal: EDGE_PADDING * scale, gap: ITEM_GAP * scale }]}
      >
        {ITEMS.map((item, index) => (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: index === activeIndex }}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.06)' }}
            onPress={() => onSelect(index)}
            style={[styles.item, { width: ITEM_WIDTH * scale }]}
          />
        ))}
      </View>
    </View>
  );
}

const makeStyles = (dark: boolean) =>
  StyleSheet.create({
    bar: {
      backgroundColor: dark ? 'rgba(28, 28, 30, 0.90)' : 'rgba(255, 255, 255, 0.68)',
      height: NAV_BAR_HEIGHT,
      borderRadius: BAR_RADIUS,
      // Recorta el radio del BlurView en Android.
      overflow: 'hidden',
    },
    pill: {
      position: 'absolute',
      top: TOP_PADDING,
      left: EDGE_PADDING,
      width: ITEM_WIDTH,
      height: ITEM_HEIGHT,
      borderRadius: 20,
      backgroundColor: dark ? '#46464B' : '#F9F9F9',
    },
    items: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: 'row',
      paddingHorizontal: EDGE_PADDING,
      paddingTop: TOP_PADDING,
      gap: ITEM_GAP,
    },
    item: {
      width: ITEM_WIDTH,
      height: ITEM_HEIGHT,
    },
  });
const lightStyles = makeStyles(false);
const darkStyles = makeStyles(true);
