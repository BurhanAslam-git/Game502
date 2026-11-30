// simulate.mjs — automatic test of the game engine (no phone needed).
// Run with:  npm run simulate
//
// It plays thousands of complete bot-vs-bot games and checks after every move that
// the rules are never broken (52 cards always accounted for, legal plays only,
// scores add up, exactly one winner, etc.). If anything is wrong it throws.

import { register } from 'node:module';

// The app imports files without ".js" (React Native style). Teach Node to do the same.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  try { return await next(spec, ctx); }
  catch (e) { if (spec.startsWith('.')) return next(spec + '.js', ctx); throw e; }
}`)
);

const { createGame, playCard, drawAction, startNextRound, canPlayCard, topCard, finalStandings } =
  await import('../src/game/engine.js');
const { chooseBotMove } = await import('../src/game/bot.js');
const { handPoints, cardPoints } = await import('../src/game/cards.js');

function assert(cond, msg) {
  if (!cond) throw new Error('RULE CHECK FAILED: ' + msg);
}

function countCards(s) {
  return s.drawPile.length + s.discardPile.length + s.players.reduce((n, p) => n + p.hand.length, 0);
}

const GAMES = Number(process.argv[2] || 2000);
let rounds = 0, moves = 0, sevenEnds = 0, blocked = 0, penalties = 0;

for (let g = 0; g < GAMES; g++) {
  const n = 2 + (g % 5); // 2..6 players
  let s = createGame(Array.from({ length: n }, (_, i) => ({ name: 'P' + i, isHuman: false })));
  let guard = 0;

  while (s.phase !== 'gameOver') {
    assert(++guard < 200000, 'game never finished');
    if (s.phase === 'roundOver') {
      const before = s.players.map((p) => p.total);
      s = startNextRound(s);
      assert(s.players.every((p, i) => p.total === before[i]), 'totals changed on new round');
      for (const p of s.players) assert(p.eliminated ? p.hand.length === 0 : p.hand.length === 7, 'bad deal');
      continue;
    }
    assert(countCards(s) === 52, 'cards lost or duplicated');
    assert(!s.players[s.currentPlayer].eliminated, 'eliminated player has the turn');

    const me = s.currentPlayer;
    const move = chooseBotMove(s, me);
    if (move.type === 'play') {
      const card = s.players[me].hand.find((c) => c.id === move.cardId);
      assert(canPlayCard(s, card), 'bot chose illegal card');
      if (s.pending) penalties++;
      s = playCard(s, me, move.cardId, move.chosenSuit);
      assert(topCard(s).id === card.id, 'played card not on top');
    } else {
      s = drawAction(s, me);
    }
    moves++;

    if (s.phase !== 'playing') {
      rounds++;
      const lr = s.lastRound;
      if (lr.reason === 'sevenHearts') sevenEnds++;
      if (lr.reason === 'blocked') blocked++;
      if (lr.reason === 'emptyHand') assert(lr.points[lr.winner] === 0, 'player who went out did not score 0');
      for (let i = 0; i < s.players.length; i++) {
        if (lr.points[i] !== null) assert(lr.points[i] === handPoints(s.players[i].hand), 'wrong round points');
      }
      assert(!lr.eliminatedNow.includes(lr.winner) || s.phase === 'gameOver', 'round winner eliminated');
    }
  }

  // Game-end checks
  const alive = s.players.filter((p) => !p.eliminated);
  assert(alive.length === 1, 'exactly one player should remain');
  assert(alive[0].id === s.gameWinner, 'winner is the last player standing');
  assert(finalStandings(s)[0].id === s.gameWinner, 'standings start with winner');
}

// Point table sanity check (from the rules page examples)
const c = (rank, suit) => ({ rank, suit });
assert(cardPoints(c('A', 'S')) + cardPoints(c('J', 'D')) + cardPoints(c('4', 'C')) === 135, 'A♠+J♦+4♣ = 135');
assert(cardPoints(c('7', 'H')) + cardPoints(c('A', 'S')) === 200, '7♥+A♠ = 200');
assert(['S', 'H', 'D', 'C'].reduce((n, s) => n + cardPoints(c('2', s)), 0) === 120, 'four 2s = 120');

console.log(`OK — ${GAMES} games, ${rounds} rounds, ${moves} moves checked.`);
console.log(`   rounds ended by 7♥: ${sevenEnds}, blocked rounds: ${blocked}, penalties answered: ${penalties}`);
