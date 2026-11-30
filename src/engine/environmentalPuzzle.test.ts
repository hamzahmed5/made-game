import { describe, expect, it } from 'vitest';
import {
  initialOpeningState,
  reduceOpening,
  type CommunicationResponse,
  type DoctorResponse,
  type FireResponse,
  type FirstContactChoice,
  type OpeningAction,
  type OutsideResponse,
} from './opening';
import {
  initialSoundExperimentState,
  reduceSoundExperiment,
  type ExperimentTreatment,
  type SoundIntensity,
  type SoundStimulus,
} from './soundExperiment';
import {
  BLOCKAGE_TARGET,
  CREATURE_TARGET,
  derivePuzzleSolution,
  ENVIRONMENTAL_PUZZLE_STAGES,
  initialEnvironmentalPuzzleState,
  isEnvironmentalPuzzleState,
  parseEnvironmentalPuzzleSave,
  reduceEnvironmentalPuzzle,
  RELAY_SEQUENCE,
  RELAY_TARGET,
  restartEnvironmentalPuzzleStage,
  solutionTarget,
  THRESHOLD_TARGET,
  type EnvironmentalPuzzleState,
} from './environmentalPuzzle';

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

function completedOpening(route: OpeningRoute = PROTECTIVE) {
  const actions: OpeningAction[] = [
    { type: 'witness-creation' }, { type: 'introduce-doctor' }, { type: 'begin-first-contact' },
    { type: 'choose-first-contact', choice: route.first }, { type: 'trigger-accident' }, { type: 'register-fear' },
    { type: 'face-creature-fear' }, { type: 'choose-doctor-response', choice: route.doctor }, { type: 'hear-first-feeling' },
    { type: 'invite-communication' }, { type: 'choose-communication-response', choice: route.communication }, { type: 'recognize-relationship' },
    { type: 'demonstrate-fire' }, { type: 'acknowledge-fire-pain' }, { type: 'choose-fire-response', choice: route.fire },
    { type: 'open-exterior' }, { type: 'resolve-door' }, { type: 'witness-outside' }, { type: 'acknowledge-lantern-recall' },
    { type: 'process-outside' }, { type: 'choose-outside-response', choice: route.outside },
  ];
  return actions.reduce(reduceOpening, initialOpeningState());
}

function completedExperiment(
  route: OpeningRoute = PROTECTIVE,
  stimulus: SoundStimulus = 'music-box',
  intensity: SoundIntensity = 'low',
  treatment: ExperimentTreatment = 'stop',
) {
  let state = initialSoundExperimentState(completedOpening(route))!;
  state = reduceSoundExperiment(state, { type: 'acknowledge-briefing' });
  state = { ...state, player: { x: 45, y: 86 } };
  state = reduceSoundExperiment(state, { type: 'engage-console' });
  state = reduceSoundExperiment(state, { type: 'select-stimulus', stimulus });
  state = reduceSoundExperiment(state, { type: 'set-intensity', intensity });
  state = reduceSoundExperiment(state, { type: 'complete-first-exposure' });
  state = reduceSoundExperiment(state, { type: 'acknowledge-response' });
  state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment });
  state = reduceSoundExperiment(state, { type: 'reset-apparatus' });
  return reduceSoundExperiment(state, { type: 'complete-retest' });
}

function advanceToResolution(initial: EnvironmentalPuzzleState): EnvironmentalPuzzleState {
  let state = reduceEnvironmentalPuzzle(initial, { type: 'acknowledge-aftershock' });
  state = { ...state, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' });
  state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-inspection' });
  state = { ...state, player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'engage-relay' });
  for (const operation of RELAY_SEQUENCE) state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation });
  state = { ...state, player: { x: CREATURE_TARGET.x, y: CREATURE_TARGET.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'request-strength' });
  state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-history' });
  const target = solutionTarget(state.solution);
  state = { ...state, player: { x: target.x, y: target.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'prepare-solution' });
  return state;
}

function completePuzzle(initial: EnvironmentalPuzzleState): EnvironmentalPuzzleState {
  let state = reduceEnvironmentalPuzzle(advanceToResolution(initial), { type: 'complete-resolution' });
  state = { ...state, player: { x: THRESHOLD_TARGET.x, y: THRESHOLD_TARGET.y } };
  return reduceEnvironmentalPuzzle(state, { type: 'cross-threshold' });
}

