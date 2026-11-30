import type { Memory, MemoryFact, Traits } from './types';
import { addCanonicalMemoryOnce } from './memory';
import { applyTraitChanges } from './traits';
import {
  initialCreatureLearning,
  isCreatureLearningState,
  recallStimulus,
  recordAssociationOnce,
  recordObservationOnce,
  unlockBehaviorOnce,
  type CreatureLearningState,
  type RecallResponse,
} from './creatureLearning';
import { deriveCreatureBehavior, type CreatureBehaviorOutcome } from './creatureBehavior';

export const OPENING_SAVE_KEY = 'made_opening_v4';
export const LEGACY_OPENING_SAVE_KEY = 'made_opening_v3';
export const OLDEST_OPENING_SAVE_KEY = 'made_opening_v2';
export const OPENING_VERSION = 4 as const;

export type OpeningStage =
  | 'creation' | 'doctor-introduction' | 'first-contact' | 'first-contact-choice'
  | 'accident-setup' | 'glass-impact' | 'fear' | 'doctor-response'
  | 'first-feeling' | 'first-communication' | 'communication-response' | 'relationship'
  | 'fire-lesson' | 'fire-pain' | 'fire-response' | 'exterior-threshold'
  | 'door-cooperation' | 'outside-arrival' | 'lantern-recall' | 'outside-sensation'
  | 'outside-response' | 'transition';

export type FirstContactChoice = 'gentle' | 'cautious' | 'clinical';
export type DoctorResponse = 'comfort' | 'distance' | 'anger';
export type CommunicationResponse = 'reassure' | 'honest' | 'withdraw';
export type FireResponse = 'protect' | 'observe' | 'push';
export type OutsideResponse = 'stay-close' | 'explain' | 'retreat';
export interface OpeningPosition { x: number; y: number }

export interface OpeningState {
  version: typeof OPENING_VERSION;
  stage: OpeningStage;
  stepIndex: number;
  player: OpeningPosition;
  facing: 'left' | 'right';
  traits: Traits;
  memories: Memory[];
  learning: CreatureLearningState;
  choiceHistory: string[];
  firstContactChoice: FirstContactChoice | null;
  doctorResponse: DoctorResponse | null;
  communicationResponse: CommunicationResponse | null;
  fireResponse: FireResponse | null;
  followOutcome: CreatureBehaviorOutcome | null;
  doorOutcome: CreatureBehaviorOutcome | null;
  fireRecall: RecallResponse | null;
  outsideResponse: OutsideResponse | null;
  flags: {
    accidentTriggered: boolean;
    creatureSpoke: boolean;
    fireLessonObserved: boolean;
    firePainLearned: boolean;
    doorResolved: boolean;
    fireRecalled: boolean;
    outsideVisited: boolean;
    openingComplete: boolean;
  };
  creatureLine: string;
}

export type OpeningAction =
  | { type: 'witness-creation' } | { type: 'introduce-doctor' } | { type: 'begin-first-contact' }
  | { type: 'choose-first-contact'; choice: FirstContactChoice } | { type: 'trigger-accident' }
  | { type: 'register-fear' } | { type: 'face-creature-fear' }
  | { type: 'choose-doctor-response'; choice: DoctorResponse } | { type: 'hear-first-feeling' }
  | { type: 'invite-communication' } | { type: 'choose-communication-response'; choice: CommunicationResponse }
  | { type: 'recognize-relationship' } | { type: 'demonstrate-fire' }
  | { type: 'acknowledge-fire-pain' } | { type: 'choose-fire-response'; choice: FireResponse }
  | { type: 'open-exterior' } | { type: 'resolve-door' } | { type: 'witness-outside' }
  | { type: 'acknowledge-lantern-recall' } | { type: 'process-outside' }
  | { type: 'choose-outside-response'; choice: OutsideResponse };

const BASE_TRAITS: Traits = { trust: 30, empathy: 50, fear: 58, anger: 12, selfWorth: 24 };

export const OPENING_STAGES: OpeningStage[] = [
  'creation', 'doctor-introduction', 'first-contact', 'first-contact-choice', 'accident-setup',
  'glass-impact', 'fear', 'doctor-response', 'first-feeling', 'first-communication',
  'communication-response', 'relationship', 'fire-lesson', 'fire-pain', 'fire-response',
  'exterior-threshold', 'door-cooperation', 'outside-arrival', 'lantern-recall',
  'outside-sensation', 'outside-response', 'transition',
];

