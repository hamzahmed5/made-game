// ─── Central game state hook ──────────────────────────────────────────────────

import { useState, useCallback, useEffect } from 'react';
import type { GameState, GameScreen, Choice } from '../engine/types';
import {
  createInitialState,
  applyChoice,
  getCurrentEvent,
} from '../engine/narrativeEngine';
import { saveGame, loadGame, clearSave, hasSave } from '../engine/saveLoad';

interface UseGameStateReturn {
  gameState: GameState | null;
  screen: GameScreen;
  hasExistingSave: boolean;
  startNewGame: () => void;
  continueGame: () => void;
  makeChoice: (choice: Choice) => void;
  resetGame: () => void;
  currentEvent: ReturnType<typeof getCurrentEvent> | null;
}

export function useGameState(): UseGameStateReturn {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<GameScreen>('title');
  const [hasExistingSave, setHasExistingSave] = useState(false);

  // Check for existing save on mount
  useEffect(() => {
    setHasExistingSave(hasSave());
  }, []);

  const startNewGame = useCallback(() => {
    const fresh = createInitialState();
    setGameState(fresh);
    saveGame(fresh);
    setScreen('story');
  }, []);

  const continueGame = useCallback(() => {
    const saved = loadGame();
    if (saved) {
      setGameState(saved);
      setScreen(saved.ended ? 'ending' : 'story');
    }
  }, []);

  const makeChoice = useCallback((choice: Choice) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = applyChoice(prev, choice);
      saveGame(next);
      if (next.ended) {
        setScreen('ending');
      }
      return next;
    });
  }, []);

  const resetGame = useCallback(() => {
    clearSave();
    setGameState(null);
    setHasExistingSave(false);
    setScreen('title');
  }, []);

  const currentEvent =
    gameState && screen === 'story' ? getCurrentEvent(gameState) : null;

  return {
    gameState,
    screen,
    hasExistingSave,
    startNewGame,
    continueGame,
    makeChoice,
    resetGame,
    currentEvent,
  };
}
