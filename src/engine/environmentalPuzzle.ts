import { addCanonicalMemoryOnce } from './memory';
import { applyTraitChanges } from './traits';
import type { Memory, Traits } from './types';
import {
  isCreatureLearningState,
  recordAssociationOnce,
  recordObservationOnce,
  unlockBehaviorOnce,
  type CreatureLearningState,
  type LearnedBehaviorId,
  type VictorObservationId,
} from './creatureLearning';
import {
  isSoundExperimentState,
  type AnticipationOutcome,
  type ExperimentTreatment,
  type ParticipationOutcome,
  type SoundExperimentState,
} from './soundExperiment';

export const ENVIRONMENTAL_PUZZLE_VERSION = 1 as const;

export type EnvironmentalPuzzleStage =
  | 'aftershock'
  | 'approach-blockage'
  | 'inspect-blockage'
  | 'approach-relay'
  | 'restore-relay'
  | 'request-strength'
  | 'history-answers'
  | 'prepare-solution'
  | 'resolve-obstruction'
  | 'cross-threshold'
  | 'conclusion';

export const ENVIRONMENTAL_PUZZLE_STAGES: EnvironmentalPuzzleStage[] = [
  'aftershock',
  'approach-blockage',
  'inspect-blockage',
  'approach-relay',
  'restore-relay',
  'request-strength',
  'history-answers',
  'prepare-solution',
  'resolve-obstruction',
  'cross-threshold',
  'conclusion',
];

export type PuzzleSolution = 'cooperative-lift' | 'guarded-lift' | 'forceful-clearance';
export type RelayOperation = 'ground-coil' | 'lock-brake' | 'prime-lift';

export const RELAY_SEQUENCE: RelayOperation[] = ['ground-coil', 'lock-brake', 'prime-lift'];
export const BLOCKAGE_TARGET = { x: 67, y: 86, radius: 8 } as const;
export const RELAY_TARGET = { x: 24, y: 86, radius: 8 } as const;
export const CREATURE_TARGET = { x: 80, y: 86, radius: 9 } as const;
export const SAFETY_PAWL_TARGET = { x: 47, y: 86, radius: 8 } as const;
export const EMERGENCY_RELEASE_TARGET = { x: 14, y: 86, radius: 8 } as const;
export const THRESHOLD_TARGET = { x: 89, y: 86, radius: 7 } as const;

export interface EnvironmentalPuzzleSourceProfile {
  traits: Traits;
  memoryCount: number;
  associationCount: number;
  behaviorCount: number;
  observationCount: number;
  choiceCount: number;
  participation: ParticipationOutcome;
  treatment: ExperimentTreatment;
  anticipation: AnticipationOutcome;
  signature: string;
}

export interface EnvironmentalPuzzleResolution {
  solution: PuzzleSolution;
  memoryId: string;
  description: string;
}

export interface EnvironmentalPuzzleState {
  version: typeof ENVIRONMENTAL_PUZZLE_VERSION;
  stage: EnvironmentalPuzzleStage;
  stepIndex: number;
  player: { x: number; y: number };
  facing: 'left' | 'right';
  traits: Traits;
  memories: Memory[];
  learning: CreatureLearningState;
  choiceHistory: string[];
  sourceProfile: EnvironmentalPuzzleSourceProfile;
  solution: PuzzleSolution;
  relaySequence: RelayOperation[];
  relayMistakes: number;
  resolution: EnvironmentalPuzzleResolution | null;
  flags: {
    blockageInspected: boolean;
    relayRestored: boolean;
    strengthRequested: boolean;
    historyRevealed: boolean;
    solutionPrepared: boolean;
    obstructionCleared: boolean;
    thresholdCrossed: boolean;
    puzzleComplete: boolean;
  };
  creatureLine: string;
}

export type EnvironmentalPuzzleAction =
  | { type: 'acknowledge-aftershock' }
  | { type: 'inspect-blockage' }
  | { type: 'acknowledge-inspection' }
  | { type: 'engage-relay' }
  | { type: 'operate-relay'; operation: RelayOperation }
  | { type: 'request-strength' }
  | { type: 'acknowledge-history' }
  | { type: 'prepare-solution' }
  | { type: 'complete-resolution' }
  | { type: 'cross-threshold' };

