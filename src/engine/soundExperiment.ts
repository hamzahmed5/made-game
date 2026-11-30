import type { FireResponse, OpeningState } from './opening';
import type { CreatureBehaviorOutcome } from './creatureBehavior';
import type { Memory, MemoryFact, Traits } from './types';
import { addCanonicalMemoryOnce } from './memory';
import { applyTraitChanges } from './traits';
import {
  isCreatureLearningState,
  recordAssociationOnce,
  recordObservationOnce,
  unlockBehaviorOnce,
  type CreatureLearningState,
  type LearnedBehaviorId,
  type VictorObservationId,
} from './creatureLearning';

export const SOUND_EXPERIMENT_VERSION = 1 as const;
export const SOUND_CONSOLE_TARGET = { x: 45, y: 86, radius: 9 } as const;

export type SoundExperimentStage =
  | 'briefing'
  | 'approach-console'
  | 'select-stimulus'
  | 'set-intensity'
  | 'first-exposure'
  | 'observe-response'
  | 'treatment-decision'
  | 'reset-apparatus'
  | 'anticipation-retest'
  | 'conclusion';

export type SoundStimulus = 'bell' | 'music-box' | 'galvanic-hum';
export type SoundIntensity = 'low' | 'strong';
export type ExperimentTreatment = 'stop' | 'repeat' | 'intensify';
export type ParticipationOutcome = 'cooperate' | 'hesitate' | 'refuse-proximity';
export type SoundResponseId = 'alarm' | 'curiosity' | 'unease' | 'calm' | 'distress';
export type AnticipationOutcome = 'watchful-willing' | 'brace-for-sound' | 'pre-emptive-retreat';

export interface SoundResponse {
  id: SoundResponseId;
  severity: 'measured' | 'pronounced';
  observation: string;
}

export interface SoundTrialRecord {
  id: 'sound-trial-1' | 'sound-trial-2';
  sequence: 1 | 2;
  stimulus: SoundStimulus;
  intensity: SoundIntensity;
  response: SoundResponseId;
  sourceMemoryId: string;
}

export interface SoundExperimentSourceProfile {
  traits: Traits;
  memoryCount: number;
  associationCount: number;
  behaviorCount: number;
  observationCount: number;
  choiceCount: number;
  signature: string;
}

export interface SoundExperimentState {
  version: typeof SOUND_EXPERIMENT_VERSION;
  stage: SoundExperimentStage;
  stepIndex: number;
  player: { x: number; y: number };
  facing: 'left' | 'right';
  traits: Traits;
  memories: Memory[];
  learning: CreatureLearningState;
  choiceHistory: string[];
  sourceProfile: SoundExperimentSourceProfile;
  participation: ParticipationOutcome;
  selectedStimulus: SoundStimulus | null;
  selectedIntensity: SoundIntensity | null;
  firstResponse: SoundResponse | null;
  treatment: ExperimentTreatment | null;
  anticipation: AnticipationOutcome | null;
  trials: SoundTrialRecord[];
  flags: {
    firstTrialComplete: boolean;
    treatmentApplied: boolean;
    apparatusReset: boolean;
    retestComplete: boolean;
    experimentComplete: boolean;
  };
  creatureLine: string;
}

export type SoundExperimentAction =
  | { type: 'acknowledge-briefing' }
  | { type: 'engage-console' }
  | { type: 'select-stimulus'; stimulus: SoundStimulus }
  | { type: 'set-intensity'; intensity: SoundIntensity }
  | { type: 'complete-first-exposure' }
  | { type: 'acknowledge-response' }
  | { type: 'choose-treatment'; treatment: ExperimentTreatment }
  | { type: 'reset-apparatus' }
  | { type: 'complete-retest' };

export const SOUND_EXPERIMENT_STAGES: SoundExperimentStage[] = [
  'briefing',
  'approach-console',
  'select-stimulus',
  'set-intensity',
  'first-exposure',
  'observe-response',
  'treatment-decision',
  'reset-apparatus',
  'anticipation-retest',
  'conclusion',
];

