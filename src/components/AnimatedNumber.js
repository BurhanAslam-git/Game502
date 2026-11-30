// AnimatedNumber.js — a score that "ticks" up to its new value
// (inspired by AnimateReactNative's animated counter). When the value changes the
// number counts up smoothly and pops (scales up then back).

import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

export default function AnimatedNumber({ value, style, duration = 700 }) {
  const [shown, setShown] = useState(value);
  const fromRef = useRef(value);
  const pop = useSharedValue(1);

  useEffect(() => {
    const from = fromRef.current;
    if (from === value) return;
    pop.value = withSequence(withTiming(1.3, { duration: 150 }), withSpring(1));
    const start = Date.now();
    // Count up on the JS side with requestAnimationFrame (simple and easy to explain).
    let frame;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      fromRef.current = value;
    };
  }, [value]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View style={animStyle}>
      <Text style={style}>{shown}</Text>
    </Animated.View>
  );
}