const SOLUTIONS: PuzzleSolution[] = ['cooperative-lift', 'guarded-lift', 'forceful-clearance'];
const RELAY_OPERATIONS: RelayOperation[] = ['ground-coil', 'lock-brake', 'prime-lift'];
const MOVEMENT_STAGES: EnvironmentalPuzzleStage[] = ['approach-blockage', 'approach-relay', 'request-strength', 'prepare-solution', 'cross-threshold'];

const PUZZLE_EFFECTS: Record<PuzzleSolution, Partial<Traits>> = {
  'cooperative-lift': { trust: 3, empathy: 1, selfWorth: 4 },
  'guarded-lift': { trust: 2, fear: -2, selfWorth: 3 },
  'forceful-clearance': { trust: -2, fear: 1, anger: 4, selfWorth: 2 },
};

const cloneMemory = (memory: Memory): Memory => ({ ...memory, tags: [...memory.tags], facts: memory.facts?.map(fact => ({ ...fact })) });
const cloneLearning = (learning: CreatureLearningState): CreatureLearningState => ({
  associations: learning.associations.map(item => ({ ...item })),
  behaviors: learning.behaviors.map(item => ({ ...item })),
  observations: learning.observations.map(item => ({ ...item })),
});

function profileSignature(traits: Traits, memories: Memory[], learning: CreatureLearningState, choiceHistory: string[], participation: ParticipationOutcome, treatment: ExperimentTreatment, anticipation: AnticipationOutcome): string {
  return JSON.stringify({ traits, memories, learning, choiceHistory, participation, treatment, anticipation });
}

export function derivePuzzleSolution(state: Pick<SoundExperimentState, 'traits' | 'participation' | 'treatment' | 'anticipation'>): PuzzleSolution {
  if (state.anticipation === 'pre-emptive-retreat' || state.participation === 'refuse-proximity' || state.treatment === 'intensify' || state.traits.anger >= 45 || state.traits.trust < 28) return 'forceful-clearance';
  if (state.anticipation === 'brace-for-sound' || state.participation === 'hesitate' || state.traits.fear >= 70) return 'guarded-lift';
  return 'cooperative-lift';
}

export function initialEnvironmentalPuzzleState(experiment: SoundExperimentState): EnvironmentalPuzzleState | null {
  if (!isSoundExperimentState(experiment) || experiment.stage !== 'conclusion' || !experiment.flags.experimentComplete || !experiment.treatment || !experiment.anticipation) return null;
  const traits = { ...experiment.traits };
  const memories = experiment.memories.map(cloneMemory);
  const learning = cloneLearning(experiment.learning);
  const choiceHistory = [...experiment.choiceHistory];
  const sourceProfile: EnvironmentalPuzzleSourceProfile = {
    traits: { ...traits }, memoryCount: memories.length, associationCount: learning.associations.length,
    behaviorCount: learning.behaviors.length, observationCount: learning.observations.length, choiceCount: choiceHistory.length,
    participation: experiment.participation, treatment: experiment.treatment, anticipation: experiment.anticipation,
    signature: profileSignature(traits, memories, learning, choiceHistory, experiment.participation, experiment.treatment, experiment.anticipation),
  };
  return {
    version: ENVIRONMENTAL_PUZZLE_VERSION, stage: 'aftershock', stepIndex: 0, player: { x: 45, y: 86 }, facing: 'right',
    traits, memories, learning, choiceHistory, sourceProfile, solution: derivePuzzleSolution(experiment), relaySequence: [], relayMistakes: 0,
    resolution: null,
    flags: { blockageInspected: false, relayRestored: false, strengthRequested: false, historyRevealed: false, solutionPrepared: false, obstructionCleared: false, thresholdCrossed: false, puzzleComplete: false },
    creatureLine: '',
  };
}

