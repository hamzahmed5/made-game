// ─── Save and load game progress via localStorage ────────────────────────────

import type { GameState } from './types';

const SAVE_KEY = 'made_game_save_v1';

/** Persist the current game state. No sensitive data is stored. */
export function saveGame(state: GameState): void {
  try {
    const serialised = JSON.stringify(state);
    localStorage.setItem(SAVE_KEY, serialised);
  } catch (err) {
    console.error('[SaveLoad] Failed to save game state:', err);
  }
}

/**
 * Load a saved game state.
 * Returns null if no save exists or if the save data is corrupted.
 */
export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    // Basic structural validation — not a full schema check
    if (
      typeof parsed.currentEventId !== 'string' ||
      typeof parsed.traits !== 'object' ||
      typeof parsed.stepIndex !== 'number'
    ) {
      console.warn('[SaveLoad] Save data failed validation; discarding.');
      return null;
    }
    return parsed;
  } catch (err) {
    console.warn('[SaveLoad] Corrupted save data; discarding.', err);
    return null;
  }
}

/** Remove the saved game. */
export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

/** Returns true if a valid save exists. */
export function hasSave(): boolean {
  return loadGame() !== null;
}
