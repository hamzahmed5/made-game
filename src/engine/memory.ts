// ─── Memory management ────────────────────────────────────────────────────────

import type { Memory, Choice } from './types';

/** Maximum memories kept in state (oldest pruned first). */
const MAX_MEMORIES = 20;

/**
 * Record a memory from a choice if the choice provides one.
 * Returns the updated memories array.
 */
export function recordMemory(
  memories: Memory[],
  choice: Choice,
  stepIndex: number
): Memory[] {
  if (!choice.memoryRecord) return memories;

  const newMemory: Memory = {
    eventId: choice.nextEventId, // filed under destination event
    summary: choice.memoryRecord.summary,
    tags: choice.memoryRecord.tags,
    timestamp: stepIndex,
    facts: choice.memoryRecord.facts,
  };

  const updated = [...memories, newMemory];
  // Prune oldest if over limit
  return updated.length > MAX_MEMORIES
    ? updated.slice(updated.length - MAX_MEMORIES)
    : updated;
}

/** Filter memories relevant to a set of tags. */
export function getRelevantMemories(
  memories: Memory[],
  tags: string[]
): Memory[] {
  return memories.filter((m) =>
    m.tags.some((t) => tags.includes(t))
  );
}

/** Return the first canonical memory carrying a matching structured fact. */
export function findMemoryByFact(
  memories: Memory[],
  query: Partial<NonNullable<Memory['facts']>[number]>,
): Memory | undefined {
  return memories.find(memory => memory.facts?.some(fact =>
    (query.kind === undefined || fact.kind === query.kind)
    && (query.subject === undefined || fact.subject === query.subject)
    && (query.relation === undefined || fact.relation === query.relation)
    && (query.object === undefined || fact.object === query.object)
  ));
}

/** Idempotently append one factual memory by event id. */
export function addCanonicalMemoryOnce(memories: Memory[], memory: Memory): Memory[] {
  return memories.some(existing => existing.eventId === memory.eventId)
    ? memories
    : [...memories, memory];
}
