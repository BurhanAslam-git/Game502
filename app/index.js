// app/index.js — Home screen ("/").
// Animations from AnimateReactNative packages:
//   • <Marquee>  (@animatereactnative/marquee) — endless scrolling ribbon of cards
//   • <Stagger>  (@animatereactnative/stagger) — title and buttons appear one after another

import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Marquee } from '@animatereactnative/marquee';
import { Stagger } from '@animatereactnative/stagger';
import { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import ScreenBackground from '../src/components/ScreenBackground';
import PlayingCard from '../src/components/PlayingCard';
import GameButton from '../src/components/GameButton';
import { colors } from '../src/theme';

// The special cards of 502, shown in the ribbon.
const RIBBON = [
  { id: '7H', rank: '7', suit: 'H' },
  { id: 'AS', rank: 'A', suit: 'S' },
  { id: 'JD', rank: 'J', suit: 'D' },
  { id: '2C', rank: '2', suit: 'C' },
  { id: '8H', rank: '8', suit: 'H' },
  { id: 'KS', rank: 'K', suit: 'S' },
  { id: 'QD', rank: 'Q', suit: 'D' },
];

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <Stagger
          stagger={90}
          duration={500}
          entering={() => FadeInDown.springify()}
          exiting={() => FadeOutUp}
          style={styles.titleBlock}
        >
          <Text style={styles.kicker}>THE CARD GAME</Text>
          <Text style={styles.title}>502</Text>
          <Text style={styles.tagline}>Empty your hand. Dodge the points.{'\n'}Survive below 502.</Text>
        </Stagger>

        <View style={styles.ribbon}>
          <Marquee spacing={14} speed={0.6}>
            <View style={styles.ribbonRow}>
              {RIBBON.map((c, i) => (
                <PlayingCard key={c.id} card={c} width={58} showPoints style={{ transform: [{ rotate: `${i % 2 ? 6 : -6}deg` }] }} />
              ))}
            </View>
          </Marquee>
        </View>

        <Stagger stagger={110} duration={450} initialEnteringDelay={400} entering={() => FadeInDown.springify()} style={styles.menu}>
          <GameButton title="Play vs Computer" icon="▶" onPress={() => router.push('/setup')} />
          <GameButton title="Score History" icon="☰" variant="secondary" onPress={() => router.push('/history')} />
        </Stagger>

        <Text style={styles.footer}>2–6 players · 7 cards each · last one under 502 wins</Text>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', paddingVertical: 28 },
  titleBlock: { alignItems: 'center', marginTop: 20 },
  kicker: { color: colors.mint, letterSpacing: 6, fontWeight: '800', fontSize: 13 },
  title: {
    color: colors.amber,
    fontSize: 110,
    fontWeight: '900',
    lineHeight: 118,
    textShadowColor: 'rgba(255,194,75,0.45)',
    textShadowRadius: 24,
  },
  tagline: { color: colors.muted, textAlign: 'center', fontSize: 16, lineHeight: 23 },
  ribbon: { height: 120, justifyContent: 'center' },
  ribbonRow: { flexDirection: 'row', gap: 14, paddingVertical: 14 },
  menu: { gap: 14, paddingHorizontal: 28 },
  footer: { color: colors.muted, textAlign: 'center', fontSize: 12 },
});