export const initialOpeningState = (): OpeningState => ({
  version: OPENING_VERSION,
  stage: 'creation', stepIndex: 0, player: { x: 73, y: 86 }, facing: 'left',
  traits: { ...BASE_TRAITS }, memories: [], learning: initialCreatureLearning(), choiceHistory: [],
  firstContactChoice: null, doctorResponse: null, communicationResponse: null, fireResponse: null,
  followOutcome: null, doorOutcome: null, fireRecall: null, outsideResponse: null,
  flags: {
    accidentTriggered: false, creatureSpoke: false, fireLessonObserved: false,
    firePainLearned: false, doorResolved: false, fireRecalled: false,
    outsideVisited: false, openingComplete: false,
  },
  creatureLine: '',
});

const firstContactEffects: Record<FirstContactChoice, { changes: Partial<Traits>; memory: string }> = {
  gentle: { changes: { trust: 12, fear: -8, selfWorth: 8 }, memory: 'When the Creature first reached for him, Victor met its hand without recoiling.' },
  cautious: { changes: { trust: 3, fear: -2, selfWorth: 2 }, memory: 'Victor approached the Creature carefully, neither welcoming nor rejecting its touch.' },
  clinical: { changes: { trust: -8, fear: 8, anger: 3, selfWorth: -6 }, memory: 'At their first contact, Victor examined the Creature as a specimen rather than greeting a living being.' },
};

const doctorResponseEffects: Record<DoctorResponse, { changes: Partial<Traits>; memory: string; line: string }> = {
  comfort: { changes: { trust: 14, fear: -14, empathy: 5, selfWorth: 5 }, memory: 'When glass shattered, Victor approached slowly and placed himself between the Creature and the danger.', line: 'Noise... hurt. You came near. Not hurt.' },
  distance: { changes: { trust: -8, fear: 6, selfWorth: -8 }, memory: 'When glass shattered, Victor kept his distance while the Creature steadied itself alone.', line: 'Noise... fear. You stayed far.' },
  anger: { changes: { trust: -10, fear: 12, anger: 12, selfWorth: -8 }, memory: 'When glass shattered, Victor answered the Creature’s fear with anger.', line: 'Noise... then your voice. Both sharp.' },
};

const communicationEffects: Record<CommunicationResponse, { changes: Partial<Traits>; memory: string }> = {
  reassure: { changes: { trust: 10, empathy: 8, fear: -8, selfWorth: 8 }, memory: 'When the Creature tried to name fear, Victor told it that feeling did not make it monstrous.' },
  honest: { changes: { trust: 5, empathy: 3, selfWorth: 4 }, memory: 'Victor admitted that maker and creation were both afraid, and offered truth instead of certainty.' },
  withdraw: { changes: { trust: -10, fear: 8, anger: 5, selfWorth: -8 }, memory: 'When the Creature reached for understanding, Victor closed the conversation with silence.' },
};

const fireEffects: Record<FireResponse, { changes: Partial<Traits>; memory: string }> = {
  protect: { changes: { trust: 10, empathy: 4, fear: -10, selfWorth: 5 }, memory: 'After fire burned the Creature, Victor pulled it back and treated the pain as real.' },
  observe: { changes: { trust: -1, fear: 2, empathy: -1 }, memory: 'After fire burned the Creature, Victor watched the response before offering help.' },
  push: { changes: { trust: -10, fear: 10, anger: 12, selfWorth: -8 }, memory: 'After fire burned the Creature, Victor pushed it toward the flame again and dismissed the pain.' },
};

const outsideEffects: Record<OutsideResponse, { changes: Partial<Traits>; memory: string }> = {
  'stay-close': { changes: { trust: 8, empathy: 5, fear: -6, selfWorth: 5 }, memory: 'In the Creature’s first rain, Victor remained close while it learned that the sky could touch without harm.' },
  explain: { changes: { trust: 4, empathy: 2, fear: -2, selfWorth: 3 }, memory: 'Victor gave names to rain, wind, and thunder while the Creature listened to the unfamiliar world.' },
  retreat: { changes: { trust: -6, fear: 5, anger: 3, selfWorth: -4 }, memory: 'At the first sign of the Creature’s fear outdoors, Victor pulled it back toward the laboratory door.' },
};

function memory(state: OpeningState, eventId: string, summary: string, tags: string[], facts?: MemoryFact[]): Memory[] {
  return addCanonicalMemoryOnce(state.memories, { eventId, summary, tags, timestamp: state.stepIndex + 1, facts });
}

function advance(state: OpeningState, stage: OpeningStage, patch: Partial<OpeningState> = {}): OpeningState {
  return { ...state, ...patch, stage, stepIndex: state.stepIndex + 1 };
}

function behaviorContext(state: OpeningState, traits = state.traits, learning = state.learning, fireResponse = state.fireResponse) {
  return { traits, learning, fireResponse, memories: state.memories };
}

