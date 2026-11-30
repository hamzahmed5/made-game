// ─── Dialogue service — interface + fallback ──────────────────────────────────
// The AI integration slot lives here. The game is fully playable without it.

import type { GameState } from '../engine/types';
import { FALLBACK_DIALOGUE, ENDING_DIALOGUE } from '../data/dialogue';

export interface DialogueResult {
  text: string;
  isAI: boolean;
}

/**
 * Returns dialogue for the current story event.
 * Currently uses the local fallback library.
 * Swap in an AI provider by implementing the commented-out block below.
 */
export async function getDialogue(
  state: GameState
): Promise<DialogueResult> {
  // ── AI integration point (not yet configured) ──────────────────────────────
  // const AI_ENDPOINT = import.meta.env.VITE_DIALOGUE_ENDPOINT;
  // if (AI_ENDPOINT) {
  //   try {
  //     const context = buildDialogueContext(state);
  //     const response = await fetch(AI_ENDPOINT, {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify(context),
  //     });
  //     if (!response.ok) throw new Error(`HTTP ${response.status}`);
  //     const { dialogue } = await response.json();
  //     if (typeof dialogue === 'string' && dialogue.trim().length > 0) {
  //       return { text: dialogue.slice(0, 500), isAI: true };
  //     }
  //   } catch (err) {
  //     console.warn('[DialogueService] AI request failed; using fallback.', err);
  //   }
  // }
  // ───────────────────────────────────────────────────────────────────────────

  return getFallbackDialogue(state);
}

function getFallbackDialogue(state: GameState): DialogueResult {
  const lines = FALLBACK_DIALOGUE[state.currentEventId];
  if (!lines || lines.length === 0) {
    return { text: 'The Creature says nothing. It watches.', isAI: false };
  }
  // Pick a consistent line based on step index (not random, so it's reproducible)
  const index = state.stepIndex % lines.length;
  return { text: lines[index], isAI: false };
}

export function getEndingDialogue(endingType: string): string {
  return ENDING_DIALOGUE[endingType as keyof typeof ENDING_DIALOGUE] ?? '';
}