function advance(state: EnvironmentalPuzzleState, stage: EnvironmentalPuzzleStage, patch: Partial<EnvironmentalPuzzleState> = {}): EnvironmentalPuzzleState {
  return { ...state, ...patch, stage, stepIndex: state.stepIndex + 1 };
}
function distanceTo(player: { x: number; y: number }, target: { x: number; y: number }): number { return Math.hypot(target.x - player.x, target.y - player.y); }
export function solutionTarget(solution: PuzzleSolution) {
  if (solution === 'guarded-lift') return SAFETY_PAWL_TARGET;
  if (solution === 'forceful-clearance') return EMERGENCY_RELEASE_TARGET;
  return RELAY_TARGET;
}
export function targetForPuzzleStage(state: Pick<EnvironmentalPuzzleState, 'stage' | 'solution'>) {
  if (state.stage === 'approach-blockage') return BLOCKAGE_TARGET;
  if (state.stage === 'approach-relay') return RELAY_TARGET;
  if (state.stage === 'request-strength') return CREATURE_TARGET;
  if (state.stage === 'prepare-solution') return solutionTarget(state.solution);
  if (state.stage === 'cross-threshold') return THRESHOLD_TARGET;
  return null;
}
export function isAtPuzzleTarget(state: Pick<EnvironmentalPuzzleState, 'stage' | 'solution' | 'player'>): boolean {
  const target = targetForPuzzleStage(state);
  return Boolean(target && distanceTo(state.player, target) < target.radius);
}
export function moveEnvironmentalPuzzlePlayer(state: EnvironmentalPuzzleState, x: number, y: number): EnvironmentalPuzzleState {
  if (!MOVEMENT_STAGES.includes(state.stage)) return state;
  const nextX = Math.max(7, Math.min(93, x));
  const nextY = Math.max(72, Math.min(88, y));
  return { ...state, player: { x: nextX, y: nextY }, facing: nextX < state.player.x ? 'left' : nextX > state.player.x ? 'right' : state.facing };
}

function resolutionDetails(solution: PuzzleSolution): { description: string; behavior: LearnedBehaviorId; observation: VictorObservationId; consequence: 'helped' | 'safe' | 'distance'; line: string } {
  if (solution === 'cooperative-lift') return { description: 'The Creature willingly bore the induction carriage while Victor worked the restored counterweight.', behavior: 'lift-with-victor', observation: 'victor-restored-counterweight', consequence: 'helped', line: 'Heavy... but together, it moves.' };
  if (solution === 'guarded-lift') return { description: 'The Creature lifted only after Victor secured the load behind the visible safety pawl.', behavior: 'wait-for-safety', observation: 'victor-engaged-safety-pawl', consequence: 'safe', line: 'Locked first. Now... I hold.' };
  return { description: 'The Creature rejected Victor’s rig and tore the destabilized induction carriage from its own path.', behavior: 'break-obstruction', observation: 'victor-released-counterweight', consequence: 'distance', line: 'No more machine. I make the way.' };
}

function historyAnswerLine(solution: PuzzleSolution): string {
  if (solution === 'cooperative-lift') return 'Your hand stopped when I answered. I will hold.';
  if (solution === 'guarded-lift') return 'Show me it cannot fall. Then I come.';
  return 'I will not stand inside your machine.';
}