export function reduceOpening(state: OpeningState, action: OpeningAction): OpeningState {
  if (action.type === 'witness-creation' && state.stage === 'creation') return advance(state, 'doctor-introduction');
  if (action.type === 'introduce-doctor' && state.stage === 'doctor-introduction') return advance(state, 'first-contact', { player: { x: 76, y: 86 }, facing: 'left' });
  if (action.type === 'begin-first-contact' && state.stage === 'first-contact') return advance(state, 'first-contact-choice');
  if (action.type === 'choose-first-contact' && state.stage === 'first-contact-choice') {
    const effect = firstContactEffects[action.choice];
    return advance(state, 'accident-setup', {
      firstContactChoice: action.choice, player: { x: 64, y: 86 }, facing: 'left',
      traits: applyTraitChanges(state.traits, effect.changes),
      memories: memory(state, `opening-first-contact-${action.choice}`, effect.memory, ['first-contact', action.choice]),
      choiceHistory: [...state.choiceHistory, `first-contact:${action.choice}`], creatureLine: '',
    });
  }
  if (action.type === 'trigger-accident' && state.stage === 'accident-setup') {
    return advance(state, 'glass-impact', {
      traits: applyTraitChanges(state.traits, { fear: 8 }),
      memories: memory(state, 'opening-laboratory-accident', 'A glass retort shattered in the storm, and the Creature discovered sudden fear.', ['accident', 'fear', 'broken-glass'], [{ kind: 'stimulus', subject: 'broken-glass', relation: 'caused', object: 'fear' }]),
      learning: recordAssociationOnce(state.learning, { stimulus: 'broken-glass', consequence: 'fear', sourceMemoryId: 'opening-laboratory-accident' }),
      flags: { ...state.flags, accidentTriggered: true }, creatureLine: 'Ah—! Sharp... there!',
    });
  }
  if (action.type === 'register-fear' && state.stage === 'glass-impact') return advance(state, 'fear');
  if (action.type === 'face-creature-fear' && state.stage === 'fear') return advance(state, 'doctor-response');
  if (action.type === 'choose-doctor-response' && state.stage === 'doctor-response') {
    const effect = doctorResponseEffects[action.choice];
    return advance(state, 'first-feeling', {
      doctorResponse: action.choice, traits: applyTraitChanges(state.traits, effect.changes),
      memories: memory(state, `opening-doctor-response-${action.choice}`, effect.memory, ['doctor-response', action.choice]),
      choiceHistory: [...state.choiceHistory, `doctor-response:${action.choice}`],
      flags: { ...state.flags, creatureSpoke: true }, creatureLine: effect.line,
    });
  }
  if (action.type === 'hear-first-feeling' && state.stage === 'first-feeling') {
    const line = state.doctorResponse === 'comfort' ? 'You... hear me? Fear is here.' : state.doctorResponse === 'anger' ? 'Your voice cuts. Why make me... then fear me?' : 'When sound comes... you go far. Why?';
    return advance(state, 'first-communication', { creatureLine: line });
  }
  if (action.type === 'invite-communication' && state.stage === 'first-communication') return advance(state, 'communication-response');
  if (action.type === 'choose-communication-response' && state.stage === 'communication-response') {
    const effect = communicationEffects[action.choice];
    return advance(state, 'relationship', {
      communicationResponse: action.choice, traits: applyTraitChanges(state.traits, effect.changes),
      memories: memory(state, `opening-communication-${action.choice}`, effect.memory, ['first-communication', action.choice]),
      choiceHistory: [...state.choiceHistory, `communication:${action.choice}`], creatureLine: '',
    });
  }
  if (action.type === 'recognize-relationship' && state.stage === 'relationship') {
    return advance(state, 'fire-lesson', { player: { x: 67, y: 86 }, facing: 'left' });
  }
  if (action.type === 'demonstrate-fire' && state.stage === 'fire-lesson') {
    const lessonId = 'opening-fire-lesson';
    const painId = 'opening-fire-pain';
    let memories = memory(state, lessonId, 'Victor lit the laboratory burner while the Creature watched his hands.', ['fire', 'observation', 'victor-action'], [{ kind: 'observation', subject: 'victor', relation: 'lit', object: 'fire' }]);
    memories = addCanonicalMemoryOnce(memories, {
      eventId: painId, summary: 'The Creature touched flame and learned that fire caused pain.', tags: ['fire', 'pain', 'firsthand'], timestamp: state.stepIndex + 1,
      facts: [{ kind: 'stimulus', subject: 'fire', relation: 'caused', object: 'pain' }],
    });
    let learning = recordObservationOnce(state.learning, { observation: 'victor-lit-burner', sourceMemoryId: lessonId });
    learning = recordAssociationOnce(learning, { stimulus: 'fire', consequence: 'pain', sourceMemoryId: painId });
    learning = unlockBehaviorOnce(learning, { behavior: 'avoid-fire', sourceMemoryId: painId });
    return advance(state, 'fire-pain', {
      memories, learning, traits: applyTraitChanges(state.traits, { fear: 6 }),
      flags: { ...state.flags, fireLessonObserved: true, firePainLearned: true },
      creatureLine: 'Hot—! Hand... hurts.',
    });
  }
  if (action.type === 'acknowledge-fire-pain' && state.stage === 'fire-pain') return advance(state, 'fire-response');
  if (action.type === 'choose-fire-response' && state.stage === 'fire-response') {
    const effect = fireEffects[action.choice];
    const traits = applyTraitChanges(state.traits, effect.changes);
    const memoryId = `opening-fire-response-${action.choice}`;
    const observation = action.choice === 'protect' ? 'victor-protected-after-pain' : action.choice === 'observe' ? 'victor-watched-pain' : 'victor-pushed-after-pain';
    let learning = recordObservationOnce(state.learning, { observation, sourceMemoryId: memoryId });
    if (action.choice === 'protect') learning = unlockBehaviorOnce(learning, { behavior: 'follow-victor', sourceMemoryId: memoryId });
    if (action.choice === 'push') learning = unlockBehaviorOnce(learning, { behavior: 'retreat', sourceMemoryId: memoryId });
    const follow = deriveCreatureBehavior('follow', behaviorContext(state, traits, learning, action.choice));
    return advance(state, 'exterior-threshold', {
      fireResponse: action.choice, followOutcome: follow.outcome, traits, learning,
      memories: memory(state, memoryId, effect.memory, ['fire-response', action.choice, 'treatment'], [{ kind: 'treatment', subject: 'victor', relation: action.choice, object: 'creature-after-pain' }]),
      choiceHistory: [...state.choiceHistory, `fire-response:${action.choice}`],
      player: { x: 64, y: 86 }, facing: 'right', creatureLine: '',
    });
  }
  if (action.type === 'open-exterior' && state.stage === 'exterior-threshold') {
    const decision = deriveCreatureBehavior('help-open-door', behaviorContext(state));
    const line = decision.outcome === 'cooperate'
      ? 'You pull. I... pull.'
      : decision.outcome === 'hesitate'
        ? 'Door fights. Show... then I try.'
        : 'No. Hand remembers. You do.';
    return advance(state, 'door-cooperation', { doorOutcome: decision.outcome, creatureLine: line });
  }
  if (action.type === 'resolve-door' && state.stage === 'door-cooperation' && state.doorOutcome) {
    const outcome = state.doorOutcome;
    const memoryId = `opening-door-${outcome}`;
    const summary = outcome === 'cooperate'
      ? 'At the storm-jammed door, the Creature trusted Victor enough to lift the mechanism beside him.'
      : outcome === 'hesitate'
        ? 'At the storm-jammed door, the Creature hesitated, watched Victor use the crank, and then allowed the way to open.'
        : 'At the storm-jammed door, the Creature refused Victor’s request, so Victor opened the mechanism alone.';
    let learning = state.learning;
    if (outcome === 'cooperate') {
      learning = unlockBehaviorOnce(learning, { behavior: 'help', sourceMemoryId: memoryId });
      learning = recordAssociationOnce(learning, { stimulus: 'jammed-door', consequence: 'helped', sourceMemoryId: memoryId });
    } else {
      learning = recordObservationOnce(learning, { observation: 'victor-used-crank', sourceMemoryId: memoryId });
      if (outcome === 'hesitate') learning = unlockBehaviorOnce(learning, { behavior: 'use-mechanism', sourceMemoryId: memoryId });
      if (outcome === 'refuse') learning = unlockBehaviorOnce(learning, { behavior: 'retreat', sourceMemoryId: memoryId });
    }
    return advance(state, 'outside-arrival', {
      learning,
      memories: memory(state, memoryId, summary, ['door', 'autonomy', outcome], [{ kind: 'behavior', subject: 'creature', relation: outcome, object: 'help-open-door' }]),
      flags: { ...state.flags, doorResolved: true, outsideVisited: true },
      player: { x: 67, y: 88 }, facing: 'left', creatureLine: '',
    });
  }
  if (action.type === 'witness-outside' && state.stage === 'outside-arrival') {
    const recall = recallStimulus(state.learning, state.memories, 'exterior-lantern');
    const memoryId = 'opening-lantern-recall';
    const summary = recall === 'avoid'
      ? 'At the exterior lantern, the Creature remembered that fire caused pain and stepped around the flame.'
      : 'At the exterior lantern, the Creature investigated the light without a prior memory of fire pain.';
    return advance(state, 'lantern-recall', {
      fireRecall: recall,
      memories: memory(state, memoryId, summary, ['outside', 'lantern', 'recall', recall], [{ kind: 'behavior', subject: 'creature', relation: recall, object: 'exterior-lantern' }]),
      flags: { ...state.flags, fireRecalled: recall === 'avoid' },
      creatureLine: recall === 'avoid' ? 'Fire... pain. Not touch.' : 'Light... warm? Near?',
    });
  }
  if (action.type === 'acknowledge-lantern-recall' && state.stage === 'lantern-recall') return advance(state, 'outside-sensation');
  if (action.type === 'process-outside' && state.stage === 'outside-sensation') return advance(state, 'outside-response');
  if (action.type === 'choose-outside-response' && state.stage === 'outside-response') {
    const committedChoice = state.outsideResponse;
    if (committedChoice && state.choiceHistory.includes(`outside:${committedChoice}`)) {
      return advance(state, 'transition', {
        flags: { ...state.flags, openingComplete: true }, creatureLine: '',
      });
    }
    const effect = outsideEffects[action.choice];
    return advance(state, 'transition', {
      outsideResponse: action.choice, traits: applyTraitChanges(state.traits, effect.changes),
      memories: memory(state, `opening-outside-${action.choice}`, effect.memory, ['outside', 'first-world', action.choice]),
      choiceHistory: [...state.choiceHistory, `outside:${action.choice}`],
      flags: { ...state.flags, openingComplete: true }, creatureLine: '',
    });
  }
  return state;
}