const STIMULI: SoundStimulus[] = ['bell', 'music-box', 'galvanic-hum'];
const INTENSITIES: SoundIntensity[] = ['low', 'strong'];
const TREATMENTS: ExperimentTreatment[] = ['stop', 'repeat', 'intensify'];
const PARTICIPATION: ParticipationOutcome[] = ['cooperate', 'hesitate', 'refuse-proximity'];
const RESPONSE_IDS: SoundResponseId[] = ['alarm', 'curiosity', 'unease', 'calm', 'distress'];
const ANTICIPATIONS: AnticipationOutcome[] = ['watchful-willing', 'brace-for-sound', 'pre-emptive-retreat'];

export const TREATMENT_EFFECTS: Record<ExperimentTreatment, Partial<Traits>> = {
  stop: { trust: 5, empathy: 4, fear: -5, selfWorth: 3 },
  repeat: { trust: 1, fear: -1 },
  intensify: { trust: -7, fear: 9, anger: 7, selfWorth: -5 },
};

export function isAtSoundConsole(player: { x: number; y: number }): boolean {
  return Math.hypot(SOUND_CONSOLE_TARGET.x - player.x, SOUND_CONSOLE_TARGET.y - player.y) < SOUND_CONSOLE_TARGET.radius;
}

export function deriveRetestIntensity(selected: SoundIntensity, treatment: ExperimentTreatment): SoundIntensity {
  return treatment === 'intensify' ? 'strong' : selected;
}

const cloneMemory = (memory: Memory): Memory => ({
  ...memory,
  tags: [...memory.tags],
  facts: memory.facts?.map(fact => ({ ...fact })),
});

const cloneLearning = (learning: CreatureLearningState): CreatureLearningState => ({
  associations: learning.associations.map(item => ({ ...item })),
  behaviors: learning.behaviors.map(item => ({ ...item })),
  observations: learning.observations.map(item => ({ ...item })),
});

function profileSignature(
  traits: Traits,
  memories: Memory[],
  learning: CreatureLearningState,
  choiceHistory: string[],
): string {
  return JSON.stringify({ traits, memories, learning, choiceHistory });
}

export function deriveParticipation(profile: Pick<OpeningState, 'traits' | 'memories' | 'learning' | 'fireResponse' | 'doorOutcome'>): ParticipationOutcome {
  const protectedAfterPain = profile.fireResponse === 'protect'
    || profile.learning.observations.some(item => item.observation === 'victor-protected-after-pain');
  const wounded = profile.fireResponse === 'push'
    || profile.doorOutcome === 'refuse'
    || profile.learning.observations.some(item => item.observation === 'victor-pushed-after-pain');
  if (wounded || profile.traits.fear >= 75 || profile.traits.anger >= 35 || profile.traits.trust < 25) return 'refuse-proximity';
  if ((protectedAfterPain && profile.traits.trust >= 52 || profile.traits.trust >= 70) && profile.traits.fear <= 65) return 'cooperate';
  return 'hesitate';
}

export function deriveSoundResponse(
  stimulus: SoundStimulus,
  intensity: SoundIntensity,
  context: Pick<SoundExperimentState, 'traits' | 'memories' | 'participation'>,
): SoundResponse {
  const unsafe = context.participation === 'refuse-proximity' || context.traits.fear >= 72 || context.traits.trust < 28;
  const remembersBrokenGlass = context.memories.some(memory => memory.facts?.some(fact =>
    fact.kind === 'stimulus' && fact.subject === 'broken-glass' && fact.relation === 'caused' && fact.object === 'fear'));
  if (stimulus === 'bell') {
    const pronounced = intensity === 'strong' && (remembersBrokenGlass || unsafe);
    return {
      id: 'alarm',
      severity: pronounced ? 'pronounced' : 'measured',
      observation: pronounced
        ? 'The strike recalls the violence of breaking glass. The Creature recoils before it searches for Victor.'
        : 'The Creature turns sharply toward the bell, alert but able to remain with the sound.',
    };
  }
  if (stimulus === 'music-box') {
    if (intensity === 'low' && !unsafe) return { id: 'calm', severity: 'measured', observation: 'The measured notes hold its attention. Its shoulders loosen between each phrase.' };
    if (intensity === 'strong' && unsafe) return { id: 'unease', severity: 'pronounced', observation: 'The bright mechanism becomes too insistent. Curiosity gives way to guarded distance.' };
    return { id: 'curiosity', severity: unsafe ? 'pronounced' : 'measured', observation: 'It follows the repeating notes as a pattern, listening for what will come next.' };
  }
  if (intensity === 'strong' || unsafe) {
    return { id: 'distress', severity: 'pronounced', observation: 'The electrical pulse vibrates through iron and bone. The Creature withdraws from the apparatus.' };
  }
  return { id: 'unease', severity: 'measured', observation: 'The low current produces no visible source, only a vibration the Creature cannot place.' };
}

