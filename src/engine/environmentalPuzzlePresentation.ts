import type { EnvironmentalPuzzleStage, EnvironmentalPuzzleState, PuzzleSolution } from './environmentalPuzzle';

export interface EnvironmentalPuzzlePresentation {
  beat: string;
  objective: string;
  thought: string;
  panelSide: 'left' | 'right';
}

export interface EnvironmentalPuzzlePerformance {
  id: 'impact-startle' | 'watching-wreck' | 'willing-strength' | 'guarded-strength' | 'defiant-distance'
    | 'shared-lift' | 'secured-lift' | 'iron-tear' | 'cleared-watch';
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
const REACHING = '/assets/generated/creature-reaching-v2.png';

export const ENVIRONMENTAL_PUZZLE_PRESENTATION: Record<EnvironmentalPuzzleStage, EnvironmentalPuzzlePresentation> = {
  aftershock: { beat: 'Obstruction I · I', objective: 'Face what the storm has broken', thought: 'The chamber answers the storm with falling iron.', panelSide: 'left' },
  'approach-blockage': { beat: 'Obstruction I · II', objective: 'Inspect the fallen conduit', thought: 'The service arch is sealed beneath a live induction carriage.', panelSide: 'left' },
  'inspect-blockage': { beat: 'Obstruction I · III', objective: 'Understand the weight', thought: 'Victor cannot shift it. Current and counterweight must be mastered first.', panelSide: 'left' },
  'approach-relay': { beat: 'Obstruction I · IV', objective: 'Reach the counterweight relay', thought: 'The brass relay still controls the broken carriage.', panelSide: 'right' },
  'restore-relay': { beat: 'Obstruction I · V', objective: 'Ground · Brake · Prime', thought: 'Make the wreck safe in the order the mechanism demands.', panelSide: 'right' },
  'request-strength': { beat: 'Obstruction I · VI', objective: 'Ask the Creature for strength', thought: 'The relay can carry tension. Only the Creature can carry the weight.', panelSide: 'left' },
  'history-answers': { beat: 'Obstruction I · VII', objective: 'Watch before you command', thought: '', panelSide: 'left' },
  'prepare-solution': { beat: 'Obstruction I · VIII', objective: 'Prepare the only route it will accept', thought: 'The same wreck now demands a different answer.', panelSide: 'right' },
  'resolve-obstruction': { beat: 'Obstruction I · IX', objective: 'Commit the mechanism', thought: 'Brass, chain, and living strength take the strain.', panelSide: 'right' },
  'cross-threshold': { beat: 'Obstruction I · X', objective: 'Cross the cleared passage', thought: 'The service arch is open. Walk through what the relationship made possible.', panelSide: 'left' },
  conclusion: { beat: 'Obstruction I · XI', objective: 'Record what cleared the way', thought: 'A machine failed. A history answered.', panelSide: 'left' },
};

export const solutionLabels: Record<PuzzleSolution, { short: string; method: string; meaning: string }> = {
  'cooperative-lift': { short: 'Willing strength', method: 'Shared controlled lift', meaning: 'The Creature entered Victor’s mechanism by choice.' },
  'guarded-lift': { short: 'Safety before trust', method: 'Secured lift', meaning: 'The Creature helped only after Victor made the danger legible.' },
  'forceful-clearance': { short: 'Strength without obedience', method: 'Destructive clearance', meaning: 'The Creature made its own path rather than enter Victor’s rig.' },
};

export function presentationForPuzzleStage(stage: EnvironmentalPuzzleStage): EnvironmentalPuzzlePresentation {
  return ENVIRONMENTAL_PUZZLE_PRESENTATION[stage];
}

export function deriveEnvironmentalPuzzlePerformance(state: EnvironmentalPuzzleState, resolving = false): EnvironmentalPuzzlePerformance {
  if (state.stage === 'aftershock') return { id: 'impact-startle', asset: FEAR, emotion: 'startled by falling iron', description: 'The Creature turns sharply toward the fallen induction carriage as sparks cross the service arch.', x: 82, tension: .92, facing: 'left', mirrored: true };
  if (state.stage === 'approach-blockage' || state.stage === 'inspect-blockage' || state.stage === 'approach-relay' || state.stage === 'restore-relay') return { id: 'watching-wreck', asset: STANDING, emotion: 'watching Victor read the wreck', description: 'The Creature keeps the obstruction and Victor’s hands in the same guarded field of attention.', x: 82, tension: .58, facing: 'left', mirrored: true };
  if (state.stage === 'request-strength' || state.stage === 'history-answers' || state.stage === 'prepare-solution') {
    if (state.solution === 'cooperative-lift') return { id: 'willing-strength', asset: STANDING, emotion: 'choosing to approach the load', description: 'It studies Victor, then closes the distance without being pulled into place.', x: 76, tension: .42, facing: 'left', mirrored: true };
    if (state.solution === 'guarded-lift') return { id: 'guarded-strength', asset: FEAR, emotion: 'measuring the unsecured weight', description: 'It will not step beneath the carriage until Victor makes the safety pawl visible.', x: 82, tension: .72, facing: 'left', mirrored: true };
    return { id: 'defiant-distance', asset: SPEAKING, emotion: 'refusing Victor’s rig', description: 'It remains outside the chain line, refusing to place its body inside another apparatus.', x: 89, tension: .9, facing: 'left', mirrored: true };
  }
  if (state.stage === 'resolve-obstruction') {
    if (state.solution === 'cooperative-lift') return { id: 'shared-lift', asset: REACHING, emotion: 'bearing the load with Victor', description: 'The Creature sets both hands beneath the iron and rises with the counterweight.', x: 68, tension: resolving ? .78 : .62, facing: 'left', mirrored: true };
    if (state.solution === 'guarded-lift') return { id: 'secured-lift', asset: REACHING, emotion: 'lifting behind the locked pawl', description: 'With the safety tooth engaged, the Creature commits its strength to the secured load.', x: 69, tension: resolving ? .82 : .66, facing: 'left', mirrored: true };
    return { id: 'iron-tear', asset: REACHING, emotion: 'tearing the broken carriage free', description: 'It takes the destabilized iron in both hands and rips it out of its own path.', x: 72, tension: 1, facing: 'left', mirrored: true };
  }
  return { id: 'cleared-watch', asset: state.solution === 'forceful-clearance' ? SPEAKING : STANDING, emotion: state.solution === 'forceful-clearance' ? 'standing beyond the wreck' : 'watching the cleared threshold', description: 'The Creature stands beside the consequence of the solution it accepted.', x: 72, tension: state.solution === 'cooperative-lift' ? .34 : state.solution === 'guarded-lift' ? .52 : .78, facing: 'left', mirrored: true };
}