export function moveOpeningPlayer(state: OpeningState, x: number, y: number): OpeningState {
  const nextX = Math.max(7, Math.min(93, x));
  const nextY = Math.max(72, Math.min(88, y));
  return { ...state, player: { x: nextX, y: nextY }, facing: nextX < state.player.x ? 'left' : nextX > state.player.x ? 'right' : state.facing };
}

const firstChoices: FirstContactChoice[] = ['gentle', 'cautious', 'clinical'];
const doctorChoices: DoctorResponse[] = ['comfort', 'distance', 'anger'];
const communicationChoices: CommunicationResponse[] = ['reassure', 'honest', 'withdraw'];
const fireChoices: FireResponse[] = ['protect', 'observe', 'push'];
const behaviorOutcomes: CreatureBehaviorOutcome[] = ['cooperate', 'hesitate', 'refuse'];
const recallResponses: RecallResponse[] = ['avoid', 'investigate'];
const outsideChoices: OutsideResponse[] = ['stay-close', 'explain', 'retreat'];

function isTraits(value: unknown): value is Traits {
  if (!value || typeof value !== 'object') return false;
  return ['trust', 'empathy', 'fear', 'anger', 'selfWorth'].every(key => {
    const trait = (value as Record<string, unknown>)[key];
    return typeof trait === 'number' && Number.isFinite(trait) && trait >= 0 && trait <= 100;
  });
}

