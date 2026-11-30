// Confetti.js — celebration burst shown when you win (confetti idea from AnimateReactNative).
// 40 small pieces, each animated on the UI thread with Reanimated:
// falls from the top, drifts sideways and spins.

import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { seatColors } from '../theme';

function Piece({ x, delay, color, size, drift, spin, height }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }));
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value * 0.8,
    transform: [
      { translateX: x + drift * progress.value },
      { translateY: -40 + progress.value * (height + 80) },
      { rotate: `${spin * progress.value}deg` },
    ],
  }));
  return <Animated.View style={[styles.piece, { backgroundColor: color, width: size, height: size * 0.5 }, style]} />;
}

export default function Confetti({ count = 40 }) {
  const { width, height } = useWindowDimensions();
  // useMemo so the random layout is created once, not on every render.
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        key: i,
        x: Math.random() * width,
        delay: Math.random() * 600,
        color: seatColors[i % seatColors.length],
        size: 8 + Math.random() * 8,
        drift: (Math.random() - 0.5) * 160,
        spin: (Math.random() - 0.5) * 900,
      })),
    [count, width]
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map(({ key, ...p }) => (
        <Piece key={key} {...p} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0, borderRadius: 2 },
});
