// ─── Core types for the MADE narrative engine ────────────────────────────────

export interface Traits {
  trust: number;      // 0–100  willingness to trust others
  empathy: number;    // 0–100  capacity for compassion
  fear: number;       // 0–100  perception of danger
  anger: number;      // 0–100  response to mistreatment
  selfWorth: number;  // 0–100  sense of personal value
}

export interface Memory {
  eventId: string;
  summary: string;         // short factual description
  tags: string[];          // e.g. ["kindness", "rejection"]
  timestamp: number;       // story-step index (not real time)
  facts?: MemoryFact[];    // optional deterministic, machine-queryable facts
}

export type MemoryFactKind = 'stimulus' | 'observation' | 'treatment' | 'behavior' | 'location';

export interface MemoryFact {
  kind: MemoryFactKind;
  subject: string;
  relation: string;
  object: string;
}

export interface Choice {
  id: string;
  text: string;
  traitChanges: Partial<Traits>;
  memoryRecord?: Omit<Memory, 'eventId' | 'timestamp'>;
  nextEventId: string;
}

export interface StoryEvent {
  id: string;
  narrativeText: string;
  locationImage?: string;        // relative path under /assets/
  creatureExpression?: string;   // 'neutral' | 'afraid' | 'angry' | 'hopeful' | 'sad'
  choices: Choice[];
  isEnding?: boolean;
  endingType?: EndingType;
}

export type EndingType = 'protector' | 'outcast' | 'avenger' | 'unfinished';

export interface GameState {
  currentEventId: string;
  traits: Traits;
  memories: Memory[];
  stepIndex: number;
  ended: boolean;
  endingType: EndingType | null;
  choiceHistory: string[]; // choice ids in order
}

export type GameScreen = 'title' | 'story' | 'ending';
