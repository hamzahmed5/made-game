import type {
  AnticipationOutcome,
  ParticipationOutcome,
  SoundExperimentStage,
  SoundExperimentState,
  SoundResponseId,
} from './soundExperiment';
import { deriveRetestIntensity, deriveSoundResponse } from './soundExperiment';

export interface SoundExperimentPresentation {
  stage: SoundExperimentStage;
  beat: string;
  objective: string;
  thought: string;
  panelSide: 'left' | 'right';
  consoleActive: boolean;
}

export interface SoundExperimentPerformance {
  id: 'cooperative-approach' | 'hesitant-observation' | 'distant-refusal' | 'sound-orientation'
    | 'alert-startle' | 'curious-listening' | 'galvanic-unease' | 'anticipation-watch'
    | 'brace' | 'pre-emptive-retreat';
  asset: string;
  emotion: string;
  description: string;
  x: number;
  tension: number;
  facing: 'left' | 'right';
  mirrored: boolean;
}

const STANDING = '/assets/generated/creature-standing-v3.png';
const FEAR = '/assets/generated/creature-fear-step-v3.png';
const SPEAKING = '/assets/generated/creature-speaking-v3.png';

export const SOUND_EXPERIMENT_PRESENTATION: Record<SoundExperimentStage, SoundExperimentPresentation> = {
  briefing: { stage: 'briefing', beat: 'Experiment I · I', objective: 'Read the Creature’s willingness', thought: 'The apparatus will test hearing. Victor’s history will decide how near the Creature stands.', panelSide: 'right', consoleActive: false },
  'approach-console': { stage: 'approach-console', beat: 'Experiment I · II', objective: 'Approach the sound console', thought: 'Move to the brass apparatus. The Creature will choose its own distance.', panelSide: 'right', consoleActive: false },
  'select-stimulus': { stage: 'select-stimulus', beat: 'Experiment I · III', objective: 'Select one acoustic source', thought: 'Bell, music, or current: each will give experience a different shape.', panelSide: 'right', consoleActive: true },
  'set-intensity': { stage: 'set-intensity', beat: 'Experiment I · IV', objective: 'Set the brass intensity lever', thought: 'A measured sound asks a question. A strong sound may become a threat.', panelSide: 'right', consoleActive: true },
  'first-exposure': { stage: 'first-exposure', beat: 'Experiment I · V', objective: 'Trigger the first exposure', thought: 'The mechanism is charged. The next movement belongs to Victor.', panelSide: 'right', consoleActive: true },
  'observe-response': { stage: 'observe-response', beat: 'Experiment I · VI', objective: 'Observe before deciding', thought: 'The first response is now a fact. What follows will teach the Creature what that fact means.', panelSide: 'right', consoleActive: true },
  'treatment-decision': { stage: 'treatment-decision', beat: 'Experiment I · VII', objective: 'Decide how far to push', thought: 'The sound has ended. Treatment begins with what Victor does next.', panelSide: 'right', consoleActive: true },
  'reset-apparatus': { stage: 'reset-apparatus', beat: 'Experiment I · VIII', objective: 'Reset and re-cock the apparatus', thought: 'The machine must be made ready by hand. The Creature is watching that hand.', panelSide: 'right', consoleActive: true },
  'anticipation-retest': { stage: 'anticipation-retest', beat: 'Experiment I · IX', objective: 'Witness anticipation, then retest', thought: 'Before any sound exists, experience has already moved the Creature.', panelSide: 'right', consoleActive: true },
  conclusion: { stage: 'conclusion', beat: 'Experiment I · X', objective: 'Record what it learned', thought: 'The apparatus measured hearing. Victor’s conduct taught expectation.', panelSide: 'right', consoleActive: false },
};

export function presentationForSoundStage(stage: SoundExperimentStage): SoundExperimentPresentation {
  return SOUND_EXPERIMENT_PRESENTATION[stage];
}

function participationPerformance(participation: ParticipationOutcome): SoundExperimentPerformance {
  if (participation === 'cooperate') return { id: 'cooperative-approach', asset: STANDING, emotion: 'cooperating cautiously', description: 'The Creature crosses toward Victor and the console without being commanded.', x: 58, tension: .42, facing: 'left', mirrored: true };
  if (participation === 'refuse-proximity') return { id: 'distant-refusal', asset: SPEAKING, emotion: 'refusing proximity', description: 'The Creature remains at a safe distance while allowing Victor to operate the apparatus.', x: 82, tension: .82, facing: 'left', mirrored: true };
  return { id: 'hesitant-observation', asset: STANDING, emotion: 'watching with hesitation', description: 'The Creature lags behind and studies Victor’s hands before moving any nearer.', x: 70, tension: .62, facing: 'left', mirrored: true };
}

