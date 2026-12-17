import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, { FadeOut, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useDark } from '@/features/settings/settings-provider';

export function AnimatedSplashOverlay() {
  const dark = useDark();
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(
      () => {
        void SplashScreen.hideAsync();
        setVisible(false);
      },
      reduced ? 200 : 850
    );
    return () => clearTimeout(timer);
  }, [reduced]);
  if (!visible) return null;
  return (
    <Animated.View
      pointerEvents="none"
      exiting={FadeOut.duration(200)}
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: dark ? '#121212' : '#FAF9F6',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        },
      ]}
    >
      <View style={{ alignItems: 'center' }}>
        <Image
          source={require('@/assets/logo.png')}
          style={{ width: 98, height: 98, borderRadius: 24 }}
          onDisplay={() => void SplashScreen.hideAsync()}
        />
        <Animated.View
          entering={FadeInDown.duration(320)}
          style={{ position: 'absolute', top: 117, width: 240 }}
        >
          <Text
            style={{
              textAlign: 'center',
              fontWeight: '700',
              fontSize: 25,
              letterSpacing: -0.8,
              color: dark ? '#FFFFFF' : '#171717',
            }}
          >
            Tacna Móvil
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
