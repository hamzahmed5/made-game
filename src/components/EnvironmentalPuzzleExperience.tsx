import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  isAtPuzzleTarget,
  moveEnvironmentalPuzzlePlayer,
  reduceEnvironmentalPuzzle,
  RELAY_SEQUENCE,
  restartEnvironmentalPuzzleStage,
  targetForPuzzleStage,
  type EnvironmentalPuzzleAction,
  type EnvironmentalPuzzleStage,
  type EnvironmentalPuzzleState,
  type RelayOperation,
} from '../engine/environmentalPuzzle';
import { presentationForPuzzleStage, solutionLabels } from '../engine/environmentalPuzzlePresentation';
import { playPuzzleImpact, playPuzzleResolution, playRelayOperation, stopPuzzleAudio } from '../services/puzzleAudio';
import { CounterweightRelay } from './CounterweightRelay';
import { EnvironmentalPuzzleCreatureActor } from './EnvironmentalPuzzleCreatureActor';
import { OpeningMenu } from './OpeningMenu';

interface Props {
  state: EnvironmentalPuzzleState;
  onChange: (state: EnvironmentalPuzzleState) => void;
  onSave: () => void;
  onExit: () => void;
}

function StagePanel({ eyebrow, title, className = '', children }: { eyebrow: string; title: string; className?: string; children: ReactNode }) {
  return <section className={`opening-cinematic puzzle-stage-panel ${className}`} role="dialog" aria-modal="true"><small>{eyebrow}</small><h2>{title}</h2>{children}</section>;
}

const MOVEMENT_STAGES: EnvironmentalPuzzleStage[] = ['approach-blockage', 'approach-relay', 'request-strength', 'prepare-solution', 'cross-threshold'];

