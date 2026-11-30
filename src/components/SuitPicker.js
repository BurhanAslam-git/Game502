// SuitPicker.js — pops up after you play a Jack so you can name the next suit.

import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { SUITS, SUIT_SYMBOL, SUIT_NAME, isRedSuit } from '../game/cards';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

export default function SuitPicker({ visible, onPick, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <Animated.View entering={ZoomIn.springify()} style={styles.box}>
          <Text style={styles.title}>Jack is wild!</Text>
          <Text style={styles.sub}>Name the suit the next player must follow</Text>
          <View style={styles.grid}>
            {SUITS.map((s) => (
              <Pressable
                key={s}
                accessibilityRole="button"
                accessibilityLabel={SUIT_NAME[s]}
                onPress={() => onPick(s)}
                style={({ pressed }) => [styles.suit, pressed && { transform: [{ scale: 0.94 }] }]}
              >
                <Text style={[styles.symbol, { color: isRedSuit(s) ? colors.cardRed : colors.cardBlack }]}>
                  {SUIT_SYMBOL[s]}
                </Text>
                <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
              </Pressable>
            ))}
          </View>
          <GameButton title="Cancel" variant="ghost" small onPress={onCancel} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 20 },
  box: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { color: colors.amber, fontSize: 22, fontWeight: '900' },
  sub: { color: colors.muted, marginTop: 4, marginBottom: 16, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginBottom: 16 },
  suit: {
    width: 120,
    height: 92,
    backgroundColor: colors.cardFace,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: { fontSize: 40, lineHeight: 46 },
  suitName: { fontWeight: '800', color: colors.cardBlack },
});
