import { describe, expect, it } from 'vitest';
import { initialOpeningState, reduceOpening } from './opening';
import { deriveOpeningPerformance } from './openingPerformance';

function toImpact() {
  let state = initialOpeningState();
  state = reduceOpening(state, { type: 'witness-creation' }); state = reduceOpening(state, { type: 'introduce-doctor' }); state = reduceOpening(state, { type: 'begin-first-contact' });
  state = reduceOpening(state, { type: 'choose-first-contact', choice: 'gentle' }); return reduceOpening(state, { type: 'trigger-accident' });
}

describe('opening Creature performance', () => {
  it('begins standing and does not mutate canonical state', () => {
    const state = initialOpeningState(); const before = JSON.stringify(state); const performance = deriveOpeningPerformance(state, -10);
    expect(performance.id).toBe('standing'); expect(performance.asset).toContain('creature-standing-v3'); expect(JSON.stringify(state)).toBe(before);
  });

  it('maps glass impact to a leftward glass-only startle', () => {
    const performance = deriveOpeningPerformance(toImpact(), 12);
    expect(performance.id).toBe('glass-startle'); expect(performance.asset).toContain('creature-fear-step-v3'); expect(performance.attentionTarget).toBe('broken-glass');
    expect(performance.facing).toBe('left'); expect(performance.mirrored).toBe(true); expect(performance.gaze).toBe(-1);
  });

  it('turns attention back to Victor at the Doctor response beat', () => {
    let state = reduceOpening(toImpact(), { type: 'register-fear' }); state = reduceOpening(state, { type: 'face-creature-fear' });
    const performance = deriveOpeningPerformance(state, 24);
    expect(performance.attentionTarget).toBe('doctor'); expect(performance.facing).toBe('right'); expect(performance.mirrored).toBe(false);
  });

  it('maps primitive communication to the speaking pose', () => {
    const state = { ...initialOpeningState(), stage: 'first-communication' as const, creatureLine: 'Fear is here.' };
    const performance = deriveOpeningPerformance(state); expect(performance.id).toBe('speaking'); expect(performance.asset).toContain('creature-speaking-v3');
  });

  it('maps outside sensation to environmental attention', () => {
    const state = { ...initialOpeningState(), stage: 'outside-sensation' as const };
    const performance = deriveOpeningPerformance(state, 18); expect(performance.id).toBe('outside-alert'); expect(performance.attentionTarget).toBe('environment'); expect(performance.mirrored).toBe(true);
  });

  it.each([
    ['fire-lesson', 'observing-fire', 'doctor'],
    ['fire-pain', 'fire-recoil', 'fire'],
    ['lantern-recall', 'recall-avoid', 'lantern'],
  ] as const)('maps %s to %s with %s attention', (stage, id, attention) => {
    const state = {
      ...initialOpeningState(), stage, fireRecall: stage === 'lantern-recall' ? 'avoid' as const : null,
    };
    const before = JSON.stringify(state);
    const performance = deriveOpeningPerformance(state);
    expect(performance.id).toBe(id);
    expect(performance.attentionTarget).toBe(attention);
    expect(JSON.stringify(state)).toBe(before);
  });

  it('shifts attention from Victor to the flame only when ignition begins', () => {
    const state = { ...initialOpeningState(), stage: 'fire-lesson' as const };
    expect(deriveOpeningPerformance(state, 14, false).attentionTarget).toBe('doctor');
    expect(deriveOpeningPerformance(state, -24, true).attentionTarget).toBe('fire');
    expect(deriveOpeningPerformance(state, 14, false).facing).toBe('right');
    expect(deriveOpeningPerformance(state, -24, true).facing).toBe('left');
  });

  it.each([
    ['cooperate', 'cooperate'], ['hesitate', 'hesitate'], ['refuse', 'refuse'],
  ] as const)('visibly maps the %s door outcome', (outcome, id) => {
    const state = { ...initialOpeningState(), stage: 'door-cooperation' as const, doorOutcome: outcome };
    expect(deriveOpeningPerformance(state).id).toBe(id);
  });

  it('makes follow blocking visibly differ by history', () => {
    const base = { ...initialOpeningState(), stage: 'exterior-threshold' as const };
    expect(deriveOpeningPerformance({ ...base, followOutcome: 'cooperate' }).id).toBe('following');
    expect(deriveOpeningPerformance({ ...base, followOutcome: 'hesitate' }).id).toBe('hesitate');
    expect(deriveOpeningPerformance({ ...base, followOutcome: 'refuse' }).id).toBe('refuse');
  });
});
