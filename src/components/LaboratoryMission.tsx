import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { chooseTreatment, completeMission, inspectObject, learnedLesson, objectiveFor, type LabMissionState, type Treatment } from '../engine/labMission';
import { CreatureActor } from './CreatureActor';

type Props = { state: LabMissionState; onChange: (state: LabMissionState) => void; onExit: () => void };

const objects = [
  { id: 'journal', label: 'Victor’s journal', x: 44, y: 80, markerX: 44, markerY: 65, hint: 'The ink is still wet. The last page describes a mind waiting for its first lesson.' },
  { id: 'tools', label: 'Surgical instruments', x: 83, y: 79, markerX: 83, markerY: 62, hint: 'Steel, thread, and forceps. Preparation is not compassion.' },
  { id: 'coil', label: 'Galvanic coil', x: 16, y: 78, markerX: 16, markerY: 45, hint: 'The copper rings thrum. One pull sends the storm into the body.' },
  { id: 'creature', label: 'The Creature', x: 72, y: 82, markerX: 72, markerY: 69, hint: 'Its new eyes search the room, then settle on the only face it knows.' },
];

export function LaboratoryMission({ state, onChange, onExit }: Props) {
  const [message, setMessage] = useState('The storm has arrived. Finish what you began.');
  const [developmentOpen, setDevelopmentOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const held = useRef(new Set<string>());
  const stateRef = useRef(state);
  stateRef.current = state;

  const nearest = useMemo(() => objects.map(object => ({ ...object, distance: Math.hypot(object.x - state.player.x, object.y - state.player.y) })).sort((a, b) => a.distance - b.distance)[0], [state.player]);
  const canInteract = nearest.distance < 13 && !['decision', 'reaction', 'complete'].includes(state.phase);

  const interact = useCallback((forcedId?: string) => {
    const target = forcedId ? objects.find(object => object.id === forcedId) : nearest;
    if (!target || (!forcedId && !canInteract)) return;
    if (forcedId && Math.hypot(target.x - state.player.x, target.y - state.player.y) >= 15) {
      setMessage('Move closer to examine it.');
      return;
    }
    onChange(inspectObject(state, target.id));
    setMessage(target.hint);
  }, [canInteract, nearest, onChange, state]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const target = event.target as HTMLElement;
      if (target.closest('button,input,textarea,select') || ['decision', 'reaction', 'complete'].includes(stateRef.current.phase)) return;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e'].includes(key)) event.preventDefault();
      if (key === 'e') interact(); else held.current.add(key);
    };
    const up = (event: KeyboardEvent) => held.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const timer = window.setInterval(() => {
      if (!held.current.size) { setMoving(false); return; }
      const current = stateRef.current;
      let { x, y } = current.player;
      const speed = 1.15;
      if (held.current.has('a') || held.current.has('arrowleft')) x -= speed;
      if (held.current.has('d') || held.current.has('arrowright')) x += speed;
      if (held.current.has('w') || held.current.has('arrowup')) y -= speed;
      if (held.current.has('s') || held.current.has('arrowdown')) y += speed;
      x = Math.max(7, Math.min(93, x)); y = Math.max(70, Math.min(89, y));
      if (x !== current.player.x || y !== current.player.y) {
        setMoving(true);
        onChange({ ...current, player: { x, y }, facing: x < current.player.x ? 'left' : x > current.player.x ? 'right' : current.facing });
      }
    }, 32);
    return () => { clearInterval(timer); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [interact, onChange]);

  const nudge = (dx: number, dy: number) => onChange({ ...state, player: { x: Math.max(7, Math.min(93, state.player.x + dx)), y: Math.max(70, Math.min(89, state.player.y + dy)) }, facing: dx < 0 ? 'left' : dx > 0 ? 'right' : state.facing });
  const decide = (treatment: Treatment) => { const next = chooseTreatment(state, treatment); onChange(next); setMessage(next.creatureLine); };
  const creatureDistance = Math.hypot(72 - state.player.x, 82 - state.player.y);
  const isPerformancePhase = ['decision', 'reaction', 'complete'].includes(state.phase);
  const cameraX = isPerformancePhase ? 72 : Math.max(24, Math.min(76, state.player.x));
  const sceneStyle = { '--camera-offset': `${-cameraX}%` } as CSSProperties;

  return (
    <main className={`lab-game phase-${state.phase} reaction-${state.treatment ?? 'none'}`} style={sceneStyle}>
      <div className="lab-backdrop" aria-hidden="true" />
      <section className="world" aria-label="Victor Frankenstein's laboratory">
        <div className="scene-art" aria-hidden="true" /><div className="rain-layer" aria-hidden="true" /><div className="storm-flash" aria-hidden="true" /><div className="chemical-bloom" aria-hidden="true" /><div className="candle-bloom" aria-hidden="true" /><div className="low-fog" aria-hidden="true" /><div className="foreground-occlusion" aria-hidden="true" />
        {objects.map(object => <button key={object.id} className={`hotspot hotspot-${object.id} ${state.inspected.includes(object.id) ? 'done' : ''} ${nearest.id === object.id && canInteract ? 'near' : ''}`} style={{ left: `${object.markerX}%`, top: `${object.markerY}%` }} onClick={() => interact(object.id)} aria-label={`Examine ${object.label}`}><span className="hotspot-glint" /><em>{object.label}</em></button>)}
        <div className="coil-energy" aria-hidden="true"><i /><i /><i /></div>
        <CreatureActor state={state} proximity={creatureDistance} doctorX={state.player.x} />
        <div className={`doctor-actor ${moving ? 'walking' : ''} facing-${state.facing}`} style={{ left: `${state.player.x}%`, top: `${state.player.y}%` }} role="img" aria-label="Dr. Victor Frankenstein"><span className="doctor-shadow" aria-hidden="true" /><img src="/assets/generated/doctor-victor-v2.png" alt="" draggable={false} /></div>
      </section>

      {canInteract && <button className="interact-prompt" onClick={() => interact()}><kbd>E</kbd><span>Examine</span><strong>{nearest.label}</strong></button>}

      <header className="mission-hud"><div className="brand-lockup"><b>MADE</b><span>Chapter I · The First Breath</span></div><div className="objective-plaque"><small>Current objective</small><strong>{objectiveFor(state.phase)}</strong></div><button className="journal-button" onClick={() => setDevelopmentOpen(!developmentOpen)}><span>Victor’s notes</span><b>Creature</b></button></header>
      <aside className="narrative-subtitle" aria-live="polite"><span className="speaker">{state.creatureLine ? 'The Creature' : 'Victor’s thoughts'}</span><p>{state.creatureLine || message}</p></aside>

      {state.phase === 'decision' && <section className="decision-overlay" role="dialog" aria-modal="true" aria-labelledby="decision-title"><div className="decision-copy"><small>Its first lesson will outlive this night</small><h2 id="decision-title">It wakes afraid.</h2><p>The Creature reaches toward you. What should it learn from its creator?</p></div><div className="decision-actions"><button onClick={() => decide('comfort')}><i>01</i><b>Stay beside it</b><span>Meet fear with warmth</span></button><button onClick={() => decide('command')}><i>02</i><b>Order it still</b><span>Teach obedience first</span></button><button onClick={() => decide('restrain')}><i>03</i><b>Tighten the restraints</b><span>Answer fear with control</span></button></div></section>}
      {state.phase === 'reaction' && <aside className="reaction-card" aria-live="polite"><small>The Creature remembers</small><h2>{learnedLesson(state.treatment)}</h2><blockquote>“{state.creatureLine}”</blockquote><button className="primary" onClick={() => onChange(completeMission(state))}>Seal this memory</button></aside>}
      {state.phase === 'complete' && <section className="completion" role="dialog" aria-modal="true"><small>Mission complete · The first breath</small><h2>{learnedLesson(state.treatment)}</h2><p>This memory is now part of the Creature. Later choices will build upon it.</p><button className="primary" onClick={onExit}>Close Victor’s journal</button></section>}
      {developmentOpen && <aside className="development-panel" aria-label="Victor's notes on the Creature"><button className="panel-close" onClick={() => setDevelopmentOpen(false)} aria-label="Close notes">×</button><small>Victor Frankenstein · Private observations</small><h2>The Creature</h2>{Object.entries(state.traits).map(([key, value]) => <div className="trait" key={key}><span>{key.replace(/([A-Z])/g, ' $1')}</span><i><b style={{ width: `${value}%` }} /></i><em>{value}</em></div>)}<p>{state.memories[0]?.summary ?? 'No formative memory has been sealed yet.'}</p></aside>}
      <div className="touch-controls" aria-label="Touch movement controls"><button type="button" aria-label="Move up" onClick={() => nudge(0, -4)}>▲</button><button type="button" aria-label="Move left" onClick={() => nudge(-4, 0)}>◀</button><button type="button" aria-label="Examine nearby object" onClick={() => interact()}>E</button><button type="button" aria-label="Move right" onClick={() => nudge(4, 0)}>▶</button><button type="button" aria-label="Move down" onClick={() => nudge(0, 4)}>▼</button></div>
    </main>
  );
}