function isMemoryArray(value: unknown): value is Memory[] {
  const factKinds = ['stimulus', 'observation', 'treatment', 'behavior', 'location'];
  return Array.isArray(value) && value.every(memoryValue => {
    if (!memoryValue || typeof memoryValue !== 'object') return false;
    const memoryItem = memoryValue as Partial<Memory>;
    return typeof memoryItem.eventId === 'string' && typeof memoryItem.summary === 'string'
      && Array.isArray(memoryItem.tags) && memoryItem.tags.every(tag => typeof tag === 'string') && Number.isFinite(memoryItem.timestamp)
      && (memoryItem.facts === undefined || (Array.isArray(memoryItem.facts) && memoryItem.facts.every(fact =>
        fact && factKinds.includes(fact.kind) && typeof fact.subject === 'string' && typeof fact.relation === 'string' && typeof fact.object === 'string')));
  });
}

function isOpeningFlags(value: unknown): value is OpeningState['flags'] {
  if (!value || typeof value !== 'object') return false;
  const flags = value as Partial<OpeningState['flags']>;
  return ['accidentTriggered', 'creatureSpoke', 'fireLessonObserved', 'firePainLearned', 'doorResolved', 'fireRecalled', 'outsideVisited', 'openingComplete']
    .every(key => typeof flags[key as keyof OpeningState['flags']] === 'boolean');
}

