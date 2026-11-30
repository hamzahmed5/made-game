import { describe, expect, it } from 'vitest';
import {
  initialOpeningState,
  reduceOpening,
  type CommunicationResponse,
  type DoctorResponse,
  type FireResponse,
  type FirstContactChoice,
  type OpeningAction,
  type OpeningState,
  type OutsideResponse,
} from './opening';
import {
  deriveAnticipation,
  deriveRetestIntensity,
  deriveSoundResponse,
  initialSoundExperimentState,
  isAtSoundConsole,
  isSoundExperimentState,
  parseSoundExperimentSave,
  recordTrialOnce,
  reduceSoundExperiment,
  restartSoundExperimentStage,
  SOUND_CONSOLE_TARGET,
  SOUND_EXPERIMENT_STAGES,
  TREATMENT_EFFECTS,
  type ExperimentTreatment,
  type SoundExperimentAction,
  type SoundExperimentState,
  type SoundIntensity,
  type SoundStimulus,
} from './soundExperiment';
import { deriveSoundExperimentPerformance } from './soundExperimentPresentation';

interface OpeningRoute {
  first: FirstContactChoice;
  doctor: DoctorResponse;
  communication: CommunicationResponse;
  fire: FireResponse;
  outside: OutsideResponse;
}

const PROTECTIVE: OpeningRoute = { first: 'gentle', doctor: 'comfort', communication: 'reassure', fire: 'protect', outside: 'stay-close' };
const MIXED: OpeningRoute = { first: 'cautious', doctor: 'comfort', communication: 'honest', fire: 'observe', outside: 'explain' };
const WOUNDED: OpeningRoute = { first: 'clinical', doctor: 'anger', communication: 'withdraw', fire: 'push', outside: 'retreat' };

function completedOpening(route: OpeningRoute = PROTECTIVE): OpeningState {
  const actions: OpeningAction[] = [
    { type: 'witness-creation' },
    { type: 'introduce-doctor' },
    { type: 'begin-first-contact' },
    { type: 'choose-first-contact', choice: route.first },
    { type: 'trigger-accident' },
    { type: 'register-fear' },
    { type: 'face-creature-fear' },
    { type: 'choose-doctor-response', choice: route.doctor },
    { type: 'hear-first-feeling' },
    { type: 'invite-communication' },
    { type: 'choose-communication-response', choice: route.communication },
    { type: 'recognize-relationship' },
    { type: 'demonstrate-fire' },
    { type: 'acknowledge-fire-pain' },
    { type: 'choose-fire-response', choice: route.fire },
    { type: 'open-exterior' },
    { type: 'resolve-door' },
    { type: 'witness-outside' },
    { type: 'acknowledge-lantern-recall' },
    { type: 'process-outside' },
    { type: 'choose-outside-response', choice: route.outside },
  ];
  return actions.reduce(reduceOpening, initialOpeningState());
}

function experimentAtFirstExposure(route: OpeningRoute = PROTECTIVE, stimulus: SoundStimulus = 'bell', intensity: SoundIntensity = 'low'): SoundExperimentState {
  let state = initialSoundExperimentState(completedOpening(route))!;
  state = reduceSoundExperiment(state, { type: 'acknowledge-briefing' });
  state = { ...state, player: { x: 45, y: 86 } };
  state = reduceSoundExperiment(state, { type: 'engage-console' });
  state = reduceSoundExperiment(state, { type: 'select-stimulus', stimulus });
  return reduceSoundExperiment(state, { type: 'set-intensity', intensity });
}

function experimentAtTreatment(route: OpeningRoute = PROTECTIVE, stimulus: SoundStimulus = 'bell', intensity: SoundIntensity = 'low'): SoundExperimentState {
  let state = reduceSoundExperiment(experimentAtFirstExposure(route, stimulus, intensity), { type: 'complete-first-exposure' });
  return reduceSoundExperiment(state, { type: 'acknowledge-response' });
}

function completeExperiment(route: OpeningRoute, stimulus: SoundStimulus, intensity: SoundIntensity, treatment: ExperimentTreatment): SoundExperimentState {
  let state = experimentAtTreatment(route, stimulus, intensity);
  state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment });
  state = reduceSoundExperiment(state, { type: 'reset-apparatus' });
  return reduceSoundExperiment(state, { type: 'complete-retest' });
}

