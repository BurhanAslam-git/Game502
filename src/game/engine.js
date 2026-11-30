// engine.js — the complete rules of 502 as PURE functions.
//
// Every function takes the current game `state` and returns a NEW state object.
// Nothing here knows about React, screens or animations. That makes the rules
// easy to test (see scripts/simulate.js) and easy to explain in the viva.
//
// Rules implemented (from the reference game's rules page):
//  • 52 cards, no jokers, 2–6 players, 7 cards each.
//  • Start card must be neutral (not 2, Jack, Ace or 7♥) — otherwise it goes to the bottom
//    of the deck and the next card is turned up.
//  • On your turn: play ONE card matching the top card by suit or value, OR draw one card.
//    Drawing ends your turn (you cannot play the drawn card). You may draw even if you could play.
//  • Jack: wild, name a suit. Next player must play that suit, another Jack or the 7♥.
//  • 2: next player draws 2. Stackable with more 2s (2, 4, 6, 8…). First player who can't/won't
//    add a 2 draws the whole total and their turn ends.
//  • A♠: next player draws 5. Any other Ace passes the 5 on (it never grows).
//  • 8: next player is skipped. The skipped player may answer with an 8 to pass the skip on.
//  • Penalties first: while a 2 / Ace / skip penalty is waiting you may ONLY answer with the
//    matching card type (2 / Ace / 8) or accept it. Jack and 7♥ cannot cancel a penalty.
//  • 7♥: wild and ends the round immediately.
//  • Round ends when a player empties their hand or plays the 7♥. If a player goes out on a
//    2 or A♠ the next player still draws the penalty before scoring (no chance to answer).
//  • Everyone scores the points left in their hand (the player who went out scores 0; the 7♥
//    player still counts their remaining cards). Totals carry over.
//  • After each round anyone with 502+ is eliminated — except the round winner, who is safe
//    for that round. If every remaining player crosses 502 in the same round, the lowest total
//    wins. Last player left wins.
//  • Next round: the player who collected the fewest points goes first (the round winner on a tie).
//  • Empty draw pile: every discard except the top card is shuffled into a new draw pile.

import {
  createDeck,
  shuffle,
  handPoints,
  isNeutralStartCard,
  isSevenOfHearts,
  isAceOfSpades,
  isJack,
  isTwo,
  isEight,
  isAce,
  cardLabel,
  SUIT_NAME,
} from './cards';

export const ELIMINATION_SCORE = 502;
export const HAND_SIZE = 7;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

// Deep-enough copy so we never mutate the previous state (React needs new objects).
function clone(state) {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p, hand: [...p.hand] })),
    drawPile: [...state.drawPile],
    discardPile: [...state.discardPile],
    log: [...state.log],
  };
}

function addLog(s, text) {
  s.log.push(text);
  if (s.log.length > 40) s.log.shift();
}

export const topCard = (state) => state.discardPile[state.discardPile.length - 1];

export const activePlayers = (state) =>
  state.players.map((p, i) => i).filter((i) => !state.players[i].eliminated);

// Index of the next player (same direction every time) who is still in the game.
export function nextActive(state, from) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (!state.players[i].eliminated) return i;
  }
  return from;
}

// Draw `count` cards for player `p`. Reshuffles the discard pile (minus the top card)
// into a new draw pile when the draw pile runs out. Returns how many were really drawn.
function drawCards(s, p, count) {
  let drawn = 0;
  for (let k = 0; k < count; k++) {
    if (s.drawPile.length === 0) {
      if (s.discardPile.length <= 1) break; // nothing left anywhere to draw
      const top = s.discardPile.pop();
      s.drawPile = shuffle(s.discardPile);
      s.discardPile = [top];
      addLog(s, 'Draw pile empty: discards shuffled into a new pile');
    }
    s.players[p].hand.push(s.drawPile.pop());
    drawn++;
  }
  return drawn;
}

// ---------------------------------------------------------------------------
// Game / round setup
// ---------------------------------------------------------------------------

// playerConfigs: [{ name, isHuman }]
export function createGame(playerConfigs) {
  if (playerConfigs.length < 2 || playerConfigs.length > 6) {
    throw new Error('502 needs 2 to 6 players');
  }
  const base = {
    players: playerConfigs.map((cfg, i) => ({
      id: i,
      name: cfg.name,
      isHuman: !!cfg.isHuman,
      hand: [],
      total: 0,
      eliminated: false,
      eliminatedInRound: null,
    })),
    drawPile: [],
    discardPile: [],
    activeSuit: null,
    currentPlayer: 0,
    pending: null,
    phase: 'playing',
    round: 0,
    roundWinner: null,
    lastRound: null,
    history: [],
    gameWinner: null,
    log: [],
    lastMove: null,
    seq: 0,
    stuckTurns: 0,
    startedAt: Date.now(),
  };
  // First round: the first player at the table (the human, seat 0) starts.
  return dealRound(base, 0);
}

