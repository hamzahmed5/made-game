import type { OpeningState } from './opening';

export type CreatureEmotionTier = 'calm' | 'alert' | 'frightened' | 'furious';
export type CreatureAttentionTarget = 'doctor' | 'broken-glass' | 'fire' | 'door' | 'lantern' | 'environment' | 'inward';
export type CreatureDialogueCadence = 'silent' | 'halting' | 'primitive' | 'guarded';
export type CreaturePortraitEmotion = 'calm' | 'curiosity' | 'fear' | 'sorrow' | 'anger' | 'hope';

export interface CreatureEmotionPortrait {
  id: CreaturePortraitEmotion;
  src: string;
  description: string;
}

export interface CreatureEmotionalState {
  tier: CreatureEmotionTier;
  label: string;
  observation: string;
  attentionTarget: CreatureAttentionTarget;
  intensity: number;
  idle: 'slow-breath' | 'watchful' | 'recoil' | 'braced';
  dialogueCadence: CreatureDialogueCadence;
}

const result = (
  tier: CreatureEmotionTier,
  attentionTarget: CreatureAttentionTarget,
  observation: string,
  intensity: number,
  idle: CreatureEmotionalState['idle'],
  dialogueCadence: CreatureDialogueCadence,
): CreatureEmotionalState => ({ tier, label: tier === 'calm' ? 'Dormant · Calm' : tier === 'alert' ? 'Uneasy · Alert' : tier === 'frightened' ? 'Agitated · Frightened' : 'Furious · Unleashed', observation, attentionTarget, intensity, idle, dialogueCadence });

export function deriveCreatureEmotion(state: OpeningState): CreatureEmotionalState {
  if (state.stage === 'glass-impact' || state.stage === 'fear') {
    return result('frightened', 'broken-glass', 'Sudden sound overrides every earlier lesson. Attention fixes on the shattered retort.', .98, 'recoil', 'halting');
  }
  if (state.stage === 'fire-lesson') {
    return result('alert', 'fire', 'The Creature watches Victor’s hands and the small light that answers them.', .6, 'watchful', 'silent');
  }
  if (state.stage === 'fire-pain') {
    return result('frightened', 'fire', 'Pain gives the flame a permanent meaning before language can name it.', .9, 'recoil', 'halting');
  }
  if (state.stage === 'fire-response') {
    return result('frightened', 'doctor', 'The burn is over. The Creature now watches what Victor does with its pain.', .76, 'braced', 'halting');
  }
  if (state.stage === 'door-cooperation') {
    if (state.doorOutcome === 'refuse') return result('frightened', 'door', 'The request meets remembered harm. The Creature keeps its strength for itself.', .74, 'braced', 'guarded');
    if (state.doorOutcome === 'cooperate') return result('alert', 'door', 'Trust turns Victor’s request into a problem they can face together.', .45, 'watchful', 'primitive');
    return result('alert', 'door', 'The Creature waits to see the mechanism used before risking its hands.', .58, 'watchful', 'silent');
  }
  if (state.stage === 'lantern-recall') {
    return state.fireRecall === 'avoid'
      ? result('alert', 'lantern', 'A new flame recalls an old pain. The Creature chooses distance before Victor can command it.', .68, 'braced', 'primitive')
      : result('alert', 'lantern', 'The light is unfamiliar. Without a memory of pain, curiosity still draws the Creature near.', .56, 'watchful', 'silent');
  }
  if (state.stage === 'outside-arrival') {
    return result('alert', 'environment', 'Rain, wind, and open distance arrive before the Creature has words for them.', .72, 'watchful', 'silent');
  }
  if (state.stage === 'outside-sensation' || state.stage === 'outside-response') {
    const severe = state.traits.fear >= 70 || state.traits.trust < 28 || state.traits.anger >= 30;
    return severe
      ? result('frightened', 'environment', 'The open sky feels without walls; old fear makes every sound a possible wound.', .84, 'braced', 'halting')
      : result('alert', 'environment', 'Trust tempers fear. The Creature studies rain as something unknown rather than hostile.', .58, 'watchful', 'primitive');
  }
  if (state.traits.anger >= 70 && state.traits.trust < 25) {
    return result('furious', 'doctor', 'Fear has hardened into an extreme defensive state. The Creature expects harm.', .95, 'braced', 'guarded');
  }
  if (state.stage === 'creation') return result('calm', 'inward', 'Breath, weight, and light are the whole of its new world.', .28, 'slow-breath', 'silent');
  if (state.stage === 'doctor-introduction' || state.stage === 'first-contact' || state.stage === 'first-contact-choice' || state.stage === 'accident-setup') {
    return result('alert', 'doctor', 'The Creature watches its maker and measures the distance between them.', .55, 'watchful', 'silent');
  }
  if (state.stage === 'doctor-response') return result('frightened', 'doctor', 'The danger has passed; now the Creature reads Victor for what fear will mean.', .79, 'braced', 'halting');
  if (state.stage === 'first-feeling' || state.stage === 'first-communication' || state.stage === 'communication-response') {
    const guarded = state.doctorResponse === 'anger' || state.doctorResponse === 'distance' || state.traits.fear >= 72;
    return guarded
      ? result('frightened', 'doctor', 'Words come slowly because Victor has become part of the danger it is trying to name.', .69, 'braced', 'halting')
      : result('alert', 'doctor', 'Fear remains, but trust makes room for the Creature’s first attempt at language.', .48, 'watchful', 'primitive');
  }
  if (state.stage === 'relationship' || state.stage === 'exterior-threshold' || state.stage === 'transition') {
    if (state.traits.fear >= 75 || state.traits.trust < 25) return result('frightened', 'doctor', 'The Creature follows, but keeps its body ready to retreat.', .7, 'braced', 'guarded');
    if (state.traits.trust >= 55 && state.traits.fear <= 55) return result('calm', 'doctor', 'Breathing steadies in Victor’s presence. Trust is fragile, but now it exists.', .32, 'slow-breath', 'primitive');
  }
  return result('alert', 'doctor', 'The Creature remains watchful while experience settles into memory.', .5, 'watchful', 'primitive');
}

