// ─── Narrative engine — deterministic state transitions ───────────────────────

import type { GameState, Choice } from './types';
import { INITIAL_TRAITS, applyTraitChanges } from './traits';
import { recordMemory } from './memory';
import { determineEnding } from './endings';
import { STORY_EVENTS, START_EVENT_ID } from '../data/story';

/** Create a fresh game state at the opening event. */
export function createInitialState(): GameState {
  return {
    currentEventId: START_EVENT_ID,
    traits: { ...INITIAL_TRAITS },
    memories: [],
    stepIndex: 0,
    ended: false,
    endingType: null,
    choiceHistory: [],
  };
}

/**
 * Apply a player choice to the current state and return the next state.
 * Pure function — does not mutate the input.
 */
export function applyChoice(state: GameState, choice: Choice): GameState {
  const updatedTraits = applyTraitChanges(state.traits, choice.traitChanges);
  const updatedMemories = recordMemory(state.memories, choice, state.stepIndex);
  const nextStepIndex = state.stepIndex + 1;

  const isEnding = choice.nextEventId === 'ENDING';
  const nextEventId = isEnding ? state.currentEventId : choice.nextEventId;

  // Validate the target event exists (defensive check)
  if (!isEnding && !STORY_EVENTS[choice.nextEventId]) {
    console.error(`[NarrativeEngine] Unknown event id: ${choice.nextEventId}`);
  }

  const nextEvent = STORY_EVENTS[nextEventId];
  const eventIsEnding = isEnding || nextEvent?.isEnding === true;

  return {
    ...state,
    currentEventId: nextEventId,
    traits: updatedTraits,
    memories: updatedMemories,
    stepIndex: nextStepIndex,
    ended: eventIsEnding && choice.nextEventId === 'ENDING',
    endingType:
      eventIsEnding && choice.nextEventId === 'ENDING'
        ? determineEnding(updatedTraits)
        : state.endingType,
    choiceHistory: [...state.choiceHistory, choice.id],
  };
}

/** Return the current story event object. */
export function getCurrentEvent(state: GameState) {
  return STORY_EVENTS[state.currentEventId] ?? null;
}
