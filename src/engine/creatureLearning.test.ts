import { describe, expect, it } from 'vitest';
import { addCanonicalMemoryOnce, findMemoryByFact } from './memory';
import {
  findAssociation,
  hasLearnedBehavior,
  initialCreatureLearning,
  recallStimulus,
  recordAssociationOnce,
  recordObservationOnce,
  unlockBehaviorOnce,
} from './creatureLearning';
import type { Memory } from './types';

const painMemory: Memory = {
  eventId: 'fire-contact',
  summary: 'Fire caused pain.',
  tags: ['fire', 'pain'],
  timestamp: 1,
  facts: [{ kind: 'stimulus', subject: 'fire', relation: 'caused', object: 'pain' }],
};

describe('structured Creature learning', () => {
  it('records and queries a factual memory without changing legacy memory shape', () => {
    const legacy: Memory = { eventId: 'legacy', summary: 'Old memory.', tags: ['old'], timestamp: 0 };
    const memories = addCanonicalMemoryOnce([legacy], painMemory);
    expect(findMemoryByFact(memories, { subject: 'fire', relation: 'caused', object: 'pain' })).toEqual(painMemory);
    expect(findMemoryByFact(memories, { subject: 'thunder' })).toBeUndefined();
    expect(memories[0]).toEqual(legacy);
  });

  it('prevents duplicate associations, observations, behaviors, and canonical memories', () => {
    const association = { stimulus: 'fire', consequence: 'pain', sourceMemoryId: 'fire-contact' } as const;
    const observation = { observation: 'victor-lit-burner', sourceMemoryId: 'fire-contact' } as const;
    const behavior = { behavior: 'avoid-fire', sourceMemoryId: 'fire-contact' } as const;
    let learning = initialCreatureLearning();
    learning = recordAssociationOnce(learning, association);
    learning = recordAssociationOnce(learning, association);
    learning = recordObservationOnce(learning, observation);
    learning = recordObservationOnce(learning, observation);
    learning = unlockBehaviorOnce(learning, behavior);
    learning = unlockBehaviorOnce(learning, behavior);
    expect(learning.associations).toEqual([association]);
    expect(learning.observations).toEqual([observation]);
    expect(learning.behaviors).toEqual([behavior]);
    expect(addCanonicalMemoryOnce([painMemory], painMemory)).toEqual([painMemory]);
  });

  it('recalls lantern fire as avoid only when association and factual source both exist', () => {
    const learning = recordAssociationOnce(initialCreatureLearning(), { stimulus: 'fire', consequence: 'pain', sourceMemoryId: 'fire-contact' });
    expect(recallStimulus(learning, [painMemory], 'exterior-lantern')).toBe('avoid');
    expect(recallStimulus(learning, [], 'exterior-lantern')).toBe('investigate');
    expect(recallStimulus(initialCreatureLearning(), [painMemory], 'exterior-lantern')).toBe('investigate');
  });

  it('exposes pure association and behavior queries', () => {
    let learning = initialCreatureLearning();
    learning = recordAssociationOnce(learning, { stimulus: 'fire', consequence: 'pain', sourceMemoryId: 'fire-contact' });
    learning = unlockBehaviorOnce(learning, { behavior: 'avoid-fire', sourceMemoryId: 'fire-contact' });
    const before = JSON.stringify(learning);
    expect(findAssociation(learning, 'fire')?.consequence).toBe('pain');
    expect(hasLearnedBehavior(learning, 'avoid-fire')).toBe(true);
    expect(JSON.stringify(learning)).toBe(before);
  });
});
