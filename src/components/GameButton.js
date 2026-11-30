// GameButton.js — our "squishy" button (idea from AnimateReactNative's squishy button):
// it springs down when pressed and bounces back. Used on every screen for consistency.

import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

const VARIANTS = {
  primary: { bg: colors.amber, fg: '#1B1535' },
  secondary: { bg: colors.surfaceLight, fg: colors.text },
  success: { bg: colors.mint, fg: '#0B2A20' },
  danger: { bg: colors.coral, fg: '#fff' },
  ghost: { bg: 'transparent', fg: colors.text },
};

export default function GameButton({ title, onPress, variant = 'primary', disabled = false, small = false, style, icon }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const v = VARIANTS[variant] || VARIANTS.primary;

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => (scale.value = withSpring(0.92, { damping: 12, stiffness: 300 }))}
        onPressOut={() => (scale.value = withSpring(1, { damping: 8, stiffness: 250 }))}
        style={[
          styles.btn,
          small && styles.small,
          { backgroundColor: v.bg },
          variant === 'ghost' && styles.ghost,
          disabled && styles.disabled,
        ]}
      >
        <Text style={[styles.text, small && styles.smallText, { color: v.fg }]}>
          {icon ? `${icon}  ` : ''}
          {title}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 15,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48, // comfortable touch target
  },
  small: { paddingVertical: 8, paddingHorizontal: 14, minHeight: 38 },
  ghost: { borderWidth: 1.5, borderColor: colors.border },
  disabled: { opacity: 0.4 },
  text: { fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  smallText: { fontSize: 14 },
});