export function reduceEnvironmentalPuzzle(state: EnvironmentalPuzzleState, action: EnvironmentalPuzzleAction): EnvironmentalPuzzleState {
  if (action.type === 'acknowledge-aftershock' && state.stage === 'aftershock') return advance(state, 'approach-blockage', { creatureLine: '' });
  if (action.type === 'inspect-blockage' && state.stage === 'approach-blockage' && isAtPuzzleTarget(state)) return advance(state, 'inspect-blockage', { player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y }, flags: { ...state.flags, blockageInspected: true } });
  if (action.type === 'acknowledge-inspection' && state.stage === 'inspect-blockage') return advance(state, 'approach-relay', { facing: 'left' });
  if (action.type === 'engage-relay' && state.stage === 'approach-relay' && isAtPuzzleTarget(state)) return advance(state, 'restore-relay', { player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y }, facing: 'right' });
  if (action.type === 'operate-relay' && state.stage === 'restore-relay' && RELAY_OPERATIONS.includes(action.operation)) {
    const expected = RELAY_SEQUENCE[state.relaySequence.length];
    if (action.operation !== expected) return { ...state, relaySequence: [], relayMistakes: state.relayMistakes + 1 };
    const relaySequence = [...state.relaySequence, action.operation];
    if (relaySequence.length < RELAY_SEQUENCE.length) return { ...state, relaySequence };
    return advance(state, 'request-strength', { relaySequence, flags: { ...state.flags, relayRestored: true }, creatureLine: '' });
  }
  if (action.type === 'request-strength' && state.stage === 'request-strength' && isAtPuzzleTarget(state)) return advance(state, 'history-answers', { player: { x: CREATURE_TARGET.x, y: CREATURE_TARGET.y }, facing: 'right', flags: { ...state.flags, strengthRequested: true }, creatureLine: '' });
  if (action.type === 'acknowledge-history' && state.stage === 'history-answers') {
    return advance(state, 'prepare-solution', { flags: { ...state.flags, historyRevealed: true }, creatureLine: historyAnswerLine(state.solution) });
  }
  if (action.type === 'prepare-solution' && state.stage === 'prepare-solution' && isAtPuzzleTarget(state)) {
    const target = solutionTarget(state.solution);
    return advance(state, 'resolve-obstruction', { player: { x: target.x, y: target.y }, flags: { ...state.flags, solutionPrepared: true }, creatureLine: '' });
  }
  if (action.type === 'complete-resolution' && state.stage === 'resolve-obstruction') {
    const details = resolutionDetails(state.solution);
    const memoryId = `puzzle-fallen-conduit-${state.solution}`;
    const memories = addCanonicalMemoryOnce(state.memories, { eventId: memoryId, summary: details.description, tags: ['environmental-puzzle', 'fallen-conduit', state.solution], timestamp: state.sourceProfile.memoryCount + 1, facts: [
      { kind: 'behavior', subject: 'creature', relation: state.solution, object: 'induction-carriage' },
      { kind: 'observation', subject: 'victor', relation: details.observation, object: 'counterweight-relay' },
    ] });
    let learning = recordAssociationOnce(state.learning, { stimulus: 'fallen-conduit', consequence: details.consequence, sourceMemoryId: memoryId });
    learning = unlockBehaviorOnce(learning, { behavior: details.behavior, sourceMemoryId: memoryId });
    learning = recordObservationOnce(learning, { observation: details.observation, sourceMemoryId: memoryId });
    return advance(state, 'cross-threshold', {
      traits: applyTraitChanges(state.traits, PUZZLE_EFFECTS[state.solution]), memories, learning,
      choiceHistory: state.choiceHistory.includes(`puzzle-solution:${state.solution}`) ? state.choiceHistory : [...state.choiceHistory, `puzzle-solution:${state.solution}`],
      resolution: { solution: state.solution, memoryId, description: details.description },
      flags: { ...state.flags, obstructionCleared: true }, creatureLine: details.line,
    });
  }
  if (action.type === 'cross-threshold' && state.stage === 'cross-threshold' && isAtPuzzleTarget(state)) return advance(state, 'conclusion', { player: { x: THRESHOLD_TARGET.x, y: THRESHOLD_TARGET.y }, flags: { ...state.flags, thresholdCrossed: true, puzzleComplete: true } });
  return state;
}

function startPosition(stage: EnvironmentalPuzzleStage, solution: PuzzleSolution): { x: number; y: number } {
  if (stage === 'aftershock' || stage === 'approach-blockage') return { x: 45, y: 86 };
  if (stage === 'inspect-blockage' || stage === 'approach-relay') return { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y };
  if (stage === 'restore-relay' || stage === 'request-strength') return { x: RELAY_TARGET.x, y: RELAY_TARGET.y };
  if (stage === 'history-answers' || stage === 'prepare-solution') return { x: CREATURE_TARGET.x, y: CREATURE_TARGET.y };
  if (stage === 'resolve-obstruction' || stage === 'cross-threshold') { const target = solutionTarget(solution); return { x: target.x, y: target.y }; }
  return { x: THRESHOLD_TARGET.x, y: THRESHOLD_TARGET.y };
}
export function restartEnvironmentalPuzzleStage(state: EnvironmentalPuzzleState): EnvironmentalPuzzleState {
  return { ...state, player: startPosition(state.stage, state.solution), facing: state.stage === 'approach-relay' ? 'left' : 'right', relaySequence: state.stage === 'restore-relay' ? [] : state.relaySequence, relayMistakes: state.stage === 'restore-relay' ? 0 : state.relayMistakes };
}

