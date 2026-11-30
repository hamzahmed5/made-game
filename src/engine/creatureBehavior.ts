import type { Memory, Traits } from './types';
import type { CreatureLearningState } from './creatureLearning';
import { hasLearnedBehavior } from './creatureLearning';

export type CreatureRequest = 'follow' | 'help-open-door' | 'investigate-fire';
export type CreatureBehaviorOutcome = 'cooperate' | 'hesitate' | 'refuse';
export type CreatureBehaviorReason = 'trusts-victor' | 'uncertain-of-victor' | 'expects-harm' | 'remembers-pain';

export interface CreatureBehaviorContext {
  traits: Traits;
  memories: Memory[];
  learning: CreatureLearningState;
  fireResponse: 'protect' | 'observe' | 'push' | null;
}

export interface CreatureBehaviorDecision {
  request: CreatureRequest;
  outcome: CreatureBehaviorOutcome;
  reason: CreatureBehaviorReason;
}

export function deriveCreatureBehavior(
  request: CreatureRequest,
  context: CreatureBehaviorContext,
): CreatureBehaviorDecision {
  const { traits, learning, fireResponse, memories } = context;
  if (request === 'investigate-fire') {
    const remembersPain = hasLearnedBehavior(learning, 'avoid-fire');
    return remembersPain
      ? { request, outcome: 'refuse', reason: 'remembers-pain' }
      : { request, outcome: 'hesitate', reason: 'uncertain-of-victor' };
  }

  const treatmentFacts = memories.flatMap(memory => memory.facts ?? []).filter(fact => fact.kind === 'treatment' && fact.subject === 'victor');
  const wasPushed = fireResponse === 'push' || treatmentFacts.some(fact => fact.relation === 'push');
  const wasProtected = fireResponse === 'protect' || treatmentFacts.some(fact => fact.relation === 'protect');
  const expectsHarm = wasPushed || traits.trust <= 25 || traits.fear >= 78 || traits.anger >= 42;
  if (expectsHarm) return { request, outcome: 'refuse', reason: 'expects-harm' };

  const trustsVictor = (wasProtected || hasLearnedBehavior(learning, 'follow-victor')) && traits.trust >= 55 && traits.fear <= 64;
  if (trustsVictor) return { request, outcome: 'cooperate', reason: 'trusts-victor' };

  return { request, outcome: 'hesitate', reason: 'uncertain-of-victor' };
}
