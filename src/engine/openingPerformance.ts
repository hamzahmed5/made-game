import type { OpeningState } from './opening';
import { deriveCreatureEmotion, type CreatureAttentionTarget } from './openingEmotion';

export type OpeningPerformanceId = 'standing' | 'attentive' | 'uncertain' | 'glass-startle' | 'fear' | 'speaking' | 'calm' | 'hurt' | 'outside-alert'
  | 'observing-fire' | 'fire-recoil' | 'following' | 'hesitate' | 'refuse' | 'cooperate' | 'recall-avoid' | 'recall-investigate';
export interface OpeningPerformance {
  id: OpeningPerformanceId; emotion: string; description: string; asset: string; gaze: number; tension: number;
  facing: 'left' | 'right'; mirrored: boolean; attentionTarget: CreatureAttentionTarget;
}

const STANDING = '/assets/generated/creature-standing-v3.png';
const FEAR = '/assets/generated/creature-fear-step-v3.png';
const SPEAKING = '/assets/generated/creature-speaking-v3.png';

export function deriveOpeningPerformance(state: OpeningState, doctorOffset = 0, fireIgniting = false): OpeningPerformance {
  const emotional = deriveCreatureEmotion(state);
  const doctorFacing = doctorOffset < 0 ? 'left' : 'right';
  const doctorGaze = Math.max(-1, Math.min(1, doctorOffset / 28));
  if (state.stage === 'glass-impact') {
    return { id: 'glass-startle', emotion: 'startled by the shattered glass', description: 'The Creature snaps its entire attention left toward the broken retort, away from Victor.', asset: FEAR, gaze: -1, tension: 1, facing: 'left', mirrored: true, attentionTarget: 'broken-glass' };
  }
  if (state.stage === 'fear') {
    return { id: 'fear', emotion: 'frightened and retreating', description: 'The Creature keeps its eyes on the shards and backs away defensively.', asset: FEAR, gaze: -1, tension: .94, facing: 'left', mirrored: true, attentionTarget: 'broken-glass' };
  }
  if (state.stage === 'doctor-response') {
    return { id: 'fear', emotion: 'frightened and searching', description: 'The Creature turns back from the glass and watches what Victor does with its fear.', asset: FEAR, gaze: doctorGaze, tension: .84, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'fire-lesson') {
    return fireIgniting
      ? { id: 'observing-fire', emotion: 'watching Victor make flame', description: 'The Creature sees the burner catch and shifts its attention from Victor’s hand to the new flame.', asset: STANDING, gaze: -1, tension: .64, facing: 'left', mirrored: true, attentionTarget: 'fire' }
      : { id: 'observing-fire', emotion: 'watching Victor approach the burner', description: 'The Creature follows Victor’s hand before any flame exists.', asset: STANDING, gaze: doctorGaze, tension: .55, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'fire-pain') {
    return { id: 'fire-recoil', emotion: 'hurt and recoiling from fire', description: 'The Creature tears its hand from the flame and braces against the first remembered pain.', asset: FEAR, gaze: -1, tension: .96, facing: 'left', mirrored: true, attentionTarget: 'fire' };
  }
  if (state.stage === 'fire-response') {
    return { id: 'speaking', emotion: 'hurt and reading Victor', description: 'The Creature holds the burned hand close and watches what Victor does next.', asset: SPEAKING, gaze: doctorGaze, tension: .76, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'first-feeling' || state.stage === 'first-communication' || state.stage === 'communication-response') {
    return { id: 'speaking', emotion: emotional.tier === 'frightened' ? 'frightened but trying to speak' : 'vulnerable and searching', description: 'The Creature presses a hand to its chest and forces a few primitive words toward Victor.', asset: SPEAKING, gaze: doctorGaze, tension: emotional.intensity, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'exterior-threshold') {
    const outcome = state.followOutcome ?? 'hesitate';
    return {
      id: outcome === 'cooperate' ? 'following' : outcome,
      emotion: outcome === 'cooperate' ? 'following Victor' : outcome === 'refuse' ? 'keeping its own distance' : 'following with hesitation',
      description: outcome === 'cooperate' ? 'The Creature closes the distance as Victor leads.' : outcome === 'refuse' ? 'The Creature makes Victor reach the threshold alone.' : 'The Creature follows only after Victor has crossed part of the room.',
      asset: outcome === 'refuse' ? SPEAKING : STANDING, gaze: doctorGaze, tension: outcome === 'cooperate' ? .36 : outcome === 'refuse' ? .78 : .58,
      facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor',
    };
  }
  if (state.stage === 'door-cooperation') {
    const outcome = state.doorOutcome ?? 'hesitate';
    return {
      id: outcome,
      emotion: outcome === 'cooperate' ? 'choosing to help' : outcome === 'refuse' ? 'refusing Victor’s request' : 'studying the mechanism',
      description: outcome === 'cooperate' ? 'The Creature sets its weight beside Victor’s and lifts.' : outcome === 'refuse' ? 'The Creature keeps its hands to itself and watches Victor work.' : 'The Creature studies the crank before risking its strength.',
      asset: outcome === 'cooperate' ? STANDING : outcome === 'refuse' ? SPEAKING : STANDING,
      gaze: .72, tension: outcome === 'cooperate' ? .44 : outcome === 'refuse' ? .8 : .58,
      facing: 'right', mirrored: false, attentionTarget: 'door',
    };
  }
  if (state.stage === 'lantern-recall') {
    const avoid = state.fireRecall === 'avoid';
    return { id: avoid ? 'recall-avoid' : 'recall-investigate', emotion: avoid ? 'remembering fire pain' : 'investigating an unfamiliar light', description: avoid ? 'The Creature recognizes flame before Victor speaks and steps around it.' : 'Without a pain memory, the Creature leans toward the lantern.', asset: avoid ? FEAR : STANDING, gaze: .9, tension: avoid ? .74 : .5, facing: 'right', mirrored: false, attentionTarget: 'lantern' };
  }
  if (state.stage === 'outside-arrival' || state.stage === 'outside-sensation') {
    return { id: 'outside-alert', emotion: emotional.tier === 'frightened' ? 'overwhelmed by the open world' : 'uneasy and curious', description: emotional.observation, asset: emotional.tier === 'frightened' ? FEAR : STANDING, gaze: -0.72, tension: emotional.intensity, facing: 'left', mirrored: true, attentionTarget: 'environment' };
  }
  if (state.stage === 'outside-response') {
    return { id: emotional.tier === 'frightened' ? 'hurt' : 'attentive', emotion: emotional.tier === 'frightened' ? 'guarded under the open sky' : 'watchful beneath the rain', description: emotional.observation, asset: emotional.tier === 'frightened' ? SPEAKING : STANDING, gaze: doctorGaze, tension: emotional.intensity, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'relationship' || state.stage === 'transition') {
    const hurt = emotional.tier === 'frightened' || emotional.tier === 'furious';
    return { id: hurt ? 'hurt' : 'calm', emotion: hurt ? 'hurt and guarded' : 'cautiously calm', description: emotional.observation, asset: hurt ? SPEAKING : STANDING, gaze: doctorGaze, tension: emotional.intensity, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: emotional.attentionTarget };
  }
  if (state.stage === 'first-contact-choice' || state.stage === 'accident-setup') {
    return { id: 'uncertain', emotion: 'curious and unsure', description: 'The Creature studies Victor’s face, waiting to learn what its maker is.', asset: STANDING, gaze: doctorGaze, tension: .54, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  if (state.stage === 'first-contact' || state.stage === 'doctor-introduction') {
    return { id: 'attentive', emotion: 'wary and attentive', description: 'The Creature follows Victor’s approach with its eyes and turns toward him.', asset: STANDING, gaze: doctorGaze, tension: .62, facing: doctorFacing, mirrored: doctorFacing === 'left', attentionTarget: 'doctor' };
  }
  return { id: 'standing', emotion: 'newly alive', description: 'The Creature stands under its own weight, drawing slow and uncertain breaths.', asset: STANDING, gaze: 0, tension: .4, facing: 'left', mirrored: false, attentionTarget: 'inward' };
}
