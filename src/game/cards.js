// cards.js — everything about a single card and the 52-card deck.
// No UI here: just plain data + helper functions, so it is easy to test and explain.

export const SUITS = ['S', 'H', 'D', 'C']; // Spades, Hearts, Diamonds, Clubs
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const isRedSuit = (suit) => suit === 'H' || suit === 'D';

// A card is a small object: { id: 'AS', rank: 'A', suit: 'S' }
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: rank + suit, rank, suit });
    }
  }
  return deck; // 52 cards, no jokers
}

// Fisher–Yates shuffle. Returns a NEW array (never mutates the input).
export function shuffle(cards) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Special-card checks (used by the rules engine) ----
export const isSevenOfHearts = (c) => c.rank === '7' && c.suit === 'H';
export const isAceOfSpades = (c) => c.rank === 'A' && c.suit === 'S';
export const isJack = (c) => c.rank === 'J';
export const isTwo = (c) => c.rank === '2';
export const isEight = (c) => c.rank === '8';
export const isAce = (c) => c.rank === 'A';

// A round must start on a "neutral" card: not a 2, not a Jack, not an Ace, not the 7 of Hearts.
export const isNeutralStartCard = (c) =>
  !isTwo(c) && !isJack(c) && !isAce(c) && !isSevenOfHearts(c);

// ---- Scoring: points for a card left in your hand when the round ends ----
// 7♥ and A♠ = 100 | 2, 8, J = 30 | other Aces = 20 | 10, Q, K = 10 | 3,4,5,6,9 and other 7s = 5
export function cardPoints(c) {
  if (isSevenOfHearts(c) || isAceOfSpades(c)) return 100;
  if (isTwo(c) || isEight(c) || isJack(c)) return 30;
  if (isAce(c)) return 20;
  if (c.rank === '10' || c.rank === 'Q' || c.rank === 'K') return 10;
  return 5; // 3, 4, 5, 6, 9 and 7♠ 7♦ 7♣
}

export const handPoints = (hand) => hand.reduce((sum, c) => sum + cardPoints(c), 0);

export const cardLabel = (c) => `${c.rank}${SUIT_SYMBOL[c.suit]}`;
