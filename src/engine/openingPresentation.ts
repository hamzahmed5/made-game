import type { OpeningAction, OpeningPosition, OpeningStage, OpeningState } from './opening';
import type { CreatureAttentionTarget } from './openingEmotion';

export type OpeningLocationId = 'main-laboratory' | 'laboratory-grounds';
export type OpeningMovementPolicy = 'locked' | 'authored';
export type OpeningCameraPreset = 'two-shot' | 'follow-doctor' | 'apparatus' | 'impact' | 'fear' | 'intimate' | 'fire' | 'threshold' | 'door' | 'exterior-wide' | 'exterior-recall' | 'exterior-intimate' | 'closing';

export interface OpeningLocationPresentation { id: OpeningLocationId; label: string; sceneClass: string; backgroundAsset: string; ambience: 'laboratory' | 'storm-grounds' }
export interface OpeningInteractionTarget { x: number; y: number; radius: number; label: string; farMessage: string; action: OpeningAction }
export interface OpeningStagePresentation {
  stage: OpeningStage; locationId: OpeningLocationId; beat: string; objective: string; thought: string;
  movement: OpeningMovementPolicy; entryPosition: OpeningPosition; entryFacing: 'left' | 'right'; camera: OpeningCameraPreset;
  cameraX: number; creatureX: number; floorY: number; attentionTarget: CreatureAttentionTarget;
  doctorBlockingX?: number; panelSide?: 'left' | 'right'; interaction?: OpeningInteractionTarget;
}

export const OPENING_LOCATIONS: Record<OpeningLocationId, OpeningLocationPresentation> = {
  'main-laboratory': { id: 'main-laboratory', label: 'Main laboratory', sceneClass: 'location-main-laboratory', backgroundAsset: '/assets/locations/IMG_9635.PNG', ambience: 'laboratory' },
  'laboratory-grounds': { id: 'laboratory-grounds', label: 'Laboratory grounds', sceneClass: 'location-laboratory-grounds', backgroundAsset: '/assets/locations/laboratory-grounds-v1.png', ambience: 'storm-grounds' },
};

const locked = (
  stage: OpeningStage, beat: string, objective: string, thought: string, camera: OpeningCameraPreset,
  doctorBlockingX: number, attentionTarget: CreatureAttentionTarget,
  options: Partial<Pick<OpeningStagePresentation, 'locationId' | 'creatureX' | 'cameraX' | 'floorY' | 'panelSide'>> = {},
): OpeningStagePresentation => ({
  stage, locationId: options.locationId ?? 'main-laboratory', beat, objective, thought, movement: 'locked',
  entryPosition: { x: doctorBlockingX, y: options.floorY ?? 86 }, entryFacing: doctorBlockingX > (options.creatureX ?? 53) ? 'left' : 'right',
  camera, cameraX: options.cameraX ?? 52, creatureX: options.creatureX ?? 53, floorY: options.floorY ?? 86,
  attentionTarget, doctorBlockingX, panelSide: options.panelSide ?? 'left',
});

