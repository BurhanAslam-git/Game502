# 502 — Card Game (React Native / Expo)

A mobile version of the card game **502** (reference: https://502-game.vercel.app/), built with
React Native + Expo SDK 58. Same rules as the reference game, with our own UI, UX and animations.
You play against 1–5 computer opponents. Finished games are saved to **Firebase Realtime Database**
and shown on the History screen (bonus task).

---

## How to run

```bash
npm install          # first time only
npx expo start       # then scan the QR code with the Expo Go app (SDK 58) on your phone
npm run simulate     # automatic rules test: plays 2000 bot games and checks every move
```

---

## How to play 502 (the rules we implemented)

- 2–6 players, one 52-card deck (no jokers), 7 cards each.
- The first card turned up must be **neutral**: not a 2, Jack, Ace or 7♥. Otherwise it goes to the bottom of the deck and the next card is turned up.
- On your turn **play one card that matches the top card's suit or value**, or **draw one card** (your turn ends, and you can't play the drawn card). You may draw even if you could play.
- Special cards:

| Card | Effect |
|---|---|
| **Jack** | Wild. Name a suit. The next player must play that suit, another Jack or the 7♥. |
| **2** | The next player draws 2. Stackable: answering with a 2 makes it 4, 6, 8… The first player who doesn't add a 2 draws the total, and their turn ends. |
| **A♠** | The next player draws 5. Any other Ace passes the 5 on; it never grows. |
| **8** | The next player is skipped. The skipped player can answer with an 8 to pass the skip on. |
| **7♥** | Wild, and it **ends the round immediately**. |

- **Penalties first:** while a 2, Ace or skip penalty is waiting, you may only answer with the same type (2, Ace or 8) or accept it. A Jack or the 7♥ cannot cancel it.
- **The round ends** when someone plays their last card or plays the 7♥. If you go out on a 2 or A♠, the next player still draws the penalty.
- **Scoring:** the cards left in your hand. 7♥ and A♠ = 100 · 2, 8, J = 30 · other Aces = 20 · 10, Q, K = 10 · 3, 4, 5, 6, 9 and the other 7s = 5. The player who went out scores 0. The 7♥ player still counts their cards.
- **Elimination:** after each round, anyone on **502 or more is out**, except the round winner (safe that round). If everyone left crosses 502 in the same round, the lowest total wins. **The last player left wins.**
- The next round is started by the player with the fewest points last round (the round winner on a tie).

**Edge cases the reference rules don't cover, and what we chose:**
- An 8 as the start card has no effect.
- Going out on an 8 or a Jack just ends the round.
- If nobody can draw or play for a full lap, the round is "blocked" and the lowest hand wins it. This is very rare: it never happened in 2000 simulated games.

---

## Project structure: what every file does

```
app/                      ← SCREENS (Expo Router: each file is a screen/route)
  _layout.js              Root of the app: Stack navigator, status bar, gesture root view
  index.js                Home screen: title, scrolling card ribbon (Marquee), menu (Stagger)
  setup.js                New-game screen: your name + number of computer opponents
  game.js                 The game table: opponents, piles, your hand, buttons, pop-ups
  history.js              BONUS: past games loaded from Firebase, tap to see every round

src/game/                 ← GAME LOGIC (pure JavaScript, no UI)
  cards.js                Deck creation, shuffle, special-card checks, point values
  engine.js               All the rules: legal moves, play, draw, penalties, scoring, elimination
  bot.js                  The computer players' decisions (uses the same legal-move rules)

src/hooks/
  useGame.js              Connects the engine to React: state, actions, bot timer, saving to Firebase

src/components/           ← REUSABLE UI PIECES
  PlayingCard.js          One card (face or back). Lift/glow if playable, squish on press, shake if illegal
  GameButton.js           Squishy animated button used everywhere
  AnimatedNumber.js       Score that counts up and pops when it changes
  OpponentSeat.js         Computer player's avatar, card count, score; pulses on their turn
  SuitPicker.js           Pop-up to name a suit after playing a Jack
  RoundSummary.js         End-of-round / end-of-game panel (cards left, points, ranking)
  ConfirmModal.js         "Are you sure?" dialog for Quit and Restart
  Confetti.js             Confetti burst when you win
  ScreenBackground.js     Gradient background + safe area for every screen

src/services/
  firebaseConfig.js       Your Firebase project keys
  historyService.js       Save, load and delete games in Firebase Realtime Database

src/theme.js              Colours, spacing and fonts in one place
scripts/simulate.mjs      Automatic test: thousands of bot games, checks the rules after every move
app.json                  Expo app config (name, icon, dark mode, router plugin)
package.json              Dependencies and scripts
```

### How the parts work together

1. `engine.js` holds **the game state**: one plain object with the players, hands, draw pile, discard pile, current player, waiting penalty, phase and round history. Every action (`playCard`, `drawAction`, `startNextRound`) returns a **new** state and never changes the old one. Illegal actions throw an `Error` with a friendly message.
2. `useGame.js` keeps that state in `useState`. When you tap a card it calls the engine. If the engine throws, the message is shown in a small notice and the card shakes; the app never crashes. When it's a bot's turn, a `useEffect` waits about 1 second and then applies the bot's move.
3. `game.js` only draws the state: whose turn it is, which cards are playable (raised and glowing), the waiting penalty (red banner) and the active suit (chip).
4. When the game ends, `useGame.js` saves a summary to Firebase **once**. `history.js` reads it back.

---

## Animations (AnimateReactNative)

The animations follow https://www.animatereactnative.com, which builds on **react-native-reanimated**:

| Where | What | Package |
|---|---|---|
| Home | Endless scrolling ribbon of special cards | `@animatereactnative/marquee` |
| Home | Title and buttons appear one after another | `@animatereactnative/stagger` |
| Hand | Cards deal in, playable cards float up, cards slide together when one is played | `react-native-reanimated` (layout animations, `withSpring`) |
| Discard pile | New card zooms onto the pile | Reanimated `ZoomIn` |
| Illegal card | Card shakes | Reanimated `withSequence` |
| Opponent's turn | Avatar ring pulses | Reanimated `withRepeat` |
| Scores | Numbers count up and pop | `AnimatedNumber` |
| Buttons | Squish on press | Reanimated `withSpring` |
| Win | Confetti | Reanimated `withTiming` |

---

## Firebase setup (bonus: score history)

1. Go to https://console.firebase.google.com and **Add project**. Google Analytics is not needed.
2. **Build → Realtime Database → Create database**. Pick a location and choose **Start in test mode**.
3. Open the **Rules** tab, paste this and click Publish:
   ```json
   {
     "rules": {
       "games": { ".read": true, ".write": true, ".indexOn": ["finishedAt"] }
     }
   }
   ```
4. **Project settings (gear) → General → Your apps → Web (</>)**. Register the app and copy the `firebaseConfig` values into `src/services/firebaseConfig.js`. Make sure `databaseURL` is the URL shown on the Realtime Database page.
5. Finish a game, then open **Score History**.

Each saved game looks like this:
`games/<id> = { playerName, winnerName, youWon, yourPlace, playerCount, rounds, startedAt, finishedAt, players[], roundLog[] }`