function isTraits(value: unknown): value is Traits {
  if (!value || typeof value !== 'object') return false;
  const traits = value as Partial<Traits>;
  return ['trust', 'empathy', 'fear', 'anger', 'selfWorth'].every(key => { const trait = traits[key as keyof Traits]; return typeof trait === 'number' && Number.isFinite(trait) && trait >= 0 && trait <= 100; });
}
function isMemoryArray(value: unknown): value is Memory[] {
  const kinds = ['stimulus', 'observation', 'treatment', 'behavior', 'location'];
  return Array.isArray(value) && value.every(memory => memory && typeof memory.eventId === 'string' && typeof memory.summary === 'string' && Array.isArray(memory.tags) && memory.tags.every((tag: unknown) => typeof tag === 'string') && typeof memory.timestamp === 'number' && (memory.facts === undefined || Array.isArray(memory.facts) && memory.facts.every((fact: unknown) => {
    if (!fact || typeof fact !== 'object') return false;
    const item = fact as { kind?: unknown; subject?: unknown; relation?: unknown; object?: unknown };
    return kinds.includes(item.kind as string) && typeof item.subject === 'string' && typeof item.relation === 'string' && typeof item.object === 'string';
  })));
}
function sameTraits(left: Traits, right: Traits): boolean { return left.trust === right.trust && left.empathy === right.empathy && left.fear === right.fear && left.anger === right.anger && left.selfWorth === right.selfWorth; }