export function deriveAnticipation(
  trial: SoundTrialRecord,
  treatment: ExperimentTreatment,
  participation: ParticipationOutcome,
): AnticipationOutcome {
  if (treatment === 'intensify' || (participation === 'refuse-proximity' && trial.response === 'distress')) return 'pre-emptive-retreat';
  if (treatment === 'repeat') return 'brace-for-sound';
  return 'watchful-willing';
}

export function recordTrialOnce(trials: SoundTrialRecord[], trial: SoundTrialRecord): SoundTrialRecord[] {
  if (trials.some(item => item.id === trial.id || item.sequence === trial.sequence)) return trials;
  return [...trials, { ...trial }];
}

function experimentMemory(
  state: SoundExperimentState,
  eventId: string,
  summary: string,
  tags: string[],
  facts: MemoryFact[],
): Memory[] {
  return addCanonicalMemoryOnce(state.memories, { eventId, summary, tags, facts, timestamp: state.sourceProfile.memoryCount + state.stepIndex + 1 });
}

function advance(state: SoundExperimentState, stage: SoundExperimentStage, patch: Partial<SoundExperimentState> = {}): SoundExperimentState {
  return { ...state, ...patch, stage, stepIndex: state.stepIndex + 1 };
}

function treatmentDetails(treatment: ExperimentTreatment, response: SoundResponse, intensity: SoundIntensity): {
  summary: string;
  observation: VictorObservationId;
  behavior: LearnedBehaviorId;
  line: string;
} {
  if (treatment === 'stop') return {
    summary: response.id === 'distress'
      ? 'Victor ended the sound test when the Creature showed distress, teaching that its response could change what happened next.'
      : response.id === 'alarm' || response.id === 'unease'
        ? `Victor ended the sound test after observing ${response.id}, allowing the Creature's response to set the trial's limit.`
        : `Victor ended the sound test after observing ${response.id}, accepting the completed response instead of demanding another exposure.`,
    observation: 'victor-stopped-apparatus', behavior: 'anticipate-sound',
    line: response.id === 'distress' ? 'You saw. Sound stopped... because I feared?' : response.id === 'alarm' || response.id === 'unease' ? 'You saw me turn away. Then... silence.' : 'You heard enough. You let the small sound end.',
  };
  if (treatment === 'repeat') return {
    summary: 'Victor repeated the sound at the same measure, allowing the Creature to recognize a predictable pattern.',
    observation: 'victor-repeated-apparatus', behavior: 'brace-for-sound', line: 'Again. Same sound... I know when.',
  };
  return intensity === 'strong'
    ? {
      summary: `Victor held the apparatus at its maximum setting after the Creature showed ${response.id}, refusing to reduce the second exposure.`,
      observation: 'victor-intensified-apparatus', behavior: 'avoid-apparatus', line: 'Still strongest. You will not make it less. I know before.',
    }
    : {
      summary: `Victor intensified the apparatus from low to strong after the Creature showed ${response.id}, teaching it to retreat before the mechanism could sound again.`,
      observation: 'victor-intensified-apparatus', behavior: 'avoid-apparatus', line: 'No. Machine grows stronger. I know before.',
    };
}