export function dealRound(state, starter) {
  const s = clone(state);
  s.round += 1;
  s.drawPile = shuffle(createDeck());
  s.discardPile = [];
  s.pending = null;
  s.roundWinner = null;
  s.phase = 'playing';
  s.stuckTurns = 0;
  s.lastMove = null;

  // Deal 7 cards to every player who is still in the game.
  for (const p of s.players) {
    p.hand = [];
    if (!p.eliminated) {
      for (let k = 0; k < HAND_SIZE; k++) p.hand.push(s.drawPile.pop());
    }
  }

  // Turn up a neutral start card. Non-neutral cards go to the bottom of the deck.
  let start = s.drawPile.pop();
  while (!isNeutralStartCard(start)) {
    s.drawPile.unshift(start);
    start = s.drawPile.pop();
  }
  s.discardPile.push(start);
  s.activeSuit = start.suit;
  s.currentPlayer = starter;
  addLog(s, `Round ${s.round} — start card ${cardLabel(start)}. ${s.players[starter].name} starts.`);
  return s;
}

// ---------------------------------------------------------------------------
// Legal move checks
// ---------------------------------------------------------------------------

export function canPlayCard(state, card) {
  const { pending } = state;
  // Penalties come first: only the matching card type may answer.
  if (pending) {
    if (pending.type === 'two') return isTwo(card);
    if (pending.type === 'ace') return isAce(card);
    if (pending.type === 'skip') return isEight(card);
  }
  // Wild cards can go on anything.
  if (isJack(card) || isSevenOfHearts(card)) return true;
  const top = topCard(state);
  // After a Jack the named suit is the only thing that matters (or another wild).
  if (isJack(top)) return card.suit === state.activeSuit;
  return card.suit === state.activeSuit || card.rank === top.rank;
}

export function legalCards(state, playerIndex) {
  const p = state.players[playerIndex];
  return p.hand.filter((c) => canPlayCard(state, c));
}

// Text for the "draw" button, so the player always knows what drawing means right now.
export function drawActionLabel(state) {
  const { pending } = state;
  if (!pending) return 'Draw 1';
  if (pending.type === 'skip') return 'Accept skip';
  return `Draw ${pending.amount}`;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export function playCard(state, playerIndex, cardId, chosenSuit) {
  if (state.phase !== 'playing') throw new Error('The round is not in progress.');
  if (playerIndex !== state.currentPlayer) throw new Error("It's not your turn.");

  const player = state.players[playerIndex];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card) throw new Error('That card is not in your hand.');
  if (!canPlayCard(state, card)) {
    if (state.pending) {
      const need = { two: 'a 2', ace: 'an Ace', skip: 'an 8' }[state.pending.type];
      throw new Error(`A penalty is waiting: answer with ${need} or accept it.`);
    }
    throw new Error(`${cardLabel(card)} doesn't match the suit or value.`);
  }
  if (isJack(card) && !SUIT_NAME[chosenSuit]) throw new Error('Choose a suit for your Jack.');

  const s = clone(state);
  const me = s.players[playerIndex];
  me.hand = me.hand.filter((c) => c.id !== cardId);
  s.discardPile.push(card);
  s.seq += 1;
  s.stuckTurns = 0;
  s.lastMove = { player: playerIndex, type: 'play', card, seq: s.seq };

  // 7 of Hearts: ends the round immediately.
  if (isSevenOfHearts(card)) {
    s.activeSuit = card.suit;
    addLog(s, `${me.name} played the 7♥ and ended the round!`);
    return endRound(s, playerIndex, 'sevenHearts');
  }

  // Work out the new penalty (if any).
  const prev = s.pending;
  if (isTwo(card)) {
    const amount = (prev && prev.type === 'two' ? prev.amount : 0) + 2;
    s.pending = { type: 'two', amount };
  } else if (isAceOfSpades(card)) {
    s.pending = { type: 'ace', amount: 5 };
  } else if (isAce(card) && prev && prev.type === 'ace') {
    s.pending = { type: 'ace', amount: 5 }; // passed on, never grows
  } else if (isEight(card)) {
    s.pending = { type: 'skip' };
  } else {
    s.pending = null;
  }

  s.activeSuit = isJack(card) ? chosenSuit : card.suit;

  let msg = `${me.name} played ${cardLabel(card)}`;
  if (isJack(card)) msg += ` and named ${SUIT_NAME[chosenSuit]}`;
  if (s.pending?.type === 'two') msg += ` — draw ${s.pending.amount} is waiting`;
  if (s.pending?.type === 'ace') msg += prev?.type === 'ace' ? ' — passed the 5 on' : ' — draw 5!';
  if (s.pending?.type === 'skip') msg += ' — skip!';
  addLog(s, msg);

  const next = nextActive(s, playerIndex);

  // Player emptied their hand: round over. A 2/A♠ penalty is still drawn first.
  if (me.hand.length === 0) {
    if (s.pending && s.pending.type !== 'skip') {
      const n = drawCards(s, next, s.pending.amount);
      addLog(s, `${s.players[next].name} must still draw ${n} before scoring`);
    }
    s.pending = null;
    addLog(s, `${me.name} went out!`);
    return endRound(s, playerIndex, 'emptyHand');
  }

  s.currentPlayer = next;
  return s;
}

