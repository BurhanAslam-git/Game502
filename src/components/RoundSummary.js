// RoundSummary.js — the panel shown when a round (or the whole game) ends.
// Shows why the round ended, every player's leftover cards and points,
// the new totals, who got eliminated and, at game end, the final ranking.

import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import PlayingCard from './PlayingCard';
import AnimatedNumber from './AnimatedNumber';
import GameButton from './GameButton';
import Confetti from './Confetti';
import { finalStandings, ELIMINATION_SCORE } from '../game/engine';
import { colors, radius, seatColors } from '../theme';

const REASON_TEXT = {
  emptyHand: 'played their last card',
  sevenHearts: 'played the 7♥ and ended the round',
  blocked: 'had the lowest hand when nobody could move',
};

export default function RoundSummary({ state, onNextRound, onPlayAgain, onHome, saveStatus }) {
  const visible = state.phase === 'roundOver' || state.phase === 'gameOver';
  if (!visible || !state.lastRound) return null;

  const gameOver = state.phase === 'gameOver';
  const lr = state.lastRound;
  const winnerName = state.players[lr.winner].name;
  const human = state.players.find((p) => p.isHuman);
  const youWonGame = gameOver && human && state.gameWinner === human.id;
  const rows = state.players.filter((p, i) => lr.points[i] !== null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => {}}>
      <View style={styles.overlay}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.box}>
          {gameOver ? (
            <>
              <Text style={styles.trophy}>{youWonGame ? '🏆' : '🏁'}</Text>
              <Text style={styles.title}>
                {youWonGame ? 'You win the game!' : `${state.players[state.gameWinner].name} wins!`}
              </Text>
            </>
          ) : (
            <Text style={styles.title}>Round {lr.round} over</Text>
          )}
          <Text style={styles.reason}>
            {winnerName} {REASON_TEXT[lr.reason]}
          </Text>

          <ScrollView style={{ alignSelf: 'stretch' }} contentContainerStyle={{ gap: 8, paddingVertical: 10 }}>
            {rows.map((p, idx) => {
              const pts = lr.points[p.id];
              const outNow = lr.eliminatedNow.includes(p.id);
              return (
                <Animated.View
                  key={p.id}
                  entering={FadeInDown.delay(150 + idx * 90)}
                  style={[styles.row, p.id === lr.winner && styles.winnerRow]}
                >
                  <View style={[styles.dot, { backgroundColor: seatColors[p.id % seatColors.length] }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>
                      {p.id === lr.winner ? '👑 ' : ''}
                      {p.name}
                      {outNow ? '  — OUT' : ''}
                    </Text>
                    <View style={styles.cards}>
                      {p.hand.length === 0 ? (
                        <Text style={styles.noCards}>no cards left</Text>
                      ) : (
                        p.hand.map((c) => <PlayingCard key={c.id} card={c} width={26} style={{ marginRight: 3 }} />)
                      )}
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.pts, pts === 0 && { color: colors.mint }]}>+{pts}</Text>
                    <AnimatedNumber
                      value={p.total}
                      style={[styles.total, p.total >= ELIMINATION_SCORE && { color: colors.coral }]}
                    />
                  </View>
                </Animated.View>
              );
            })}

            {gameOver && (
              <View style={styles.standings}>
                <Text style={styles.standTitle}>Final standings</Text>
                {finalStandings(state).map((p, i) => (
                  <Text key={p.id} style={styles.standRow}>
                    {i + 1}. {p.name} — {p.total} pts
                    {p.eliminatedInRound ? ` (out in round ${p.eliminatedInRound})` : ''}
                  </Text>
                ))}
                <Text style={styles.save}>{saveStatus}</Text>
              </View>
            )}
          </ScrollView>

          {gameOver ? (
            <View style={styles.btnRow}>
              <GameButton title="Home" variant="secondary" onPress={onHome} style={{ flex: 1 }} />
              <GameButton title="Play again" icon="↻" onPress={onPlayAgain} style={{ flex: 1.4 }} />
            </View>
          ) : (
            <GameButton title={`Deal round ${lr.round + 1}`} onPress={onNextRound} style={{ alignSelf: 'stretch' }} />
          )}
        </Animated.View>
        {youWonGame && <Confetti />}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  trophy: { fontSize: 46 },
  title: { color: colors.amber, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  reason: { color: colors.muted, marginTop: 4, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.md,
    padding: 10,
  },
  winnerRow: { borderWidth: 1.5, borderColor: colors.amber },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { color: colors.text, fontWeight: '800', fontSize: 15 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, gap: 3 },
  noCards: { color: colors.mint, fontSize: 12 },
  pts: { color: colors.amber, fontWeight: '900', fontSize: 16 },
  total: { color: colors.text, fontWeight: '700', fontSize: 13 },
  standings: { marginTop: 8, padding: 12, backgroundColor: colors.bgTop, borderRadius: radius.md },
  standTitle: { color: colors.amber, fontWeight: '900', marginBottom: 6 },
  standRow: { color: colors.text, marginVertical: 2 },
  save: { color: colors.muted, fontSize: 12, marginTop: 8 },
  btnRow: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', marginTop: 6 },
});
