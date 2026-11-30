import { describe, expect, it } from 'vitest';
import { chooseTreatment, initialLabState, inspectObject, objectiveFor } from './labMission';

describe('laboratory mission', () => {
  it('advances only through the authored interaction sequence', () => {
    let state = initialLabState();
    state = inspectObject(state, 'coil');
    expect(state.phase).toBe('notes');
    state = inspectObject(state, 'journal');
    expect(state.phase).toBe('tools');
    state = inspectObject(state, 'tools');
    state = inspectObject(state, 'coil');
    state = inspectObject(state, 'creature');
    expect(state.phase).toBe('decision');
    expect(objectiveFor(state.phase)).toContain('Teach');
  });

  it('comfort produces a factual memory and more trust with less fear', () => {
    let state = initialLabState();
    state = inspectObject(state, 'journal');
    state = inspectObject(state, 'tools');
    state = inspectObject(state, 'coil');
    state = inspectObject(state, 'creature');
    const result = chooseTreatment(state, 'comfort');
    expect(result.phase).toBe('reaction');
    expect(result.traits.trust).toBeGreaterThan(state.traits.trust);
    expect(result.traits.fear).toBeLessThan(state.traits.fear);
    expect(result.memories[0].summary).toContain('Doctor');
  });

  it('restraint cannot exceed trait bounds', () => {
    const state = { ...initialLabState(), phase: 'decision' as const, traits: { ...initialLabState().traits, fear: 95 } };
    expect(chooseTreatment(state, 'restrain').traits.fear).toBe(100);
  });
});
