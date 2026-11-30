import type { CSSProperties } from 'react';
import type { SoundExperimentState } from '../engine/soundExperiment';
import { deriveSoundExperimentPerformance } from '../engine/soundExperimentPresentation';

export function SoundExperimentCreatureActor({ state, cycling }: { state: SoundExperimentState; cycling: boolean }) {
  const performance = deriveSoundExperimentPerformance(state, cycling);
  const style = {
    left: `${performance.x}%`,
    '--opening-tension': performance.tension,
  } as CSSProperties;
  return (
    <figure
      className={`opening-creature experiment-creature performance-${performance.id} looking-${performance.facing} ${performance.mirrored ? 'is-mirrored' : ''}`}
      style={style}
      data-performance={performance.id}
      role="img"
      aria-label={`The Creature is ${performance.emotion}. ${performance.description}`}
    >
      <span className="opening-creature-shadow" aria-hidden="true" />
      <span className="opening-creature-rim" aria-hidden="true" />
      <div className="opening-creature-body" aria-hidden="true"><img src={performance.asset} alt="" draggable={false} /><span className="opening-creature-blink" /></div>
      <figcaption className="visually-hidden">{performance.description}</figcaption>
    </figure>
  );
}
