// useGame.js — the bridge between the pure rules engine and the React screen.
//
// It owns the game state (useState), exposes simple actions for the UI
// (play, draw, nextRound, restart), runs the computer players on a timer,
// and saves the finished game to Firebase (bonus task).

import { useCallback, useEffect, useRef, useState } from 'react';
import { createGame, playCard, drawAction, startNextRound } from '../game/engine';
import { chooseBotMove } from '../game/bot';
import { saveGame, isFirebaseConfigured } from '../services/historyService';

export const BOT_NAMES = ['Nova', 'Rex', 'Luna', 'Atlas', 'Mira'];

export function buildPlayers(playerName, botCount) {
  const name = (playerName || '').trim().slice(0, 14) || 'You';
  return [
    { name, isHuman: true },
    ...BOT_NAMES.slice(0, botCount).map((n) => ({ name: n, isHuman: false })),
  ];
}

export default function useGame(playerName, botCount) {
  const [state, setState] = useState(() => createGame(buildPlayers(playerName, botCount)));
  const [error, setError] = useState(null); // { message, seq } for invalid moves
  const [saveStatus, setSaveStatus] = useState('');
  const savedFor = useRef(null); // remembers which game was already saved

  const human = state.players.find((p) => p.isHuman);
  const humanOut = !!human?.eliminated;

  // Run an engine action safely: invalid moves never crash the app, they show a message.
  const run = useCallback((fn) => {
    try {
      setState(fn());
      setError(null);
      return true;
    } catch (e) {
      setError({ message: e.message, seq: Date.now() });
      return false;
    }
  }, []);

  const play = (cardId, chosenSuit) => run(() => playCard(state, human.id, cardId, chosenSuit));
  const draw = () => run(() => drawAction(state, human.id));
  const nextRound = () => run(() => startNextRound(state));
  const restart = () => {
    savedFor.current = null;
    setSaveStatus('');
    setError(null);
    setState(createGame(buildPlayers(playerName, botCount)));
  };

  // ---- Computer players ----
  // Whenever it's a bot's turn, wait a moment (so humans can follow), then let it move.
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const current = state.players[state.currentPlayer];
    if (current.isHuman) return;

    const delay = humanOut ? 350 : 950; // faster once you are knocked out
    const timer = setTimeout(() => {
      setState((s) => {
        if (s !== state) return s; // state changed meanwhile: ignore this old timer
        try {
          const move = chooseBotMove(s, s.currentPlayer);
          return move.type === 'play'
            ? playCard(s, s.currentPlayer, move.cardId, move.chosenSuit)
            : drawAction(s, s.currentPlayer);
        } catch (e) {
          // Should never happen, but a bot must never freeze the game: fall back to drawing.
          return drawAction(s, s.currentPlayer);
        }
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [state, humanOut]);

  // If you are eliminated, rounds keep going automatically until there is a winner.
  useEffect(() => {
    if (state.phase === 'roundOver' && humanOut) {
      const t = setTimeout(() => setState((s) => (s.phase === 'roundOver' ? startNextRound(s) : s)), 1800);
      return () => clearTimeout(t);
    }
  }, [state.phase, humanOut]);

  // ---- Bonus: save to Firebase once when the game is over ----
  useEffect(() => {
    if (state.phase !== 'gameOver' || savedFor.current === state.startedAt) return;
    savedFor.current = state.startedAt;
    if (!isFirebaseConfigured) {
      setSaveStatus('History not saved: Firebase is not configured.');
      return;
    }
    setSaveStatus('Saving to history…');
    saveGame(state)
      .then(() => setSaveStatus('✓ Saved to your game history'))
      .catch((e) => setSaveStatus('Could not save: ' + e.message));
  }, [state.phase]);

  return { state, error, saveStatus, humanOut, human, play, draw, nextRound, restart };
}
