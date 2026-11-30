// ─── Fallback dialogue — used when AI service is unavailable ─────────────────
// These are prewritten responses that keep the game fully playable offline.

import type { EndingType } from '../engine/types';

/** Contextual fallback lines keyed by event ID. */
export const FALLBACK_DIALOGUE: Record<string, string[]> = {
  'event-01-awakening': [
    'I am... I am here. I think. Is that enough?',
    'Everything arrives at once and I cannot name any of it.',
    'You look at me as though I am a mistake. Am I?',
  ],
  'event-02-creator-flees': [
    'He ran. That is the first thing I learned about myself — that I am something to run from.',
    'The city sounds like it hates me already.',
    'I did nothing. And still, they scream.',
  ],
  'event-03-forest': [
    'The trees do not care what I look like. That is the kindest thing I have found.',
    'I watch them and I think: they do not know I exist. That almost feels safe.',
    'The music reaches through the wall. I have no name for what it does inside me.',
  ],
  'event-04-cottage': [
    'He called me friend. No one has ever called me anything good before.',
    'I tried to be careful. I tried to be small. It was not enough.',
    'The old man could not see my face. Perhaps that is why he was not afraid.',
  ],
  'event-05-road': [
    'The child is small. The water does not care about that.',
    'Last time I helped, it ended badly. But this is different. The child did nothing to me.',
    'I know what it is to be in danger with no one willing to reach for you.',
  ],
  'event-06-aftermath': [
    'Monster. Abomination. The words are accurate to them. I am beginning to wonder if they are accurate to me.',
    'I found his name in a letter. Victor Frankenstein. The man who made me and ran.',
    'The journal tells me things about myself I did not know. It is worse and better than I expected.',
  ],
  'event-07-confrontation': [
    'You look exhausted. Running from what you made must be tiring.',
    'You said I should not exist. I find that I disagree.',
    'I am here. We are here. That is what we have to work with now.',
  ],
  'event-08-decision': [
    'You agreed. And then you destroyed the agreement. I should not be surprised.',
    'I watched the candles. I counted them like days.',
    'What did you see when you looked through the window? What made you stop?',
  ],
  'event-09-resolve': [
    'He is dying. The man who made me is finally, actually mortal.',
    'I have been following him across the world. And now I do not know what I am following toward.',
    'The ice is very still. It seems to be listening.',
  ],
  'event-10-ending': [
    'He is gone. I am still here. That is something.',
    'The crew watches me like I will burn the ship. I might. I have not decided.',
    'What is north of here? I do not know. That feels right, somehow.',
  ],
};

/** Ending-specific dialogue. */
export const ENDING_DIALOGUE: Record<EndingType, string> = {
  protector:
    'The ice will hold me. The cold will not kill me. And somewhere ahead there are people who may yet need something I can give — not because they deserve it, not because I owe it to anyone, but because I am still capable of it. That is enough.',
  outcast:
    'I will go where there are no more faces to read, no more voices to mistake for kindness. The silence is honest. It has never promised me anything. I find I prefer that.',
  avenger:
    'He is dead and I am not done. The world showed me what it thinks of things like me. I intend to show it what things like me can do when we have nothing left to lose.',
  unfinished:
    'I do not know what I am yet. I have been a child, a monster, a friend, a threat, a grief, a question. What comes next — I will have to find out. That is terrifying. It might also be a beginning.',
};
