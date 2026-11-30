import type { CSSProperties } from 'react';
import type { EnvironmentalPuzzleState } from '../engine/environmentalPuzzle';
import { deriveEnvironmentalPuzzlePerformance } from '../engine/environmentalPuzzlePresentation';

export function EnvironmentalPuzzleCreatureActor({ state, resolving }: { state: EnvironmentalPuzzleState; resolving: boolean }) {
  const performance = deriveEnvironmentalPuzzlePerformance(state, resolving);
  const style = { left: `${performance.x}%`, '--opening-tension': performance.tension } as CSSProperties;
  return (
    <figure
      className={`opening-creature puzzle-creature performance-${performance.id} looking-${performance.facing} ${performance.mirrored ? 'is-mirrored' : ''}`}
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
