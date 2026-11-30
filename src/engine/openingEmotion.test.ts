import { describe, expect, it } from 'vitest';
import { initialOpeningState, reduceOpening } from './opening';
import { deriveCreatureEmotion, outsideFeelingLine } from './openingEmotion';

function toImpact() {
  let state = initialOpeningState();
  state = reduceOpening(state, { type: 'witness-creation' }); state = reduceOpening(state, { type: 'introduce-doctor' }); state = reduceOpening(state, { type: 'begin-first-contact' });
  state = reduceOpening(state, { type: 'choose-first-contact', choice: 'gentle' }); return reduceOpening(state, { type: 'trigger-accident' });
}

describe('deterministic Creature emotion', () => {
  it('overrides prior kindness with immediate glass fear and broken-glass attention', () => {
    const state = toImpact(); const emotion = deriveCreatureEmotion(state);
    expect(emotion.tier).toBe('frightened'); expect(emotion.attentionTarget).toBe('broken-glass'); expect(emotion.intensity).toBeGreaterThan(.9);
  });

  it('returns attention to Victor only on the authored response beat', () => {
    let state = reduceOpening(toImpact(), { type: 'register-fear' }); expect(deriveCreatureEmotion(state).attentionTarget).toBe('broken-glass');
    state = reduceOpening(state, { type: 'face-creature-fear' }); expect(deriveCreatureEmotion(state).attentionTarget).toBe('doctor');
  });

  it('makes the same outside storm differ with relationship history', () => {
    const secure = { ...initialOpeningState(), stage: 'outside-sensation' as const, traits: { trust: 70, empathy: 70, fear: 44, anger: 8, selfWorth: 55 } };
    const wounded = { ...initialOpeningState(), stage: 'outside-sensation' as const, traits: { trust: 18, empathy: 40, fear: 82, anger: 38, selfWorth: 16 } };
    expect(deriveCreatureEmotion(secure).tier).toBe('alert'); expect(deriveCreatureEmotion(wounded).tier).toBe('frightened');
    expect(outsideFeelingLine(secure)).not.toBe(outsideFeelingLine(wounded));
  });

  it('supports a later furious extreme without forcing it into ordinary opening routes', () => {
    const extreme = { ...initialOpeningState(), stage: 'relationship' as const, traits: { trust: 10, empathy: 20, fear: 88, anger: 76, selfWorth: 10 } };
    expect(deriveCreatureEmotion(extreme).tier).toBe('furious'); expect(deriveCreatureEmotion(initialOpeningState()).tier).toBe('calm');
  });

  it('does not mutate canonical state', () => {
    const state = toImpact(); const before = JSON.stringify(state); deriveCreatureEmotion(state); expect(JSON.stringify(state)).toBe(before);
  });
});
