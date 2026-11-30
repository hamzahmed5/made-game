import { describe, expect, it } from 'vitest';
import { findMemoryByFact } from './memory';
import {
  initialOpeningState, migrateOpeningSave, OPENING_STAGES, parseOpeningSave, reduceOpening,
  type CommunicationResponse, type DoctorResponse, type FireResponse, type FirstContactChoice,
  type OpeningAction, type OpeningState, type OutsideResponse,
} from './opening';

interface Route {
  first: FirstContactChoice;
  doctor: DoctorResponse;
  communication: CommunicationResponse;
  fire: FireResponse;
}

const PROTECTIVE: Route = { first: 'gentle', doctor: 'comfort', communication: 'reassure', fire: 'protect' };
const MIXED: Route = { first: 'cautious', doctor: 'comfort', communication: 'honest', fire: 'observe' };
const WOUNDED: Route = { first: 'clinical', doctor: 'anger', communication: 'withdraw', fire: 'push' };

function advance(state: OpeningState, action: OpeningAction): OpeningState {
  const next = reduceOpening(state, action);
  expect(next).not.toBe(state);
  return next;
}

function toFirstChoice(): OpeningState {
  let state = initialOpeningState();
  state = advance(state, { type: 'witness-creation' });
  state = advance(state, { type: 'introduce-doctor' });
  return advance(state, { type: 'begin-first-contact' });
}

function toDoctorResponse(first: FirstContactChoice = 'gentle'): OpeningState {
  let state = advance(toFirstChoice(), { type: 'choose-first-contact', choice: first });
  state = advance(state, { type: 'trigger-accident' });
  state = advance(state, { type: 'register-fear' });
  return advance(state, { type: 'face-creature-fear' });
}

function toCommunicationChoice(first: FirstContactChoice = 'gentle', doctor: DoctorResponse = 'comfort'): OpeningState {
  let state = advance(toDoctorResponse(first), { type: 'choose-doctor-response', choice: doctor });
  state = advance(state, { type: 'hear-first-feeling' });
  return advance(state, { type: 'invite-communication' });
}

function toFireLesson(route: Route = PROTECTIVE): OpeningState {
  let state = advance(toCommunicationChoice(route.first, route.doctor), { type: 'choose-communication-response', choice: route.communication });
  return advance(state, { type: 'recognize-relationship' });
}

function toFireResponse(route: Route = PROTECTIVE): OpeningState {
  let state = advance(toFireLesson(route), { type: 'demonstrate-fire' });
  return advance(state, { type: 'acknowledge-fire-pain' });
}

function toThreshold(route: Route = PROTECTIVE): OpeningState {
  return advance(toFireResponse(route), { type: 'choose-fire-response', choice: route.fire });
}

function toDoor(route: Route = PROTECTIVE): OpeningState {
  return advance(toThreshold(route), { type: 'open-exterior' });
}

function toOutside(route: Route = PROTECTIVE): OpeningState {
  return advance(toDoor(route), { type: 'resolve-door' });
}

function toOutsideChoice(route: Route = PROTECTIVE): OpeningState {
  let state = advance(toOutside(route), { type: 'witness-outside' });
  state = advance(state, { type: 'acknowledge-lantern-recall' });
  return advance(state, { type: 'process-outside' });
}

