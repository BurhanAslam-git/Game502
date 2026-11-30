// OpponentSeat.js — one computer player at the top of the table:
// avatar, name, total score, number of cards (as a small fan of card backs).
// When it is their turn the ring pulses (Reanimated withRepeat).

import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { CardBack } from './PlayingCard';
import AnimatedNumber from './AnimatedNumber';
import { colors, radius, seatColors } from '../theme';

export default function OpponentSeat({ player, isTurn, width = 96 }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(0, { duration: 200 });
    }
  }, [isTurn]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.12 }],
    opacity: 0.35 + pulse.value * 0.65,
  }));

  const color = seatColors[player.id % seatColors.length];
  // Narrow seats (4–5 opponents on a small phone) show one card back + the count.
  const shown = width < 84 ? Math.min(player.hand.length, 1) : Math.min(player.hand.length, 6);

  return (
    <View style={[styles.seat, { width }, player.eliminated && styles.out]}>
      <View style={styles.avatarWrap}>
        <Animated.View style={[styles.ring, { borderColor: isTurn ? colors.amber : 'transparent' }, ringStyle]} />
        <View style={[styles.avatar, { backgroundColor: color }]}>
          <Text style={styles.avatarText}>{player.name.slice(0, 1).toUpperCase()}</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={styles.name}>
        {player.name}
      </Text>

      {player.eliminated ? (
        <Text style={styles.outText}>OUT</Text>
      ) : (
        <View style={styles.fan}>
          {Array.from({ length: shown }).map((_, i) => (
            <View key={i} style={{ marginLeft: i === 0 ? 0 : -14, transform: [{ rotate: `${(i - shown / 2) * 5}deg` }] }}>
              <CardBack width={20} height={28} />
            </View>
          ))}
          <Text style={styles.count}>{player.hand.length}</Text>
        </View>
      )}

      <View style={styles.scoreRow}>
        <AnimatedNumber value={player.total} style={[styles.score, player.total >= 400 && { color: colors.coral }]} />
        <Text style={styles.scoreMax}>/502</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  out: { opacity: 0.4 },
  avatarWrap: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 46, height: 46, borderRadius: 23, borderWidth: 3 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '900', color: '#141433', fontSize: 16 },
  name: { color: colors.text, fontWeight: '700', fontSize: 13, marginTop: 2, maxWidth: '100%' },
  fan: { flexDirection: 'row', alignItems: 'center', height: 32, marginTop: 2 },
  count: { color: colors.amber, fontWeight: '900', marginLeft: 6, fontSize: 14 },
  outText: { color: colors.coral, fontWeight: '900', height: 32, textAlignVertical: 'center', marginTop: 6 },
  scoreRow: { flexDirection: 'row', alignItems: 'flex-end' },
  score: { color: colors.text, fontWeight: '800', fontSize: 14 },
  scoreMax: { color: colors.muted, fontSize: 11, marginBottom: 1 },
});