describe('Experiment I deterministic engine', () => {
  it('defines exactly ten ordered stages and rejects skipping', () => {
    expect(SOUND_EXPERIMENT_STAGES).toEqual([
      'briefing', 'approach-console', 'select-stimulus', 'set-intensity', 'first-exposure',
      'observe-response', 'treatment-decision', 'reset-apparatus', 'anticipation-retest', 'conclusion',
    ]);
    const initial = initialSoundExperimentState(completedOpening())!;
    expect(reduceSoundExperiment(initial, { type: 'complete-first-exposure' })).toBe(initial);
    expect(reduceSoundExperiment(initial, { type: 'choose-treatment', treatment: 'intensify' })).toBe(initial);
    expect(reduceSoundExperiment(initial, { type: 'complete-retest' })).toBe(initial);
  });

  it('requires canonical console proximity in both the reducer and shared predicate', () => {
    const initial = initialSoundExperimentState(completedOpening())!;
    const approach = reduceSoundExperiment(initial, { type: 'acknowledge-briefing' });
    expect(isAtSoundConsole(approach.player)).toBe(false);
    expect(reduceSoundExperiment(approach, { type: 'engage-console' })).toBe(approach);

    const near = { ...approach, player: { x: SOUND_CONSOLE_TARGET.x, y: SOUND_CONSOLE_TARGET.y } };
    expect(isAtSoundConsole(near.player)).toBe(true);
    expect(reduceSoundExperiment(near, { type: 'engage-console' }).stage).toBe('select-stimulus');
  });

  it.each([
    ['protective', PROTECTIVE, 'cooperate'],
    ['mixed', MIXED, 'hesitate'],
    ['wounded', WOUNDED, 'refuse-proximity'],
  ] as const)('derives %s history as %s participation', (_name, route, expected) => {
    const state = initialSoundExperimentState(completedOpening(route));
    expect(state?.participation).toBe(expected);
    expect(state && isSoundExperimentState(state)).toBe(true);
  });

  it('copies the completed opening profile once without sharing mutable arrays', () => {
    const opening = completedOpening(PROTECTIVE);
    const state = initialSoundExperimentState(opening)!;
    expect(state.traits).toEqual(opening.traits);
    expect(state.memories).toEqual(opening.memories);
    expect(state.learning).toEqual(opening.learning);
    expect(state.choiceHistory).toEqual(opening.choiceHistory);
    expect(state.memories).not.toBe(opening.memories);
    expect(state.learning).not.toBe(opening.learning);
    expect(state.choiceHistory).not.toBe(opening.choiceHistory);
    expect(initialSoundExperimentState(initialOpeningState())).toBeNull();
  });

  it.each([
    ['bell', 'low', 'alarm', 'measured'],
    ['bell', 'strong', 'alarm', 'pronounced'],
    ['music-box', 'low', 'calm', 'measured'],
    ['music-box', 'strong', 'curiosity', 'measured'],
    ['galvanic-hum', 'low', 'unease', 'measured'],
    ['galvanic-hum', 'strong', 'distress', 'pronounced'],
  ] as const)('maps %s at %s to %s', (stimulus, intensity, response, severity) => {
    const state = initialSoundExperimentState(completedOpening(PROTECTIVE))!;
    expect(deriveSoundResponse(stimulus, intensity, state)).toMatchObject({ id: response, severity });
  });

  it('makes unsafe history turn a strong music box into unease and low galvanic current into distress', () => {
    const state = initialSoundExperimentState(completedOpening(WOUNDED))!;
    expect(deriveSoundResponse('music-box', 'strong', state).id).toBe('unease');
    expect(deriveSoundResponse('galvanic-hum', 'low', state).id).toBe('distress');
  });

  it('records the first trial, factual memory, association, and observation once', () => {
    const before = experimentAtFirstExposure(PROTECTIVE, 'bell', 'strong');
    const result = reduceSoundExperiment(before, { type: 'complete-first-exposure' });
    expect(result.stage).toBe('observe-response');
    expect(result.trials).toHaveLength(1);
    expect(result.trials[0]).toMatchObject({ sequence: 1, stimulus: 'bell', intensity: 'strong', response: 'alarm' });
    expect(result.memories).toHaveLength(before.memories.length + 1);
    expect(result.learning.associations.at(-1)).toMatchObject({ stimulus: 'bell', consequence: 'alarm' });
    expect(result.learning.observations.at(-1)?.observation).toBe('victor-triggered-apparatus');
    expect(reduceSoundExperiment(result, { type: 'complete-first-exposure' })).toBe(result);
    expect(isSoundExperimentState(result)).toBe(true);
  });

  it('keeps recordTrialOnce idempotent by both id and sequence', () => {
    const trial = { id: 'sound-trial-1' as const, sequence: 1 as const, stimulus: 'bell' as const, intensity: 'low' as const, response: 'alarm' as const, sourceMemoryId: 'trial-memory' };
    const once = recordTrialOnce([], trial);
    expect(recordTrialOnce(once, trial)).toBe(once);
    expect(recordTrialOnce(once, { ...trial, id: 'sound-trial-2' })).toBe(once);
  });

  it.each(['stop', 'repeat', 'intensify'] as ExperimentTreatment[])('applies %s treatment traits, memory, observation, and behavior exactly once', treatment => {
    const before = experimentAtTreatment(PROTECTIVE, 'music-box', 'low');
    const result = reduceSoundExperiment(before, { type: 'choose-treatment', treatment });
    const expected = TREATMENT_EFFECTS[treatment];
    for (const [key, change] of Object.entries(expected)) {
      expect(result.traits[key as keyof typeof result.traits]).toBe(Math.max(0, Math.min(100, before.traits[key as keyof typeof before.traits] + change!)));
    }
    expect(result.memories.at(-1)?.eventId).toBe(`experiment-sound-treatment-${treatment}`);
    expect(result.choiceHistory.at(-1)).toBe(`sound-treatment:${treatment}`);
    expect(result.learning.behaviors).toHaveLength(before.learning.behaviors.length + 1);
    expect(result.learning.observations).toHaveLength(before.learning.observations.length + 1);
    expect(reduceSoundExperiment(result, { type: 'choose-treatment', treatment })).toBe(result);
    expect(isSoundExperimentState(result)).toBe(true);
  });

  it('records calm as calm when Victor stops the protective music-box route', () => {
    const before = experimentAtTreatment(PROTECTIVE, 'music-box', 'low');
    expect(before.firstResponse?.id).toBe('calm');
    const result = reduceSoundExperiment(before, { type: 'choose-treatment', treatment: 'stop' });
    const memory = result.memories.find(item => item.eventId === 'experiment-sound-treatment-stop');
    expect(memory?.summary).toContain('observing calm');
    expect(memory?.summary.toLowerCase()).not.toContain('distress');
    expect(memory?.facts).toContainEqual({ kind: 'observation', subject: 'creature', relation: 'showed', object: 'calm' });
    expect(memory?.facts).not.toContainEqual({ kind: 'observation', subject: 'creature', relation: 'showed', object: 'distress' });
    expect(result.creatureLine).toBe('You heard enough. You let the small sound end.');
    expect(isSoundExperimentState(result)).toBe(true);

    const tampered = {
      ...result,
      memories: result.memories.map(item => item.eventId === memory?.eventId
        ? { ...item, facts: item.facts?.map(fact => fact.object === 'calm' ? { ...fact, object: 'distress' } : fact) }
        : item),
    };
    expect(isSoundExperimentState(tampered)).toBe(false);
  });

  it('describes saturated intensify honestly and clamps the effective retest setting', () => {
    const low = completeExperiment(PROTECTIVE, 'music-box', 'low', 'intensify');
    expect(deriveRetestIntensity('low', 'intensify')).toBe('strong');
    expect(low.trials.map(trial => trial.intensity)).toEqual(['low', 'strong']);

    const before = experimentAtTreatment(WOUNDED, 'galvanic-hum', 'strong');
    const treated = reduceSoundExperiment(before, { type: 'choose-treatment', treatment: 'intensify' });
    const memory = treated.memories.find(item => item.eventId === 'experiment-sound-treatment-intensify');
    expect(deriveRetestIntensity('strong', 'intensify')).toBe('strong');
    expect(memory?.summary).toContain('held the apparatus at its maximum setting');
    expect(memory?.summary).not.toContain('stronger');
    expect(treated.creatureLine).toContain('Still strongest');
    const completed = reduceSoundExperiment(reduceSoundExperiment(treated, { type: 'reset-apparatus' }), { type: 'complete-retest' });
    expect(completed.trials.map(trial => trial.intensity)).toEqual(['strong', 'strong']);
  });

  it('uses the predicted deterministic response while the apparatus is cycling', () => {
    const calm = experimentAtFirstExposure(PROTECTIVE, 'music-box', 'low');
    expect(deriveSoundExperimentPerformance(calm, true)).toMatchObject({ id: 'curious-listening', emotion: 'listening with cautious calm' });

    const distressed = experimentAtFirstExposure(WOUNDED, 'galvanic-hum', 'low');
    expect(deriveSoundExperimentPerformance(distressed, true)).toMatchObject({ id: 'galvanic-unease', emotion: 'distressed by the current' });
  });

  it.each([
    ['stop', 'watchful-willing'],
    ['repeat', 'brace-for-sound'],
    ['intensify', 'pre-emptive-retreat'],
  ] as const)('derives %s as %s before retest', (treatment, anticipation) => {
    let state = experimentAtTreatment(PROTECTIVE, 'music-box', 'low');
    state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment });
    const reset = reduceSoundExperiment(state, { type: 'reset-apparatus' });
    expect(reset.stage).toBe('anticipation-retest');
    expect(reset.anticipation).toBe(anticipation);
    expect(deriveAnticipation(reset.trials[0], treatment, reset.participation)).toBe(anticipation);
    expect(reset.trials).toHaveLength(1);
  });

  it('keeps refusal playable from safe distance through a complete retest', () => {
    const state = completeExperiment(WOUNDED, 'galvanic-hum', 'strong', 'intensify');
    expect(state.participation).toBe('refuse-proximity');
    expect(state.anticipation).toBe('pre-emptive-retreat');
    expect(state.stage).toBe('conclusion');
    expect(state.flags.experimentComplete).toBe(true);
    expect(isSoundExperimentState(state)).toBe(true);
  });

  it.each([
    [PROTECTIVE, 'music-box', 'low', 'stop', 'watchful-willing'],
    [MIXED, 'bell', 'low', 'repeat', 'brace-for-sound'],
    [WOUNDED, 'galvanic-hum', 'strong', 'intensify', 'pre-emptive-retreat'],
  ] as const)('completes a distinct route with same-stimulus retest', (route, stimulus, intensity, treatment, anticipation) => {
    const result = completeExperiment(route, stimulus, intensity, treatment);
    expect(result.trials.map(trial => trial.stimulus)).toEqual([stimulus, stimulus]);
    expect(result.anticipation).toBe(anticipation);
    expect(result.memories.filter(memory => memory.eventId.startsWith('experiment-sound-'))).toHaveLength(3);
    expect(parseSoundExperimentSave(JSON.stringify(result))).toEqual(result);
  });

  it('intensify changes only the retest measure to strong', () => {
    const result = completeExperiment(PROTECTIVE, 'music-box', 'low', 'intensify');
    expect(result.trials.map(trial => trial.intensity)).toEqual(['low', 'strong']);
    expect(result.trials[0].response).toBe('calm');
  });

  it('round-trips every stage and never mutates the prior state', () => {
    let state = initialSoundExperimentState(completedOpening(MIXED))!;
    const states = [state];
    const actions: SoundExperimentAction[] = [
      { type: 'acknowledge-briefing' }, { type: 'engage-console' }, { type: 'select-stimulus', stimulus: 'bell' },
      { type: 'set-intensity', intensity: 'low' }, { type: 'complete-first-exposure' }, { type: 'acknowledge-response' },
      { type: 'choose-treatment', treatment: 'repeat' }, { type: 'reset-apparatus' }, { type: 'complete-retest' },
    ];
    for (const action of actions) {
      if (action.type === 'engage-console') {
        state = { ...state, player: { x: SOUND_CONSOLE_TARGET.x, y: SOUND_CONSOLE_TARGET.y } };
        states[states.length - 1] = state;
      }
      const before = JSON.stringify(state);
      state = reduceSoundExperiment(state, action);
      expect(JSON.stringify(states.at(-1))).toBe(before);
      states.push(state);
    }
    expect(states.map(item => item.stage)).toEqual(SOUND_EXPERIMENT_STAGES);
    states.forEach(item => expect(parseSoundExperimentSave(JSON.stringify(item))).toEqual(item));
  });

  it('restarts only current presentation blocking and preserves canonical records', () => {
    let state = initialSoundExperimentState(completedOpening())!;
    state = reduceSoundExperiment(state, { type: 'acknowledge-briefing' });
    state = { ...state, player: { x: 12, y: 72 }, facing: 'right' };
    const restarted = restartSoundExperimentStage(state);
    expect(restarted.player).toEqual({ x: 72, y: 86 });
    expect(restarted.traits).toEqual(state.traits);
    expect(restarted.memories).toEqual(state.memories);
    expect(restarted.learning).toEqual(state.learning);
  });

  it('rejects malformed stages, duplicate trials, altered source provenance, and impossible flags', () => {
    const valid = completeExperiment(PROTECTIVE, 'bell', 'low', 'stop');
    expect(parseSoundExperimentSave('{bad json')).toBeNull();
    expect(isSoundExperimentState({ ...valid, stage: 'invented' })).toBe(false);
    expect(isSoundExperimentState({ ...valid, trials: [valid.trials[0], valid.trials[0]] })).toBe(false);
    expect(isSoundExperimentState({ ...valid, sourceProfile: { ...valid.sourceProfile, signature: 'tampered' } })).toBe(false);
    expect(isSoundExperimentState({ ...valid, participation: 'hesitate' })).toBe(false);
    expect(isSoundExperimentState({ ...valid, choiceHistory: [...valid.choiceHistory, 'sound-treatment:stop'] })).toBe(false);
    expect(isSoundExperimentState({ ...valid, trials: [valid.trials[0], { ...valid.trials[1], response: 'distress' }] })).toBe(false);
    expect(isSoundExperimentState({ ...valid, flags: { ...valid.flags, experimentComplete: false } })).toBe(false);
  });
});
