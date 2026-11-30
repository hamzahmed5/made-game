// ─── Ending determination — explicit rules, no AI delegation ─────────────────

import type { Traits, EndingType } from './types';

/**
 * Determine the ending based on final trait values.
 *
 * Rules (evaluated in priority order):
 * 1. Protector:   empathy >= 65 AND selfWorth >= 55 AND anger < 60
 * 2. Avenger:     anger >= 70 AND trust <= 35
 * 3. Outcast:     fear >= 65 AND selfWorth <= 40
 * 4. Unfinished:  fallback when no other threshold is clearly met
 */
export function determineEnding(traits: Traits): EndingType {
  if (
    traits.empathy >= 65 &&
    traits.selfWorth >= 55 &&
    traits.anger < 60
  ) {
    return 'protector';
  }

  if (traits.anger >= 70 && traits.trust <= 35) {
    return 'avenger';
  }

  if (traits.fear >= 65 && traits.selfWorth <= 40) {
    return 'outcast';
  }

  return 'unfinished';
}

export const ENDING_DATA: Record<
  EndingType,
  { title: string; subtitle: string; description: string; color: string }
> = {
  protector: {
    title: 'The Protector',
    subtitle: 'From suffering, compassion.',
    description:
      'Despite every wound the world inflicted, the Creature chose to shield those who could not protect themselves. It did not forget its pain — it carried it gently, like a lantern in the dark, so others would not have to stumble alone.',
    color: '#4a7c59',
  },
  outcast: {
    title: 'The Outcast',
    subtitle: 'The world has no room for me.',
    description:
      'The Creature withdrew into silence, retreating from a world that refused to understand it. Neither monster nor man, it found a kind of hollow peace in solitude — present but invisible, alive but apart.',
    color: '#5c5c8a',
  },
  avenger: {
    title: 'The Avenger',
    subtitle: 'You made me this.',
    description:
      'Resentment hardened into resolve. Every rejection, every cruelty, every moment of indifference became fuel. The Creature did not choose this path — the world paved it, stone by stone, and called it justice.',
    color: '#8b1a1a',
  },
  unfinished: {
    title: 'The Unfinished',
    subtitle: 'The story is not over.',
    description:
      'The Creature stands at a threshold, neither defined by its suffering nor by its compassion. Its identity remains unwritten — a question the world asked and never waited to hear answered. What it becomes next is still possible.',
    color: '#6b5a3e',
  },
};