export function isOpeningState(value: unknown): value is OpeningState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<OpeningState>;
  const stageIndex = OPENING_STAGES.indexOf(candidate.stage as OpeningStage);
  const progressed = (index: number) => stageIndex >= index;
  const memories = isMemoryArray(candidate.memories) ? candidate.memories : [];
  const learning = isCreatureLearningState(candidate.learning) ? candidate.learning : initialCreatureLearning();
  const uniqueMemoryIds = new Set(memories.map(item => item.eventId)).size === memories.length;
  const fireLessonMemories = memories.filter(item => item.eventId === 'opening-fire-lesson');
  const firePainMemories = memories.filter(item => item.eventId === 'opening-fire-pain');
  const firePainFacts = memories.flatMap(item => item.facts ?? []).filter(fact =>
    fact.kind === 'stimulus' && fact.subject === 'fire' && fact.relation === 'caused' && fact.object === 'pain');
  const fireAssociations = learning.associations.filter(item => item.stimulus === 'fire' && item.consequence === 'pain');
  const fireBehaviors = learning.behaviors.filter(item => item.behavior === 'avoid-fire');
  const fireObservations = learning.observations.filter(item => item.observation === 'victor-lit-burner');
  const committedHistoricalOutside = candidate.outsideResponse !== null && outsideChoices.includes(candidate.outsideResponse as OutsideResponse)
    && Array.isArray(candidate.choiceHistory) && candidate.choiceHistory.includes(`outside:${candidate.outsideResponse}`);
  const hasLearningSources = isMemoryArray(candidate.memories) && isCreatureLearningState(candidate.learning)
    && [...candidate.learning.associations, ...candidate.learning.behaviors, ...candidate.learning.observations]
      .every(record => candidate.memories!.some(item => item.eventId === record.sourceMemoryId));
  const phaseOneRecordsAreConsistent = progressed(13)
    ? fireLessonMemories.length === 1 && firePainMemories.length === 1 && firePainFacts.length === 1
      && fireAssociations.length === 1 && fireBehaviors.length === 1 && fireObservations.length === 1
    : fireLessonMemories.length === 0 && firePainMemories.length === 0 && firePainFacts.length === 0
      && fireAssociations.length === 0 && fireBehaviors.length === 0 && fireObservations.length === 0;
  return candidate.version === OPENING_VERSION && stageIndex >= 0
    && candidate.stepIndex === stageIndex && !!candidate.player && Number.isFinite(candidate.player.x) && Number.isFinite(candidate.player.y)
    && candidate.player.x >= 7 && candidate.player.x <= 93 && candidate.player.y >= 72 && candidate.player.y <= 88
    && (candidate.facing === 'left' || candidate.facing === 'right') && isTraits(candidate.traits) && isMemoryArray(candidate.memories)
    && isCreatureLearningState(candidate.learning) && Array.isArray(candidate.choiceHistory) && candidate.choiceHistory.every(entry => typeof entry === 'string')
    && (candidate.firstContactChoice === null || firstChoices.includes(candidate.firstContactChoice as FirstContactChoice))
    && (candidate.doctorResponse === null || doctorChoices.includes(candidate.doctorResponse as DoctorResponse))
    && (candidate.communicationResponse === null || communicationChoices.includes(candidate.communicationResponse as CommunicationResponse))
    && (candidate.fireResponse === null || fireChoices.includes(candidate.fireResponse as FireResponse))
    && (candidate.followOutcome === null || behaviorOutcomes.includes(candidate.followOutcome as CreatureBehaviorOutcome))
    && (candidate.doorOutcome === null || behaviorOutcomes.includes(candidate.doorOutcome as CreatureBehaviorOutcome))
    && (candidate.fireRecall === null || recallResponses.includes(candidate.fireRecall as RecallResponse))
    && (candidate.outsideResponse === null || outsideChoices.includes(candidate.outsideResponse as OutsideResponse))
    && isOpeningFlags(candidate.flags) && typeof candidate.creatureLine === 'string'
    && (progressed(4) ? candidate.firstContactChoice !== null : candidate.firstContactChoice === null)
    && (progressed(8) ? candidate.doctorResponse !== null : candidate.doctorResponse === null)
    && (progressed(11) ? candidate.communicationResponse !== null : candidate.communicationResponse === null)
    && (progressed(15) ? candidate.fireResponse !== null && candidate.followOutcome !== null : candidate.fireResponse === null && candidate.followOutcome === null)
    && (progressed(16) ? candidate.doorOutcome !== null : candidate.doorOutcome === null)
    && (progressed(18) ? candidate.fireRecall === 'avoid' : candidate.fireRecall === null)
    && (progressed(21) ? candidate.outsideResponse !== null : candidate.outsideResponse === null || committedHistoricalOutside)
    && candidate.flags.accidentTriggered === progressed(5)
    && candidate.flags.creatureSpoke === progressed(8)
    && candidate.flags.fireLessonObserved === progressed(13)
    && candidate.flags.firePainLearned === progressed(13)
    && candidate.flags.fireRecalled === (progressed(18) && candidate.fireRecall === 'avoid')
    && candidate.flags.doorResolved === progressed(17)
    && candidate.flags.outsideVisited === (progressed(17) || committedHistoricalOutside)
    && candidate.flags.openingComplete === progressed(21)
    && hasLearningSources && uniqueMemoryIds && phaseOneRecordsAreConsistent;
}

