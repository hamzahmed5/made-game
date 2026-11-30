import { deriveCreatureEmotion, deriveCreatureEmotionPortrait } from '../engine/openingEmotion';
import type { OpeningState } from '../engine/opening';

const visibleStages = new Set<OpeningState['stage']>([
  'glass-impact', 'fear', 'doctor-response', 'first-feeling',
  'fire-pain', 'fire-response', 'door-cooperation',
  'outside-arrival', 'lantern-recall', 'outside-sensation', 'outside-response', 'transition',
]);

export function CreatureTemperament({ state }: { state: OpeningState }) {
  if (!visibleStages.has(state.stage)) return null;
  const emotion = deriveCreatureEmotion(state);
  const portrait = deriveCreatureEmotionPortrait(state);
  return (
    <aside className={`temperament-instrument temperament-${emotion.tier} portrait-${portrait.id}`} data-emotion={emotion.tier} data-attention={emotion.attentionTarget} aria-live="polite" aria-labelledby="creature-temperament-label">
      <figure className="temperament-portrait">
        <img src={portrait.src} alt={`The fictional Creature appears ${portrait.description}.`} draggable={false} />
      </figure>
      <div className="temperament-copy"><small>The Creature · galvanic temperament</small><strong id="creature-temperament-label">{emotion.label}</strong><p>{emotion.observation}</p></div>
      <div className="temperament-pulse" aria-hidden="true"><i /><i /><i /><i /><i /></div>
    </aside>
  );
}