function responsePerformance(response: SoundResponseId): SoundExperimentPerformance {
  if (response === 'alarm') return { id: 'alert-startle', asset: FEAR, emotion: 'startled by the strike', description: 'Its whole body recoils from the sudden bell before its attention returns to Victor.', x: 66, tension: .94, facing: 'left', mirrored: true };
  if (response === 'curiosity' || response === 'calm') return { id: 'curious-listening', asset: STANDING, emotion: response === 'calm' ? 'listening with cautious calm' : 'following the repeating notes', description: 'The Creature leans into the pattern and listens for its return.', x: 61, tension: response === 'calm' ? .34 : .5, facing: 'left', mirrored: true };
  return { id: 'galvanic-unease', asset: FEAR, emotion: response === 'distress' ? 'distressed by the current' : 'uneasy with the hidden vibration', description: 'The current has no visible source. The Creature withdraws from the iron cabinet.', x: response === 'distress' ? 78 : 68, tension: response === 'distress' ? .98 : .76, facing: 'left', mirrored: true };
}

function anticipationPerformance(outcome: AnticipationOutcome): SoundExperimentPerformance {
  if (outcome === 'watchful-willing') return { id: 'anticipation-watch', asset: STANDING, emotion: 'watching the trigger with cautious willingness', description: 'The Creature looks from Victor’s hand to the silent apparatus and remains.', x: 60, tension: .48, facing: 'left', mirrored: true };
  if (outcome === 'brace-for-sound') return { id: 'brace', asset: FEAR, emotion: 'bracing for a known pattern', description: 'Its shoulders tighten before Victor touches the trigger. The body remembers the sequence.', x: 69, tension: .78, facing: 'left', mirrored: true };
  return { id: 'pre-emptive-retreat', asset: SPEAKING, emotion: 'retreating before the sound', description: 'The Creature recognizes Victor’s preparation and moves out of the apparatus lane before activation.', x: 84, tension: .96, facing: 'left', mirrored: true };
}

export function deriveSoundExperimentPerformance(state: SoundExperimentState, cycling = false): SoundExperimentPerformance {
  if (cycling && state.selectedStimulus && state.selectedIntensity) {
    const intensity = state.stage === 'anticipation-retest' && state.treatment
      ? deriveRetestIntensity(state.selectedIntensity, state.treatment)
      : state.selectedIntensity;
    return responsePerformance(deriveSoundResponse(state.selectedStimulus, intensity, state).id);
  }
  if (state.stage === 'anticipation-retest' && state.anticipation) return anticipationPerformance(state.anticipation);
  if ((state.stage === 'observe-response' || state.stage === 'treatment-decision' || state.stage === 'reset-apparatus') && state.firstResponse) return responsePerformance(state.firstResponse.id);
  if (state.stage === 'first-exposure') return { ...participationPerformance(state.participation), id: 'sound-orientation', description: 'The Creature fixes its attention on the charged apparatus.' };
  if (state.stage === 'conclusion' && state.anticipation) return anticipationPerformance(state.anticipation);
  return participationPerformance(state.participation);
}

export function experimentTemperament(state: SoundExperimentState): { label: string; observation: string; intensity: number; tier: 'calm' | 'alert' | 'frightened' } {
  if (state.anticipation === 'pre-emptive-retreat' || state.firstResponse?.id === 'distress') return { label: 'Agitated · Withdrawing', observation: 'Experience has made the silent apparatus a warning.', intensity: .94, tier: 'frightened' };
  if (state.anticipation === 'brace-for-sound' || state.firstResponse?.id === 'alarm' || state.firstResponse?.id === 'unease') return { label: 'Alert · Anticipating', observation: 'The Creature is reading Victor’s preparation as part of the sound.', intensity: .72, tier: 'alert' };
  if (state.firstResponse?.id === 'calm' || state.anticipation === 'watchful-willing') return { label: 'Watchful · Receptive', observation: 'Caution remains, but the Creature has not abandoned the apparatus.', intensity: .42, tier: 'calm' };
  return { label: state.participation === 'cooperate' ? 'Cautious · Willing' : state.participation === 'hesitate' ? 'Uneasy · Observing' : 'Guarded · Distant', observation: 'Its distance from the console reflects what Victor taught before this experiment.', intensity: state.participation === 'cooperate' ? .42 : state.participation === 'hesitate' ? .62 : .82, tier: state.participation === 'refuse-proximity' ? 'frightened' : 'alert' };
}