interface LegacyV3State {
  version: 3; stage: string; stepIndex: number; player: OpeningPosition; facing: 'left' | 'right'; traits: Traits; memories: Memory[]; choiceHistory: string[];
  firstContactChoice: FirstContactChoice | null; doctorResponse: DoctorResponse | null; communicationResponse: CommunicationResponse | null; outsideResponse: OutsideResponse | null;
  flags: { accidentTriggered: boolean; creatureSpoke: boolean; outsideVisited: boolean; openingComplete: boolean }; creatureLine: string;
}

interface LegacyV2State {
  version: 2; stage: string; stepIndex: number; player: OpeningPosition; facing: 'left' | 'right'; traits: Traits; memories: Memory[]; choiceHistory: string[];
  firstContactChoice: FirstContactChoice | null; accidentResponse: 'comfort' | 'control' | 'distance' | null; feelingResponse: CommunicationResponse | null;
  flags: { accidentTriggered: boolean; creatureSpoke: boolean; openingComplete: boolean }; creatureLine: string;
}

const v3EarlyStages = new Set<OpeningStage>([
  'creation', 'doctor-introduction', 'first-contact', 'first-contact-choice', 'accident-setup',
  'glass-impact', 'fear', 'doctor-response', 'first-feeling', 'first-communication',
  'communication-response', 'relationship',
]);

const v3StageOrder = [
  'creation', 'doctor-introduction', 'first-contact', 'first-contact-choice', 'accident-setup',
  'glass-impact', 'fear', 'doctor-response', 'first-feeling', 'first-communication',
  'communication-response', 'relationship', 'exterior-threshold', 'outside-arrival',
  'outside-sensation', 'outside-response', 'transition',
] as const;
const v3Stages = new Set<string>(v3StageOrder);

function hasLegacyV3Chronology(legacy: Partial<LegacyV3State>): boolean {
  const index = v3StageOrder.indexOf(legacy.stage as typeof v3StageOrder[number]);
  if (index < 0 || legacy.stepIndex !== index || !legacy.flags) return false;
  if (legacy.flags.accidentTriggered !== (index >= 5) || legacy.flags.creatureSpoke !== (index >= 8)
    || legacy.flags.outsideVisited !== (index >= 13) || legacy.flags.openingComplete !== (index >= 16)) return false;
  if ((index >= 4) !== (legacy.firstContactChoice !== null)) return false;
  if ((index >= 8) !== (legacy.doctorResponse !== null)) return false;
  if ((index >= 11) !== (legacy.communicationResponse !== null)) return false;
  if ((index >= 16) !== (legacy.outsideResponse !== null)) return false;
  if (index >= 16 && !legacy.choiceHistory?.includes(`outside:${legacy.outsideResponse}`)) return false;
  return true;
}

function migrateV3(legacy: Partial<LegacyV3State>): OpeningState | null {
  if (legacy.version !== 3 || !legacy.stage || !v3Stages.has(legacy.stage) || !isTraits(legacy.traits) || !isMemoryArray(legacy.memories)
    || !legacy.player || !Array.isArray(legacy.choiceHistory) || !legacy.choiceHistory.every(entry => typeof entry === 'string')
    || !hasLegacyV3Chronology(legacy)) return null;
  const mappedStage = v3EarlyStages.has(legacy.stage as OpeningStage) ? legacy.stage as OpeningStage : 'fire-lesson';
  const fresh = initialOpeningState();
  const migrated: OpeningState = {
    ...fresh, stage: mappedStage, stepIndex: OPENING_STAGES.indexOf(mappedStage),
    player: { x: Number(legacy.player.x) || 73, y: Number(legacy.player.y) || 86 }, facing: legacy.facing === 'right' ? 'right' : 'left',
    traits: { ...legacy.traits }, memories: legacy.memories.map(item => ({ ...item, tags: [...item.tags], facts: item.facts?.map(fact => ({ ...fact })) })),
    choiceHistory: [...legacy.choiceHistory], firstContactChoice: legacy.firstContactChoice ?? null,
    doctorResponse: legacy.doctorResponse ?? null, communicationResponse: legacy.communicationResponse ?? null,
    outsideResponse: legacy.stage === 'transition' ? legacy.outsideResponse ?? null : null,
    flags: {
      ...fresh.flags,
      accidentTriggered: Boolean(legacy.flags!.accidentTriggered), creatureSpoke: Boolean(legacy.flags!.creatureSpoke),
      outsideVisited: legacy.stage === 'transition',
    },
    creatureLine: typeof legacy.creatureLine === 'string' ? legacy.creatureLine : '',
  };
  return isOpeningState(migrated) ? migrated : null;
}