export function EnvironmentalPuzzleExperience({ state, onChange, onSave, onExit }: Props) {
  const presentation = presentationForPuzzleStage(state.stage);
  const solution = solutionLabels[state.solution];
  const [message, setMessage] = useState(presentation.thought);
  const [notesOpen, setNotesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const held = useRef(new Set<string>());
  const actionTimer = useRef<number | null>(null);
  const historyTimer = useRef<number | null>(null);
  const stateRef = useRef(state);
  const onChangeRef = useRef(onChange);
  const gameRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const impactPlayed = useRef(false);
  stateRef.current = state;
  onChangeRef.current = onChange;

  const clearHistoryBeat = useCallback(() => {
    if (historyTimer.current !== null) { window.clearTimeout(historyTimer.current); historyTimer.current = null; }
    setHistoryReady(false);
  }, []);

  const dispatch = useCallback((action: EnvironmentalPuzzleAction) => {
    onChangeRef.current(reduceEnvironmentalPuzzle(stateRef.current, action));
  }, []);

  const armHistoryBeat = useCallback(() => {
    clearHistoryBeat();
    if (stateRef.current.stage !== 'history-answers') return;
    historyTimer.current = window.setTimeout(() => {
      historyTimer.current = null;
      setHistoryReady(true);
    }, 1800);
  }, [clearHistoryBeat]);

  const clearAction = useCallback(() => {
    if (actionTimer.current !== null) { window.clearTimeout(actionTimer.current); actionTimer.current = null; }
    stopPuzzleAudio();
    setResolving(false);
  }, []);

  const armResolution = useCallback(() => {
    clearAction();
    if (stateRef.current.stage !== 'resolve-obstruction') return;
    setResolving(true);
    playPuzzleResolution(stateRef.current.solution);
    actionTimer.current = window.setTimeout(() => {
      actionTimer.current = null;
      setResolving(false);
      dispatch({ type: 'complete-resolution' });
    }, 1700);
  }, [clearAction, dispatch]);

  const cancelPendingAction = useCallback(() => {
    clearAction();
    clearHistoryBeat();
  }, [clearAction, clearHistoryBeat]);

  const openMenu = useCallback(() => {
    cancelPendingAction();
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    held.current.clear();
    setMoving(false); setNotesOpen(false); setSaveConfirmed(false); setMenuOpen(true);
  }, [cancelPendingAction]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    if (stateRef.current.stage === 'history-answers') armHistoryBeat();
    if (stateRef.current.stage === 'resolve-obstruction') armResolution();
    window.requestAnimationFrame(() => {
      const previous = restoreFocusRef.current;
      if (previous?.isConnected && previous !== document.body && previous !== gameRef.current) previous.focus();
      else if (menuTriggerRef.current?.isConnected) menuTriggerRef.current.focus();
      else gameRef.current?.focus();
    });
  }, [armHistoryBeat, armResolution]);

  useEffect(() => {
    setMessage(presentation.thought);
    setSaveConfirmed(false);
    cancelPendingAction();
    if (state.stage === 'aftershock' && !impactPlayed.current) { impactPlayed.current = true; playPuzzleImpact(); }
    if (state.stage === 'history-answers') armHistoryBeat();
    if (state.stage === 'resolve-obstruction') armResolution();
  }, [armHistoryBeat, armResolution, cancelPendingAction, presentation.thought, state.stage]);

  useEffect(() => () => cancelPendingAction(), [cancelPendingAction]);

  const movementActive = MOVEMENT_STAGES.includes(state.stage);
  const canInteract = movementActive && isAtPuzzleTarget(state);

  const interact = useCallback(() => {
    const current = stateRef.current;
    if (menuOpen || resolving || !MOVEMENT_STAGES.includes(current.stage)) return;
    if (!isAtPuzzleTarget(current)) {
      const directions: Partial<Record<EnvironmentalPuzzleStage, string>> = {
        'approach-blockage': 'Move toward the live carriage across the service arch.',
        'approach-relay': 'Cross left to the brass counterweight relay.',
        'request-strength': 'Leave the relay and approach the Creature.',
        'prepare-solution': current.solution === 'cooperative-lift' ? 'Return to the capstan while the Creature takes the load.' : current.solution === 'guarded-lift' ? 'Reach the safety pawl between Victor and the carriage.' : 'Reach the red emergency release beside the counterweight.',
        'cross-threshold': 'Walk through the service arch now that the wreck is clear.',
      };
      setMessage(directions[current.stage] ?? 'Move closer to the active mechanism.');
      return;
    }
    if (current.stage === 'approach-blockage') dispatch({ type: 'inspect-blockage' });
    else if (current.stage === 'approach-relay') dispatch({ type: 'engage-relay' });
    else if (current.stage === 'request-strength') dispatch({ type: 'request-strength' });
    else if (current.stage === 'prepare-solution') dispatch({ type: 'prepare-solution' });
    else if (current.stage === 'cross-threshold') dispatch({ type: 'cross-threshold' });
  }, [dispatch, menuOpen, resolving]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const element = event.target as HTMLElement;
      if (key === 'escape') {
        event.preventDefault(); held.current.clear(); setMoving(false);
        if (menuOpen) closeMenu(); else openMenu();
        return;
      }
      const gameplayKeys = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e'];
      const focusedControl = Boolean(element.closest('button,input,textarea,select'));
      const menuTriggerHasFocus = Boolean(element.closest('.opening-menu-trigger'));
      if ((focusedControl && !(menuTriggerHasFocus && gameplayKeys.includes(key))) || menuOpen || resolving || !MOVEMENT_STAGES.includes(stateRef.current.stage)) return;
      if (gameplayKeys.includes(key)) event.preventDefault();
      if (key === 'e') interact(); else held.current.add(key);
    };
    const up = (event: KeyboardEvent) => held.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const timer = window.setInterval(() => {
      if (!held.current.size || menuOpen || resolving || !MOVEMENT_STAGES.includes(stateRef.current.stage)) { setMoving(false); return; }
      const current = stateRef.current;
      let { x, y } = current.player;
      const speed = 1.05;
      if (held.current.has('a') || held.current.has('arrowleft')) x -= speed;
      if (held.current.has('d') || held.current.has('arrowright')) x += speed;
      if (held.current.has('w') || held.current.has('arrowup')) y -= speed;
      if (held.current.has('s') || held.current.has('arrowdown')) y += speed;
      if (x !== current.player.x || y !== current.player.y) { setMoving(true); onChangeRef.current(moveEnvironmentalPuzzlePlayer(current, x, y)); }
    }, 32);
    return () => { window.clearInterval(timer); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [closeMenu, interact, menuOpen, openMenu, resolving]);

  useEffect(() => {
    if (!menuOpen || !gameRef.current) return;
    const background = Array.from(gameRef.current.children).filter(child => !child.classList.contains('opening-menu-layer'));
    background.forEach(child => child.setAttribute('inert', ''));
    return () => background.forEach(child => child.removeAttribute('inert'));
  }, [menuOpen]);

  const nudge = (dx: number, dy: number) => {
    if (!movementActive || menuOpen || resolving) return;
    onChangeRef.current(moveEnvironmentalPuzzlePlayer(state, state.player.x + dx, state.player.y + dy));
  };

  const operateRelay = (operation: RelayOperation) => {
    const current = stateRef.current;
    if (menuOpen || current.stage !== 'restore-relay') return;
    const correct = RELAY_SEQUENCE[current.relaySequence.length] === operation;
    playRelayOperation(operation, correct);
    setMessage(correct ? operation === 'ground-coil' ? 'The blue arc drains into the grounding fork.' : operation === 'lock-brake' ? 'The brake tooth catches. The counterweight can no longer run free.' : 'The chain tightens—but still needs living strength beneath the load.' : 'A safe spark throws the relay back to zero. The engraving begins with GROUND.');
    dispatch({ type: 'operate-relay', operation });
  };

  const restartStage = () => {
    cancelPendingAction(); held.current.clear(); setMoving(false);
    onChangeRef.current(restartEnvironmentalPuzzleStage(state));
    setMessage('This mechanical beat begins again. Earlier consequences remain in the record.');
    closeMenu();
  };
  const saveAndContinue = () => { onSave(); setSaveConfirmed(true); };
  const exitToTitle = () => { cancelPendingAction(); held.current.clear(); setMoving(false); onExit(); };

  const target = targetForPuzzleStage(state);
  const promptCopy = state.stage === 'approach-blockage' ? ['Inspect', 'Fallen induction carriage']
    : state.stage === 'approach-relay' ? ['Operate', 'Counterweight relay']
      : state.stage === 'request-strength' ? ['Ask', 'The Creature for strength']
        : state.stage === 'prepare-solution' ? state.solution === 'cooperative-lift' ? ['Crank', 'Take the capstan'] : state.solution === 'guarded-lift' ? ['Secure', 'Engage the safety pawl'] : ['Release', 'Drop the counterweight']
          : ['Cross', 'Cleared service arch'];
  const sceneStyle = {
    '--camera-offset': '-50%',
    '--opening-floor-y': '86%',
    '--opening-background': "url('/assets/locations/IMG_9635.PNG')",
  } as CSSProperties;

  return (
    <main
      ref={gameRef}
      tabIndex={-1}
      className={`lab-game opening-game environmental-puzzle location-main-laboratory puzzle-stage-${state.stage} panel-${presentation.panelSide} solution-${state.solution} ${menuOpen ? 'is-paused' : ''} ${resolving ? 'puzzle-is-resolving' : ''} ${historyReady ? 'history-is-settled' : ''}`}
      style={sceneStyle}
      data-phase="environmental-puzzle"
      data-stage={state.stage}
      data-solution={state.solution}
      data-history-ready={historyReady ? 'true' : 'false'}
      data-resolving={resolving ? 'true' : 'false'}
      data-relay-progress={state.relaySequence.length}
    >
      <div className="lab-backdrop" aria-hidden="true" />
      <section className="world opening-world puzzle-world" aria-label="Victor's laboratory service arch and fallen induction carriage">
        <div className="scene-art" aria-hidden="true" /><div className="rain-layer" aria-hidden="true" /><div className="storm-flash" aria-hidden="true" /><div className="chemical-bloom" aria-hidden="true" /><div className="candle-bloom" aria-hidden="true" /><div className="low-fog" aria-hidden="true" />
        <div className="puzzle-impact-flash" aria-hidden="true" /><div className="puzzle-steam" aria-hidden="true"><i /><i /><i /></div><div className="foreground-occlusion" aria-hidden="true" />
        {movementActive && target && <span className={`story-marker puzzle-marker ${canInteract ? 'near' : ''}`} style={{ left: `${target.x}%`, top: '76%' }} aria-hidden="true"><i /></span>}
        <CounterweightRelay state={state} resolving={resolving} onOperate={operateRelay} />
        <EnvironmentalPuzzleCreatureActor state={state} resolving={resolving} />
        <div className={`doctor-actor opening-doctor puzzle-doctor ${moving ? 'walking' : ''} facing-${state.facing}`} style={{ left: `${state.player.x}%`, top: '86%' }} role="img" aria-label="Dr. Victor Frankenstein moving through the obstructed laboratory"><span className="doctor-shadow" aria-hidden="true" /><img src="/assets/generated/doctor-victor-v2.png" alt="" draggable={false} /></div>
      </section>

      {movementActive && <button className={`interact-prompt story-interact puzzle-interact ${canInteract ? 'available' : ''}`} onClick={interact}><kbd>E</kbd><span>{canInteract ? promptCopy[0] : 'Move closer'}</span><strong>{promptCopy[1]}</strong></button>}

      <header className="mission-hud opening-hud puzzle-hud"><div className="brand-lockup"><b>MADE</b><span>Obstruction I · The Fallen Conduit</span></div><div className="objective-plaque"><small>{presentation.beat}</small><strong>{presentation.objective}</strong></div><div className="opening-hud-tools"><button className="journal-button" disabled={resolving} onClick={() => setNotesOpen(!notesOpen)}><span>Relay ledger</span><b>{state.relaySequence.length}/3 restored</b></button><button ref={menuTriggerRef} className="opening-menu-trigger" type="button" aria-label="Open game menu" aria-expanded={menuOpen} onClick={openMenu}><i aria-hidden="true" /><span>Menu</span><kbd>Esc</kbd></button></div></header>

      {message && state.stage !== 'history-answers' && <aside className="narrative-subtitle opening-subtitle puzzle-subtitle" aria-live="polite"><span className="speaker">{state.creatureLine ? 'The Creature' : 'Victor’s observation'}</span><p>{state.creatureLine || message}</p></aside>}

      {state.stage === 'aftershock' && <StagePanel eyebrow="Obstruction I · Storm consequence" title="Iron falls where sound once stood."><p>Lightning has torn the induction carriage from its rail. The service arch is blocked, the copper spine is live, and Victor cannot move its weight alone.</p><button className="primary" type="button" onClick={() => dispatch({ type: 'acknowledge-aftershock' })}>Face the wreck</button></StagePanel>}

      {state.stage === 'inspect-blockage' && <StagePanel eyebrow="Physical fact · Not a choice" title="Victor cannot move it."><p>The iron answers his shoulder with nothing. The arc must be grounded, the brake caught, and the counterweight primed before living strength can matter.</p><button className="primary" type="button" onClick={() => dispatch({ type: 'acknowledge-inspection' })}>Find the relay</button></StagePanel>}

      {state.stage === 'history-answers' && historyReady && <aside className={`mnemonic-trace puzzle-history-trace solution-${state.solution}`} aria-live="polite"><small>Prior treatment becomes present behavior</small><strong>{solution.short}</strong><p>{solution.meaning}</p><i aria-hidden="true" /><button className="primary" type="button" onClick={() => dispatch({ type: 'acknowledge-history' })}>Act on what answered</button></aside>}

      {state.stage === 'prepare-solution' && <aside className={`puzzle-route-plaque solution-${state.solution}`}><small>The available solution</small><strong>{solution.method}</strong><p>{state.solution === 'cooperative-lift' ? 'The Creature has taken the load. Return to the capstan and lift with it.' : state.solution === 'guarded-lift' ? 'Make the safety tooth visible before asking its body to enter the danger.' : 'It will not enter Victor’s rig. Drop the counterweight and let it choose what to do with the broken iron.'}</p></aside>}

      {state.stage === 'conclusion' && state.resolution && <StagePanel eyebrow="Obstruction I · Complete" title={state.solution === 'cooperative-lift' ? 'Trust carried the weight.' : state.solution === 'guarded-lift' ? 'Safety came before obedience.' : 'Strength made its own way.'} className="puzzle-conclusion"><p>{state.resolution.description}</p><dl className="experiment-fact puzzle-fact"><div><dt>Obstruction</dt><dd>Induction carriage</dd></div><div><dt>Method</dt><dd>{solution.method}</dd></div><div><dt>Meaning</dt><dd>{solution.short}</dd></div></dl><button className="primary" type="button" onClick={exitToTitle}>Return to title</button></StagePanel>}

      {notesOpen && <aside className="development-panel opening-record puzzle-record" aria-label="Victor's counterweight ledger"><button className="panel-close" onClick={() => setNotesOpen(false)} aria-label="Close relay ledger">×</button><small>Victor Frankenstein · Service record</small><h2>Fallen conduit</h2><p className="record-summary">The relay accepts only physical facts: ground, brake, then tension.</p><ol><li className={state.relaySequence.includes('ground-coil') ? 'done' : ''}><b>I</b> Ground the live coil</li><li className={state.relaySequence.includes('lock-brake') ? 'done' : ''}><b>II</b> Lock the counterweight brake</li><li className={state.relaySequence.includes('prime-lift') ? 'done' : ''}><b>III</b> Prime the lifting chain</li></ol><p className="opening-disposition">Safe resets: {state.relayMistakes}. Canonical outcome: {state.resolution ? solution.method : 'not yet committed'}.</p></aside>}

      {movementActive && !menuOpen && <div className="touch-controls opening-touch puzzle-touch" aria-label="Touch movement controls"><button type="button" aria-label="Move up" onClick={() => nudge(0, -4)}>▲</button><button type="button" aria-label="Move left" onClick={() => nudge(-4, 0)}>◀</button><button type="button" aria-label="Interact with nearby mechanism" onClick={interact}>E</button><button type="button" aria-label="Move right" onClick={() => nudge(4, 0)}>▶</button><button type="button" aria-label="Move down" onClick={() => nudge(0, 4)}>▼</button></div>}
      {menuOpen && <OpeningMenu saved={saveConfirmed} onResume={closeMenu} onRestart={restartStage} onSave={saveAndContinue} onExit={exitToTitle} />}
    </main>
  );
}
