import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  type SharedValue,
  useSharedValue,
  useAnimatedStyle,
  useReducedMotion,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

export const Dust = memo(function Dust({ dark }: { dark: boolean }) {
  const progress = useSharedValue(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!reduced)
      progress.value = withRepeat(
        withTiming(1, { duration: 6700, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
  }, [progress, reduced]);
  const motion = useAnimatedStyle(() => ({
    opacity: 0.42 + progress.value * 0.38,
    transform: [{ translateY: -34 * progress.value }],
  }));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={dark ? ['#00000000', '#111113', '#424248'] : ['#FFFFFF00', '#F3F3F5', '#D4D4D9']}
        style={{ position: 'absolute', bottom: 0, height: '40%', width: '100%' }}
      />
      <Animated.View style={[StyleSheet.absoluteFill, motion]}>
        <Svg width="100%" height="110%" viewBox="0 0 390 850" preserveAspectRatio="none">
          {Array.from({ length: 480 }, (_, i) => (
            <Circle
              key={i}
              cx={(i * 193.71) % 390}
              cy={850 - 810 * Math.pow(((i * 47.23) % 481) / 481, 3)}
              r={0.26 + (i % 9) * 0.06}
              opacity={0.15 + (i % 13) * 0.048}
              fill={dark ? 'white' : 'black'}
            />
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
});
function Bar({ index, level, ink }: { index: number; level: SharedValue<number>; ink: string }) {
  const reduced = useReducedMotion();
  const motion = useAnimatedStyle(() => ({
    height: reduced
      ? 12
      : withTiming(5 + (0.3 + level.value) * [7, 15, 27, 13, 23, 12, 6][index], {
          duration: 75 + index * 12,
        }),
  }));
  return <Animated.View style={[{ width: 3.5, borderRadius: 3, backgroundColor: ink }, motion]} />;
}
export function Wave({ level, dark }: { level: SharedValue<number>; dark: boolean }) {
  return (
    <View style={{ flexDirection: 'row', height: 52, gap: 3, alignItems: 'center' }}>
      {[0, 1, 2, 3, 4, 5, 6].map((index) => (
        <Bar key={index} index={index} level={level} ink={dark ? 'white' : 'black'} />
      ))}
    </View>
  );
}