const v2StageMap: Record<string, OpeningStage> = {
  creation: 'creation', 'doctor-introduction': 'doctor-introduction', 'first-contact': 'first-contact',
  'first-contact-choice': 'first-contact-choice', 'accident-setup': 'accident-setup', accident: 'glass-impact',
  'accident-response': 'doctor-response', 'first-feeling': 'first-feeling', 'feeling-response': 'communication-response',
  relationship: 'relationship', transition: 'fire-lesson',
};

const v2StageOrder = [
  'creation', 'doctor-introduction', 'first-contact', 'first-contact-choice', 'accident-setup',
  'accident', 'accident-response', 'first-feeling', 'feeling-response', 'relationship', 'transition',
] as const;

function hasLegacyV2Chronology(legacy: Partial<LegacyV2State>): boolean {
  const index = v2StageOrder.indexOf(legacy.stage as typeof v2StageOrder[number]);
  if (index < 0 || legacy.stepIndex !== index || !legacy.flags) return false;
  if (legacy.flags.accidentTriggered !== (index >= 5) || legacy.flags.creatureSpoke !== (index >= 7)
    || legacy.flags.openingComplete !== (index >= 10)) return false;
  if ((index >= 4) !== (legacy.firstContactChoice !== null)) return false;
  if ((index >= 7) !== (legacy.accidentResponse !== null)) return false;
  if ((index >= 9) !== (legacy.feelingResponse !== null)) return false;
  return true;
}

function migrateV2(legacy: Partial<LegacyV2State>): OpeningState | null {
  if (legacy.version !== 2 || !legacy.stage || !v2StageMap[legacy.stage] || !isTraits(legacy.traits)
    || !isMemoryArray(legacy.memories) || !legacy.player || !Array.isArray(legacy.choiceHistory)
    || !legacy.choiceHistory.every(entry => typeof entry === 'string') || !hasLegacyV2Chronology(legacy)) return null;
  const fresh = initialOpeningState();
  const doctorResponse: DoctorResponse | null = legacy.accidentResponse === 'control' ? 'anger' : legacy.accidentResponse ?? null;
  const mappedStage = v2StageMap[legacy.stage];
  const migrated: OpeningState = {
    ...fresh, stage: mappedStage, stepIndex: OPENING_STAGES.indexOf(mappedStage),
    player: { x: Number(legacy.player.x) || 73, y: Number(legacy.player.y) || 86 }, facing: legacy.facing === 'right' ? 'right' : 'left',
    traits: { ...legacy.traits }, memories: legacy.memories.map(item => ({ ...item, tags: [...item.tags], facts: item.facts?.map(fact => ({ ...fact })) })),
    choiceHistory: legacy.choiceHistory.map(entry => entry.replace('accident-response:control', 'doctor-response:anger').replace('accident-response:', 'doctor-response:').replace('feeling-response:', 'communication:')),
    firstContactChoice: legacy.firstContactChoice ?? null, doctorResponse, communicationResponse: legacy.feelingResponse ?? null,
    flags: { ...fresh.flags, accidentTriggered: Boolean(legacy.flags!.accidentTriggered), creatureSpoke: Boolean(legacy.flags!.creatureSpoke) },
    creatureLine: typeof legacy.creatureLine === 'string' ? legacy.creatureLine : '',
  };
  return isOpeningState(migrated) ? migrated : null;
}

export function migrateOpeningSave(value: unknown): OpeningState | null {
  if (isOpeningState(value)) return value;
  if (!value || typeof value !== 'object') return null;
  const version = (value as { version?: unknown }).version;
  if (version === 3) return migrateV3(value as Partial<LegacyV3State>);
  if (version === 2) return migrateV2(value as Partial<LegacyV2State>);
  return null;
}

export function parseOpeningSave(raw: string | null): OpeningState | null {
  if (!raw) return null;
  try { return migrateOpeningSave(JSON.parse(raw) as unknown); } catch { return null; }
}

export function relationshipSummary(state: OpeningState): string {
  if (state.traits.trust >= 58 && state.traits.fear <= 55) return 'A fragile trust has taken its first breath beneath the open sky.';
  if (state.traits.anger >= 30 || state.traits.fear >= 75) return 'The Creature has learned that both maker and world must be watched carefully.';
  return 'Neither trust nor terror has won. The Creature is still listening to Victor—and to the world.';
}
