// historyService.js — the BONUS task: saves finished games to Firebase Realtime Database
// and reads them back for the History screen.
//
// Database layout:
//   games/
//     <auto-id>: { playerName, winnerName, youWon, yourPlace, rounds, finishedAt, players: [...], roundLog: [...] }

import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, push, get, query, orderByChild, limitToLast, remove } from 'firebase/database';
import { firebaseConfig } from './firebaseConfig';
import { finalStandings } from '../game/engine';

export const isFirebaseConfigured = !String(firebaseConfig.apiKey).startsWith('PASTE');

let db = null;
function getDb() {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet (see src/services/firebaseConfig.js).');
  }
  if (!db) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    db = getDatabase(app);
  }
  return db;
}

// Never wait forever on a bad network: fail after `ms` milliseconds.
function withTimeout(promise, ms, what) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${what} timed out. Check your internet.`)), ms)),
  ]);
}

// Turn the finished engine state into a small, clean record for the database.
export function buildGameRecord(state) {
  const human = state.players.find((p) => p.isHuman);
  const standings = finalStandings(state);
  return {
    playerName: human ? human.name : 'Player',
    winnerName: state.players[state.gameWinner].name,
    youWon: !!human && state.gameWinner === human.id,
    yourPlace: human ? standings.findIndex((p) => p.id === human.id) + 1 : null,
    playerCount: state.players.length,
    rounds: state.round,
    startedAt: state.startedAt,
    finishedAt: Date.now(),
    players: standings.map((p, place) => ({
      name: p.name,
      isHuman: p.isHuman,
      total: p.total,
      place: place + 1,
      eliminatedInRound: p.eliminatedInRound ?? 0,
    })),
    // Per-round scores. (Realtime DB drops nulls inside arrays, so we store objects.)
    roundLog: state.history.map((h) => ({
      round: h.round,
      winnerName: state.players[h.winner].name,
      reason: h.reason,
      scores: state.players
        .map((p, i) => ({ name: p.name, points: h.points[i], total: h.totals[i] }))
        .filter((x) => x.points !== null),
    })),
  };
}

export async function saveGame(state) {
  const record = buildGameRecord(state);
  await withTimeout(push(ref(getDb(), 'games'), record), 10000, 'Saving the score');
  return record;
}

export async function fetchGames(limit = 50) {
  const q = query(ref(getDb(), 'games'), orderByChild('finishedAt'), limitToLast(limit));
  const snap = await withTimeout(get(q), 10000, 'Loading history');
  const list = [];
  snap.forEach((child) => {
    list.push({ id: child.key, ...child.val() });
  });
  return list.reverse(); // newest first
}

export async function deleteGame(id) {
  await withTimeout(remove(ref(getDb(), `games/${id}`)), 10000, 'Deleting');
}
