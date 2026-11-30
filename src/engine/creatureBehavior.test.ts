import { describe, expect, it } from 'vitest';
import { deriveCreatureBehavior, type CreatureBehaviorContext } from './creatureBehavior';
import { initialCreatureLearning, unlockBehaviorOnce } from './creatureLearning';

function context(overrides: Partial<CreatureBehaviorContext> = {}): CreatureBehaviorContext {
  return {
    traits: { trust: 50, empathy: 50, fear: 55, anger: 15, selfWorth: 35 },
    memories: [],
    learning: initialCreatureLearning(),
    fireResponse: 'observe',
    ...overrides,
  };
}

describe('deterministic Creature behavior policy', () => {
  it.each([
    ['cooperate', context({ traits: { trust: 70, empathy: 70, fear: 40, anger: 8, selfWorth: 55 }, fireResponse: 'protect' })],
    ['hesitate', context()],
    ['refuse', context({ traits: { trust: 12, empathy: 35, fear: 86, anger: 48, selfWorth: 12 }, fireResponse: 'push' })],
  ] as const)('produces %s for contrasting help histories', (outcome, input) => {
    expect(deriveCreatureBehavior('help-open-door', input).outcome).toBe(outcome);
  });

  it('uses remembered fire pain to refuse investigation', () => {
    const learning = unlockBehaviorOnce(initialCreatureLearning(), { behavior: 'avoid-fire', sourceMemoryId: 'fire-contact' });
    expect(deriveCreatureBehavior('investigate-fire', context({ learning })).reason).toBe('remembers-pain');
    expect(deriveCreatureBehavior('investigate-fire', context()).outcome).toBe('hesitate');
  });

  it('can derive treatment from canonical memory rather than prose or polarity', () => {
    const pushed = context({
      fireResponse: null,
      traits: { trust: 60, empathy: 50, fear: 50, anger: 15, selfWorth: 35 },
      memories: [{
        eventId: 'pushed', summary: 'Victor pushed after pain.', tags: ['treatment'], timestamp: 1,
        facts: [{ kind: 'treatment', subject: 'victor', relation: 'push', object: 'creature-after-pain' }],
      }],
    });
    expect(deriveCreatureBehavior('help-open-door', pushed)).toEqual({ request: 'help-open-door', outcome: 'refuse', reason: 'expects-harm' });
  });

  it('is pure, repeatable, and does not mutate inputs', () => {
    const input = context({ traits: { trust: 68, empathy: 64, fear: 42, anger: 10, selfWorth: 52 }, fireResponse: 'protect' });
    const before = JSON.stringify(input);
    const first = deriveCreatureBehavior('follow', input);
    const second = deriveCreatureBehavior('follow', input);
    expect(first).toEqual(second);
    expect(first).toEqual({ request: 'follow', outcome: 'cooperate', reason: 'trusts-victor' });
    expect(JSON.stringify(input)).toBe(before);
  });
});
