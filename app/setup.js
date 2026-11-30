// app/setup.js — choose your name and how many computer opponents (1–5 → 2–6 players).

import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import ScreenBackground from '../src/components/ScreenBackground';
import GameButton from '../src/components/GameButton';
import { colors, radius, seatColors } from '../src/theme';
import { BOT_NAMES } from '../src/hooks/useGame';

export default function SetupScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [bots, setBots] = useState(3);

  const trimmed = name.trim();
  const nameError = trimmed.length > 0 && !/^[\p{L}\p{N} _-]+$/u.test(trimmed) ? 'Use letters, numbers and spaces only' : null;

  const start = () => {
    if (nameError) return;
    router.replace({ pathname: '/game', params: { name: trimmed || 'You', bots: String(bots) } });
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Text style={styles.back}>‹ Back</Text>
          </Pressable>
          <Animated.Text entering={FadeInDown} style={styles.title}>
            New game
          </Animated.Text>

          <Animated.View entering={FadeInDown.delay(80)} style={styles.card}>
            <Text style={styles.label}>Your name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="You"
              placeholderTextColor={colors.muted}
              maxLength={14}
              style={[styles.input, nameError && { borderColor: colors.coral }]}
              returnKeyType="done"
            />
            {nameError && <Text style={styles.error}>{nameError}</Text>}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(160)} style={styles.card}>
            <Text style={styles.label}>Computer opponents</Text>
            <View style={styles.choices}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setBots(n)}
                  accessibilityRole="button"
                  accessibilityLabel={`${n} opponents`}
                  style={[styles.choice, bots === n && styles.choiceOn]}
                >
                  <Text style={[styles.choiceText, bots === n && { color: '#1B1535' }]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.hint}>{bots + 1} players at the table</Text>

            <Animated.View layout={LinearTransition} style={styles.table}>
              {[trimmed || 'You', ...BOT_NAMES.slice(0, bots)].map((n, i) => (
                <Animated.View key={i} entering={FadeInDown} layout={LinearTransition} style={styles.seat}>
                  <View style={[styles.avatar, { backgroundColor: seatColors[i] }]}>
                    <Text style={styles.avatarText}>{n.slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <Text style={styles.seatName} numberOfLines={1}>
                    {n}
                  </Text>
                </Animated.View>
              ))}
            </Animated.View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(240)}>
            <GameButton title="Deal the cards" icon="▶" onPress={start} disabled={!!nameError} />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 16 },
  back: { color: colors.muted, fontSize: 16, fontWeight: '700' },
  title: { color: colors.text, fontSize: 32, fontWeight: '900' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.amber, fontWeight: '800', marginBottom: 10, fontSize: 14, letterSpacing: 0.5 },
  input: {
    backgroundColor: colors.bgTop,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  error: { color: colors.coral, marginTop: 6, fontSize: 12 },
  choices: { flexDirection: 'row', gap: 10 },
  choice: {
    flex: 1,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.bgTop,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  choiceOn: { backgroundColor: colors.amber, borderColor: colors.amber },
  choiceText: { color: colors.text, fontSize: 20, fontWeight: '900' },
  hint: { color: colors.muted, marginTop: 8, fontSize: 13 },
  table: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  seat: { alignItems: 'center', width: 58 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontWeight: '900', color: '#141433', fontSize: 18 },
  seatName: { color: colors.text, fontSize: 12, marginTop: 4 },
});