describe('Obstruction I deterministic engine', () => {
  it('defines eleven authored stages and rejects skipped actions', () => {
    expect(ENVIRONMENTAL_PUZZLE_STAGES).toEqual([
      'aftershock', 'approach-blockage', 'inspect-blockage', 'approach-relay', 'restore-relay',
      'request-strength', 'history-answers', 'prepare-solution', 'resolve-obstruction', 'cross-threshold', 'conclusion',
    ]);
    const initial = initialEnvironmentalPuzzleState(completedExperiment())!;
    expect(reduceEnvironmentalPuzzle(initial, { type: 'complete-resolution' })).toBe(initial);
    expect(reduceEnvironmentalPuzzle(initial, { type: 'cross-threshold' })).toBe(initial);
  });

  it.each([
    ['protective', completedExperiment(PROTECTIVE, 'music-box', 'low', 'stop'), 'cooperative-lift'],
    ['mixed', completedExperiment(MIXED, 'bell', 'low', 'repeat'), 'guarded-lift'],
    ['wounded', completedExperiment(WOUNDED, 'galvanic-hum', 'strong', 'intensify'), 'forceful-clearance'],
  ] as const)('derives the %s history as %s', (_name, experiment, expected) => {
    expect(derivePuzzleSolution(experiment)).toBe(expected);
    expect(initialEnvironmentalPuzzleState(experiment)?.solution).toBe(expected);
  });

  it('copies completed Experiment I history without sharing mutable arrays', () => {
    const experiment = completedExperiment();
    const state = initialEnvironmentalPuzzleState(experiment)!;
    expect(state.traits).toEqual(experiment.traits);
    expect(state.memories).toEqual(experiment.memories);
    expect(state.learning).toEqual(experiment.learning);
    expect(state.choiceHistory).toEqual(experiment.choiceHistory);
    expect(state.memories).not.toBe(experiment.memories);
    expect(state.learning).not.toBe(experiment.learning);
    expect(state.choiceHistory).not.toBe(experiment.choiceHistory);
    expect(initialEnvironmentalPuzzleState(initialSoundExperimentState(completedOpening())!)).toBeNull();
  });

  it('requires physical proximity at each authored world target', () => {
    const initial = initialEnvironmentalPuzzleState(completedExperiment())!;
    let state = reduceEnvironmentalPuzzle(initial, { type: 'acknowledge-aftershock' });
    expect(reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' })).toBe(state);
    state = { ...state, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
    expect(reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' }).stage).toBe('inspect-blockage');
  });

  it('safe wrong-order relay attempts reset only transient progress, then recover', () => {
    let state = reduceEnvironmentalPuzzle(initialEnvironmentalPuzzleState(completedExperiment())!, { type: 'acknowledge-aftershock' });
    state = { ...state, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' });
    state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-inspection' });
    state = { ...state, player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'engage-relay' });
    const canonical = { traits: state.traits, memories: state.memories, learning: state.learning, choices: state.choiceHistory };
    state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation: 'lock-brake' });
    expect(state.relayMistakes).toBe(1);
    expect(state.relaySequence).toEqual([]);
    expect({ traits: state.traits, memories: state.memories, learning: state.learning, choices: state.choiceHistory }).toEqual(canonical);
    for (const operation of RELAY_SEQUENCE) state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation });
    expect(state.stage).toBe('request-strength');
    expect(state.flags.relayRestored).toBe(true);
  });

  it.each([
    ['cooperative-lift', completedExperiment(PROTECTIVE, 'music-box', 'low', 'stop'), { trust: 3, empathy: 1, fear: 0, anger: 0, selfWorth: 4 }, 'lift-with-victor', 'victor-restored-counterweight'],
    ['guarded-lift', completedExperiment(MIXED, 'bell', 'low', 'repeat'), { trust: 2, empathy: 0, fear: -2, anger: 0, selfWorth: 3 }, 'wait-for-safety', 'victor-engaged-safety-pawl'],
    ['forceful-clearance', completedExperiment(WOUNDED, 'galvanic-hum', 'strong', 'intensify'), { trust: -2, empathy: 0, fear: 1, anger: 4, selfWorth: 2 }, 'break-obstruction', 'victor-released-counterweight'],
  ] as const)('commits exactly one %s canonical consequence', (solution, experiment, delta, behavior, observation) => {
    const initial = initialEnvironmentalPuzzleState(experiment)!;
    const resolved = reduceEnvironmentalPuzzle(advanceToResolution(initial), { type: 'complete-resolution' });
    expect(resolved.solution).toBe(solution);
    expect(resolved.memories).toHaveLength(initial.memories.length + 1);
    expect(resolved.learning.associations).toHaveLength(initial.learning.associations.length + 1);
    expect(resolved.learning.behaviors.at(-1)?.behavior).toBe(behavior);
    expect(resolved.learning.observations.at(-1)?.observation).toBe(observation);
    expect(resolved.choiceHistory.at(-1)).toBe(`puzzle-solution:${solution}`);
    for (const key of ['trust', 'empathy', 'fear', 'anger', 'selfWorth'] as const) {
      expect(resolved.traits[key]).toBe(Math.max(0, Math.min(100, initial.traits[key] + delta[key])));
    }
    expect(reduceEnvironmentalPuzzle(resolved, { type: 'complete-resolution' })).toBe(resolved);
  });

  it('restart resets the current relay attempt without altering inherited history', () => {
    let state = advanceToResolution(initialEnvironmentalPuzzleState(completedExperiment())!);
    const before = { traits: state.traits, memories: state.memories, learning: state.learning, choices: state.choiceHistory };
    state = restartEnvironmentalPuzzleStage(state);
    expect({ traits: state.traits, memories: state.memories, learning: state.learning, choices: state.choiceHistory }).toEqual(before);

    let relay = reduceEnvironmentalPuzzle(initialEnvironmentalPuzzleState(completedExperiment())!, { type: 'acknowledge-aftershock' });
    relay = { ...relay, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
    relay = reduceEnvironmentalPuzzle(relay, { type: 'inspect-blockage' });
    relay = reduceEnvironmentalPuzzle(relay, { type: 'acknowledge-inspection' });
    relay = { ...relay, player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y } };
    relay = reduceEnvironmentalPuzzle(relay, { type: 'engage-relay' });
    relay = reduceEnvironmentalPuzzle(relay, { type: 'operate-relay', operation: 'ground-coil' });
    expect(restartEnvironmentalPuzzleStage(relay)).toMatchObject({ relaySequence: [], relayMistakes: 0, stage: 'restore-relay' });
  });

  it('round-trips every stage and valid partial relay state through strict parsing', () => {
    let state = initialEnvironmentalPuzzleState(completedExperiment())!;
    const states: EnvironmentalPuzzleState[] = [state];
    state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-aftershock' }); states.push(state);
    state = { ...state, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-inspection' }); states.push(state);
    state = { ...state, player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'engage-relay' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation: 'ground-coil' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation: 'lock-brake' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation: 'prime-lift' }); states.push(state);
    state = { ...state, player: { x: CREATURE_TARGET.x, y: CREATURE_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'request-strength' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-history' }); states.push(state);
    const target = solutionTarget(state.solution);
    state = { ...state, player: { x: target.x, y: target.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'prepare-solution' }); states.push(state);
    state = reduceEnvironmentalPuzzle(state, { type: 'complete-resolution' }); states.push(state);
    state = { ...state, player: { x: THRESHOLD_TARGET.x, y: THRESHOLD_TARGET.y } };
    state = reduceEnvironmentalPuzzle(state, { type: 'cross-threshold' }); states.push(state);
    for (const valid of states) {
      expect(isEnvironmentalPuzzleState(valid)).toBe(true);
      expect(parseEnvironmentalPuzzleSave(JSON.stringify(valid))).toEqual(valid);
    }
  });

  it('rejects tampered source history, derived solution, flags, and consequences', () => {
    const initial = initialEnvironmentalPuzzleState(completedExperiment())!;
    expect(parseEnvironmentalPuzzleSave('{bad')).toBeNull();
    expect(isEnvironmentalPuzzleState({ ...initial, solution: 'forceful-clearance' })).toBe(false);
    expect(isEnvironmentalPuzzleState({ ...initial, sourceProfile: { ...initial.sourceProfile, signature: 'tampered' } })).toBe(false);
    expect(isEnvironmentalPuzzleState({ ...initial, flags: { ...initial.flags, puzzleComplete: true } })).toBe(false);
    expect(isEnvironmentalPuzzleState({ ...initial, relayMistakes: 1 })).toBe(false);
    const completed = completePuzzle(initial);
    expect(isEnvironmentalPuzzleState({ ...completed, memories: completed.memories.slice(0, -1) })).toBe(false);
    expect(isEnvironmentalPuzzleState({ ...completed, resolution: { ...completed.resolution!, description: 'Invented outcome.' } })).toBe(false);
    const alteredMemories = completed.memories.map((memory, index) => index === completed.memories.length - 1 ? { ...memory, summary: 'Tampered canonical summary.' } : memory);
    expect(isEnvironmentalPuzzleState({ ...completed, memories: alteredMemories })).toBe(false);
    expect(isEnvironmentalPuzzleState({ ...completed, creatureLine: 'This line was not authored.' })).toBe(false);
  });
});
