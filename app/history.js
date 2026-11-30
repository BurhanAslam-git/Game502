// app/history.js — BONUS: list of past games loaded from Firebase Realtime Database.
// Tap a game to expand it and see the score of every round.

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import ScreenBackground from '../src/components/ScreenBackground';
import GameButton from '../src/components/GameButton';
import ConfirmModal from '../src/components/ConfirmModal';
import { fetchGames, deleteGame, isFirebaseConfigured } from '../src/services/historyService';
import { colors, radius } from '../src/theme';

const REASON = { emptyHand: 'went out', sevenHearts: 'played 7♥', blocked: 'blocked round' };

function formatDate(ms) {
  const d = new Date(ms);
  return `${d.toLocaleDateString()} · ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function HistoryScreen() {
  const router = useRouter();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const load = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setError('Firebase is not configured yet. Add your keys in src/services/firebaseConfig.js.');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      setGames(await fetchGames());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const wins = games.filter((g) => g.youWon).length;

  const confirmDelete = async () => {
    const id = toDelete;
    setToDelete(null);
    try {
      await deleteGame(id);
      setGames((list) => list.filter((g) => g.id !== id));
    } catch (e) {
      setError(e.message);
    }
  };

  const renderItem = ({ item, index }) => {
    const expanded = open === item.id;
    return (
      <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60)} layout={LinearTransition}>
        <Pressable onPress={() => setOpen(expanded ? null : item.id)} style={[styles.card, item.youWon && styles.won]}>
          <View style={styles.row}>
            <Text style={styles.result}>{item.youWon ? '🏆 Won' : `#${item.yourPlace} place`}</Text>
            <Text style={styles.date}>{formatDate(item.finishedAt)}</Text>
          </View>
          <Text style={styles.line}>
            {item.playerName} vs {item.playerCount - 1} bot{item.playerCount > 2 ? 's' : ''} · {item.rounds} rounds · winner{' '}
            <Text style={{ color: colors.amber }}>{item.winnerName}</Text>
          </Text>

          <View style={styles.chips}>
            {(item.players || []).map((p) => (
              <View key={p.name + p.place} style={[styles.chip, p.isHuman && styles.chipMe]}>
                <Text style={styles.chipText}>
                  {p.place}. {p.name} {p.total}
                </Text>
              </View>
            ))}
          </View>

          {expanded && (
            <View style={styles.rounds}>
              {(item.roundLog || []).map((r) => (
                <View key={r.round} style={styles.roundRow}>
                  <Text style={styles.roundTitle}>
                    R{r.round} · {r.winnerName} {REASON[r.reason] || ''}
                  </Text>
                  <Text style={styles.roundScores}>
                    {(r.scores || []).map((s) => `${s.name} +${s.points} (${s.total})`).join('   ')}
                  </Text>
                </View>
              ))}
              <GameButton title="Delete this game" small variant="ghost" onPress={() => setToDelete(item.id)} style={{ marginTop: 8 }} />
            </View>
          )}
          <Text style={styles.more}>{expanded ? '▲ hide rounds' : '▼ tap for round-by-round scores'}</Text>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <ScreenBackground>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Score history</Text>
        {games.length > 0 && (
          <Text style={styles.summary}>
            {games.length} games · {wins} wins · {Math.round((wins / games.length) * 100)}% win rate
          </Text>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.amber} size="large" style={{ marginTop: 60 }} />
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{error}</Text>
          <GameButton title="Try again" small onPress={() => { setLoading(true); load(); }} />
        </View>
      ) : (
        <FlatList
          data={games}
          keyExtractor={(g) => g.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.amber} />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No finished games yet. Play one and it will appear here!</Text>
              <GameButton title="Play now" small onPress={() => router.replace('/setup')} />
            </View>
          }
        />
      )}

      <ConfirmModal
        visible={!!toDelete}
        title="Delete this game?"
        message="It will be removed from the history for good."
        confirmText="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 12, gap: 6 },
  back: { color: colors.muted, fontSize: 16, fontWeight: '700' },
  title: { color: colors.text, fontSize: 30, fontWeight: '900' },
  summary: { color: colors.mint, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  won: { borderColor: colors.amber },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  result: { color: colors.text, fontWeight: '900', fontSize: 17 },
  date: { color: colors.muted, fontSize: 12 },
  line: { color: colors.muted, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: { backgroundColor: colors.bgTop, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipMe: { backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.mint },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  rounds: { marginTop: 12, gap: 8 },
  roundRow: { backgroundColor: colors.bgTop, borderRadius: radius.sm, padding: 8 },
  roundTitle: { color: colors.amber, fontWeight: '800', fontSize: 13 },
  roundScores: { color: colors.text, fontSize: 12, marginTop: 2 },
  more: { color: colors.muted, fontSize: 11, marginTop: 10, textAlign: 'center' },
  empty: { alignItems: 'center', gap: 16, padding: 30 },
  emptyText: { color: colors.muted, textAlign: 'center', fontSize: 15 },
});
