import {
  isOpeningState,
  parseOpeningSave,
  type OpeningState,
} from './opening';
import {
  initialSoundExperimentState,
  isSoundExperimentState,
  type SoundExperimentState,
} from './soundExperiment';
import {
  initialEnvironmentalPuzzleState,
  isEnvironmentalPuzzleState,
  type EnvironmentalPuzzleState,
} from './environmentalPuzzle';

export const CAMPAIGN_VERSION = 1 as const;
export const CAMPAIGN_SAVE_KEY = 'made_campaign_v1';

export type CampaignState =
  | { version: typeof CAMPAIGN_VERSION; phase: 'opening'; state: OpeningState }
  | { version: typeof CAMPAIGN_VERSION; phase: 'sound-experiment'; state: SoundExperimentState }
  | { version: typeof CAMPAIGN_VERSION; phase: 'environmental-puzzle'; state: EnvironmentalPuzzleState };

export function openingCampaign(state: OpeningState): CampaignState {
  return { version: CAMPAIGN_VERSION, phase: 'opening', state };
}

export function beginSoundExperimentCampaign(campaign: CampaignState): CampaignState | null {
  if (campaign.phase !== 'opening' || !isOpeningState(campaign.state)
    || campaign.state.stage !== 'transition' || !campaign.state.flags.openingComplete) return null;
  const state = initialSoundExperimentState(campaign.state);
  return state ? { version: CAMPAIGN_VERSION, phase: 'sound-experiment', state } : null;
}

export function beginEnvironmentalPuzzleCampaign(campaign: CampaignState): CampaignState | null {
  if (campaign.phase !== 'sound-experiment' || !isSoundExperimentState(campaign.state)
    || campaign.state.stage !== 'conclusion' || !campaign.state.flags.experimentComplete) return null;
  const state = initialEnvironmentalPuzzleState(campaign.state);
  return state ? { version: CAMPAIGN_VERSION, phase: 'environmental-puzzle', state } : null;
}

export function isCampaignState(value: unknown): value is CampaignState {
  if (!value || typeof value !== 'object') return false;
  const campaign = value as Partial<CampaignState>;
  if (campaign.version !== CAMPAIGN_VERSION) return false;
  if (campaign.phase === 'opening') return isOpeningState(campaign.state);
  if (campaign.phase === 'sound-experiment') return isSoundExperimentState(campaign.state);
  if (campaign.phase === 'environmental-puzzle') return isEnvironmentalPuzzleState(campaign.state);
  return false;
}

export function parseCampaignSave(raw: string | null): CampaignState | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as unknown;
    return isCampaignState(value) ? value : null;
  } catch {
    return null;
  }
}

export function migrateOpeningSavesToCampaign(
  currentV4: string | null,
  legacyV3: string | null,
  oldestV2: string | null,
): CampaignState | null {
  const opening = parseOpeningSave(currentV4) ?? parseOpeningSave(legacyV3) ?? parseOpeningSave(oldestV2);
  return opening ? openingCampaign(opening) : null;
}