// The "draw" button. Meaning depends on the situation:
//  • 2/Ace penalty waiting -> draw the whole penalty, turn ends.
//  • skip waiting          -> lose this turn, no draw.
//  • otherwise             -> draw one card, turn ends.
export function drawAction(state, playerIndex) {
  if (state.phase !== 'playing') throw new Error('The round is not in progress.');
  if (playerIndex !== state.currentPlayer) throw new Error("It's not your turn.");

  const s = clone(state);
  const me = s.players[playerIndex];
  s.seq += 1;
  const pending = s.pending;
  s.pending = null;

  if (pending && pending.type === 'skip') {
    addLog(s, `${me.name} was skipped`);
    s.lastMove = { player: playerIndex, type: 'skip', seq: s.seq };
    s.stuckTurns = 0;
  } else {
    const want = pending ? pending.amount : 1;
    const got = drawCards(s, playerIndex, want);
    s.lastMove = { player: playerIndex, type: 'draw', count: got, seq: s.seq };
    if (pending) addLog(s, `${me.name} drew ${got} penalty card${got === 1 ? '' : 's'}`);
    else addLog(s, got ? `${me.name} drew a card` : `${me.name} could not draw — no cards left`);

    // Safety net (edge case not covered by the rules): if nobody can draw or play for a
    // full lap, the round is blocked and the player with the lowest hand wins it.
    s.stuckTurns = got === 0 ? s.stuckTurns + 1 : 0;
    if (s.stuckTurns >= activePlayers(s).length) {
      const ids = activePlayers(s);
      const best = ids.reduce((a, b) =>
        handPoints(s.players[b].hand) < handPoints(s.players[a].hand) ? b : a
      );
      addLog(s, 'Nobody can move — round blocked');
      return endRound(s, best, 'blocked');
    }
  }

  s.currentPlayer = nextActive(s, playerIndex);
  return s;
}

// ---------------------------------------------------------------------------
// Round end, scoring and elimination
// ---------------------------------------------------------------------------

function endRound(s, winner, reason) {
  s.pending = null;
  s.roundWinner = winner;

  const ids = activePlayers(s);
  const points = s.players.map(() => null); // null = not in this round
  for (const i of ids) {
    points[i] = handPoints(s.players[i].hand); // went-out player has 0 cards = 0 points
    s.players[i].total += points[i];
  }

  // Elimination check
  let eliminatedNow = [];
  const allCrossed = ids.every((i) => s.players[i].total >= ELIMINATION_SCORE);

  if (allCrossed) {
    // Everyone still in crossed 502 this round: lowest total wins.
    const lowest = Math.min(...ids.map((i) => s.players[i].total));
    const tied = ids.filter((i) => s.players[i].total === lowest);
    s.gameWinner = tied.includes(winner) ? winner : tied[0];
    eliminatedNow = ids.filter((i) => i !== s.gameWinner);
  } else {
    eliminatedNow = ids.filter(
      (i) => i !== winner && s.players[i].total >= ELIMINATION_SCORE
    );
  }

  for (const i of eliminatedNow) {
    s.players[i].eliminated = true;
    s.players[i].eliminatedInRound = s.round;
    addLog(s, `${s.players[i].name} reached ${s.players[i].total} and is eliminated`);
  }

  const remaining = activePlayers(s);
  if (s.gameWinner === null && remaining.length === 1) s.gameWinner = remaining[0];

  s.lastRound = { round: s.round, winner, reason, points, eliminatedNow };
  s.history = [
    ...s.history,
    {
      round: s.round,
      winner,
      reason,
      points,
      totals: s.players.map((p) => p.total),
    },
  ];

  if (s.gameWinner !== null) {
    s.phase = 'gameOver';
    addLog(s, `${s.players[s.gameWinner].name} wins the game!`);
  } else {
    s.phase = 'roundOver';
  }
  return s;
}

// Who starts the next round: fewest points collected last round (round winner on ties).
export function nextRoundStarter(state) {
  const remaining = activePlayers(state);
  const pts = state.lastRound.points;
  const fewest = Math.min(...remaining.map((i) => pts[i]));
  const tied = remaining.filter((i) => pts[i] === fewest);
  if (tied.includes(state.lastRound.winner)) return state.lastRound.winner;
  // Otherwise the first tied player going round the table from the winner.
  let i = state.lastRound.winner;
  for (let k = 0; k < state.players.length; k++) {
    i = (i + 1) % state.players.length;
    if (tied.includes(i)) return i;
  }
  return tied[0];
}

export function startNextRound(state) {
  if (state.phase !== 'roundOver') throw new Error('The round is not over yet.');
  return dealRound(state, nextRoundStarter(state));
}

// Final ranking: winner first, then by elimination round (later = better), then total.
export function finalStandings(state) {
  return state.players
    .map((p, i) => ({ ...p, index: i }))
    .sort((a, b) => {
      if (a.index === state.gameWinner) return -1;
      if (b.index === state.gameWinner) return 1;
      const ra = a.eliminatedInRound ?? Infinity;
      const rb = b.eliminatedInRound ?? Infinity;
      if (ra !== rb) return rb - ra;
      return a.total - b.total;
    });
}
