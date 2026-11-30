import type { LabMissionState, Treatment } from './labMission';

export type CreaturePerformanceId =
  | 'sleeping'
  | 'stirring'
  | 'watching'
  | 'reaching'
  | 'comfort'
  | 'command'
  | 'restrain';

export interface CreaturePerformance {
  id: CreaturePerformanceId;
  emotion: string;
  description: string;
  gaze: number;
  tension: number;
  settled: boolean;
  restrained: boolean;
}

const clampUnit = (value: number) => Math.max(-1, Math.min(1, value));

function outcomePerformance(
  treatment: Treatment,
  state: LabMissionState,
  gaze: number,
): CreaturePerformance {
  const settled = state.phase === 'complete';

  if (treatment === 'comfort') {
    return {
      id: 'comfort',
      emotion: settled ? 'cautiously trusting' : 'softening after fear',
      description: settled
        ? 'The Creature breathes more evenly and keeps its eyes on Victor.'
        : 'The Creature flinches, then slowly returns Victor’s gaze and reaches toward his warmth.',
      gaze,
      tension: Math.max(0.12, state.traits.fear / 180),
      settled,
      restrained: false,
    };
  }

  if (treatment === 'command') {
    return {
      id: 'command',
      emotion: settled ? 'fearfully compliant' : 'startled into obedience',
      description: settled
        ? 'The Creature holds itself rigid, eyes lowered, waiting for the next order.'
        : 'The Creature recoils at Victor’s voice, lowers its eyes, and forces its body still.',
      gaze: -0.35,
      tension: Math.min(1, 0.62 + state.traits.fear / 250),
      settled,
      restrained: false,
    };
  }

  return {
    id: 'restrain',
    emotion: settled ? 'guarded and resentful' : 'panicked and trapped',
    description: settled
      ? 'The Creature lies exhausted beneath the straps, watching Victor with a guarded glare.'
      : 'The Creature pulls hard against the restraints before fear hardens into anger.',
    gaze,
    tension: Math.min(1, 0.78 + state.traits.anger / 300),
    settled,
    restrained: true,
  };
}

/**
 * Pure presentation mapping. Canonical mission state remains authoritative;
 * this function only describes how that state should be performed visually.
 */
export function deriveCreaturePerformance(
  state: LabMissionState,
  proximity: number,
  doctorOffset = 0,
): CreaturePerformance {
  const gaze = clampUnit(doctorOffset / 26);

  if ((state.phase === 'reaction' || state.phase === 'complete') && state.treatment) {
    return outcomePerformance(state.treatment, state, gaze);
  }

  if (state.phase === 'notes' || state.phase === 'tools' || state.phase === 'power') {
    return {
      id: 'sleeping',
      emotion: 'unconscious',
      description: 'The unfinished Creature lies still, drawing only the faintest involuntary breath.',
      gaze: 0,
      tension: 0.18,
      settled: false,
      restrained: true,
    };
  }

  if (state.phase === 'creature') {
    const close = proximity < 18;
    return {
      id: close ? 'watching' : 'stirring',
      emotion: close ? 'wary and attentive' : 'newly stirring',
      description: close
        ? 'The Creature follows Victor’s approach with guarded eyes and tightening hands.'
        : 'The first current of life moves through the Creature’s chest and fingers.',
      gaze,
      tension: close ? 0.76 : 0.48,
      settled: false,
      restrained: true,
    };
  }

  return {
    id: 'reaching',
    emotion: 'afraid and reaching',
    description: 'The Creature searches Victor’s face and lifts one uncertain hand toward its creator.',
    gaze,
    tension: 0.7,
    settled: false,
    restrained: false,
  };
}
