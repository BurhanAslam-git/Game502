// app/game.js — the game table ("/game?name=..&bots=..").
//
// Layout (top → bottom):
//   top bar (quit · round · restart) → opponents → table (draw pile, discard pile,
//   penalty banner, message) → your score + action button → your hand.
//
// All rule decisions come from src/game/engine.js through the useGame hook.
// This file only draws the state and turns taps into actions.

import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';

import ScreenBackground from '../src/components/ScreenBackground';
import PlayingCard, { CardBack } from '../src/components/PlayingCard';
import OpponentSeat from '../src/components/OpponentSeat';
import SuitPicker from '../src/components/SuitPicker';
import RoundSummary from '../src/components/RoundSummary';
import ConfirmModal from '../src/components/ConfirmModal';
import GameButton from '../src/components/GameButton';
import AnimatedNumber from '../src/components/AnimatedNumber';
import useGame from '../src/hooks/useGame';
import { canPlayCard, topCard, drawActionLabel, ELIMINATION_SCORE } from '../src/game/engine';
import { SUIT_SYMBOL, SUIT_NAME, RANKS, SUITS, isRedSuit, isJack, handPoints } from '../src/game/cards';
import { colors, radius, seatColors } from '../src/theme';

// Sort your hand by suit, then rank, so it is easy to read.
const sortHand = (hand) =>
  [...hand].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank));

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const playerName = typeof params.name === 'string' ? params.name : 'You';
  const botCount = Math.min(5, Math.max(1, parseInt(params.bots, 10) || 3)); // always 1..5

  const { state, error, saveStatus, humanOut, human, play, draw, nextRound, restart } = useGame(playerName, botCount);
  const { width, height } = useWindowDimensions();

  const [jackToPlay, setJackToPlay] = useState(null); // card waiting for a suit choice
  const [confirm, setConfirm] = useState(null); // 'quit' | 'restart' | null
  const [notice, setNotice] = useState(null); // small UI messages { text, seq }
  const [shake, setShake] = useState({ id: null, key: 0 });

  const myTurn = state.phase === 'playing' && state.currentPlayer === human.id && !humanOut;
  const top = topCard(state);
  const second = state.discardPile[state.discardPile.length - 2];
  const opponents = state.players.filter((p) => !p.isHuman);
  const hand = useMemo(() => sortHand(human.hand), [human.hand]);

  // Android back button → ask before leaving the game.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setConfirm('quit');
      return true;
    });
    return () => sub.remove();
  }, []);

  // Engine rejected a move → show its message.
  useEffect(() => {
    if (error) setNotice({ text: error.message, seq: error.seq });
  }, [error]);

  // Clear notices after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(t);
  }, [notice]);

  const onCardPress = (card) => {
    if (!myTurn) {
      setNotice({ text: state.phase === 'playing' ? 'Wait for your turn' : 'Round is over', seq: Date.now() });
      return;
    }
    if (!canPlayCard(state, card)) {
      setShake((s) => ({ id: card.id, key: s.key + 1 }));
      play(card.id); // engine explains why it's not allowed
      return;
    }
    if (isJack(card) && !state.pending) {
      setJackToPlay(card); // ask for a suit first
      return;
    }
    play(card.id);
  };

  // ---- Sizes that adapt to the phone width (responsive) ----
  // Card size follows the screen width AND height, so short/wide screens don't overlap.
  const cardW = Math.max(40, Math.min(80, width / 5.6, height / 11));
  const handArea = width - 24;
  const n = hand.length;
  const natural = n * cardW + (n - 1) * 6;
  const overlap = n > 1 && natural > handArea ? Math.max(-(cardW - 24), (handArea - cardW) / (n - 1) - cardW) : 6;
  const seatW = Math.min(104, (width - 24 - (opponents.length - 1) * 6) / opponents.length);

  const current = state.players[state.currentPlayer];
  const turnText = state.phase !== 'playing' ? '' : myTurn ? 'Your turn' : `${current.name} is thinking…`;
  const lastLog = state.log[state.log.length - 1];

  let pendingText = null;
  if (state.pending?.type === 'two') pendingText = `+${state.pending.amount} DRAW PENALTY`;
  if (state.pending?.type === 'ace') pendingText = 'A♠  +5 DRAW PENALTY';
  if (state.pending?.type === 'skip') pendingText = '8  SKIP';

  return (
    <ScreenBackground>
      {/* ---------- Top bar ---------- */}
      <View style={styles.topBar}>
        <GameButton title="Quit" small variant="ghost" onPress={() => setConfirm('quit')} />
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.round}>ROUND {state.round}</Text>
          <Text style={styles.sub}>{state.players.filter((p) => !p.eliminated).length} in the game</Text>
        </View>
        <GameButton title="Restart" icon="↻" small variant="ghost" onPress={() => setConfirm('restart')} />
      </View>

      {/* ---------- Opponents ---------- */}
      <View style={styles.opponents}>
        {opponents.map((p) => (
          <OpponentSeat key={p.id} player={p} width={seatW} isTurn={state.phase === 'playing' && state.currentPlayer === p.id} />
        ))}
      </View>

      {/* ---------- Table ---------- */}
      <View style={styles.table}>
        {pendingText && (
          <Animated.View key={pendingText} entering={ZoomIn.springify()} exiting={ZoomOut} style={styles.penalty}>
            <Text style={styles.penaltyText}>{pendingText}</Text>
          </Animated.View>
        )}

        <View style={styles.piles}>
          {/* Draw pile: tap it to draw on your turn */}
          <Pressable
            onPress={() => (myTurn ? draw() : setNotice({ text: 'Wait for your turn', seq: Date.now() }))}
            accessibilityRole="button"
            accessibilityLabel="Draw pile"
            style={styles.pile}
          >
            <View style={{ position: 'absolute', top: 4, left: 4 }}>
              <CardBack width={cardW * 1.15} height={cardW * 1.15 * 1.42} />
            </View>
            <CardBack width={cardW * 1.15} height={cardW * 1.15 * 1.42} />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{state.drawPile.length}</Text>
            </View>
          </Pressable>

          {/* Discard pile: the newest card zooms in on top */}
          <View style={styles.pile}>
            {second && (
              <View style={{ position: 'absolute', transform: [{ rotate: '-12deg' }] }}>
                <PlayingCard card={second} width={cardW * 1.15} />
              </View>
            )}
            {top && (
              <Animated.View key={top.id + state.round} entering={ZoomIn.springify().damping(12)}>
                <PlayingCard card={top} width={cardW * 1.15} />
              </Animated.View>
            )}
          </View>
        </View>

        {/* Active suit — important after a Jack names a new suit */}
        <View style={styles.suitChip}>
          <Text style={styles.suitLabel}>{isJack(top) ? 'Jack named' : 'Suit'}</Text>
          <Text style={[styles.suitSymbol, { color: isRedSuit(state.activeSuit) ? colors.coral : colors.text }]}>
            {SUIT_SYMBOL[state.activeSuit]} {SUIT_NAME[state.activeSuit]}
          </Text>
        </View>

        <Text style={[styles.turn, myTurn && { color: colors.mint }]}>{turnText}</Text>
        <Animated.Text key={state.log.length} entering={FadeIn} style={styles.log} numberOfLines={2}>
          {lastLog}
        </Animated.Text>
      </View>

      {/* ---------- Notice toast ---------- */}
      {notice && (
        <Animated.View key={notice.seq} entering={FadeInDown} exiting={FadeOut} style={styles.notice} pointerEvents="none">
          <Text style={styles.noticeText}>{notice.text}</Text>
        </Animated.View>
      )}

      {/* ---------- You ---------- */}
      <View style={styles.me}>
        <View style={[styles.meAvatar, { backgroundColor: seatColors[0] }, myTurn && styles.meTurn]}>
          <Text style={styles.meAvatarText}>{human.name.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.meName} numberOfLines={1}>
            {human.name}
            <Text style={styles.meHandPts}>  · hand {handPoints(human.hand)} pts</Text>
          </Text>
          <View style={styles.bar}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${Math.min(100, (human.total / ELIMINATION_SCORE) * 100)}%`,
                  backgroundColor: human.total >= 400 ? colors.coral : colors.mint,
                },
              ]}
            />
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AnimatedNumber value={human.total} style={styles.meScore} />
          <Text style={styles.sub}>of 502</Text>
        </View>
        {myTurn && (
          <GameButton
            title={drawActionLabel(state)}
            small
            variant={state.pending ? 'danger' : 'secondary'}
            onPress={draw}
            style={{ marginLeft: 8 }}
          />
        )}
      </View>

      {/* ---------- Your hand ---------- */}
      {humanOut ? (
        <Animated.View entering={FadeInUp} style={styles.outBox}>
          <Text style={styles.outTitle}>You are out!</Text>
          <Text style={styles.sub}>The computer players are finishing the game…</Text>
        </Animated.View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }} // don't stretch: leave the space to the table in the middle
          contentContainerStyle={[styles.hand, { minWidth: width }]}
        >
          {hand.map((card, i) => {
            const playable = myTurn && canPlayCard(state, card);
            return (
              <Animated.View
                key={card.id}
                entering={FadeInUp.delay(Math.min(i, 7) * 60).springify()}
                exiting={ZoomOut.duration(200)}
                layout={LinearTransition.springify().damping(16)}
                style={{ marginLeft: i === 0 ? 0 : overlap }}
              >
                <PlayingCard
                  card={card}
                  width={cardW}
                  playable={playable}
                  dimmed={myTurn && !playable}
                  shakeKey={shake.id === card.id ? shake.key : 0}
                  onPress={() => onCardPress(card)}
                />
              </Animated.View>
            );
          })}
        </ScrollView>
      )}

      {/* ---------- Pop-ups ---------- */}
      <SuitPicker
        visible={!!jackToPlay}
        onCancel={() => setJackToPlay(null)}
        onPick={(suit) => {
          const card = jackToPlay;
          setJackToPlay(null);
          play(card.id, suit);
        }}
      />

      <RoundSummary
        state={state}
        saveStatus={saveStatus}
        onNextRound={nextRound}
        onPlayAgain={restart}
        onHome={() => router.replace('/')}
      />

      <ConfirmModal
        visible={confirm === 'quit'}
        title="Leave this game?"
        message="Your progress in this game will be lost."
        confirmText="Leave"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          router.replace('/');
        }}
      />
      <ConfirmModal
        visible={confirm === 'restart'}
        title="Restart the game?"
        message="All scores go back to 0 and new cards are dealt."
        confirmText="Restart"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          restart();
        }}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 6 },
  round: { color: colors.amber, fontWeight: '900', letterSpacing: 2, fontSize: 15 },
  sub: { color: colors.muted, fontSize: 12 },
  opponents: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingHorizontal: 12, marginTop: 10 },
  table: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  penalty: {
    backgroundColor: colors.coral,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.pill,
    marginBottom: 10,
  },
  penaltyText: { color: '#fff', fontWeight: '900', letterSpacing: 1 },
  piles: { flexDirection: 'row', gap: 36, alignItems: 'center' },
  pile: { alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    backgroundColor: colors.amber,
    borderRadius: radius.pill,
    minWidth: 30,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
  },
  badgeText: { color: '#1B1535', fontWeight: '900', fontSize: 13 },
  suitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  suitLabel: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  suitSymbol: { fontWeight: '900', fontSize: 15 },
  turn: { color: colors.text, fontWeight: '800', fontSize: 16, marginTop: 12 },
  log: { color: colors.muted, textAlign: 'center', marginTop: 4, fontSize: 13, minHeight: 34 },
  notice: {
    position: 'absolute',
    alignSelf: 'center',
    top: '52%',
    backgroundColor: colors.surfaceLight,
    borderColor: colors.amber,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.md,
    maxWidth: '88%',
  },
  noticeText: { color: colors.text, fontWeight: '700', textAlign: 'center' },
  me: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    padding: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  meAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  meTurn: { borderWidth: 3, borderColor: colors.amber },
  meAvatarText: { fontWeight: '900', color: '#141433', fontSize: 16 },
  meName: { color: colors.text, fontWeight: '800', fontSize: 15 },
  meHandPts: { color: colors.muted, fontWeight: '600', fontSize: 12 },
  bar: { height: 6, backgroundColor: colors.bgTop, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  meScore: { color: colors.text, fontWeight: '900', fontSize: 20 },
  hand: { paddingHorizontal: 12, paddingTop: 22, paddingBottom: 14, alignItems: 'flex-end', justifyContent: 'center' },
  outBox: { alignItems: 'center', paddingVertical: 34 },
  outTitle: { color: colors.coral, fontWeight: '900', fontSize: 22 },
});
