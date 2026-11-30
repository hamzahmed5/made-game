import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  moveOpeningPlayer, reduceOpening, relationshipSummary,
  type OpeningAction, type OpeningState,
} from '../engine/opening';
import { outsideFeelingLine } from '../engine/openingEmotion';
import { OPENING_LOCATIONS, presentationForStage, restartOpeningStage } from '../engine/openingPresentation';
import { playBurnerIgnition, playDoorMechanism, playExteriorGust, playGlassShatter } from '../services/openingAudio';
import { CreatureTemperament } from './CreatureTemperament';
import { OpeningCreatureActor } from './OpeningCreatureActor';
import { OpeningMenu } from './OpeningMenu';

type Props = { state: OpeningState; onChange: (state: OpeningState) => void; onSave: () => void; onExit: () => void; onBeginExperiment: () => void };

function ChoicePanel({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <section className="opening-choice-panel" role="dialog" aria-modal="true" aria-labelledby="opening-choice-title"><small>{eyebrow}</small><h2 id="opening-choice-title">{title}</h2><div className="opening-choice-actions">{children}</div></section>;
}
function ChoiceButton({ index, title, detail, onClick }: { index: string; title: string; detail: string; onClick: () => void }) {
  return <button onClick={onClick}><i>{index}</i><b>{title}</b><span>{detail}</span></button>;
}

function MnemonicTrace({ label, fact, detail }: { label: string; fact: string; detail: string }) {
  return <aside className="mnemonic-trace" aria-live="polite"><small>{label}</small><strong>{fact}</strong><p>{detail}</p><i aria-hidden="true" /></aside>;
}

export function OpeningExperience({ state, onChange, onSave, onExit, onBeginExperiment }: Props) {
  const presentation = presentationForStage(state.stage);
  const location = OPENING_LOCATIONS[presentation.locationId];
  const [message, setMessage] = useState(presentation.thought);
  const [notesOpen, setNotesOpen] = useState(false);
  const [moving, setMoving] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [fireIgniting, setFireIgniting] = useState(false);
  const [doorResolving, setDoorResolving] = useState(false);
  const held = useRef(new Set<string>());
  const actionTimer = useRef<number | null>(null);
  const gameRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const cancelPendingAction = useCallback(() => {
    if (actionTimer.current !== null) {
      window.clearTimeout(actionTimer.current);
      actionTimer.current = null;
    }
    setFireIgniting(false);
    setDoorResolving(false);
  }, []);

  const openMenu = useCallback(() => {
    cancelPendingAction();
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    held.current.clear(); setMoving(false); setSaveConfirmed(false); setNotesOpen(false); setMenuOpen(true);
  }, [cancelPendingAction]);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    window.requestAnimationFrame(() => {
      const previous = restoreFocusRef.current;
      if (previous?.isConnected && previous !== document.body && previous !== gameRef.current) previous.focus();
      else if (menuTriggerRef.current?.isConnected) menuTriggerRef.current.focus();
      else gameRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    setMessage(presentation.thought); setSaveConfirmed(false);
    if (actionTimer.current !== null) { window.clearTimeout(actionTimer.current); actionTimer.current = null; }
    if (state.stage !== 'fire-lesson') setFireIgniting(false);
    if (state.stage !== 'door-cooperation') setDoorResolving(false);
  }, [presentation.thought, state.stage]);
  useEffect(() => () => { if (actionTimer.current !== null) window.clearTimeout(actionTimer.current); }, []);
  const dispatch = useCallback((action: OpeningAction) => onChange(reduceOpening(stateRef.current, action)), [onChange]);
  const target = useMemo(() => presentation.interaction ?? null, [presentation]);
  const distance = target ? Math.hypot(target.x - state.player.x, target.y - state.player.y) : Infinity;
  const canInteract = !!target && distance < target.radius;

  const interact = useCallback(() => {
    const current = stateRef.current;
    if (menuOpen || fireIgniting || doorResolving) return;
    const currentTarget = presentationForStage(current.stage).interaction;
    if (!currentTarget) return;
    if (Math.hypot(currentTarget.x - current.player.x, currentTarget.y - current.player.y) >= currentTarget.radius) { setMessage(currentTarget.farMessage); return; }
    if (currentTarget.action.type === 'trigger-accident') playGlassShatter();
    if (currentTarget.action.type === 'demonstrate-fire') {
      playBurnerIgnition();
      setFireIgniting(true);
      setMessage('The burner catches. Its eyes leave Victor’s hand and find the flame.');
      actionTimer.current = window.setTimeout(() => {
        actionTimer.current = null;
        dispatch(currentTarget.action);
      }, 900);
      return;
    }
    dispatch(currentTarget.action);
  }, [dispatch, doorResolving, fireIgniting, menuOpen]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const element = event.target as HTMLElement;
      if (key === 'escape') { event.preventDefault(); held.current.clear(); setMoving(false); if (menuOpen) closeMenu(); else openMenu(); return; }
      const currentPresentation = presentationForStage(stateRef.current.stage);
      const gameplayKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e'];
      const menuTriggerHasFocus = Boolean(element.closest('.opening-menu-trigger'));
      const focusedControl = Boolean(element.closest('button,input,textarea,select'));
      if ((focusedControl && !(menuTriggerHasFocus && gameplayKeys.includes(key))) || menuOpen || fireIgniting || doorResolving || currentPresentation.movement === 'locked') return;
      if (gameplayKeys.includes(key)) event.preventDefault();
      if (key === 'e') interact(); else held.current.add(key);
    };
    const up = (event: KeyboardEvent) => held.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const timer = window.setInterval(() => {
      if (!held.current.size || menuOpen || presentationForStage(stateRef.current.stage).movement === 'locked') { setMoving(false); return; }
      const current = stateRef.current; let { x, y } = current.player; const speed = 1.05;
      if (held.current.has('a') || held.current.has('arrowleft')) x -= speed;
      if (held.current.has('d') || held.current.has('arrowright')) x += speed;
      if (held.current.has('w') || held.current.has('arrowup')) y -= speed;
      if (held.current.has('s') || held.current.has('arrowdown')) y += speed;
      if (x !== current.player.x || y !== current.player.y) { setMoving(true); onChange(moveOpeningPlayer(current, x, y)); }
    }, 32);
    return () => { window.clearInterval(timer); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [closeMenu, doorResolving, fireIgniting, interact, menuOpen, onChange, openMenu]);

  useEffect(() => {
    if (!menuOpen || !gameRef.current) return;
    const background = Array.from(gameRef.current.children).filter(child => !child.classList.contains('opening-menu-layer'));
    background.forEach(child => child.setAttribute('inert', ''));
    return () => background.forEach(child => child.removeAttribute('inert'));
  }, [menuOpen]);

  const nudge = (dx: number, dy: number) => {
    if (presentation.movement === 'locked' || menuOpen || fireIgniting || doorResolving) return;
    onChange(moveOpeningPlayer(state, state.player.x + dx, state.player.y + dy));
  };
  const cameraX = presentation.camera === 'follow-doctor' || presentation.camera === 'apparatus' || presentation.camera === 'fire' || presentation.camera === 'threshold'
    ? Math.max(34, Math.min(67, state.player.x - 4)) : presentation.cameraX;
  const doctorX = presentation.movement === 'authored' ? state.player.x : (presentation.doctorBlockingX ?? state.player.x);
  const doctorY = presentation.movement === 'authored' ? state.player.y : presentation.floorY;
  const creatureX = state.stage === 'exterior-threshold'
    ? state.followOutcome === 'cooperate'
      ? Math.max(53, Math.min(72, doctorX - 14))
      : state.followOutcome === 'refuse'
        ? 45
        : Math.max(50, Math.min(62, doctorX - 22))
    : presentation.creatureX;
  const sceneStyle = {
    '--camera-offset': `${-cameraX}%`, '--opening-creature-x': `${creatureX}%`, '--opening-floor-y': `${presentation.floorY}%`,
    '--opening-background': `url('${location.backgroundAsset}')`,
  } as CSSProperties;
  const subtitle = state.creatureLine || message;
  const speaker = state.creatureLine ? 'The Creature' : 'Victor’s thoughts';
  const restartStage = () => { cancelPendingAction(); held.current.clear(); setMoving(false); onChange(restartOpeningStage(state)); setMessage('This beat begins again. What came before remains remembered.'); closeMenu(); };
  const saveAndContinue = () => { onSave(); setSaveConfirmed(true); };
  const exitToTitle = () => { cancelPendingAction(); held.current.clear(); setMoving(false); onExit(); };
  const resolveDoor = () => {
    if (doorResolving || !state.doorOutcome) return;
    playDoorMechanism();
    setDoorResolving(true);
    setMessage(state.doorOutcome === 'cooperate' ? 'Two bodies take the weight. The iron rises.' : state.doorOutcome === 'hesitate' ? 'Victor turns the crank once. The Creature watches—then adds its hand.' : 'The Creature stays back. Victor works the manual crank alone.');
    actionTimer.current = window.setTimeout(() => {
      actionTimer.current = null;
      playExteriorGust();
      dispatch({ type: 'resolve-door' });
    }, 1500);
  };
  const committedOutside = state.outsideResponse && state.choiceHistory.includes(`outside:${state.outsideResponse}`) ? state.outsideResponse : null;

  return (
    <main ref={gameRef} tabIndex={-1}
      className={`lab-game opening-game opening-stage-${state.stage} ${location.sceneClass} camera-${presentation.camera} panel-${presentation.panelSide ?? 'left'} ${menuOpen ? 'is-paused' : ''} ${fireIgniting ? 'fire-is-igniting' : ''} ${doorResolving ? 'door-is-resolving' : ''} ${state.doorOutcome ? `door-outcome-${state.doorOutcome}` : ''}`}
      style={sceneStyle} data-stage={state.stage} data-location={presentation.locationId} data-attention={presentation.attentionTarget}>
      <div className="lab-backdrop" aria-hidden="true" />
      <section className="world opening-world" aria-label={location.label}>
        <div className="scene-art" aria-hidden="true" /><div className="rain-layer" aria-hidden="true" /><div className="storm-flash" aria-hidden="true" /><div className="chemical-bloom" aria-hidden="true" /><div className="candle-bloom" aria-hidden="true" /><div className="low-fog" aria-hidden="true" /><div className="opening-accident-flash" aria-hidden="true" /><div className="opening-glass" aria-hidden="true"><i /><i /><i /></div><div className="phase1-burner" aria-hidden="true"><i /><span /></div><div className="phase1-contact-flare" aria-hidden="true"><i /><i /><i /></div><div className="phase1-door-mechanism" aria-hidden="true"><i /><span /></div><div className="phase1-door-action" aria-hidden="true"><i /><span /></div><div className="phase1-exterior-lantern" aria-hidden="true"><i /><span /></div><div className="foreground-occlusion" aria-hidden="true" />
        <div className="coil-energy opening-coil" aria-hidden="true"><i /><i /><i /></div>
        {target && <span className={`story-marker ${canInteract ? 'near' : ''}`} style={{ left: `${target.x}%`, top: `${target.y - 9}%` }} aria-hidden="true"><i /></span>}
        <OpeningCreatureActor state={state} doctorX={doctorX} creatureX={creatureX} fireIgniting={fireIgniting} />
        <div className={`doctor-actor opening-doctor ${moving ? 'walking' : ''} facing-${presentation.movement === 'authored' ? state.facing : presentation.entryFacing}`} style={{ left: `${doctorX}%`, top: `${doctorY}%` }} role="img" aria-label="Dr. Victor Frankenstein"><span className="doctor-shadow" aria-hidden="true" /><img src="/assets/generated/doctor-victor-v2.png" alt="" draggable={false} /></div>
      </section>

      {target && <button disabled={fireIgniting} className={`interact-prompt story-interact ${canInteract ? 'available' : ''}`} onClick={interact}><kbd>E</kbd><span>{fireIgniting ? 'Igniting' : canInteract ? 'Continue' : 'Move closer'}</span><strong>{fireIgniting ? 'The flame catches…' : target.label}</strong></button>}
      <header className="mission-hud opening-hud"><div className="brand-lockup"><b>MADE</b><span>Prologue · The First World</span></div><div className="objective-plaque"><small>{presentation.beat}</small><strong>{presentation.objective}</strong></div><div className="opening-hud-tools"><button className="journal-button" disabled={fireIgniting || doorResolving} onClick={() => setNotesOpen(!notesOpen)}><span>Victor’s record</span><b>{state.memories.length ? `${state.memories.length} memories` : 'Unwritten'}</b></button><button ref={menuTriggerRef} className="opening-menu-trigger" type="button" aria-label="Open game menu" aria-expanded={menuOpen} onClick={openMenu}><i aria-hidden="true" /><span>Menu</span><kbd>Esc</kbd></button></div></header>
      {subtitle && <aside className="narrative-subtitle opening-subtitle" aria-live="polite"><span className="speaker">{speaker}</span><p>{subtitle}</p></aside>}
      <CreatureTemperament state={state} />
      {state.stage === 'fire-pain' && <MnemonicTrace label="Galvanic memory imprint" fact="FIRE → PAIN" detail="A firsthand association has formed. The fact will outlast the moment." />}
      {state.stage === 'lantern-recall' && <MnemonicTrace label="Memory recalled" fact={state.fireRecall === 'avoid' ? 'FIRE → PAIN' : 'NO PRIOR ASSOCIATION'} detail={state.fireRecall === 'avoid' ? 'The flame is new. The pain is not.' : 'Curiosity remains because no pain memory exists.'} />}

      {state.stage === 'creation' && <section className="opening-cinematic opening-creation" role="dialog" aria-modal="true"><small>November · After midnight</small><h1>It is standing.</h1><p>Not a body on a table. A living thing—learning breath, weight, and light beneath the storm.</p><button className="primary" onClick={() => dispatch({ type: 'witness-creation' })}>Witness the first breath</button></section>}
      {state.stage === 'doctor-introduction' && <section className="opening-cinematic opening-introduction" role="dialog" aria-modal="true"><small>Dr. Victor Frankenstein</small><h2>“I am Victor. I made you.”</h2><p>The words mean nothing yet. His voice, distance, and face do not.</p><button className="primary" onClick={() => dispatch({ type: 'introduce-doctor' })}>Step into the light</button></section>}
      {state.stage === 'first-contact-choice' && <ChoicePanel eyebrow="Its first lesson is not a word" title="It offers you its hand."><ChoiceButton index="01" title="Meet its hand" detail="Let warmth answer uncertainty" onClick={() => dispatch({ type: 'choose-first-contact', choice: 'gentle' })} /><ChoiceButton index="02" title="Approach carefully" detail="Offer presence, but keep measure" onClick={() => dispatch({ type: 'choose-first-contact', choice: 'cautious' })} /><ChoiceButton index="03" title="Examine the work" detail="Treat the moment as observation" onClick={() => dispatch({ type: 'choose-first-contact', choice: 'clinical' })} /></ChoicePanel>}
      {state.stage === 'glass-impact' && <section className="opening-cinematic opening-impact" role="dialog" aria-modal="true"><small>The retort falls</small><h2>Glass screams across stone.</h2><p>The Creature’s head snaps toward the shards. Its eyes leave Victor completely. Sound is the whole world.</p><button className="primary" onClick={() => dispatch({ type: 'register-fear' })}>Follow its gaze</button></section>}
      {state.stage === 'fear' && <section className="opening-cinematic opening-accident" role="dialog" aria-modal="true"><small>The first recoil</small><h2>It learns to back away.</h2><p>Hands rise. One boot drags across stone. Only after the danger settles does it search for its maker.</p><button className="primary" onClick={() => dispatch({ type: 'face-creature-fear' })}>Let it look back</button></section>}
      {state.stage === 'doctor-response' && <ChoicePanel eyebrow="The Creature is afraid" title="What does its maker do?"><ChoiceButton index="01" title="Approach calmly" detail="Come near without closing its escape" onClick={() => dispatch({ type: 'choose-doctor-response', choice: 'comfort' })} /><ChoiceButton index="02" title="Keep your distance" detail="Let it master the fear alone" onClick={() => dispatch({ type: 'choose-doctor-response', choice: 'distance' })} /><ChoiceButton index="03" title="React with anger" detail="Make your voice another sharp thing" onClick={() => dispatch({ type: 'choose-doctor-response', choice: 'anger' })} /></ChoicePanel>}
      {state.stage === 'first-feeling' && <section className="opening-cinematic opening-feeling" role="dialog" aria-modal="true"><small>The Creature’s first feeling</small><h2>“{state.creatureLine}”</h2><p>The words are broken. The fear beneath them is not.</p><button className="primary" onClick={() => dispatch({ type: 'hear-first-feeling' })}>Listen without correcting</button></section>}
      {state.stage === 'first-communication' && <section className="opening-cinematic opening-communication" role="dialog" aria-modal="true"><small>A question without grammar</small><h2>“{state.creatureLine}”</h2><p>For the first time, it is not only reacting. It is trying to understand another mind.</p><button className="primary" onClick={() => dispatch({ type: 'invite-communication' })}>Answer the attempt</button></section>}
      {state.stage === 'communication-response' && <ChoicePanel eyebrow="A feeling becomes a relationship" title="What do you teach it now?"><ChoiceButton index="01" title="Fear is not monstrous" detail="Give the feeling dignity" onClick={() => dispatch({ type: 'choose-communication-response', choice: 'reassure' })} /><ChoiceButton index="02" title="I am afraid as well" detail="Offer truth instead of certainty" onClick={() => dispatch({ type: 'choose-communication-response', choice: 'honest' })} /><ChoiceButton index="03" title="We speak later" detail="Answer its reach with silence" onClick={() => dispatch({ type: 'choose-communication-response', choice: 'withdraw' })} /></ChoicePanel>}
      {state.stage === 'relationship' && <section className="opening-cinematic opening-relationship" role="dialog" aria-modal="true"><small>The Creature remembers</small><h2>{relationshipSummary(state)}</h2><p>{state.memories[state.memories.length - 1]?.summary}</p><button className="primary" onClick={() => dispatch({ type: 'recognize-relationship' })}>Teach it something more</button></section>}
      {state.stage === 'fire-pain' && <section className="opening-cinematic opening-fire-pain" role="dialog" aria-modal="true"><small>The first physical lesson</small><h2>Fire answers touch with pain.</h2><p>The Creature recoils before Victor speaks. The association is factual, immediate, and now its own.</p><button className="primary" onClick={() => dispatch({ type: 'acknowledge-fire-pain' })}>See what it asks of you</button></section>}
      {state.stage === 'fire-response' && <ChoicePanel eyebrow="The fact is fixed: fire caused pain" title="What does Victor teach after pain?"><ChoiceButton index="01" title="Protect the burned hand" detail="Treat its pain as real" onClick={() => dispatch({ type: 'choose-fire-response', choice: 'protect' })} /><ChoiceButton index="02" title="Observe the response" detail="Study first; comfort later" onClick={() => dispatch({ type: 'choose-fire-response', choice: 'observe' })} /><ChoiceButton index="03" title="Push it toward the flame" detail="Make obedience more important than pain" onClick={() => dispatch({ type: 'choose-fire-response', choice: 'push' })} /></ChoicePanel>}
      {state.stage === 'door-cooperation' && <section className={`opening-cinematic opening-door-outcome outcome-${state.doorOutcome ?? 'hesitate'}`} role="dialog" aria-modal="true"><small>The storm has jammed the mechanism</small><h2>{state.doorOutcome === 'cooperate' ? 'It chooses to help.' : state.doorOutcome === 'refuse' ? 'It refuses your command.' : 'It waits—and watches.'}</h2><p>{doorResolving ? state.doorOutcome === 'cooperate' ? 'Shoulder beside shoulder, they lift the iron clear.' : state.doorOutcome === 'refuse' ? 'Victor bears the crank alone. The Creature does not move closer.' : 'Victor demonstrates the crank. Only then does the Creature add its strength.' : state.doorOutcome === 'cooperate' ? 'Trust becomes leverage. The Creature sets its weight beside yours.' : state.doorOutcome === 'refuse' ? 'It keeps its hands away. Victor must work the manual crank alone while it observes.' : 'It will not risk its hands until Victor demonstrates how the iron moves.'}</p><button className="primary" disabled={doorResolving} onClick={resolveDoor}>{doorResolving ? state.doorOutcome === 'cooperate' ? 'Lifting together…' : state.doorOutcome === 'refuse' ? 'Working the crank…' : 'Showing—then helping…' : state.doorOutcome === 'cooperate' ? 'Lift together' : state.doorOutcome === 'refuse' ? 'Use the crank alone' : 'Demonstrate the mechanism'}</button></section>}
      {state.stage === 'outside-arrival' && <section className="opening-cinematic opening-outside-arrival" role="dialog" aria-modal="true"><small>The exterior grounds</small><h2>The world has no ceiling.</h2><p>Rain finds its face. Wind moves its coat. Distance opens where laboratory walls had ended everything.</p><button className="primary" onClick={() => dispatch({ type: 'witness-outside' })}>Let the world touch it</button></section>}
      {state.stage === 'lantern-recall' && <section className="opening-cinematic opening-lantern-recall" role="dialog" aria-modal="true"><small>Behavior before language</small><h2>{state.fireRecall === 'avoid' ? 'It steps around the lantern.' : 'It leans toward the light.'}</h2><p>{state.fireRecall === 'avoid' ? 'No command was given. The Creature recognized flame and chose distance because pain had already taught it what fire means.' : 'Without the earlier association, the light remains an unanswered question.'}</p><button className="primary" onClick={() => dispatch({ type: 'acknowledge-lantern-recall' })}>Recognize what it remembered</button></section>}
      {state.stage === 'outside-sensation' && <section className="opening-cinematic opening-outside-sensation" role="dialog" aria-modal="true"><small>Its first weather</small><h2>“{outsideFeelingLine(state)}”</h2><p>The storm is the same for every life. What it means depends on what that life remembers.</p><button className="primary" onClick={() => dispatch({ type: 'process-outside' })}>Stay with the moment</button></section>}
      {state.stage === 'outside-response' && committedOutside && <section className="opening-cinematic opening-outside-committed" role="dialog" aria-modal="true"><small>An earlier choice remains true</small><h2>{committedOutside === 'stay-close' ? 'You already remained beside it.' : committedOutside === 'explain' ? 'You already gave the storm names.' : 'You already pulled it toward shelter.'}</h2><p>The old consequence is part of the Creature’s history. It will not be awarded—or inflicted—a second time.</p><button className="primary" onClick={() => dispatch({ type: 'choose-outside-response', choice: committedOutside })}>Carry the lesson forward</button></section>}
      {state.stage === 'outside-response' && !committedOutside && <ChoicePanel eyebrow="The world’s first lesson" title="How does Victor guide it?"><ChoiceButton index="01" title="Remain beside it" detail="Let presence steady the open sky" onClick={() => dispatch({ type: 'choose-outside-response', choice: 'stay-close' })} /><ChoiceButton index="02" title="Name what it hears" detail="Rain. Wind. Thunder. Give the unknown words" onClick={() => dispatch({ type: 'choose-outside-response', choice: 'explain' })} /><ChoiceButton index="03" title="Pull it back" detail="Make safety another closed door" onClick={() => dispatch({ type: 'choose-outside-response', choice: 'retreat' })} /></ChoicePanel>}
      {state.stage === 'transition' && <section className="opening-cinematic opening-transition" role="dialog" aria-modal="true"><small>The playable prologue closes</small><h2>Maker, made, and world.</h2><p>{relationshipSummary(state)} The first deliberate experiment is ready; every lesson from this night will enter it.</p><div className="opening-transition-actions"><button className="primary" onClick={onBeginExperiment}>Begin Experiment I</button><button className="secondary" onClick={exitToTitle}>Return to title</button></div></section>}

      {notesOpen && <aside className="development-panel opening-record" aria-label="Victor's record"><button className="panel-close" onClick={() => setNotesOpen(false)} aria-label="Close record">×</button><small>Victor Frankenstein · Private record</small><h2>What it remembers</h2>{state.memories.length === 0 ? <p>No lesson has settled into memory yet.</p> : <ol>{state.memories.map(memory => <li key={memory.eventId}>{memory.summary}</li>)}</ol>}<p className="opening-disposition">{relationshipSummary(state)}</p></aside>}
      {presentation.movement === 'authored' && !menuOpen && <div className="touch-controls opening-touch" aria-label="Touch movement controls"><button type="button" aria-label="Move up" onClick={() => nudge(0, -4)}>▲</button><button type="button" aria-label="Move left" onClick={() => nudge(-4, 0)}>◀</button><button type="button" aria-label="Continue nearby story beat" onClick={interact}>E</button><button type="button" aria-label="Move right" onClick={() => nudge(4, 0)}>▶</button><button type="button" aria-label="Move down" onClick={() => nudge(0, 4)}>▼</button></div>}
      {menuOpen && <OpeningMenu saved={saveConfirmed} onResume={closeMenu} onRestart={restartStage} onSave={saveAndContinue} onExit={exitToTitle} />}
    </main>
  );
}
