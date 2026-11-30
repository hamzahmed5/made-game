import { describe, expect, it } from 'vitest';
import {
  beginEnvironmentalPuzzleCampaign,
  beginSoundExperimentCampaign,
  CAMPAIGN_SAVE_KEY,
  isCampaignState,
  migrateOpeningSavesToCampaign,
  openingCampaign,
  parseCampaignSave,
} from './campaign';
import { initialOpeningState, reduceOpening, type OpeningAction, type OpeningState } from './opening';
import { reduceSoundExperiment, type SoundExperimentState } from './soundExperiment';

function completedOpening(): OpeningState {
  const actions: OpeningAction[] = [
    { type: 'witness-creation' }, { type: 'introduce-doctor' }, { type: 'begin-first-contact' },
    { type: 'choose-first-contact', choice: 'gentle' }, { type: 'trigger-accident' }, { type: 'register-fear' },
    { type: 'face-creature-fear' }, { type: 'choose-doctor-response', choice: 'comfort' }, { type: 'hear-first-feeling' },
    { type: 'invite-communication' }, { type: 'choose-communication-response', choice: 'reassure' }, { type: 'recognize-relationship' },
    { type: 'demonstrate-fire' }, { type: 'acknowledge-fire-pain' }, { type: 'choose-fire-response', choice: 'protect' },
    { type: 'open-exterior' }, { type: 'resolve-door' }, { type: 'witness-outside' }, { type: 'acknowledge-lantern-recall' },
    { type: 'process-outside' }, { type: 'choose-outside-response', choice: 'stay-close' },
  ];
  return actions.reduce(reduceOpening, initialOpeningState());
}

function completedExperiment(): SoundExperimentState {
  const campaign = beginSoundExperimentCampaign(openingCampaign(completedOpening()));
  if (!campaign || campaign.phase !== 'sound-experiment') throw new Error('experiment campaign expected');
  let state = reduceSoundExperiment(campaign.state, { type: 'acknowledge-briefing' });
  state = { ...state, player: { x: 45, y: 86 } };
  state = reduceSoundExperiment(state, { type: 'engage-console' });
  state = reduceSoundExperiment(state, { type: 'select-stimulus', stimulus: 'music-box' });
  state = reduceSoundExperiment(state, { type: 'set-intensity', intensity: 'low' });
  state = reduceSoundExperiment(state, { type: 'complete-first-exposure' });
  state = reduceSoundExperiment(state, { type: 'acknowledge-response' });
  state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment: 'stop' });
  state = reduceSoundExperiment(state, { type: 'reset-apparatus' });
  return reduceSoundExperiment(state, { type: 'complete-retest' });
}

const legacyV3 = {
  version: 3, stage: 'creation', stepIndex: 0, player: { x: 73, y: 86 }, facing: 'left',
  traits: { trust: 30, empathy: 50, fear: 58, anger: 12, selfWorth: 24 }, memories: [], choiceHistory: [],
  firstContactChoice: null, doctorResponse: null, communicationResponse: null, outsideResponse: null,
  flags: { accidentTriggered: false, creatureSpoke: false, outsideVisited: false, openingComplete: false }, creatureLine: '',
};

const legacyV2 = {
  version: 2, stage: 'creation', stepIndex: 0, player: { x: 73, y: 86 }, facing: 'left',
  traits: { trust: 30, empathy: 50, fear: 58, anger: 12, selfWorth: 24 }, memories: [], choiceHistory: [],
  firstContactChoice: null, accidentResponse: null, feelingResponse: null,
  flags: { accidentTriggered: false, creatureSpoke: false, openingComplete: false }, creatureLine: '',
};

