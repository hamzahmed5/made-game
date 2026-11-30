import type { CSSProperties } from 'react';
import { deriveCreaturePerformance } from '../engine/creaturePerformance';
import type { LabMissionState } from '../engine/labMission';

interface CreatureActorProps {
  state: LabMissionState;
  proximity: number;
  doctorX: number;
}

const BASE_ASSET = '/assets/generated/creature-reclined-v2.png';
const REACHING_ASSET = '/assets/generated/creature-reaching-v2.png';

export function CreatureActor({ state, proximity, doctorX }: CreatureActorProps) {
  const performance = deriveCreaturePerformance(state, proximity, doctorX - 72);
  const usesReachingPose = performance.id === 'reaching' || performance.id === 'comfort';
  const style = {
    '--creature-gaze': performance.gaze,
    '--creature-tension': performance.tension,
  } as CSSProperties;

  return (
    <figure
      className={`creature-actor performance-${performance.id}${performance.settled ? ' is-settled' : ' is-acute'}`}
      style={style}
      role="img"
      aria-label={`The Creature is ${performance.emotion}. ${performance.description}`}
    >
      <figcaption className="visually-hidden">{performance.description}</figcaption>
      <span className="creature-contact-shadow" aria-hidden="true" />
      <span className="creature-light creature-light-cold" aria-hidden="true" />
      <span className="creature-light creature-light-green" aria-hidden="true" />
      <div className="creature-raster-wrap" aria-hidden="true">
        <img className="creature-raster creature-raster-base" src={BASE_ASSET} alt="" draggable={false} />
        <img className={`creature-raster creature-raster-reaching${usesReachingPose ? ' active' : ''}`} src={REACHING_ASSET} alt="" draggable={false} />
        <span className="creature-breath-highlight" />
        <span className="creature-eye-glint left" />
        <span className="creature-eye-glint right" />
        <span className="restraint-strap restraint-strap-chest" />
        <span className="restraint-strap restraint-strap-wrist" />
      </div>
    </figure>
  );
}