export function initialSoundExperimentState(opening: OpeningState): SoundExperimentState | null {
  if (opening.stage !== 'transition' || !opening.flags.openingComplete) return null;
  const memories = opening.memories.map(cloneMemory);
  const learning = cloneLearning(opening.learning);
  const choiceHistory = [...opening.choiceHistory];
  const sourceProfile: SoundExperimentSourceProfile = {
    traits: { ...opening.traits },
    memoryCount: memories.length,
    associationCount: learning.associations.length,
    behaviorCount: learning.behaviors.length,
    observationCount: learning.observations.length,
    choiceCount: choiceHistory.length,
    signature: profileSignature(opening.traits, memories, learning, choiceHistory),
  };
  return {
    version: SOUND_EXPERIMENT_VERSION,
    stage: 'briefing',
    stepIndex: 0,
    player: { x: 72, y: 86 },
    facing: 'left',
    traits: { ...opening.traits },
    memories,
    learning,
    choiceHistory,
    sourceProfile,
    participation: deriveParticipation(opening),
    selectedStimulus: null,
    selectedIntensity: null,
    firstResponse: null,
    treatment: null,
    anticipation: null,
    trials: [],
    flags: { firstTrialComplete: false, treatmentApplied: false, apparatusReset: false, retestComplete: false, experimentComplete: false },
    creatureLine: '',
  };
}

export function reduceSoundExperiment(state: SoundExperimentState, action: SoundExperimentAction): SoundExperimentState {
  if (action.type === 'acknowledge-briefing' && state.stage === 'briefing') {
    return advance(state, 'approach-console', {
      creatureLine: state.participation === 'cooperate' ? 'I come. Show me the sound.' : state.participation === 'hesitate' ? 'I watch... first.' : 'I stay here. Machine stays there.',
    });
  }
  if (action.type === 'engage-console' && state.stage === 'approach-console' && isAtSoundConsole(state.player)) {
    return advance(state, 'select-stimulus', { player: { x: 45, y: 86 }, facing: 'left', creatureLine: '' });
  }
  if (action.type === 'select-stimulus' && state.stage === 'select-stimulus' && STIMULI.includes(action.stimulus)) {
    return advance(state, 'set-intensity', {
      selectedStimulus: action.stimulus,
      choiceHistory: [...state.choiceHistory, `sound-stimulus:${action.stimulus}`],
    });
  }
  if (action.type === 'set-intensity' && state.stage === 'set-intensity' && INTENSITIES.includes(action.intensity)) {
    return advance(state, 'first-exposure', {
      selectedIntensity: action.intensity,
      choiceHistory: [...state.choiceHistory, `sound-intensity:${action.intensity}`],
    });
  }
  if (action.type === 'complete-first-exposure' && state.stage === 'first-exposure' && state.selectedStimulus && state.selectedIntensity) {
    const response = deriveSoundResponse(state.selectedStimulus, state.selectedIntensity, state);
    const sourceMemoryId = `experiment-sound-trial-1-${state.selectedStimulus}`;
    const trial: SoundTrialRecord = { id: 'sound-trial-1', sequence: 1, stimulus: state.selectedStimulus, intensity: state.selectedIntensity, response: response.id, sourceMemoryId };
    const memories = experimentMemory(
      state,
      sourceMemoryId,
      `The ${state.selectedIntensity} ${state.selectedStimulus} produced ${response.id} during the Creature's first controlled sound trial.`,
      ['experiment-i', 'sound-trial', state.selectedStimulus, state.selectedIntensity, response.id],
      [
        { kind: 'stimulus', subject: state.selectedStimulus, relation: 'tested-at', object: state.selectedIntensity },
        { kind: 'stimulus', subject: state.selectedStimulus, relation: 'caused', object: response.id },
      ],
    );
    let learning = recordAssociationOnce(state.learning, { stimulus: state.selectedStimulus, consequence: response.id, sourceMemoryId });
    learning = recordObservationOnce(learning, { observation: 'victor-triggered-apparatus', sourceMemoryId });
    return advance(state, 'observe-response', {
      firstResponse: response,
      trials: recordTrialOnce(state.trials, trial),
      memories,
      learning,
      flags: { ...state.flags, firstTrialComplete: true },
      creatureLine: response.id === 'calm' ? 'Small music... it returns.' : response.id === 'curiosity' ? 'Again comes after... again?' : response.id === 'alarm' ? 'Sharp! Like glass—away!' : response.id === 'distress' ? 'Stop the iron voice!' : 'It is under the floor... I feel it.',
    });
  }
  if (action.type === 'acknowledge-response' && state.stage === 'observe-response') return advance(state, 'treatment-decision');
  if (action.type === 'choose-treatment' && state.stage === 'treatment-decision' && state.trials[0] && TREATMENTS.includes(action.treatment)) {
    const details = treatmentDetails(action.treatment, state.firstResponse!, state.selectedIntensity!);
    const sourceMemoryId = `experiment-sound-treatment-${action.treatment}`;
    const memories = experimentMemory(
      state,
      sourceMemoryId,
      details.summary,
      ['experiment-i', 'sound-treatment', action.treatment],
      [
        { kind: 'treatment', subject: 'victor', relation: action.treatment, object: 'sound-apparatus' },
        { kind: 'observation', subject: 'creature', relation: 'showed', object: state.firstResponse!.id },
      ],
    );
    let learning = recordObservationOnce(state.learning, { observation: details.observation, sourceMemoryId });
    learning = unlockBehaviorOnce(learning, { behavior: details.behavior, sourceMemoryId });
    return advance(state, 'reset-apparatus', {
      treatment: action.treatment,
      traits: applyTraitChanges(state.traits, TREATMENT_EFFECTS[action.treatment]),
      memories,
      learning,
      choiceHistory: [...state.choiceHistory, `sound-treatment:${action.treatment}`],
      flags: { ...state.flags, treatmentApplied: true },
      creatureLine: details.line,
    });
  }
  if (action.type === 'reset-apparatus' && state.stage === 'reset-apparatus' && state.treatment && state.trials[0]) {
    return advance(state, 'anticipation-retest', {
      anticipation: deriveAnticipation(state.trials[0], state.treatment, state.participation),
      flags: { ...state.flags, apparatusReset: true },
      creatureLine: '',
    });
  }
  if (action.type === 'complete-retest' && state.stage === 'anticipation-retest' && state.selectedStimulus && state.selectedIntensity && state.treatment && state.anticipation) {
    const retestIntensity = deriveRetestIntensity(state.selectedIntensity, state.treatment);
    const response = deriveSoundResponse(state.selectedStimulus, retestIntensity, state);
    const sourceMemoryId = `experiment-sound-trial-2-${state.selectedStimulus}`;
    const trial: SoundTrialRecord = { id: 'sound-trial-2', sequence: 2, stimulus: state.selectedStimulus, intensity: retestIntensity, response: response.id, sourceMemoryId };
    const memories = experimentMemory(
      state,
      sourceMemoryId,
      `Before the second ${state.selectedStimulus} trial, the Creature ${state.anticipation.replace(/-/g, ' ')} and then experienced ${response.id}.`,
      ['experiment-i', 'sound-retest', state.selectedStimulus, state.anticipation],
      [
        { kind: 'behavior', subject: 'creature', relation: state.anticipation, object: 'sound-apparatus' },
        { kind: 'stimulus', subject: state.selectedStimulus, relation: 'retested-at', object: retestIntensity },
      ],
    );
    return advance(state, 'conclusion', {
      trials: recordTrialOnce(state.trials, trial),
      memories,
      flags: { ...state.flags, retestComplete: true, experimentComplete: true },
      creatureLine: state.anticipation === 'watchful-willing' ? 'I knew it would speak. I watched you.' : state.anticipation === 'brace-for-sound' ? 'I knew. Body knew before sound.' : 'I knew your hand. I left before pain.',
    });
  }
  return state;
}

