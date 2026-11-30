import type { CSSProperties } from 'react';
import type { OpeningState } from '../engine/opening';
import { deriveOpeningPerformance } from '../engine/openingPerformance';

interface Props { state: OpeningState; doctorX: number; creatureX: number; fireIgniting?: boolean }

export function OpeningCreatureActor({ state, doctorX, creatureX, fireIgniting = false }: Props) {
  const performance = deriveOpeningPerformance(state, doctorX - creatureX, fireIgniting);
  const style = {
    '--opening-gaze': performance.gaze,
    '--opening-tension': performance.tension,
  } as CSSProperties;
  return (
    <figure
      className={`opening-creature performance-${performance.id} looking-${performance.facing} attention-${performance.attentionTarget} ${performance.mirrored ? 'is-mirrored' : ''}`}
      style={style}
      data-attention={performance.attentionTarget}
      role="img"
      aria-label={`The Creature is ${performance.emotion}. ${performance.description}`}
    >
      <span className="opening-creature-shadow" aria-hidden="true" />
      <span className="opening-creature-rim" aria-hidden="true" />
      <div className="opening-creature-body" aria-hidden="true">
        <img src={performance.asset} alt="" draggable={false} />
        <span className="opening-creature-blink" />
      </div>
      <figcaption className="visually-hidden">{performance.description}</figcaption>
    </figure>
  );
}
