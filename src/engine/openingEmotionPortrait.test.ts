import { describe, expect, it } from 'vitest';
import { initialOpeningState, reduceOpening } from './opening';
import { deriveCreatureEmotionPortrait } from './openingEmotion';

function glassImpact() {
  let state = initialOpeningState();
  state = reduceOpening(state, { type: 'witness-creation' });
  state = reduceOpening(state, { type: 'introduce-doctor' });
  state = reduceOpening(state, { type: 'begin-first-contact' });
  state = reduceOpening(state, { type: 'choose-first-contact', choice: 'gentle' });
  return reduceOpening(state, { type: 'trigger-accident' });
}

describe('Creature emotion portrait presentation', () => {
  it('maps immediate danger to fear and an anger extreme to anger', () => {
    expect(deriveCreatureEmotionPortrait(glassImpact()).id).toBe('fear');
    const angry = { ...initialOpeningState(), stage: 'relationship' as const, traits: { trust: 10, empathy: 20, fear: 88, anger: 76, selfWorth: 10 } };
    expect(deriveCreatureEmotionPortrait(angry).id).toBe('anger');
  });

  it('distinguishes calm, curiosity, sorrow, and hope without changing story state', () => {
    const calm = initialOpeningState();
    const curious = { ...calm, stage: 'doctor-introduction' as const };
    const sorrowful = { ...calm, stage: 'relationship' as const, traits: { trust: 20, empathy: 42, fear: 64, anger: 20, selfWorth: 15 } };
    const hopeful = { ...calm, stage: 'transition' as const, traits: { trust: 70, empathy: 70, fear: 40, anger: 5, selfWorth: 60 } };
    const before = JSON.stringify(hopeful);
    expect(deriveCreatureEmotionPortrait(calm).id).toBe('calm');
    expect(deriveCreatureEmotionPortrait(curious).id).toBe('curiosity');
    expect(deriveCreatureEmotionPortrait(sorrowful).id).toBe('sorrow');
    expect(deriveCreatureEmotionPortrait(hopeful).id).toBe('hope');
    expect(JSON.stringify(hopeful)).toBe(before);
  });

  it('uses project-local generated portrait assets', () => {
    expect(deriveCreatureEmotionPortrait(initialOpeningState()).src).toMatch(/^\/assets\/generated\/emotion\/creature-/);
  });
});
