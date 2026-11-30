// ─── Trait management — deterministic, clamped, testable ──────────────────────

import type { Traits } from './types';

export const INITIAL_TRAITS: Traits = {
  trust: 50,
  empathy: 50,
  fear: 50,
  anger: 50,
  selfWorth: 50,
};

/** Clamp a value to the valid [0, 100] trait range. */
export function clamp(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/**
 * Apply a delta object to the current traits.
 * Each provided key is updated; missing keys are unchanged.
 * All results are clamped to [0, 100].
 */
export function applyTraitChanges(
  current: Traits,
  changes: Partial<Traits>
): Traits {
  return {
    trust: clamp(current.trust + (changes.trust ?? 0)),
    empathy: clamp(current.empathy + (changes.empathy ?? 0)),
    fear: clamp(current.fear + (changes.fear ?? 0)),
    anger: clamp(current.anger + (changes.anger ?? 0)),
    selfWorth: clamp(current.selfWorth + (changes.selfWorth ?? 0)),
  };
}

/** Human-readable label for trait display (keeps numbers hidden by default). */
export function traitLabel(value: number): string {
  if (value >= 80) return 'Very High';
  if (value >= 60) return 'High';
  if (value >= 40) return 'Moderate';
  if (value >= 20) return 'Low';
  return 'Very Low';
}
