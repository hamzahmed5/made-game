import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  deriveRetestIntensity,
  isAtSoundConsole,
  moveSoundExperimentPlayer,
  reduceSoundExperiment,
  restartSoundExperimentStage,
  SOUND_CONSOLE_TARGET,
  type ExperimentTreatment,
  type SoundExperimentAction,
  type SoundExperimentState,
  type SoundIntensity,
  type SoundStimulus,
} from '../engine/soundExperiment';
import {
  experimentTemperament,
  presentationForSoundStage,
} from '../engine/soundExperimentPresentation';
import { playExperimentReset, playExperimentStimulus, stopExperimentAudio } from '../services/experimentAudio';
import { ExperimentConsole } from './ExperimentConsole';
import { OpeningMenu } from './OpeningMenu';
import { SoundExperimentCreatureActor } from './SoundExperimentCreatureActor';

interface Props {
  state: SoundExperimentState;
  onChange: (state: SoundExperimentState) => void;
  onSave: () => void;
  onExit: () => void;
  onBeginPuzzle: () => void;
}

function StagePanel({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <section className="opening-cinematic experiment-stage-panel" role="dialog" aria-modal="true"><small>{eyebrow}</small><h2>{title}</h2>{children}</section>;
}

function TreatmentButton({ index, title, detail, onClick }: { index: string; title: string; detail: string; onClick: () => void }) {
  return <button type="button" onClick={onClick}><i>{index}</i><b>{title}</b><span>{detail}</span></button>;
}

const stimulusName: Record<SoundStimulus, string> = { bell: 'Bell', 'music-box': 'Music box', 'galvanic-hum': 'Galvanic hum' };
const participationCopy = {
  cooperate: ['It approaches with Victor.', 'Earlier protection has made proximity possible.'],
  hesitate: ['It waits, but keeps watching.', 'The history between maker and made remains unresolved.'],
  'refuse-proximity': ['It refuses the apparatus lane.', 'Victor may continue; the Creature will participate from safety.'],
} as const;

export function SoundExperimentExperience({ state, onChange, onSave, onExit, onBeginPuzzle }: Props) {
  const presentation = presentationForSoundStage(state.stage);
  const temperament = experimentTemperament(state);
  const [message, setMessage] = useState(presentation.thought);
  const [notesOpen, setNotesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [saveConfirmed, setSaveConfirmed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [cycling, setCycling] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [anticipationReady, setAnticipationReady] = useState(false);
  const held = useRef(new Set<string>());
  const actionTimer = useRef<number | null>(null);
  const anticipationTimer = useRef<number | null>(null);
  const stateRef = useRef(state);
  const gameRef = useRef<HTMLElement>(null);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  stateRef.current = state;

  const clearAnticipationBeat = useCallback(() => {
    if (anticipationTimer.current !== null) {
      window.clearTimeout(anticipationTimer.current);
      anticipationTimer.current = null;
    }
    setAnticipationReady(false);
  }, []);

  const armAnticipationBeat = useCallback(() => {
    clearAnticipationBeat();
    if (stateRef.current.stage !== 'anticipation-retest') return;
    anticipationTimer.current = window.setTimeout(() => {
      anticipationTimer.current = null;
      setAnticipationReady(true);
    }, 1800);
  }, [clearAnticipationBeat]);

  const cancelPendingAction = useCallback(() => {
    if (actionTimer.current !== null) {
      window.clearTimeout(actionTimer.current);
      actionTimer.current = null;
    }
    stopExperimentAudio();
    setCycling(false);
    setResetting(false);
    clearAnticipationBeat();
  }, [clearAnticipationBeat]);

  const dispatch = useCallback((action: SoundExperimentAction) => {
    onChange(reduceSoundExperiment(stateRef.current, action));
  }, [onChange]);

  const openMenu = useCallback(() => {
    cancelPendingAction();
    restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    held.current.clear();
    setMoving(false); setNotesOpen(false); setSaveConfirmed(false); setMenuOpen(true);
  }, [cancelPendingAction]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    if (stateRef.current.stage === 'anticipation-retest') armAnticipationBeat();
    window.requestAnimationFrame(() => {
      const previous = restoreFocusRef.current;
      if (previous?.isConnected && previous !== document.body && previous !== gameRef.current) previous.focus();
      else if (menuTriggerRef.current?.isConnected) menuTriggerRef.current.focus();
      else gameRef.current?.focus();
    });
  }, [armAnticipationBeat]);

  useEffect(() => {
    setMessage(presentation.thought);
    setSaveConfirmed(false);
    cancelPendingAction();
    if (state.stage === 'anticipation-retest') armAnticipationBeat();
  }, [armAnticipationBeat, cancelPendingAction, presentation.thought, state.stage]);

  useEffect(() => () => cancelPendingAction(), [cancelPendingAction]);

  const canEngage = state.stage === 'approach-console' && isAtSoundConsole(state.player);

  const engageConsole = useCallback(() => {
    const current = stateRef.current;
    if (menuOpen || current.stage !== 'approach-console') return;
    if (!isAtSoundConsole(current.player)) { setMessage('Cross the laboratory floor to the brass console.'); return; }
    dispatch({ type: 'engage-console' });
  }, [dispatch, menuOpen]);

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
      if ((focusedControl && !(menuTriggerHasFocus && gameplayKeys.includes(key))) || menuOpen || cycling || resetting || stateRef.current.stage !== 'approach-console') return;
      if (gameplayKeys.includes(key)) event.preventDefault();
      if (key === 'e') engageConsole(); else held.current.add(key);
    };
    const up = (event: KeyboardEvent) => held.current.delete(event.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const timer = window.setInterval(() => {
      if (!held.current.size || menuOpen || stateRef.current.stage !== 'approach-console') { setMoving(false); return; }
      const current = stateRef.current;
      let { x, y } = current.player;
      const speed = 1.05;
      if (held.current.has('a') || held.current.has('arrowleft')) x -= speed;
      if (held.current.has('d') || held.current.has('arrowright')) x += speed;
      if (held.current.has('w') || held.current.has('arrowup')) y -= speed;
      if (held.current.has('s') || held.current.has('arrowdown')) y += speed;
      if (x !== current.player.x || y !== current.player.y) { setMoving(true); onChange(moveSoundExperimentPlayer(current, x, y)); }
    }, 32);
    return () => { window.clearInterval(timer); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [closeMenu, cycling, engageConsole, menuOpen, onChange, openMenu, resetting]);

  useEffect(() => {
    if (!menuOpen || !gameRef.current) return;
    const background = Array.from(gameRef.current.children).filter(child => !child.classList.contains('opening-menu-layer'));
    background.forEach(child => child.setAttribute('inert', ''));
    return () => background.forEach(child => child.removeAttribute('inert'));
  }, [menuOpen]);

  const nudge = (dx: number, dy: number) => {
    if (state.stage !== 'approach-console' || menuOpen || cycling || resetting) return;
    onChange(moveSoundExperimentPlayer(state, state.player.x + dx, state.player.y + dy));
  };

  const selectStimulus = (stimulus: SoundStimulus) => dispatch({ type: 'select-stimulus', stimulus });
  const setIntensity = (intensity: SoundIntensity) => dispatch({ type: 'set-intensity', intensity });
  const chooseTreatment = (treatment: ExperimentTreatment) => dispatch({ type: 'choose-treatment', treatment });

  const triggerSound = () => {
    const current = stateRef.current;
    if (menuOpen || cycling || resetting || !current.selectedStimulus || !current.selectedIntensity
      || (current.stage !== 'first-exposure' && current.stage !== 'anticipation-retest')
      || current.stage === 'anticipation-retest' && !anticipationReady) return;
    const intensity = current.stage === 'anticipation-retest' && current.treatment
      ? deriveRetestIntensity(current.selectedIntensity, current.treatment)
      : current.selectedIntensity;
    playExperimentStimulus(current.selectedStimulus, intensity);
    setCycling(true);
    setMessage(current.stage === 'anticipation-retest' ? 'The expected sound arrives after the Creature has already chosen how to meet it.' : 'The apparatus speaks. The Creature’s body answers before language can.');
    const action: SoundExperimentAction = current.stage === 'first-exposure' ? { type: 'complete-first-exposure' } : { type: 'complete-retest' };
    actionTimer.current = window.setTimeout(() => {
      actionTimer.current = null;
      setCycling(false);
      dispatch(action);
    }, 1050);
  };

  const resetApparatus = () => {
    if (menuOpen || cycling || resetting || stateRef.current.stage !== 'reset-apparatus') return;
    playExperimentReset();
    setResetting(true);
    setMessage('Brass teeth return to zero. The Creature watches the order of Victor’s hands.');
    actionTimer.current = window.setTimeout(() => {
      actionTimer.current = null;
      setResetting(false);
      dispatch({ type: 'reset-apparatus' });
    }, 720);
  };

  const restartStage = () => {
    cancelPendingAction(); held.current.clear(); setMoving(false);
    onChange(restartSoundExperimentStage(state));
    setMessage('This apparatus beat begins again. Earlier trials remain in the record.');
    closeMenu();
  };
  const saveAndContinue = () => { onSave(); setSaveConfirmed(true); };
  const exitToTitle = () => { cancelPendingAction(); held.current.clear(); setMoving(false); onExit(); };

  const doctorX = state.stage === 'approach-console' ? state.player.x : 45;
  const responseName = state.firstResponse?.id.replace('-', ' ');
  const selectedName = state.selectedStimulus ? stimulusName[state.selectedStimulus] : 'Unselected';
  const participation = participationCopy[state.participation];
  const sceneStyle = {
    '--camera-offset': '-50%',
    '--opening-floor-y': '86%',
    '--opening-background': "url('/assets/locations/IMG_9635.PNG')",
  } as CSSProperties;

  return (
    <main
      ref={gameRef}
      tabIndex={-1}
      className={`lab-game opening-game sound-experiment location-main-laboratory sound-stage-${state.stage} panel-${presentation.panelSide} participation-${state.participation} ${menuOpen ? 'is-paused' : ''} ${cycling ? 'sound-is-cycling' : ''} ${resetting ? 'apparatus-is-resetting' : ''} ${anticipationReady ? 'anticipation-is-settled' : ''}`}
      style={sceneStyle}
      data-phase="sound-experiment"
      data-stage={state.stage}
      data-participation={state.participation}
      data-response={state.firstResponse?.id ?? 'pending'}
      data-anticipation={state.anticipation ?? 'pending'}
      data-anticipation-ready={anticipationReady ? 'true' : 'false'}
    >
      <div className="lab-backdrop" aria-hidden="true" />
      <section className="world opening-world sound-world" aria-label="Victor's main laboratory and sound apparatus">
        <div className="scene-art" aria-hidden="true" /><div className="rain-layer" aria-hidden="true" /><div className="storm-flash" aria-hidden="true" /><div className="chemical-bloom" aria-hidden="true" /><div className="candle-bloom" aria-hidden="true" /><div className="low-fog" aria-hidden="true" />
        <div className="sound-wave-field" aria-hidden="true"><i /><i /><i /><i /></div><div className="sound-practical" aria-hidden="true" /><div className="foreground-occlusion" aria-hidden="true" />
        {state.stage === 'approach-console' && <span className={`story-marker ${canEngage ? 'near' : ''}`} style={{ left: `${SOUND_CONSOLE_TARGET.x}%`, top: '76%' }} aria-hidden="true"><i /></span>}
        <ExperimentConsole state={state} cycling={cycling} resetting={resetting} anticipationReady={anticipationReady} onSelectStimulus={selectStimulus} onSetIntensity={setIntensity} onTrigger={triggerSound} onReset={resetApparatus} />
        <SoundExperimentCreatureActor state={state} cycling={cycling} />
        <div className={`doctor-actor opening-doctor experiment-doctor ${moving ? 'walking' : ''} facing-${state.facing}`} style={{ left: `${doctorX}%`, top: '86%' }} role="img" aria-label="Dr. Victor Frankenstein at the sound apparatus"><span className="doctor-shadow" aria-hidden="true" /><img src="/assets/generated/doctor-victor-v2.png" alt="" draggable={false} /></div>
      </section>

      {state.stage === 'approach-console' && <button className={`interact-prompt story-interact ${canEngage ? 'available' : ''}`} onClick={engageConsole}><kbd>E</kbd><span>{canEngage ? 'Operate' : 'Move closer'}</span><strong>Resonance apparatus</strong></button>}
      <header className="mission-hud opening-hud experiment-hud"><div className="brand-lockup"><b>MADE</b><span>Experiment I · The Sound Chamber</span></div><div className="objective-plaque"><small>{presentation.beat}</small><strong>{presentation.objective}</strong></div><div className="opening-hud-tools"><button className="journal-button" disabled={cycling || resetting} onClick={() => setNotesOpen(!notesOpen)}><span>Victor’s protocol</span><b>{state.trials.length}/2 trials</b></button><button ref={menuTriggerRef} className="opening-menu-trigger" type="button" aria-label="Open game menu" aria-expanded={menuOpen} onClick={openMenu}><i aria-hidden="true" /><span>Menu</span><kbd>Esc</kbd></button></div></header>
      {message && (state.stage !== 'anticipation-retest' || anticipationReady) && <aside className="narrative-subtitle opening-subtitle experiment-subtitle" aria-live="polite"><span className="speaker">{state.creatureLine ? 'The Creature' : 'Victor’s observation'}</span><p>{state.creatureLine || message}</p></aside>}

      {(state.stage !== 'anticipation-retest' || anticipationReady) && <aside className={`temperament-instrument temperament-${temperament.tier} experiment-temperament`} aria-live="polite" aria-label={`Creature temperament: ${temperament.label}`}><div className="temperament-dial" aria-hidden="true"><i style={{ transform: `rotate(${temperament.intensity * 112 - 56}deg)` }} /><span /></div><div className="temperament-copy"><small>Galvanic temperament</small><strong>{temperament.label}</strong><p>{temperament.observation}</p></div><div className="temperament-pulse" aria-hidden="true"><i /><i /><i /><i /><i /></div></aside>}

      {state.stage === 'briefing' && <StagePanel eyebrow="Experiment I · Acoustic conditioning" title="Can experience arrive before sound?"><p>Victor will configure one stimulus, observe the Creature’s first response, decide how to treat that response, then repeat the trial.</p><div className={`participation-reading reading-${state.participation}`}><small>Participation derived from prior treatment</small><strong>{participation[0]}</strong><span>{participation[1]}</span></div><button className="primary" type="button" onClick={() => dispatch({ type: 'acknowledge-briefing' })}>Begin Experiment I</button></StagePanel>}

      {state.stage === 'observe-response' && state.firstResponse && <StagePanel eyebrow="Trial I · Factual observation" title={`${selectedName} → ${state.firstResponse.id.toUpperCase()}`}><p>{state.firstResponse.observation}</p><dl className="experiment-fact"><div><dt>Measure</dt><dd>{state.selectedIntensity}</dd></div><div><dt>Response</dt><dd>{state.firstResponse.severity}</dd></div></dl><button className="primary" type="button" onClick={() => dispatch({ type: 'acknowledge-response' })}>Decide what follows</button></StagePanel>}

      {state.stage === 'treatment-decision' && <section className="opening-choice-panel experiment-treatment" role="dialog" aria-modal="true"><small>The response is fixed; its meaning is not</small><h2>What does Victor teach now?</h2><div className="opening-choice-actions"><TreatmentButton index="01" title="Stop the apparatus" detail={state.firstResponse?.id === 'distress' ? 'Let distress alter Victor’s conduct' : `Accept the observed ${state.firstResponse?.id ?? 'response'} as enough`} onClick={() => chooseTreatment('stop')} /><TreatmentButton index="02" title="Repeat predictably" detail="Keep source and measure unchanged" onClick={() => chooseTreatment('repeat')} /><TreatmentButton index="03" title={state.selectedIntensity === 'strong' ? 'Sustain maximum pressure' : 'Intensify the test'} detail={state.selectedIntensity === 'strong' ? 'Keep the retest at Strong; no higher setting exists' : 'Raise the retest from Low to Strong'} onClick={() => chooseTreatment('intensify')} /></div></section>}

      {state.stage === 'anticipation-retest' && state.anticipation && anticipationReady && <aside className={`mnemonic-trace experiment-trace anticipation-${state.anticipation}`} aria-live="polite"><small>Pattern recognized before activation</small><strong>{state.anticipation === 'watchful-willing' ? `${selectedName} → WATCH` : state.anticipation === 'brace-for-sound' ? `${selectedName} → BRACE` : `${selectedName} → RETREAT`}</strong><p>The behavior appeared while the apparatus was still silent.</p><i aria-hidden="true" /></aside>}

      {state.stage === 'conclusion' && <StagePanel eyebrow="Experiment I · Complete" title="The body answered before the machine."><p>{state.anticipation === 'watchful-willing' ? `Because Victor stopped after observing ${responseName}, the Creature now watches his hand without abandoning the apparatus.` : state.anticipation === 'brace-for-sound' ? 'Because Victor repeated a stable pattern, the Creature now prepares for a sound it can predict.' : state.selectedIntensity === 'strong' ? 'Because Victor held the apparatus at maximum after its response, the Creature now retreats from his preparation before the sound begins.' : 'Because Victor intensified the retest from low to strong, the Creature now retreats from his preparation before the sound begins.'}</p><dl className="experiment-fact"><div><dt>Stimulus</dt><dd>{selectedName}</dd></div><div><dt>First response</dt><dd>{responseName}</dd></div><div><dt>Meaning learned</dt><dd>{state.anticipation?.replace(/-/g, ' ')}</dd></div></dl><button className="primary" type="button" onClick={onBeginPuzzle}>Follow the crash</button></StagePanel>}

      {notesOpen && <aside className="development-panel opening-record experiment-record" aria-label="Victor's experiment protocol"><button className="panel-close" onClick={() => setNotesOpen(false)} aria-label="Close protocol">×</button><small>Victor Frankenstein · Experiment I</small><h2>Sound protocol</h2><p className="record-summary">The record contains facts, not interpretations invented after the trial.</p><ol>{state.trials.length ? state.trials.map(trial => <li key={trial.id}><b>Trial {trial.sequence}</b> · {stimulusName[trial.stimulus]}, {trial.intensity} — {trial.response}</li>) : <li>No acoustic trial has been committed.</li>}</ol>{state.treatment && <p className="opening-disposition">Treatment: {state.treatment}. Anticipation: {state.anticipation?.replace(/-/g, ' ') ?? 'not yet observed'}.</p>}</aside>}

      {state.stage === 'approach-console' && !menuOpen && <div className="touch-controls opening-touch experiment-touch" aria-label="Touch movement controls"><button type="button" aria-label="Move up" onClick={() => nudge(0, -4)}>▲</button><button type="button" aria-label="Move left" onClick={() => nudge(-4, 0)}>◀</button><button type="button" aria-label="Operate nearby console" onClick={engageConsole}>E</button><button type="button" aria-label="Move right" onClick={() => nudge(4, 0)}>▶</button><button type="button" aria-label="Move down" onClick={() => nudge(0, 4)}>▼</button></div>}
      {menuOpen && <OpeningMenu saved={saveConfirmed} onResume={closeMenu} onRestart={restartStage} onSave={saveAndContinue} onExit={exitToTitle} />}
    </main>
  );
}