export const OPENING_STAGE_PRESENTATION: Record<OpeningStage, OpeningStagePresentation> = {
  creation: locked('creation', 'I · Awakening', 'Witness the life you have made', 'The current has stopped. The body has not.', 'two-shot', 73, 'inward'),
  'doctor-introduction': locked('doctor-introduction', 'II · The Maker', 'Tell it who stands before it', 'It is standing. It is looking for the hand that made it.', 'two-shot', 71, 'doctor'),
  'first-contact': {
    stage: 'first-contact', locationId: 'main-laboratory', beat: 'III · First Contact', objective: 'Approach the Creature', thought: 'Do not ask it to cross this room alone.', movement: 'authored',
    entryPosition: { x: 76, y: 86 }, entryFacing: 'left', camera: 'follow-doctor', cameraX: 58, creatureX: 53, floorY: 86, attentionTarget: 'doctor',
    interaction: { x: 63, y: 86, radius: 9, label: 'Let it see your face', farMessage: 'Move closer. It follows every step.', action: { type: 'begin-first-contact' } },
  },
  'first-contact-choice': locked('first-contact-choice', 'IV · The First Lesson', 'Choose how it first knows you', 'The first gesture will become a law inside it.', 'intimate', 64, 'doctor', { cameraX: 54 }),
  'accident-setup': {
    stage: 'accident-setup', locationId: 'main-laboratory', beat: 'V · Toward the Apparatus', objective: 'Cross to the retort table', thought: 'The instruments need tending. It watches you cross the room.', movement: 'authored',
    entryPosition: { x: 64, y: 86 }, entryFacing: 'left', camera: 'apparatus', cameraX: 50, creatureX: 53, floorY: 86, attentionTarget: 'doctor',
    interaction: { x: 31, y: 86, radius: 10, label: 'Reach for the retort', farMessage: 'Cross toward the apparatus. The Creature is watching.', action: { type: 'trigger-accident' } },
  },
  'glass-impact': locked('glass-impact', 'VI · Glass Impact', 'Follow its attention', 'The retort strikes stone. For one instant, the entire world is the sound.', 'impact', 34, 'broken-glass', { cameraX: 45, creatureX: 57, panelSide: 'right' }),
  fear: locked('fear', 'VII · Fear', 'See what the sound has done', 'It backs away from the shards before it knows what danger is.', 'fear', 37, 'broken-glass', { cameraX: 47, creatureX: 58, panelSide: 'right' }),
  'doctor-response': locked('doctor-response', 'VIII · The Doctor’s Response', 'Decide what fear will mean', 'The Creature tears its gaze from the glass and searches Victor’s face.', 'fear', 82, 'doctor', { cameraX: 60, creatureX: 58, panelSide: 'left' }),
  'first-feeling': locked('first-feeling', 'IX · First Feeling', 'Listen before language is ready', '', 'intimate', 68, 'doctor', { cameraX: 55 }),
  'first-communication': locked('first-communication', 'X · First Communication', 'Hear the question inside the broken words', 'The words are few. The need beneath them is unmistakable.', 'intimate', 67, 'doctor', { cameraX: 54 }),
  'communication-response': locked('communication-response', 'XI · An Answer', 'Answer the life that is answering you', 'This response will outlast the sound of broken glass.', 'intimate', 67, 'doctor', { cameraX: 54 }),
  relationship: locked('relationship', 'XII · What Remains', 'Recognize the beginning of a bond', 'Whatever comes after this night will begin here.', 'intimate', 67, 'doctor', { cameraX: 54 }),
  'fire-lesson': {
    stage: 'fire-lesson', locationId: 'main-laboratory', beat: 'XIII · The Small Flame', objective: 'Show it how fire answers your hand', thought: 'It watches the hand that makes light, not yet knowing what light can do.', movement: 'authored',
    entryPosition: { x: 67, y: 86 }, entryFacing: 'left', camera: 'fire', cameraX: 48, creatureX: 53, floorY: 86, attentionTarget: 'fire', panelSide: 'right',
    interaction: { x: 29, y: 86, radius: 10, label: 'Light the burner', farMessage: 'Cross to the burner. The Creature is watching your hands.', action: { type: 'demonstrate-fire' } },
  },
  'fire-pain': locked('fire-pain', 'XIV · Pain', 'See what the flame has taught', 'The lesson enters through the hand before it can enter language.', 'fire', 17, 'fire', { cameraX: 42, creatureX: 40, panelSide: 'right' }),
  'fire-response': locked('fire-response', 'XV · What Pain Means', 'Choose what it learns from you', 'Fire caused the wound. Victor will teach what follows pain.', 'fire', 33, 'doctor', { cameraX: 46, creatureX: 54, panelSide: 'right' }),
  'exterior-threshold': {
    stage: 'exterior-threshold', locationId: 'main-laboratory', beat: 'XVI · The Threshold', objective: 'Lead it toward the exterior door', thought: 'Beyond the laboratory waits a world that had no hand in making it.', movement: 'authored',
    entryPosition: { x: 64, y: 86 }, entryFacing: 'right', camera: 'threshold', cameraX: 60, creatureX: 53, floorY: 86, attentionTarget: 'doctor',
    interaction: { x: 85, y: 86, radius: 8, label: 'Ask for help at the jammed door', farMessage: 'Lead the Creature toward the threshold.', action: { type: 'open-exterior' } },
  },
  'door-cooperation': locked('door-cooperation', 'XVII · A Will of Its Own', 'Adapt to its answer', 'Victor asked for strength. The Creature decided whether that request deserved it.', 'door', 80, 'door', { cameraX: 61, creatureX: 58, panelSide: 'left' }),
  'outside-arrival': locked('outside-arrival', 'XVIII · Outside', 'Let the world reach it', 'Rain crosses the threshold first. Then wind. Then distance.', 'exterior-wide', 67, 'environment', { locationId: 'laboratory-grounds', cameraX: 51, creatureX: 47, floorY: 88, panelSide: 'right' }),
  'lantern-recall': locked('lantern-recall', 'XIX · The Flame Remembered', 'Watch experience become behavior', 'The flame is new. The pain is not.', 'exterior-recall', 46, 'lantern', { locationId: 'laboratory-grounds', cameraX: 50, creatureX: 61, floorY: 88, panelSide: 'left' }),
  'outside-sensation': locked('outside-sensation', 'XX · The Open Sky', 'Watch what memory makes of the world', 'The same thunder can become wonder or warning. It depends on what came before.', 'exterior-intimate', 65, 'environment', { locationId: 'laboratory-grounds', cameraX: 50, creatureX: 46, floorY: 88, panelSide: 'right' }),
  'outside-response': locked('outside-response', 'XXI · The World’s First Lesson', 'Choose how it meets the unknown', 'The world has touched it. Now it looks for what Victor will do.', 'exterior-intimate', 64, 'doctor', { locationId: 'laboratory-grounds', cameraX: 50, creatureX: 46, floorY: 88, panelSide: 'right' }),
  transition: locked('transition', 'Prologue · The First World', 'Carry this night forward', 'Maker and made stand beneath the same impossible sky.', 'closing', 65, 'doctor', { locationId: 'laboratory-grounds', cameraX: 50, creatureX: 46, floorY: 88, panelSide: 'right' }),
};

export function presentationForStage(stage: OpeningStage): OpeningStagePresentation { return OPENING_STAGE_PRESENTATION[stage]; }
export function restartOpeningStage(state: OpeningState): OpeningState {
  const presentation = presentationForStage(state.stage);
  return { ...state, player: { ...presentation.entryPosition }, facing: presentation.entryFacing };
}