describe('expanded sequential MADE opening', () => {
  it('contains all 22 authored beats and rejects stage skipping', () => {
    expect(OPENING_STAGES).toHaveLength(22);
    expect(OPENING_STAGES).toEqual([
      'creation', 'doctor-introduction', 'first-contact', 'first-contact-choice', 'accident-setup',
      'glass-impact', 'fear', 'doctor-response', 'first-feeling', 'first-communication',
      'communication-response', 'relationship', 'fire-lesson', 'fire-pain', 'fire-response',
      'exterior-threshold', 'door-cooperation', 'outside-arrival', 'lantern-recall',
      'outside-sensation', 'outside-response', 'transition',
    ]);
    const initial = initialOpeningState();
    expect(reduceOpening(initial, { type: 'trigger-accident' })).toBe(initial);
    expect(reduceOpening(initial, { type: 'demonstrate-fire' })).toBe(initial);
    expect(reduceOpening(initial, { type: 'resolve-door' })).toBe(initial);
    expect(reduceOpening(initial, { type: 'choose-outside-response', choice: 'stay-close' })).toBe(initial);
  });

  it.each([
    ['gentle', 12, -8, 8], ['cautious', 3, -2, 2], ['clinical', -8, 8, -6],
  ] as const)('applies %s first contact exactly once', (choice, trust, fear, selfWorth) => {
    const before = toFirstChoice();
    const result = reduceOpening(before, { type: 'choose-first-contact', choice });
    expect(result.traits.trust).toBe(before.traits.trust + trust);
    expect(result.traits.fear).toBe(before.traits.fear + fear);
    expect(result.traits.selfWorth).toBe(before.traits.selfWorth + selfWorth);
    expect(result.memories).toHaveLength(1);
    expect(reduceOpening(result, { type: 'choose-first-contact', choice })).toBe(result);
  });

  it('makes glass impact and fear separate deterministic one-shot beats with a factual association', () => {
    const before = reduceOpening(toFirstChoice(), { type: 'choose-first-contact', choice: 'cautious' });
    const impact = reduceOpening(before, { type: 'trigger-accident' });
    expect(impact.stage).toBe('glass-impact');
    expect(impact.flags.accidentTriggered).toBe(true);
    expect(impact.traits.fear).toBe(before.traits.fear + 8);
    expect(impact.memories.filter(memory => memory.eventId === 'opening-laboratory-accident')).toHaveLength(1);
    expect(impact.learning.associations).toContainEqual({ stimulus: 'broken-glass', consequence: 'fear', sourceMemoryId: 'opening-laboratory-accident' });
    expect(reduceOpening(impact, { type: 'trigger-accident' })).toBe(impact);
  });

  it.each([
    ['comfort', 14, -14, 0], ['distance', -8, 6, 0], ['anger', -10, 12, 12],
  ] as const)('gives %s Doctor response distinct consequences once', (choice, trust, fear, anger) => {
    const before = toDoctorResponse();
    const result = reduceOpening(before, { type: 'choose-doctor-response', choice });
    expect(result.stage).toBe('first-feeling');
    expect(result.traits.trust).toBe(before.traits.trust + trust);
    expect(result.traits.fear).toBe(before.traits.fear + fear);
    expect(result.traits.anger).toBe(before.traits.anger + anger);
    expect(result.memories.at(-1)?.eventId).toBe(`opening-doctor-response-${choice}`);
    expect(reduceOpening(result, { type: 'choose-doctor-response', choice })).toBe(result);
  });

  it.each(['reassure', 'honest', 'withdraw'] as CommunicationResponse[])('records %s communication response once', choice => {
    const before = toCommunicationChoice();
    const result = reduceOpening(before, { type: 'choose-communication-response', choice });
    expect(result.stage).toBe('relationship');
    expect(result.communicationResponse).toBe(choice);
    expect(result.memories.at(-1)?.eventId).toBe(`opening-communication-${choice}`);
    expect(reduceOpening(result, { type: 'choose-communication-response', choice })).toBe(result);
  });

  it('records the fire observation, factual pain association, and avoid behavior exactly once', () => {
    const before = toFireLesson();
    const result = reduceOpening(before, { type: 'demonstrate-fire' });
    expect(result.stage).toBe('fire-pain');
    expect(findMemoryByFact(result.memories, { kind: 'stimulus', subject: 'fire', relation: 'caused', object: 'pain' })?.eventId).toBe('opening-fire-pain');
    expect(result.learning.associations.filter(item => item.stimulus === 'fire' && item.consequence === 'pain')).toHaveLength(1);
    expect(result.learning.observations.filter(item => item.observation === 'victor-lit-burner')).toHaveLength(1);
    expect(result.learning.behaviors.filter(item => item.behavior === 'avoid-fire')).toHaveLength(1);
    expect(reduceOpening(result, { type: 'demonstrate-fire' })).toBe(result);
  });

  it.each([
    ['protect', 10, -10, 0, 'victor-protected-after-pain'],
    ['observe', -1, 2, 0, 'victor-watched-pain'],
    ['push', -10, 10, 12, 'victor-pushed-after-pain'],
  ] as const)('keeps fire → pain factual while %s changes treatment context', (choice, trust, fear, anger, observation) => {
    const before = toFireResponse();
    const result = reduceOpening(before, { type: 'choose-fire-response', choice });
    expect(result.stage).toBe('exterior-threshold');
    expect(result.traits.trust).toBe(before.traits.trust + trust);
    expect(result.traits.fear).toBe(before.traits.fear + fear);
    expect(result.traits.anger).toBe(before.traits.anger + anger);
    expect(result.learning.observations.some(item => item.observation === observation)).toBe(true);
    expect(result.memories.at(-1)?.eventId).toBe(`opening-fire-response-${choice}`);
    expect(findMemoryByFact(result.memories, { subject: 'fire', relation: 'caused', object: 'pain' })).toBeDefined();
    expect(reduceOpening(result, { type: 'choose-fire-response', choice })).toBe(result);
  });

  it.each([
    ['protective', PROTECTIVE, 'cooperate'],
    ['mixed', MIXED, 'hesitate'],
    ['wounded', WOUNDED, 'refuse'],
  ] as const)('%s history yields a deterministic %s door answer and remains solvable', (_label, route, outcome) => {
    const threshold = toThreshold(route);
    expect(threshold.followOutcome).toBe(outcome);
    const door = reduceOpening(threshold, { type: 'open-exterior' });
    expect(door.stage).toBe('door-cooperation');
    expect(door.doorOutcome).toBe(outcome);
    const outside = reduceOpening(door, { type: 'resolve-door' });
    expect(outside.stage).toBe('outside-arrival');
    expect(outside.flags.doorResolved).toBe(true);
    expect(outside.flags.outsideVisited).toBe(true);
    expect(outside.memories.at(-1)?.eventId).toBe(`opening-door-${outcome}`);
    expect(reduceOpening(outside, { type: 'resolve-door' })).toBe(outside);
  });

  it('recalls fire pain at the exterior lantern without a player choice', () => {
    const arrival = toOutside(MIXED);
    const recalled = reduceOpening(arrival, { type: 'witness-outside' });
    expect(recalled.stage).toBe('lantern-recall');
    expect(recalled.fireRecall).toBe('avoid');
    expect(recalled.flags.fireRecalled).toBe(true);
    expect(recalled.memories.at(-1)?.eventId).toBe('opening-lantern-recall');
    expect(recalled.choiceHistory).toEqual(arrival.choiceHistory);
  });

  it.each(['stay-close', 'explain', 'retreat'] as OutsideResponse[])('records %s outside response and completes only the prologue', choice => {
    const before = toOutsideChoice();
    const result = reduceOpening(before, { type: 'choose-outside-response', choice });
    expect(result.stage).toBe('transition');
    expect(result.outsideResponse).toBe(choice);
    expect(result.flags.outsideVisited).toBe(true);
    expect(result.flags.openingComplete).toBe(true);
    expect(result.memories.at(-1)?.eventId).toBe(`opening-outside-${choice}`);
    expect(reduceOpening(result, { type: 'choose-outside-response', choice })).toBe(result);
  });

  it('round-trips exact saves at every authored stage', () => {
    let state = initialOpeningState();
    const states: OpeningState[] = [state];
    const actions: OpeningAction[] = [
      { type: 'witness-creation' }, { type: 'introduce-doctor' }, { type: 'begin-first-contact' },
      { type: 'choose-first-contact', choice: 'gentle' }, { type: 'trigger-accident' }, { type: 'register-fear' },
      { type: 'face-creature-fear' }, { type: 'choose-doctor-response', choice: 'comfort' },
      { type: 'hear-first-feeling' }, { type: 'invite-communication' },
      { type: 'choose-communication-response', choice: 'reassure' }, { type: 'recognize-relationship' },
      { type: 'demonstrate-fire' }, { type: 'acknowledge-fire-pain' },
      { type: 'choose-fire-response', choice: 'protect' }, { type: 'open-exterior' }, { type: 'resolve-door' },
      { type: 'witness-outside' }, { type: 'acknowledge-lantern-recall' }, { type: 'process-outside' },
      { type: 'choose-outside-response', choice: 'stay-close' },
    ];
    for (const action of actions) {
      state = advance(state, action);
      states.push(state);
    }
    expect(states.map(item => item.stage)).toEqual(OPENING_STAGES);
    states.forEach(item => expect(parseOpeningSave(JSON.stringify(item))).toEqual(item));
  });

  it('migrates late v3 progress to Fire Lesson without inventing learning', () => {
    const legacy = {
      version: 3, stage: 'transition', stepIndex: 16, player: { x: 69, y: 86 }, facing: 'left',
      traits: { trust: 62, empathy: 62, fear: 44, anger: 12, selfWorth: 48 },
      memories: [{ eventId: 'old', summary: 'Remembered.', tags: ['old'], timestamp: 1 }],
      choiceHistory: ['first-contact:gentle', 'doctor-response:comfort', 'communication:reassure', 'outside:stay-close'],
      firstContactChoice: 'gentle', doctorResponse: 'comfort', communicationResponse: 'reassure', outsideResponse: 'stay-close',
      flags: { accidentTriggered: true, creatureSpoke: true, outsideVisited: true, openingComplete: true }, creatureLine: '',
    };
    const migrated = migrateOpeningSave(legacy);
    expect(migrated?.version).toBe(4);
    expect(migrated?.stage).toBe('fire-lesson');
    expect(migrated?.stepIndex).toBe(12);
    expect(migrated?.learning).toEqual({ associations: [], behaviors: [], observations: [] });
    expect(migrated?.flags.firePainLearned).toBe(false);
    expect(migrated?.flags.openingComplete).toBe(false);
    expect(migrated?.flags.outsideVisited).toBe(true);
    expect(migrated?.outsideResponse).toBe('stay-close');
    expect(migrated?.choiceHistory.filter(entry => entry === 'outside:stay-close')).toHaveLength(1);
    expect(migrated?.memories).toHaveLength(1);
  });

  it('does not award a migrated completed outside response twice', () => {
    const legacy = {
      version: 3, stage: 'transition', stepIndex: 16, player: { x: 69, y: 86 }, facing: 'left',
      traits: { trust: 62, empathy: 62, fear: 44, anger: 12, selfWorth: 48 },
      memories: [{ eventId: 'opening-outside-stay-close', summary: 'Victor remained close.', tags: ['outside', 'stay-close'], timestamp: 16 }],
      choiceHistory: ['first-contact:gentle', 'doctor-response:comfort', 'communication:reassure', 'outside:stay-close'],
      firstContactChoice: 'gentle', doctorResponse: 'comfort', communicationResponse: 'reassure', outsideResponse: 'stay-close',
      flags: { accidentTriggered: true, creatureSpoke: true, outsideVisited: true, openingComplete: true }, creatureLine: '',
    };
    let state = migrateOpeningSave(legacy)!;
    state = reduceOpening(state, { type: 'demonstrate-fire' });
    state = reduceOpening(state, { type: 'acknowledge-fire-pain' });
    state = reduceOpening(state, { type: 'choose-fire-response', choice: 'protect' });
    state = reduceOpening(state, { type: 'open-exterior' });
    state = reduceOpening(state, { type: 'resolve-door' });
    state = reduceOpening(state, { type: 'witness-outside' });
    state = reduceOpening(state, { type: 'acknowledge-lantern-recall' });
    state = reduceOpening(state, { type: 'process-outside' });
    expect(state.stage).toBe('outside-response');
    const traits = { ...state.traits };
    const memories = state.memories.map(memory => memory.eventId);
    const history = [...state.choiceHistory];
    const result = reduceOpening(state, { type: 'choose-outside-response', choice: 'stay-close' });
    expect(result.stage).toBe('transition');
    expect(result.traits).toEqual(traits);
    expect(result.memories.map(memory => memory.eventId)).toEqual(memories);
    expect(result.choiceHistory).toEqual(history);
    expect(result.choiceHistory.filter(entry => entry === 'outside:stay-close')).toHaveLength(1);
  });

  it('keeps an incomplete v3 save on its equivalent authored beat', () => {
    const legacy = {
      version: 3, stage: 'communication-response', stepIndex: 10, player: { x: 67, y: 86 }, facing: 'left',
      traits: { trust: 56, empathy: 55, fear: 44, anger: 12, selfWorth: 37 },
      memories: [{ eventId: 'opening-laboratory-accident', summary: 'Glass caused fear.', tags: ['fear'], timestamp: 5 }],
      choiceHistory: ['first-contact:gentle', 'doctor-response:comfort'],
      firstContactChoice: 'gentle', doctorResponse: 'comfort', communicationResponse: null, outsideResponse: null,
      flags: { accidentTriggered: true, creatureSpoke: true, outsideVisited: false, openingComplete: false }, creatureLine: '',
    };
    const migrated = migrateOpeningSave(legacy);
    expect(migrated?.stage).toBe('communication-response');
    expect(migrated?.stepIndex).toBe(10);
    expect(migrated?.player).toEqual(legacy.player);
    expect(migrated?.traits).toEqual(legacy.traits);
    expect(migrated?.choiceHistory).toEqual(legacy.choiceHistory);
  });

  it('migrates v2 progress, maps control to anger, and continues old completion at Fire Lesson', () => {
    const legacy = {
      version: 2, stage: 'transition', stepIndex: 10, player: { x: 69, y: 86 }, facing: 'left',
      traits: { trust: 20, empathy: 50, fear: 78, anger: 28, selfWorth: 20 },
      memories: [{ eventId: 'old', summary: 'Remembered.', tags: ['old'], timestamp: 1 }],
      choiceHistory: ['accident-response:control'], firstContactChoice: 'clinical', accidentResponse: 'control', feelingResponse: 'withdraw',
      flags: { accidentTriggered: true, creatureSpoke: true, openingComplete: true }, creatureLine: '',
    };
    const migrated = migrateOpeningSave(legacy);
    expect(migrated?.version).toBe(4);
    expect(migrated?.stage).toBe('fire-lesson');
    expect(migrated?.stepIndex).toBe(12);
    expect(migrated?.doctorResponse).toBe('anger');
    expect(migrated?.flags.openingComplete).toBe(false);
    expect(migrated?.memories).toHaveLength(1);
  });

  it('rejects corrupt, malformed, and stage-skipping v4 saves', () => {
    const skipped = { ...initialOpeningState(), stage: 'transition', stepIndex: 0 };
    const fakeLearning = { ...initialOpeningState(), learning: { associations: [{ stimulus: 'laser', consequence: 'pain', sourceMemoryId: 'fake' }], behaviors: [], observations: [] } };
    expect(parseOpeningSave('{not json')).toBeNull();
    expect(parseOpeningSave(JSON.stringify({ phase: 'notes' }))).toBeNull();
    expect(parseOpeningSave(JSON.stringify(skipped))).toBeNull();
    expect(parseOpeningSave(JSON.stringify(fakeLearning))).toBeNull();
    expect(migrateOpeningSave({ version: 3, stage: 'invented-stage' })).toBeNull();
    expect(migrateOpeningSave({ version: 1 })).toBeNull();
  });

  it('rejects impossible legacy chronology', () => {
    const impossible = {
      version: 3, stage: 'transition', stepIndex: 15, player: { x: 69, y: 86 }, facing: 'left',
      traits: { trust: 62, empathy: 62, fear: 44, anger: 12, selfWorth: 48 }, memories: [],
      choiceHistory: ['first-contact:gentle', 'doctor-response:comfort', 'communication:reassure', 'outside:stay-close'],
      firstContactChoice: 'gentle', doctorResponse: 'comfort', communicationResponse: 'reassure', outsideResponse: 'stay-close',
      flags: { accidentTriggered: true, creatureSpoke: true, outsideVisited: true, openingComplete: true }, creatureLine: '',
    };
    expect(migrateOpeningSave(impossible)).toBeNull();
  });

  it('rejects duplicate canonical fire memories and facts', () => {
    const firePain = reduceOpening(toFireLesson(), { type: 'demonstrate-fire' });
    const canonical = firePain.memories.find(memory => memory.eventId === 'opening-fire-pain')!;
    const duplicateId = { ...firePain, memories: [...firePain.memories, { ...canonical }] };
    const duplicateFact = {
      ...firePain,
      memories: [...firePain.memories, {
        eventId: 'debug-second-fire-fact', summary: 'Duplicate fact.', tags: ['debug'], timestamp: firePain.stepIndex,
        facts: [{ kind: 'stimulus' as const, subject: 'fire', relation: 'caused', object: 'pain' }],
      }],
    };
    expect(parseOpeningSave(JSON.stringify(duplicateId))).toBeNull();
    expect(parseOpeningSave(JSON.stringify(duplicateFact))).toBeNull();
  });

  it('rejects lantern investigate when canonical fire pain requires avoidance', () => {
    const recalled = reduceOpening(toOutside(), { type: 'witness-outside' });
    expect(recalled.fireRecall).toBe('avoid');
    const inconsistent = { ...recalled, fireRecall: 'investigate', flags: { ...recalled.flags, fireRecalled: false } };
    expect(parseOpeningSave(JSON.stringify(inconsistent))).toBeNull();
  });
});