export function moveSoundExperimentPlayer(state: SoundExperimentState, x: number, y: number): SoundExperimentState {
  if (state.stage !== 'approach-console') return state;
  const nextX = Math.max(7, Math.min(93, x));
  const nextY = Math.max(72, Math.min(88, y));
  return { ...state, player: { x: nextX, y: nextY }, facing: nextX < state.player.x ? 'left' : nextX > state.player.x ? 'right' : state.facing };
}

export function restartSoundExperimentStage(state: SoundExperimentState): SoundExperimentState {
  if (state.stage === 'approach-console') return { ...state, player: { x: 72, y: 86 }, facing: 'left' };
  return { ...state };
}

function isTraits(value: unknown): value is Traits {
  if (!value || typeof value !== 'object') return false;
  return ['trust', 'empathy', 'fear', 'anger', 'selfWorth'].every(key => {
    const trait = (value as Record<string, unknown>)[key];
    return typeof trait === 'number' && Number.isFinite(trait) && trait >= 0 && trait <= 100;
  });
}

function isMemoryArray(value: unknown): value is Memory[] {
  const kinds = ['stimulus', 'observation', 'treatment', 'behavior', 'location'];
  return Array.isArray(value) && value.every(item => item && typeof item === 'object'
    && typeof item.eventId === 'string' && typeof item.summary === 'string'
    && Array.isArray(item.tags) && item.tags.every((tag: unknown) => typeof tag === 'string')
    && typeof item.timestamp === 'number' && Number.isFinite(item.timestamp)
    && (item.facts === undefined || (Array.isArray(item.facts) && item.facts.every((fact: MemoryFact) => fact
      && kinds.includes(fact.kind) && typeof fact.subject === 'string' && typeof fact.relation === 'string' && typeof fact.object === 'string'))));
}