const PORTRAITS: Record<CreaturePortraitEmotion, CreatureEmotionPortrait> = {
  calm: { id: 'calm', src: '/assets/generated/emotion/creature-calm.png', description: 'calm and watchful' },
  curiosity: { id: 'curiosity', src: '/assets/generated/emotion/creature-curiosity.png', description: 'alert with cautious curiosity' },
  fear: { id: 'fear', src: '/assets/generated/emotion/creature-fear.png', description: 'frightened and braced' },
  sorrow: { id: 'sorrow', src: '/assets/generated/emotion/creature-sorrow.png', description: 'quietly sorrowful' },
  anger: { id: 'anger', src: '/assets/generated/emotion/creature-anger.png', description: 'angry with controlled resolve' },
  hope: { id: 'hope', src: '/assets/generated/emotion/creature-hope.png', description: 'cautiously hopeful' },
};

export function deriveCreatureEmotionPortrait(state: OpeningState): CreatureEmotionPortrait {
  const emotion = deriveCreatureEmotion(state);
  const immediateFear = emotion.attentionTarget === 'broken-glass' || state.stage === 'fire-pain' || state.stage === 'fire-response';
  if (emotion.tier === 'furious' || state.traits.anger >= 55) return PORTRAITS.anger;
  if (immediateFear) return PORTRAITS.fear;
  if (emotion.tier === 'calm') {
    return state.traits.trust >= 55 && state.traits.empathy >= 55 && state.traits.fear <= 55 ? PORTRAITS.hope : PORTRAITS.calm;
  }
  if (state.traits.selfWorth <= 25 && state.traits.trust < 25) return PORTRAITS.sorrow;
  if (emotion.tier === 'frightened') return PORTRAITS.fear;
  if (state.traits.trust >= 55 && state.traits.empathy >= 55 && state.traits.fear <= 55) return PORTRAITS.hope;
  return PORTRAITS.curiosity;
}

export function outsideFeelingLine(state: OpeningState): string {
  const emotion = deriveCreatureEmotion({ ...state, stage: 'outside-sensation' });
  return emotion.tier === 'frightened'
    ? 'Sky... no walls. It strikes everywhere.'
    : 'Water from sky... cold. Not pain. More?';
}