export function isEnvironmentalPuzzleState(value: unknown): value is EnvironmentalPuzzleState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<EnvironmentalPuzzleState>;
  const stageIndex = ENVIRONMENTAL_PUZZLE_STAGES.indexOf(state.stage as EnvironmentalPuzzleStage);
  if (state.version !== ENVIRONMENTAL_PUZZLE_VERSION || stageIndex < 0 || state.stepIndex !== stageIndex || !state.player || !Number.isFinite(state.player.x) || !Number.isFinite(state.player.y) || state.player.x < 7 || state.player.x > 93 || state.player.y < 72 || state.player.y > 88 || (state.facing !== 'left' && state.facing !== 'right') || !isTraits(state.traits) || !isMemoryArray(state.memories) || !isCreatureLearningState(state.learning) || !Array.isArray(state.choiceHistory) || !state.choiceHistory.every(choice => typeof choice === 'string') || !SOLUTIONS.includes(state.solution as PuzzleSolution) || !Array.isArray(state.relaySequence) || !state.relaySequence.every(item => RELAY_OPERATIONS.includes(item)) || state.relaySequence.some((item, index) => item !== RELAY_SEQUENCE[index]) || !Number.isInteger(state.relayMistakes) || (state.relayMistakes ?? -1) < 0 || typeof state.creatureLine !== 'string' || !state.flags || !state.sourceProfile) return false;
  const profile = state.sourceProfile as EnvironmentalPuzzleSourceProfile;
  if (!isTraits(profile.traits) || !Number.isInteger(profile.memoryCount) || profile.memoryCount < 0 || !Number.isInteger(profile.associationCount) || profile.associationCount < 0 || !Number.isInteger(profile.behaviorCount) || profile.behaviorCount < 0 || !Number.isInteger(profile.observationCount) || profile.observationCount < 0 || !Number.isInteger(profile.choiceCount) || profile.choiceCount < 0 || !['cooperate', 'hesitate', 'refuse-proximity'].includes(profile.participation) || !['stop', 'repeat', 'intensify'].includes(profile.treatment) || !['watchful-willing', 'brace-for-sound', 'pre-emptive-retreat'].includes(profile.anticipation) || typeof profile.signature !== 'string' || !profile.signature) return false;
  if (state.memories.length < profile.memoryCount || state.learning.associations.length < profile.associationCount || state.learning.behaviors.length < profile.behaviorCount || state.learning.observations.length < profile.observationCount || state.choiceHistory.length < profile.choiceCount) return false;
  const sourceMemories = state.memories.slice(0, profile.memoryCount);
  const sourceLearning: CreatureLearningState = { associations: state.learning.associations.slice(0, profile.associationCount), behaviors: state.learning.behaviors.slice(0, profile.behaviorCount), observations: state.learning.observations.slice(0, profile.observationCount) };
  const sourceChoices = state.choiceHistory.slice(0, profile.choiceCount);
  if (profile.signature !== profileSignature(profile.traits, sourceMemories, sourceLearning, sourceChoices, profile.participation, profile.treatment, profile.anticipation)) return false;
  const derived = derivePuzzleSolution({ traits: profile.traits, participation: profile.participation, treatment: profile.treatment, anticipation: profile.anticipation } as SoundExperimentState);
  if (state.solution !== derived) return false;
  if (stageIndex < ENVIRONMENTAL_PUZZLE_STAGES.indexOf('restore-relay') && state.relayMistakes !== 0) return false;
  const relayRequired = stageIndex >= ENVIRONMENTAL_PUZZLE_STAGES.indexOf('request-strength');
  if (relayRequired ? state.relaySequence.length !== RELAY_SEQUENCE.length : state.relaySequence.length > (state.stage === 'restore-relay' ? 2 : 0)) return false;
  const flags = state.flags as EnvironmentalPuzzleState['flags'];
  const expectedFlags = { blockageInspected: stageIndex >= 2, relayRestored: stageIndex >= 5, strengthRequested: stageIndex >= 6, historyRevealed: stageIndex >= 7, solutionPrepared: stageIndex >= 8, obstructionCleared: stageIndex >= 9, thresholdCrossed: stageIndex >= 10, puzzleComplete: stageIndex >= 10 };
  for (const [key, expected] of Object.entries(expectedFlags)) if (flags[key as keyof typeof flags] !== expected) return false;
  const resolved = stageIndex >= ENVIRONMENTAL_PUZZLE_STAGES.indexOf('cross-threshold');
  const expectedLine = state.stage === 'prepare-solution'
    ? historyAnswerLine(state.solution)
    : resolved ? resolutionDetails(state.solution).line : '';
  if (state.creatureLine !== expectedLine) return false;
  if (!resolved) {
    if (state.resolution !== null || !sameTraits(state.traits, profile.traits) || state.memories.length !== profile.memoryCount || state.learning.associations.length !== profile.associationCount || state.learning.behaviors.length !== profile.behaviorCount || state.learning.observations.length !== profile.observationCount || state.choiceHistory.length !== profile.choiceCount) return false;
  } else {
    const memoryId = `puzzle-fallen-conduit-${state.solution}`;
    const details = resolutionDetails(state.solution);
    const memory = state.memories[state.memories.length - 1];
    const association = state.learning.associations[state.learning.associations.length - 1];
    const behavior = state.learning.behaviors[state.learning.behaviors.length - 1];
    const observation = state.learning.observations[state.learning.observations.length - 1];
    const exactMemory = memory?.eventId === memoryId
      && memory.summary === details.description
      && memory.timestamp === profile.memoryCount + 1
      && memory.tags.length === 3
      && memory.tags[0] === 'environmental-puzzle' && memory.tags[1] === 'fallen-conduit' && memory.tags[2] === state.solution
      && memory.facts?.length === 2
      && memory.facts[0]?.kind === 'behavior' && memory.facts[0].subject === 'creature' && memory.facts[0].relation === state.solution && memory.facts[0].object === 'induction-carriage'
      && memory.facts[1]?.kind === 'observation' && memory.facts[1].subject === 'victor' && memory.facts[1].relation === details.observation && memory.facts[1].object === 'counterweight-relay';
    if (!state.resolution || state.resolution.solution !== state.solution || state.resolution.memoryId !== memoryId || state.resolution.description !== details.description || !sameTraits(state.traits, applyTraitChanges(profile.traits, PUZZLE_EFFECTS[state.solution])) || state.memories.length !== profile.memoryCount + 1 || !exactMemory || state.learning.associations.length !== profile.associationCount + 1 || association?.stimulus !== 'fallen-conduit' || association.consequence !== details.consequence || association.sourceMemoryId !== memoryId || state.learning.behaviors.length !== profile.behaviorCount + 1 || behavior?.behavior !== details.behavior || behavior.sourceMemoryId !== memoryId || state.learning.observations.length !== profile.observationCount + 1 || observation?.observation !== details.observation || observation.sourceMemoryId !== memoryId || state.choiceHistory.length !== profile.choiceCount + 1 || state.choiceHistory[state.choiceHistory.length - 1] !== `puzzle-solution:${state.solution}`) return false;
  }
  return [...state.learning.associations, ...state.learning.behaviors, ...state.learning.observations].every(record => state.memories!.some(memory => memory.eventId === record.sourceMemoryId));
}

export function parseEnvironmentalPuzzleSave(raw: string | null): EnvironmentalPuzzleState | null {
  if (!raw) return null;
  try { const value = JSON.parse(raw) as unknown; return isEnvironmentalPuzzleState(value) ? value : null; } catch { return null; }
}