describe('campaign wrapper and migration', () => {
  it('uses one versioned campaign key and validates the opening branch', () => {
    expect(CAMPAIGN_SAVE_KEY).toBe('made_campaign_v1');
    const campaign = openingCampaign(initialOpeningState());
    expect(isCampaignState(campaign)).toBe(true);
    expect(parseCampaignSave(JSON.stringify(campaign))).toEqual(campaign);
  });

  it('only transitions a valid completed Stage 22 opening and transfers once', () => {
    expect(beginSoundExperimentCampaign(openingCampaign(initialOpeningState()))).toBeNull();
    const opening = completedOpening();
    const campaign = beginSoundExperimentCampaign(openingCampaign(opening));
    expect(campaign?.phase).toBe('sound-experiment');
    if (!campaign || campaign.phase !== 'sound-experiment') throw new Error('experiment campaign expected');
    expect(campaign.state.sourceProfile.memoryCount).toBe(opening.memories.length);
    expect(campaign.state.memories.slice(0, opening.memories.length)).toEqual(opening.memories);
    expect(campaign.state.choiceHistory).toEqual(opening.choiceHistory);
    expect(beginSoundExperimentCampaign(campaign)).toBeNull();
    expect(isCampaignState(campaign)).toBe(true);
  });

  it('only transitions a completed sound experiment into one valid environmental puzzle', () => {
    const experiment = completedExperiment();
    const incomplete = { ...experiment, stage: 'anticipation-retest' as const, stepIndex: 8, flags: { ...experiment.flags, retestComplete: false, experimentComplete: false } };
    expect(beginEnvironmentalPuzzleCampaign({ version: 1, phase: 'sound-experiment', state: incomplete })).toBeNull();

    const campaign = beginEnvironmentalPuzzleCampaign({ version: 1, phase: 'sound-experiment', state: experiment });
    expect(campaign?.phase).toBe('environmental-puzzle');
    if (!campaign || campaign.phase !== 'environmental-puzzle') throw new Error('environmental puzzle campaign expected');
    expect(campaign.state.stage).toBe('aftershock');
    expect(campaign.state.sourceProfile.memoryCount).toBe(experiment.memories.length);
    expect(campaign.state.memories.slice(0, experiment.memories.length)).toEqual(experiment.memories);
    expect(beginEnvironmentalPuzzleCampaign(campaign)).toBeNull();
    expect(isCampaignState(campaign)).toBe(true);
    expect(parseCampaignSave(JSON.stringify(campaign))).toEqual(campaign);
  });

  it('prefers valid v4 before v3 and v2', () => {
    const v4 = reduceOpening(initialOpeningState(), { type: 'witness-creation' });
    const migrated = migrateOpeningSavesToCampaign(JSON.stringify(v4), JSON.stringify(legacyV3), JSON.stringify(legacyV2));
    expect(migrated?.phase).toBe('opening');
    expect(migrated?.state.stage).toBe('doctor-introduction');
    expect(migrated?.state.version).toBe(4);
  });

  it('falls back from malformed v4 to v3, then from malformed v3 to v2', () => {
    const fromV3 = migrateOpeningSavesToCampaign('{bad', JSON.stringify(legacyV3), JSON.stringify(legacyV2));
    expect(fromV3?.phase).toBe('opening');
    expect(fromV3?.state.version).toBe(4);
    expect(fromV3?.state.stage).toBe('creation');
    const fromV2 = migrateOpeningSavesToCampaign('{bad', '{bad', JSON.stringify(legacyV2));
    expect(fromV2?.phase).toBe('opening');
    expect(fromV2?.state.version).toBe(4);
    expect(fromV2?.state.stage).toBe('creation');
  });

  it('rejects malformed unions and impossible phase/state combinations', () => {
    const opening = initialOpeningState();
    expect(parseCampaignSave('{not-json')).toBeNull();
    expect(isCampaignState({ version: 1, phase: 'sound-experiment', state: opening })).toBe(false);
    expect(isCampaignState({ version: 1, phase: 'opening', state: { ...opening, stepIndex: 21 } })).toBe(false);
    expect(isCampaignState({ version: 2, phase: 'opening', state: opening })).toBe(false);
    expect(isCampaignState({ version: 1, phase: 'future-experiment', state: opening })).toBe(false);
  });
});
