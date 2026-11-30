import type { Memory } from './types';
import { findMemoryByFact } from './memory';

export type StimulusId = 'fire' | 'broken-glass' | 'thunder' | 'exterior-lantern' | 'jammed-door'
  | 'bell' | 'music-box' | 'galvanic-hum' | 'fallen-conduit';
export type ConsequenceId = 'pain' | 'fear' | 'safe' | 'helped' | 'distance'
  | 'alarm' | 'curiosity' | 'unease' | 'calm' | 'distress';
export type LearnedBehaviorId = 'avoid-fire' | 'follow-victor' | 'help' | 'use-mechanism' | 'retreat'
  | 'anticipate-sound' | 'brace-for-sound' | 'avoid-apparatus'
  | 'lift-with-victor' | 'wait-for-safety' | 'break-obstruction';
export type VictorObservationId =
  | 'victor-lit-burner'
  | 'victor-protected-after-pain'
  | 'victor-watched-pain'
  | 'victor-pushed-after-pain'
  | 'victor-used-crank'
  | 'victor-configured-apparatus'
  | 'victor-triggered-apparatus'
  | 'victor-stopped-apparatus'
  | 'victor-repeated-apparatus'
  | 'victor-intensified-apparatus'
  | 'victor-restored-counterweight'
  | 'victor-engaged-safety-pawl'
  | 'victor-released-counterweight';

const STIMULI: StimulusId[] = ['fire', 'broken-glass', 'thunder', 'exterior-lantern', 'jammed-door', 'bell', 'music-box', 'galvanic-hum', 'fallen-conduit'];
const CONSEQUENCES: ConsequenceId[] = ['pain', 'fear', 'safe', 'helped', 'distance', 'alarm', 'curiosity', 'unease', 'calm', 'distress'];
const BEHAVIORS: LearnedBehaviorId[] = ['avoid-fire', 'follow-victor', 'help', 'use-mechanism', 'retreat', 'anticipate-sound', 'brace-for-sound', 'avoid-apparatus', 'lift-with-victor', 'wait-for-safety', 'break-obstruction'];
const OBSERVATIONS: VictorObservationId[] = [
  'victor-lit-burner',
  'victor-protected-after-pain',
  'victor-watched-pain',
  'victor-pushed-after-pain',
  'victor-used-crank',
  'victor-configured-apparatus',
  'victor-triggered-apparatus',
  'victor-stopped-apparatus',
  'victor-repeated-apparatus',
  'victor-intensified-apparatus',
  'victor-restored-counterweight',
  'victor-engaged-safety-pawl',
  'victor-released-counterweight',
];

export interface LearnedAssociation {
  stimulus: StimulusId;
  consequence: ConsequenceId;
  sourceMemoryId: string;
}

export interface LearnedBehavior {
  behavior: LearnedBehaviorId;
  sourceMemoryId: string;
}

export interface VictorObservation {
  observation: VictorObservationId;
  sourceMemoryId: string;
}

export interface CreatureLearningState {
  associations: LearnedAssociation[];
  behaviors: LearnedBehavior[];
  observations: VictorObservation[];
}

export const initialCreatureLearning = (): CreatureLearningState => ({
  associations: [],
  behaviors: [],
  observations: [],
});

export function recordAssociationOnce(
  learning: CreatureLearningState,
  association: LearnedAssociation,
): CreatureLearningState {
  if (learning.associations.some(item => item.stimulus === association.stimulus && item.consequence === association.consequence)) return learning;
  return { ...learning, associations: [...learning.associations, association] };
}

export function recordObservationOnce(
  learning: CreatureLearningState,
  observation: VictorObservation,
): CreatureLearningState {
  if (learning.observations.some(item => item.observation === observation.observation)) return learning;
  return { ...learning, observations: [...learning.observations, observation] };
}

export function unlockBehaviorOnce(
  learning: CreatureLearningState,
  behavior: LearnedBehavior,
): CreatureLearningState {
  if (learning.behaviors.some(item => item.behavior === behavior.behavior)) return learning;
  return { ...learning, behaviors: [...learning.behaviors, behavior] };
}

export function findAssociation(
  learning: CreatureLearningState,
  stimulus: StimulusId,
): LearnedAssociation | undefined {
  return learning.associations.find(item => item.stimulus === stimulus);
}

export function hasLearnedBehavior(learning: CreatureLearningState, behavior: LearnedBehaviorId): boolean {
  return learning.behaviors.some(item => item.behavior === behavior);
}

export type RecallResponse = 'avoid' | 'investigate';

export function recallStimulus(
  learning: CreatureLearningState,
  memories: Memory[],
  stimulus: StimulusId,
): RecallResponse {
  const recalledStimulus = stimulus === 'exterior-lantern' ? 'fire' : stimulus;
  const association = findAssociation(learning, recalledStimulus);
  const factualMemory = findMemoryByFact(memories, {
    kind: 'stimulus', subject: recalledStimulus, relation: 'caused', object: association?.consequence,
  });
  return association?.consequence === 'pain' && factualMemory ? 'avoid' : 'investigate';
}

export function isCreatureLearningState(value: unknown): value is CreatureLearningState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<CreatureLearningState>;
  return Array.isArray(candidate.associations) && candidate.associations.every(item =>
    item && STIMULI.includes(item.stimulus) && CONSEQUENCES.includes(item.consequence)
      && typeof item.sourceMemoryId === 'string' && item.sourceMemoryId.length > 0)
    && new Set(candidate.associations.map(item => `${item.stimulus}:${item.consequence}`)).size === candidate.associations.length
    && Array.isArray(candidate.behaviors) && candidate.behaviors.every(item =>
      item && BEHAVIORS.includes(item.behavior) && typeof item.sourceMemoryId === 'string' && item.sourceMemoryId.length > 0)
    && new Set(candidate.behaviors.map(item => item.behavior)).size === candidate.behaviors.length
    && Array.isArray(candidate.observations) && candidate.observations.every(item =>
      item && OBSERVATIONS.includes(item.observation) && typeof item.sourceMemoryId === 'string' && item.sourceMemoryId.length > 0)
    && new Set(candidate.observations.map(item => item.observation)).size === candidate.observations.length;
}
