// ─── Story events — MADE narrative content ───────────────────────────────────
// All branching is deterministic. No AI decides what happens next.

import type { StoryEvent } from '../engine/types';

export const STORY_EVENTS: Record<string, StoryEvent> = {

  // ── Awakening ───────────────────────────────────────────────────────────────
  'event-01-awakening': {
    id: 'event-01-awakening',
    narrativeText:
      'You open your eyes for the first time.\n\nThe world arrives in fragments — the smell of damp stone, the flicker of a candle, the cold weight of your own limbs. A man stands over you, his face pale with exhaustion and something else. Something that might be horror.\n\n"You are alive," he whispers, though he does not look pleased about it.\n\nYou try to speak. What comes out is not language — only a sound, low and uncertain, like a question asked in a tongue no one has named. You reach toward him.',
    locationImage: 'locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg',
    creatureExpression: 'neutral',
    choices: [
      {
        id: 'c01-reach',
        text: 'Reach toward him — you want to understand what you are.',
        traitChanges: { trust: 8, selfWorth: 5, fear: -5 },
        memoryRecord: {
          summary: 'You reached toward your creator with curiosity, not fear.',
          tags: ['creator', 'trust', 'awakening'],
        },
        nextEventId: 'event-02-creator-flees',
      },
      {
        id: 'c01-withdraw',
        text: 'Pull back — his expression frightens you.',
        traitChanges: { fear: 10, trust: -5, selfWorth: -5 },
        memoryRecord: {
          summary: 'Your creator\'s face of horror was your first sight. You pulled away.',
          tags: ['creator', 'fear', 'awakening'],
        },
        nextEventId: 'event-02-creator-flees',
      },
      {
        id: 'c01-speak',
        text: 'Force a sound — you need to hear your own voice.',
        traitChanges: { selfWorth: 8, empathy: 5 },
        memoryRecord: {
          summary: 'Your first act was to speak — to claim existence with sound.',
          tags: ['creator', 'selfWorth', 'awakening'],
        },
        nextEventId: 'event-02-creator-flees',
      },
    ],
  },

  // ── The Creator Flees ────────────────────────────────────────────────────────
  'event-02-creator-flees': {
    id: 'event-02-creator-flees',
    narrativeText:
      'He runs.\n\nThe door slams. The candle gutters in the draft. You are alone in a room that smells of iron and old paper, surrounded by the tools of your own creation — none of which you can name yet.\n\nYou find the door unlocked. Beyond it: a corridor, then stairs, then the cold open air of a city you have never seen. People pass. A woman catches your eye and screams. A child points and cries. A man picks up a stone.\n\nYou have been alive for less than an hour.',
    locationImage: 'locations/Gemini_Generated_Image_1q4ztp1q4ztp1q4z.jpg',
    creatureExpression: 'afraid',
    choices: [
      {
        id: 'c02-run',
        text: 'Run from the city into the wilderness.',
        traitChanges: { fear: 10, anger: 5, trust: -8 },
        memoryRecord: {
          summary: 'You fled the city as people screamed and threw stones at you.',
          tags: ['rejection', 'fear', 'city'],
        },
        nextEventId: 'event-03-forest',
      },
      {
        id: 'c02-stand',
        text: 'Stand your ground — you have done nothing wrong.',
        traitChanges: { selfWorth: 10, anger: 8, fear: -5 },
        memoryRecord: {
          summary: 'You refused to flee even as the city turned against you.',
          tags: ['rejection', 'courage', 'city'],
        },
        nextEventId: 'event-03-forest',
      },
      {
        id: 'c02-hide',
        text: 'Slip into the shadows and watch before moving.',
        traitChanges: { fear: 5, empathy: 8, trust: -3 },
        memoryRecord: {
          summary: 'You hid and observed humanity before daring to move among them.',
          tags: ['observation', 'fear', 'city'],
        },
        nextEventId: 'event-03-forest',
      },
    ],
  },

  // ── The Forest ───────────────────────────────────────────────────────────────
  'event-03-forest': {
    id: 'event-03-forest',
    narrativeText:
      'You find the forest at the edge of the city — dark, dense, indifferent to what you look like.\n\nFor weeks, you survive on roots and water from streams. You learn the names of things by watching and listening. Through a gap in the wall of a small cottage, you watch a family: an old man, a young woman, a young man. They are poor and kind and sad.\n\nYou begin to understand what kindness looks like before you have ever received it.\n\nOne evening, the old man sits alone and plays a simple melody on a wooden flute. It makes something move in your chest — something you have no word for yet.',
    locationImage: 'locations/Gemini_Generated_Image_5rfvhw5rfvhw5rfv.jpg',
    creatureExpression: 'hopeful',
    choices: [
      {
        id: 'c03-gather',
        text: 'Leave firewood at their door in the night — an anonymous gift.',
        traitChanges: { empathy: 12, selfWorth: 8, trust: 5 },
        memoryRecord: {
          summary: 'You left firewood for a kind family, your first act of generosity.',
          tags: ['kindness', 'family', 'hope'],
        },
        nextEventId: 'event-04-cottage',
      },
      {
        id: 'c03-listen',
        text: 'Stay hidden and keep learning — not yet ready to risk contact.',
        traitChanges: { empathy: 8, fear: 5, selfWorth: -3 },
        memoryRecord: {
          summary: 'You watched a kind family for weeks, learning about humanity in secret.',
          tags: ['observation', 'family', 'longing'],
        },
        nextEventId: 'event-04-cottage',
      },
      {
        id: 'c03-approach',
        text: 'Walk toward the cottage door. You are tired of hiding.',
        traitChanges: { selfWorth: 10, fear: 8, trust: 8 },
        memoryRecord: {
          summary: 'You tried to approach the cottage — hope overcoming fear.',
          tags: ['courage', 'family', 'rejection'],
        },
        nextEventId: 'event-04-cottage',
      },
    ],
  },

  // ── The Cottage ───────────────────────────────────────────────────────────────
  'event-04-cottage': {
    id: 'event-04-cottage',
    narrativeText:
      'The old man — blind, unhurried — does not flee when you speak to him.\n\nFor three days you talk. He asks your name. You have none. He asks where you came from. You say: from a table, from lightning, from a man who ran. He listens without horror. He calls you "friend."\n\nYou have never been called anything good before.\n\nThen his children return from town. The woman faints. The young man seizes a chair and swings it at you. The old man cries out for them to stop. You run before he is hurt because of you.',
    locationImage: 'locations/Gemini_Generated_Image_yk53o3yk53o3yk53.jpg',
    creatureExpression: 'sad',
    choices: [
      {
        id: 'c04-forgive',
        text: 'Forgive them — they were afraid, and fear is not evil.',
        traitChanges: { empathy: 15, anger: -10, trust: 5 },
        memoryRecord: {
          summary: 'The blind old man called you friend. His children attacked you in fear.',
          tags: ['kindness', 'rejection', 'family', 'forgiveness'],
        },
        nextEventId: 'event-05-road',
      },
      {
        id: 'c04-grieve',
        text: 'Grieve — this was the closest thing to belonging you had found.',
        traitChanges: { selfWorth: -8, fear: 8, empathy: 5, anger: 5 },
        memoryRecord: {
          summary: 'The old man\'s family drove you away. It broke something in you.',
          tags: ['rejection', 'grief', 'family', 'longing'],
        },
        nextEventId: 'event-05-road',
      },
      {
        id: 'c04-rage',
        text: 'Feel rage rise — you protected them and they repaid you with violence.',
        traitChanges: { anger: 15, trust: -12, empathy: -5 },
        memoryRecord: {
          summary: 'You were struck and chased away despite your goodwill. The rage began here.',
          tags: ['rejection', 'anger', 'betrayal', 'family'],
        },
        nextEventId: 'event-05-road',
      },
    ],
  },

  // ── The Road ──────────────────────────────────────────────────────────────────
  'event-05-road': {
    id: 'event-05-road',
    narrativeText:
      'You travel south, following a road toward Geneva — toward the man who made you.\n\nIn a village market, a child falls into a deep creek and cannot swim. Everyone around freezes. The child is small. The water is fast.\n\nYou are standing closer than anyone else.',
    locationImage: 'locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg',
    creatureExpression: 'neutral',
    choices: [
      {
        id: 'c05-save',
        text: 'Jump in and pull the child out.',
        traitChanges: { empathy: 15, selfWorth: 12, trust: 8 },
        memoryRecord: {
          summary: 'You saved a drowning child. The villagers still chased you away afterward.',
          tags: ['heroism', 'rejection', 'compassion', 'road'],
        },
        nextEventId: 'event-06-aftermath',
      },
      {
        id: 'c05-hesitate',
        text: 'Hesitate — last time you helped, it ended badly.',
        traitChanges: { fear: 10, selfWorth: -8, empathy: -5, anger: 5 },
        memoryRecord: {
          summary: 'You hesitated when a child needed help, paralysed by fear of rejection.',
          tags: ['hesitation', 'guilt', 'fear', 'road'],
        },
        nextEventId: 'event-06-aftermath',
      },
      {
        id: 'c05-call',
        text: 'Shout to alert the adults, then wade in.',
        traitChanges: { empathy: 10, selfWorth: 8, trust: 5, fear: 5 },
        memoryRecord: {
          summary: 'You called for help and acted together with the village to save the child.',
          tags: ['cooperation', 'compassion', 'road'],
        },
        nextEventId: 'event-06-aftermath',
      },
    ],
  },

  // ── Aftermath ────────────────────────────────────────────────────────────────
  'event-06-aftermath': {
    id: 'event-06-aftermath',
    narrativeText:
      'Whether you saved the child or not, the village remembers only your face.\n\nA mob forms. Torches. Voices. Words you understand perfectly now — monster, abomination, it.\n\nYou escape into the dark. Hours later, by a river, you find a leather satchel someone dropped — inside: a journal, dry bread, and a letter addressed to Victor Frankenstein. The letter is from someone named Walton, asking Victor to come north. You recognise your creator\'s name.\n\nYou know where he is.',
    locationImage: 'locations/Gemini_Generated_Image_1q4ztp1q4ztp1q4z.jpg',
    creatureExpression: 'angry',
    choices: [
      {
        id: 'c06-read',
        text: 'Read the journal — perhaps it will explain what you are.',
        traitChanges: { empathy: 8, selfWorth: 5, fear: -5 },
        memoryRecord: {
          summary: 'You found a journal and read it — seeking knowledge, not revenge.',
          tags: ['knowledge', 'identity', 'journal'],
        },
        nextEventId: 'event-07-confrontation',
      },
      {
        id: 'c06-burn',
        text: 'Burn the letter — if Victor wants to live quietly, let him wonder.',
        traitChanges: { anger: 10, trust: -8, selfWorth: 8 },
        memoryRecord: {
          summary: 'You burned the letter that could have led Victor north. Power felt good.',
          tags: ['control', 'anger', 'creator'],
        },
        nextEventId: 'event-07-confrontation',
      },
      {
        id: 'c06-follow',
        text: 'Follow the trail north — you need to face your creator.',
        traitChanges: { selfWorth: 10, anger: 8, fear: 5 },
        memoryRecord: {
          summary: 'You tracked your creator north, determined to confront him.',
          tags: ['creator', 'determination', 'north'],
        },
        nextEventId: 'event-07-confrontation',
      },
    ],
  },

  // ── The Confrontation ────────────────────────────────────────────────────────
  'event-07-confrontation': {
    id: 'event-07-confrontation',
    narrativeText:
      'You find Victor on a glacier, grey-faced and hollow-eyed, as if he has been running from you as long as you have been chasing him.\n\n"You should not exist," he says. Not cruelly. Almost sadly.\n\n"And yet I do," you answer.\n\nSilence stretches between you, long and cold. He asks what you want. The question surprises you both.',
    locationImage: 'locations/Gemini_Generated_Image_5rfvhw5rfvhw5rfv.jpg',
    creatureExpression: 'afraid',
    choices: [
      {
        id: 'c07-companion',
        text: 'Tell him: I want a companion — someone made like me.',
        traitChanges: { selfWorth: 10, trust: 8, empathy: 5, anger: -8 },
        memoryRecord: {
          summary: 'You asked your creator for a companion — not revenge, but belonging.',
          tags: ['creator', 'longing', 'belonging', 'companion'],
        },
        nextEventId: 'event-08-decision',
      },
      {
        id: 'c07-accountability',
        text: 'Tell him: I want you to understand what you have done.',
        traitChanges: { selfWorth: 12, anger: 5, empathy: 8 },
        memoryRecord: {
          summary: 'You demanded your creator acknowledge his responsibility — not revenge.',
          tags: ['creator', 'accountability', 'justice'],
        },
        nextEventId: 'event-08-decision',
      },
      {
        id: 'c07-threaten',
        text: 'Tell him: I want him to suffer the way I have suffered.',
        traitChanges: { anger: 15, trust: -15, empathy: -8, selfWorth: -5 },
        memoryRecord: {
          summary: 'You threatened your creator with suffering. The line crossed.',
          tags: ['creator', 'anger', 'threat', 'darkness'],
        },
        nextEventId: 'event-08-decision',
      },
    ],
  },

  // ── The Decision ─────────────────────────────────────────────────────────────
  'event-08-decision': {
    id: 'event-08-decision',
    narrativeText:
      'Victor listens. He paces. He argues with himself in a voice barely above a whisper.\n\nThen he agrees — to try. He will build a companion for you. Not out of kindness, but out of fear, and perhaps out of guilt.\n\nMonths pass. You wait at the edge of his new laboratory, watching candles burn to stubs. Then one night, through the window, you see him tear apart the half-finished form.\n\nHe changes his mind. He looks out the window directly at you.',
    locationImage: 'locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg',
    creatureExpression: 'angry',
    choices: [
      {
        id: 'c08-grieve',
        text: 'Walk away — grief is heavier than rage, and you choose to carry it.',
        traitChanges: { anger: -10, empathy: 10, selfWorth: 5, fear: 5 },
        memoryRecord: {
          summary: 'Victor destroyed his promise. You walked away with grief, not violence.',
          tags: ['betrayal', 'grief', 'choice', 'restraint'],
        },
        nextEventId: 'event-09-resolve',
      },
      {
        id: 'c08-vow',
        text: 'Make a vow: he will know loss the way you do.',
        traitChanges: { anger: 20, trust: -15, empathy: -10, selfWorth: -5 },
        memoryRecord: {
          summary: 'Victor betrayed his promise. You vowed he would suffer as you have.',
          tags: ['betrayal', 'vow', 'darkness', 'revenge'],
        },
        nextEventId: 'event-09-resolve',
      },
      {
        id: 'c08-confront',
        text: 'Go inside and demand an explanation — not violence, but truth.',
        traitChanges: { selfWorth: 10, anger: 5, empathy: 5, trust: -5 },
        memoryRecord: {
          summary: 'You confronted Victor face to face after his betrayal — demanding truth.',
          tags: ['betrayal', 'confrontation', 'accountability'],
        },
        nextEventId: 'event-09-resolve',
      },
    ],
  },

  // ── Resolve ───────────────────────────────────────────────────────────────────
  'event-09-resolve': {
    id: 'event-09-resolve',
    narrativeText:
      'Time passes.\n\nVictor flees north with the explorer Walton. You follow across ice and water, through cold that does not kill you but would kill any person who loved you.\n\nYou find Walton\'s ship locked in the ice. Victor is dying in a berth below. He asks to see you one last time.\n\nYou stand at the threshold. The ship creaks. The ice groans. The world waits.',
    locationImage: 'locations/Gemini_Generated_Image_yk53o3yk53o3yk53.jpg',
    creatureExpression: 'sad',
    choices: [
      {
        id: 'c09-forgive',
        text: 'Go in and sit with him — he is dying and he is still the only person who knows what you are.',
        traitChanges: { empathy: 15, selfWorth: 10, anger: -15, trust: 10 },
        memoryRecord: {
          summary: 'You sat with your dying creator. You forgave not for him, but for yourself.',
          tags: ['creator', 'forgiveness', 'ending', 'north'],
        },
        nextEventId: 'event-10-ending',
      },
      {
        id: 'c09-speak-then-leave',
        text: 'Speak your piece — tell him what his choices cost — then leave.',
        traitChanges: { selfWorth: 15, empathy: 5, anger: -5 },
        memoryRecord: {
          summary: 'You spoke your truth to your dying creator, then turned and walked away.',
          tags: ['creator', 'truth', 'resolution', 'north'],
        },
        nextEventId: 'event-10-ending',
      },
      {
        id: 'c09-watch',
        text: 'Stay at the threshold — neither entering nor leaving.',
        traitChanges: { fear: 10, selfWorth: -5, anger: -5 },
        memoryRecord: {
          summary: 'You could not enter and could not leave. You stood in between.',
          tags: ['creator', 'ambivalence', 'north', 'ending'],
        },
        nextEventId: 'event-10-ending',
      },
    ],
  },

  // ── Ending trigger ───────────────────────────────────────────────────────────
  'event-10-ending': {
    id: 'event-10-ending',
    narrativeText:
      'Victor is gone.\n\nWalton stands on deck, staring at you, waiting to see what you do next. The ice stretches in every direction. The ship\'s crew watches from the railing.\n\nFor the first time in your life, nothing is pursuing you. Nothing is demanding anything of you. The world holds its breath.\n\nYou think about everything that brought you here. Every door that opened. Every door that closed. Every stone. Every candle. Every word.\n\nWhat happens next is yours to decide.',
    locationImage: 'locations/Gemini_Generated_Image_5rfvhw5rfvhw5rfv.jpg',
    creatureExpression: 'neutral',
    isEnding: true,
    choices: [
      {
        id: 'c10-north',
        text: 'Walk north, into the ice — whatever comes next, you face it alone.',
        traitChanges: {},
        nextEventId: 'ENDING',
      },
    ],
  },
};

/** Starting event ID */
export const START_EVENT_ID = 'event-01-awakening';
