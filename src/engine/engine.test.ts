import { describe, it, expect, beforeEach } from 'vitest';
import { clamp, applyTraitChanges, INITIAL_TRAITS } from './traits';
import { recordMemory } from './memory';
import { determineEnding } from './endings';
import {
  createInitialState,
  applyChoice,
  getCurrentEvent,
} from './narrativeEngine';
import type { Choice, Traits } from './types';

// ── Trait tests ────────────────────────────────────────────────────────────────

describe('clamp', () => {
  it('clamps values below 0 to 0', () => {
    expect(clamp(-10)).toBe(0);
  });
  it('clamps values above 100 to 100', () => {
    expect(clamp(110)).toBe(100);
  });
  it('passes through values within range', () => {
    expect(clamp(50)).toBe(50);
    expect(clamp(0)).toBe(0);
    expect(clamp(100)).toBe(100);
  });
});

describe('applyTraitChanges', () => {
  it('applies positive deltas', () => {
    const result = applyTraitChanges(INITIAL_TRAITS, { trust: 10, anger: 5 });
    expect(result.trust).toBe(60);
    expect(result.anger).toBe(55);
    expect(result.empathy).toBe(50); // unchanged
  });

  it('applies negative deltas', () => {
    const result = applyTraitChanges(INITIAL_TRAITS, { fear: -20 });
    expect(result.fear).toBe(30);
  });

  it('clamps to 0 when delta pushes below zero', () => {
    const result = applyTraitChanges(INITIAL_TRAITS, { selfWorth: -100 });
    expect(result.selfWorth).toBe(0);
  });

  it('clamps to 100 when delta pushes above max', () => {
    const result = applyTraitChanges(INITIAL_TRAITS, { empathy: 100 });
    expect(result.empathy).toBe(100);
  });

  it('leaves unspecified traits unchanged', () => {
    const result = applyTraitChanges(INITIAL_TRAITS, { trust: 1 });
    expect(result.empathy).toBe(INITIAL_TRAITS.empathy);
    expect(result.fear).toBe(INITIAL_TRAITS.fear);
    expect(result.anger).toBe(INITIAL_TRAITS.anger);
    expect(result.selfWorth).toBe(INITIAL_TRAITS.selfWorth);
  });
});

// ── Memory tests ───────────────────────────────────────────────────────────────

describe('recordMemory', () => {
  const baseChoice: Choice = {
    id: 'test-choice',
    text: 'A test choice',
    traitChanges: {},
    nextEventId: 'event-02',
    memoryRecord: {
      summary: 'Something happened',
      tags: ['kindness', 'test'],
    },
  };

  it('records a memory when the choice provides one', () => {
    const result = recordMemory([], baseChoice, 1);
    expect(result).toHaveLength(1);
    expect(result[0].summary).toBe('Something happened');
    expect(result[0].tags).toContain('kindness');
    expect(result[0].timestamp).toBe(1);
  });

  it('does not record a memory when memoryRecord is absent', () => {
    const noMemoryChoice: Choice = { ...baseChoice, memoryRecord: undefined };
    const result = recordMemory([], noMemoryChoice, 0);
    expect(result).toHaveLength(0);
  });

  it('accumulates memories', () => {
    const r1 = recordMemory([], baseChoice, 0);
    const r2 = recordMemory(r1, { ...baseChoice, id: 'c2' }, 1);
    expect(r2).toHaveLength(2);
  });
});

// ── Ending determination tests ─────────────────────────────────────────────────

describe('determineEnding', () => {
  const makeTraits = (overrides: Partial<Traits>): Traits => ({
    ...INITIAL_TRAITS,
    ...overrides,
  });

  it('returns protector when empathy and self-worth are high, anger is low', () => {
    expect(
      determineEnding(makeTraits({ empathy: 70, selfWorth: 65, anger: 40 }))
    ).toBe('protector');
  });

  it('returns avenger when anger is very high and trust is very low', () => {
    expect(
      determineEnding(makeTraits({ anger: 80, trust: 20 }))
    ).toBe('avenger');
  });

  it('returns outcast when fear is high and self-worth is low', () => {
    expect(
      determineEnding(makeTraits({ fear: 70, selfWorth: 30 }))
    ).toBe('outcast');
  });

  it('returns unfinished as fallback when no threshold is clearly met', () => {
    expect(determineEnding(INITIAL_TRAITS)).toBe('unfinished');
  });

  it('protector takes priority over avenger when both thresholds could apply', () => {
    // empathy high + anger just under protector boundary
    expect(
      determineEnding(makeTraits({ empathy: 70, selfWorth: 60, anger: 55, trust: 30 }))
    ).toBe('protector');
  });
});

// ── Narrative engine tests ─────────────────────────────────────────────────────

describe('createInitialState', () => {
  it('starts at the opening event', () => {
    const state = createInitialState();
    expect(state.currentEventId).toBe('event-01-awakening');
    expect(state.stepIndex).toBe(0);
    expect(state.ended).toBe(false);
    expect(state.endingType).toBeNull();
    expect(state.memories).toHaveLength(0);
    expect(state.choiceHistory).toHaveLength(0);
  });

  it('initialises traits to 50', () => {
    const { traits } = createInitialState();
    expect(traits.trust).toBe(50);
    expect(traits.empathy).toBe(50);
    expect(traits.fear).toBe(50);
    expect(traits.anger).toBe(50);
    expect(traits.selfWorth).toBe(50);
  });
});

describe('applyChoice (engine)', () => {
  it('advances event ID and step index', () => {
    const state = createInitialState();
    const event = getCurrentEvent(state);
    const choice = event!.choices[0];
    const next = applyChoice(state, choice);

    expect(next.stepIndex).toBe(1);
    expect(next.currentEventId).toBe(choice.nextEventId);
    expect(next.choiceHistory).toContain(choice.id);
  });

  it('records the memory when provided', () => {
    const state = createInitialState();
    const event = getCurrentEvent(state);
    const choiceWithMemory = event!.choices.find((c) => c.memoryRecord);
    if (!choiceWithMemory) return; // skip if none
    const next = applyChoice(state, choiceWithMemory);
    expect(next.memories.length).toBeGreaterThan(0);
  });

  it('does not mutate the original state', () => {
    const state = createInitialState();
    const event = getCurrentEvent(state);
    const choice = event!.choices[0];
    applyChoice(state, choice);
    expect(state.stepIndex).toBe(0); // original unchanged
  });
});

describe('getCurrentEvent', () => {
  it('returns the event matching currentEventId', () => {
    const state = createInitialState();
    const event = getCurrentEvent(state);
    expect(event).not.toBeNull();
    expect(event!.id).toBe('event-01-awakening');
  });
});

// ── Save/load tests (localStorage mock provided by jsdom) ─────────────────────

describe('saveLoad', async () => {
  const { saveGame, loadGame, clearSave, hasSave } = await import('./saveLoad');

  beforeEach(() => {
    localStorage.clear();
  });

  it('roundtrips state through localStorage', () => {
    const state = createInitialState();
    saveGame(state);
    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    expect(loaded!.currentEventId).toBe(state.currentEventId);
    expect(loaded!.traits.trust).toBe(state.traits.trust);
  });

  it('clearSave removes the save', () => {
    saveGame(createInitialState());
    clearSave();
    expect(loadGame()).toBeNull();
    expect(hasSave()).toBe(false);
  });

  it('loadGame returns null for corrupted data', () => {
    localStorage.setItem('made_game_save_v1', 'not-json{{{');
    expect(loadGame()).toBeNull();
  });
});
