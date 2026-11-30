// PlayingCard.js — draws one card (face up or face down) with our own design.
// Animations (Reanimated):
//   • playable cards float up a little and glow,
//   • pressing squishes the card (spring),
//   • `shakeKey` changes -> the card shakes (used when you tap an illegal card).

import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SUIT_SYMBOL, SUIT_NAME, isRedSuit, cardPoints } from '../game/cards';
import { colors, radius } from '../theme';

export default function PlayingCard({
  card,
  faceDown = false,
  width = 64,
  playable = false,
  dimmed = false,
  onPress,
  shakeKey = 0,
  showPoints = false,
  style,
}) {
  const height = width * 1.42;
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);
  const shake = useSharedValue(0);

  // Float playable cards up so the player instantly sees what they can play.
  useEffect(() => {
    lift.value = withSpring(playable ? -10 : 0, { damping: 14 });
  }, [playable]);

  // Shake when the parent bumps shakeKey (invalid move feedback).
  useEffect(() => {
    if (shakeKey > 0) {
      shake.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(6, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [shakeKey]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { translateX: shake.value }, { scale: scale.value }],
  }));

  const content = faceDown ? (
    <CardBack width={width} height={height} />
  ) : (
    <CardFace card={card} width={width} height={height} showPoints={showPoints} />
  );

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={faceDown ? 'Face-down card' : `${card.rank} of ${SUIT_NAME[card.suit]}`}
        onPressIn={() => (scale.value = withSpring(0.93))}
        onPressOut={() => (scale.value = withSpring(1))}
        style={[
          styles.shadow,
          { width, height, borderRadius: radius.sm + 2 },
          playable && styles.glow,
        ]}
      >
        {content}
        {/* Not playable right now: darken it (an overlay, so overlapping cards don't show through) */}
        {dimmed && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, { borderRadius: radius.sm + 2 }]} />}
      </Pressable>
    </Animated.View>
  );
}

function CardFace({ card, width, height, showPoints }) {
  const color = isRedSuit(card.suit) ? colors.cardRed : colors.cardBlack;
  const sym = SUIT_SYMBOL[card.suit];
  const special = ['J', '2', '8'].includes(card.rank) || (card.rank === 'A' && card.suit === 'S') || (card.rank === '7' && card.suit === 'H');
  const corner = Math.max(11, width * 0.22);
  return (
    <View style={[styles.face, { width, height, borderRadius: radius.sm + 2 }, special && styles.specialBorder]}>
      <View style={styles.corner}>
        <Text style={[styles.rank, { color, fontSize: corner }]}>{card.rank}</Text>
        <Text style={{ color, fontSize: corner * 0.85, marginTop: -3 }}>{sym}</Text>
      </View>
      <Text style={[styles.center, { color, fontSize: width * 0.5 }]}>{sym}</Text>
      {showPoints && (
        <View style={styles.pointsTag}>
          <Text style={styles.pointsText}>{cardPoints(card)}</Text>
        </View>
      )}
    </View>
  );
}

export function CardBack({ width, height }) {
  return (
    <LinearGradient
      colors={[colors.cardBack, colors.cardBackDark]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.back, { width, height, borderRadius: radius.sm + 2 }]}
    >
      <View style={[styles.backInner, { borderRadius: radius.sm }]}>
        <Text style={[styles.backText, { fontSize: width * 0.28 }]}>502</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  glow: {
    shadowColor: colors.amber,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 10,
  },
  face: {
    backgroundColor: colors.cardFace,
    borderWidth: 1,
    borderColor: '#D9D5C7',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dim: { backgroundColor: 'rgba(14, 16, 40, 0.45)' },
  specialBorder: { borderColor: colors.amber, borderWidth: 2 },
  corner: { position: 'absolute', top: 3, left: 5, alignItems: 'center' },
  rank: { fontWeight: '900' },
  center: { fontWeight: '700', marginTop: 8 },
  pointsTag: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    backgroundColor: colors.cardBlack,
    borderRadius: 6,
    paddingHorizontal: 4,
  },
  pointsText: { color: colors.amber, fontSize: 10, fontWeight: '800' },
  back: { alignItems: 'center', justifyContent: 'center', padding: 4 },
  backInner: {
    flex: 1,
    alignSelf: 'stretch',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: 'rgba(255,255,255,0.85)', fontWeight: '900', letterSpacing: 1 },
});