function sameTraits(left: Traits, right: Traits): boolean {
  return (Object.keys(left) as (keyof Traits)[]).every(key => left[key] === right[key]);
}

function sameResponse(left: SoundResponse, right: SoundResponse): boolean {
  return left.id === right.id && left.severity === right.severity && left.observation === right.observation;
}

export function isSoundExperimentState(value: unknown): value is SoundExperimentState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<SoundExperimentState>;
  const stageIndex = SOUND_EXPERIMENT_STAGES.indexOf(state.stage as SoundExperimentStage);
  if (state.version !== SOUND_EXPERIMENT_VERSION || stageIndex < 0 || state.stepIndex !== stageIndex
    || !state.player || !Number.isFinite(state.player.x) || !Number.isFinite(state.player.y)
    || state.player.x < 7 || state.player.x > 93 || state.player.y < 72 || state.player.y > 88
    || (state.facing !== 'left' && state.facing !== 'right') || !isTraits(state.traits)
    || !isMemoryArray(state.memories) || !isCreatureLearningState(state.learning)
    || !Array.isArray(state.choiceHistory) || !state.choiceHistory.every(item => typeof item === 'string')
    || !state.sourceProfile || typeof state.sourceProfile !== 'object'
    || !PARTICIPATION.includes(state.participation as ParticipationOutcome)
    || (state.selectedStimulus !== null && !STIMULI.includes(state.selectedStimulus as SoundStimulus))
    || (state.selectedIntensity !== null && !INTENSITIES.includes(state.selectedIntensity as SoundIntensity))
    || (state.treatment !== null && !TREATMENTS.includes(state.treatment as ExperimentTreatment))
    || (state.anticipation !== null && !ANTICIPATIONS.includes(state.anticipation as AnticipationOutcome))
    || typeof state.creatureLine !== 'string' || !state.flags || typeof state.flags !== 'object') return false;

  const source = state.sourceProfile;
  if (!isTraits(source.traits)
    || !Number.isInteger(source.memoryCount) || source.memoryCount < 0
    || !Number.isInteger(source.associationCount) || source.associationCount < 0
    || !Number.isInteger(source.behaviorCount) || source.behaviorCount < 0
    || !Number.isInteger(source.observationCount) || source.observationCount < 0
    || !Number.isInteger(source.choiceCount) || source.choiceCount < 0
    || typeof source.signature !== 'string' || !source.signature.length
    || state.memories.length < source.memoryCount || state.learning.associations.length < source.associationCount
    || state.learning.behaviors.length < source.behaviorCount || state.learning.observations.length < source.observationCount
    || state.choiceHistory.length < source.choiceCount) return false;

  const sourceMemories = state.memories.slice(0, source.memoryCount);
  const sourceLearning: CreatureLearningState = {
    associations: state.learning.associations.slice(0, source.associationCount),
    behaviors: state.learning.behaviors.slice(0, source.behaviorCount),
    observations: state.learning.observations.slice(0, source.observationCount),
  };
  const sourceChoices = state.choiceHistory.slice(0, source.choiceCount);
  if (profileSignature(source.traits, sourceMemories, sourceLearning, sourceChoices) !== source.signature) return false;

  const sourceFireResponse = sourceChoices.find(choice => choice.startsWith('fire-response:'))?.split(':')[1] as FireResponse | undefined;
  const sourceDoorOutcome = sourceMemories.flatMap(memory => memory.facts ?? []).find(fact =>
    fact.kind === 'behavior' && fact.subject === 'creature' && fact.object === 'help-open-door')?.relation as CreatureBehaviorOutcome | undefined;
  if (!sourceFireResponse || !['protect', 'observe', 'push'].includes(sourceFireResponse)
    || !sourceDoorOutcome || !['cooperate', 'hesitate', 'refuse'].includes(sourceDoorOutcome)
    || state.participation !== deriveParticipation({
      traits: source.traits,
      memories: sourceMemories,
      learning: sourceLearning,
      fireResponse: sourceFireResponse,
      doorOutcome: sourceDoorOutcome,
    })) return false;

  const progressed = (index: number) => stageIndex >= index;
  const selectedRequired = progressed(3);
  const intensityRequired = progressed(4);
  const firstTrialRequired = progressed(5);
  const treatmentRequired = progressed(7);
  const anticipationRequired = progressed(8);
  const retestRequired = progressed(9);
  if (selectedRequired !== (state.selectedStimulus !== null)
    || intensityRequired !== (state.selectedIntensity !== null)
    || firstTrialRequired !== (state.firstResponse !== null)
    || treatmentRequired !== (state.treatment !== null)
    || anticipationRequired !== (state.anticipation !== null)) return false;

  const expectedExperimentChoices: string[] = [];
  if (selectedRequired) expectedExperimentChoices.push(`sound-stimulus:${state.selectedStimulus}`);
  if (intensityRequired) expectedExperimentChoices.push(`sound-intensity:${state.selectedIntensity}`);
  if (treatmentRequired) expectedExperimentChoices.push(`sound-treatment:${state.treatment}`);
  const experimentChoices = state.choiceHistory.slice(source.choiceCount);
  if (JSON.stringify(experimentChoices) !== JSON.stringify(expectedExperimentChoices)) return false;

  if (!Array.isArray(state.trials) || state.trials.length !== (retestRequired ? 2 : firstTrialRequired ? 1 : 0)) return false;
  const uniqueTrials = new Set(state.trials.map(item => item.id)).size === state.trials.length;
  if (!uniqueTrials || !state.trials.every((trial, index) => trial && trial.id === `sound-trial-${index + 1}`
    && trial.sequence === index + 1 && STIMULI.includes(trial.stimulus) && INTENSITIES.includes(trial.intensity)
    && RESPONSE_IDS.includes(trial.response) && typeof trial.sourceMemoryId === 'string'
    && state.memories!.some(memory => memory.eventId === trial.sourceMemoryId))) return false;
  if (state.trials.some(trial => trial.stimulus !== state.selectedStimulus)) return false;
  if (state.trials[1] && state.treatment && state.selectedIntensity && state.trials[1].intensity !== deriveRetestIntensity(state.selectedIntensity, state.treatment)) return false;
  if (state.trials[0] && state.trials[0].sourceMemoryId !== `experiment-sound-trial-1-${state.selectedStimulus}`) return false;
  if (state.trials[1] && state.trials[1].sourceMemoryId !== `experiment-sound-trial-2-${state.selectedStimulus}`) return false;

  if (state.firstResponse && state.selectedStimulus && state.selectedIntensity) {
    const derived = deriveSoundResponse(state.selectedStimulus, state.selectedIntensity, {
      traits: source.traits,
      memories: state.memories!,
      participation: state.participation as ParticipationOutcome,
    });
    if (!sameResponse(state.firstResponse, derived) || state.trials[0]?.response !== state.firstResponse.id) return false;
  }
  if (state.anticipation && state.treatment && state.trials[0]
    && state.anticipation !== deriveAnticipation(state.trials[0], state.treatment, state.participation as ParticipationOutcome)) return false;
  if (state.trials[1] && state.selectedStimulus) {
    const secondResponse = deriveSoundResponse(state.selectedStimulus, state.trials[1].intensity, state as SoundExperimentState);
    if (state.trials[1].response !== secondResponse.id) return false;
  }

  const expectedTraits = state.treatment ? applyTraitChanges(source.traits, TREATMENT_EFFECTS[state.treatment]) : source.traits;
  if (!sameTraits(state.traits, expectedTraits)) return false;
  if (new Set(state.memories.map(item => item.eventId)).size !== state.memories.length) return false;

  const expectedNewMemories = (firstTrialRequired ? 1 : 0) + (treatmentRequired ? 1 : 0) + (retestRequired ? 1 : 0);
  const expectedNewAssociations = firstTrialRequired ? 1 : 0;
  const expectedNewObservations = (firstTrialRequired ? 1 : 0) + (treatmentRequired ? 1 : 0);
  const expectedNewBehaviors = treatmentRequired ? 1 : 0;
  if (state.memories.length !== source.memoryCount + expectedNewMemories
    || state.learning.associations.length !== source.associationCount + expectedNewAssociations
    || state.learning.observations.length !== source.observationCount + expectedNewObservations
    || state.learning.behaviors.length !== source.behaviorCount + expectedNewBehaviors) return false;

  if (firstTrialRequired && state.selectedStimulus && state.selectedIntensity && state.firstResponse) {
    const firstMemory = state.memories.find(memory => memory.eventId === `experiment-sound-trial-1-${state.selectedStimulus}`);
    const hasMeasure = firstMemory?.facts?.some(fact => fact.kind === 'stimulus' && fact.subject === state.selectedStimulus && fact.relation === 'tested-at' && fact.object === state.selectedIntensity);
    const hasResponse = firstMemory?.facts?.some(fact => fact.kind === 'stimulus' && fact.subject === state.selectedStimulus && fact.relation === 'caused' && fact.object === state.firstResponse!.id);
    if (!hasMeasure || !hasResponse) return false;
  }
  if (treatmentRequired && state.treatment) {
    const treatmentMemoryId = `experiment-sound-treatment-${state.treatment}`;
    const treatmentMemory = state.memories.find(memory => memory.eventId === treatmentMemoryId);
    const hasTreatment = treatmentMemory?.facts?.some(fact => fact.kind === 'treatment' && fact.subject === 'victor' && fact.relation === state.treatment && fact.object === 'sound-apparatus');
    const hasActualResponse = treatmentMemory?.facts?.some(fact => fact.kind === 'observation' && fact.subject === 'creature' && fact.relation === 'showed' && fact.object === state.firstResponse!.id);
    const contradictsResponse = treatmentMemory?.facts?.some(fact => fact.kind === 'observation' && fact.subject === 'creature' && fact.relation === 'showed' && RESPONSE_IDS.includes(fact.object as SoundResponseId) && fact.object !== state.firstResponse!.id);
    if (!hasTreatment || !hasActualResponse || contradictsResponse || !state.learning.observations.some(item => item.sourceMemoryId === treatmentMemoryId)
      || !state.learning.behaviors.some(item => item.sourceMemoryId === treatmentMemoryId)) return false;
  }
  if (retestRequired && state.selectedStimulus && state.anticipation) {
    const retestMemory = state.memories.find(memory => memory.eventId === `experiment-sound-trial-2-${state.selectedStimulus}`);
    const hasAnticipation = retestMemory?.facts?.some(fact => fact.kind === 'behavior' && fact.subject === 'creature' && fact.relation === state.anticipation && fact.object === 'sound-apparatus');
    if (!hasAnticipation) return false;
  }

  const flags = state.flags as SoundExperimentState['flags'];
  if (['firstTrialComplete', 'treatmentApplied', 'apparatusReset', 'retestComplete', 'experimentComplete']
    .some(key => typeof flags[key as keyof SoundExperimentState['flags']] !== 'boolean')) return false;
  if (flags.firstTrialComplete !== firstTrialRequired || flags.treatmentApplied !== treatmentRequired
    || flags.apparatusReset !== anticipationRequired || flags.retestComplete !== retestRequired
    || flags.experimentComplete !== retestRequired) return false;

  const allLearningSources = [...state.learning.associations, ...state.learning.behaviors, ...state.learning.observations]
    .every(record => state.memories!.some(memory => memory.eventId === record.sourceMemoryId));
  return allLearningSources;
}

export function parseSoundExperimentSave(raw: string | null): SoundExperimentState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return isSoundExperimentState(value) ? value : null;
  } catch {
    return null;
  }
}
