// bot.js — decision-making for computer players.
// The bot only uses the same legal-move functions as the human, so it can never cheat.
// It returns a move object: { type: 'play', cardId, chosenSuit } or { type: 'draw' }.

import { cardPoints, handPoints, isJack, isSevenOfHearts, isTwo, isAceOfSpades, isEight, SUITS } from './cards';
import { legalCards, nextActive, activePlayers } from './engine';

// Pick the suit the bot holds most of (ignoring Jacks), so it can keep playing.
export function bestSuitFor(hand) {
  const count = { S: 0, H: 0, D: 0, C: 0 };
  for (const c of hand) if (!isJack(c)) count[c.suit] += cardPoints(c) + 10;
  return SUITS.reduce((a, b) => (count[b] > count[a] ? b : a));
}

export function chooseBotMove(state, me) {
  const hand = state.players[me].hand;
  const legal = legalCards(state, me);

  if (legal.length === 0) return { type: 'draw' };

  // A penalty is waiting and we can answer it: always pass it on.
  if (state.pending) {
    const card = legal.reduce((a, b) => (cardPoints(b) > cardPoints(a) ? b : a));
    return { type: 'play', cardId: card.id };
  }

  const opponents = activePlayers(state).filter((i) => i !== me);
  const someoneAlmostOut = opponents.some((i) => state.players[i].hand.length <= 1);
  const next = nextActive(state, me);
  const nextIsThreat = state.players[next].hand.length <= 3;

  // 7♥ ends the round. Use it when an opponent is about to go out, or our hand is cheap.
  const seven = legal.find(isSevenOfHearts);
  if (seven) {
    const restPoints = handPoints(hand) - 100;
    if (someoneAlmostOut || restPoints <= 20 || hand.length === 1) {
      return { type: 'play', cardId: seven.id };
    }
  }

  // Normal cards first (not the 7♥, keep Jacks as a backup).
  const normal = legal.filter((c) => !isSevenOfHearts(c) && !isJack(c));
  if (normal.length) {
    const scoreOf = (c) => {
      let s = cardPoints(c); // dump expensive cards early
      if (nextIsThreat && (isTwo(c) || isAceOfSpades(c) || isEight(c))) s += 60; // attack!
      // Prefer staying in a suit we still hold.
      s += hand.filter((h) => h.suit === c.suit && h.id !== c.id).length * 3;
      return s + Math.random() * 4; // a little randomness so games differ
    };
    const card = normal.reduce((a, b) => (scoreOf(b) > scoreOf(a) ? b : a));
    return { type: 'play', cardId: card.id };
  }

  const jack = legal.find(isJack);
  if (jack) {
    const rest = hand.filter((c) => c.id !== jack.id);
    return { type: 'play', cardId: jack.id, chosenSuit: bestSuitFor(rest.length ? rest : hand) };
  }

  // Only the 7♥ is playable but holding many points: drawing is usually better.
  if (seven) return handPoints(hand) - 100 > 60 ? { type: 'draw' } : { type: 'play', cardId: seven.id };
  return { type: 'draw' };
}
