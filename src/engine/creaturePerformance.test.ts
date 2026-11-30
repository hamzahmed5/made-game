import { describe, expect, it } from 'vitest';
import { chooseTreatment, initialLabState } from './labMission';
import { deriveCreaturePerformance } from './creaturePerformance';

describe('Creature performance mapping', () => {
  it('keeps early mission phases dormant without changing canonical state', () => {
    const state = initialLabState();
    const before = JSON.stringify(state);
    const performance = deriveCreaturePerformance(state, 40, -12);

    expect(performance.id).toBe('sleeping');
    expect(performance.restrained).toBe(true);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('changes visual attention as Victor approaches after power is restored', () => {
    const state = { ...initialLabState(), phase: 'creature' as const };

    expect(deriveCreaturePerformance(state, 34, 12).id).toBe('stirring');
    const near = deriveCreaturePerformance(state, 8, 12);
    expect(near.id).toBe('watching');
    expect(near.gaze).toBeGreaterThan(0);
    expect(near.tension).toBeGreaterThan(0.7);
  });

  it.each([
    ['comfort', 'comfort', false],
    ['command', 'command', false],
    ['restrain', 'restrain', true],
  ] as const)('maps %s treatment to a distinct performance', (treatment, expected, restrained) => {
    const decision = { ...initialLabState(), phase: 'decision' as const };
    const reacted = chooseTreatment(decision, treatment);
    const performance = deriveCreaturePerformance(reacted, 6, -8);

    expect(performance.id).toBe(expected);
    expect(performance.restrained).toBe(restrained);
    expect(performance.settled).toBe(false);
  });

  it('retains the treatment outcome as a settled completion pose', () => {
    const decision = { ...initialLabState(), phase: 'decision' as const };
    const reacted = chooseTreatment(decision, 'command');
    const complete = { ...reacted, phase: 'complete' as const };
    const performance = deriveCreaturePerformance(complete, 10, 0);

    expect(performance.id).toBe('command');
    expect(performance.settled).toBe(true);
    expect(performance.emotion).toContain('compliant');
  });
});
