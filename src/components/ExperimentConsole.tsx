import { deriveRetestIntensity, type SoundExperimentState, type SoundIntensity, type SoundStimulus } from '../engine/soundExperiment';

interface Props {
  state: SoundExperimentState;
  cycling: boolean;
  resetting: boolean;
  anticipationReady: boolean;
  onSelectStimulus: (stimulus: SoundStimulus) => void;
  onSetIntensity: (intensity: SoundIntensity) => void;
  onTrigger: () => void;
  onReset: () => void;
}

const stimulusLabels: Record<SoundStimulus, { mark: string; label: string; detail: string }> = {
  bell: { mark: 'I', label: 'Bell', detail: 'struck brass' },
  'music-box': { mark: 'II', label: 'Music', detail: 'pinned cylinder' },
  'galvanic-hum': { mark: 'III', label: 'Galvanic', detail: 'induction coil' },
};

export function ExperimentConsole({ state, cycling, resetting, anticipationReady, onSelectStimulus, onSetIntensity, onTrigger, onReset }: Props) {
  const selecting = state.stage === 'select-stimulus';
  const setting = state.stage === 'set-intensity';
  const canTrigger = state.stage === 'first-exposure' || state.stage === 'anticipation-retest' && anticipationReady;
  const canReset = state.stage === 'reset-apparatus';
  const charged = state.selectedStimulus && state.selectedIntensity && state.stage !== 'conclusion';
  const displayedIntensity = state.selectedIntensity && state.treatment && (state.stage === 'anticipation-retest' || state.stage === 'conclusion')
    ? deriveRetestIntensity(state.selectedIntensity, state.treatment)
    : state.selectedIntensity;
  return (
    <section
      className={`experiment-console ${charged ? 'is-charged' : ''} ${cycling ? 'is-cycling' : ''} ${resetting ? 'is-resetting' : ''}`}
      aria-label="Victor's acoustic conditioning apparatus"
      data-stimulus={state.selectedStimulus ?? 'unselected'}
      data-intensity={displayedIntensity ?? 'unset'}
    >
      <div className="console-cabinet" aria-hidden="true"><i /><i /><i /><span /></div>
      <header className="console-nameplate"><small>Frankenstein · Acoustic Inquiry</small><strong>Resonance Apparatus № I</strong></header>
      <div className="console-galvanometer" aria-hidden="true"><span className="console-needle" /><i>0</i><i>RESONANCE</i><i>∞</i></div>
      <div className="console-tubes" aria-hidden="true"><i /><i /><i /></div>

      <fieldset className="console-stimuli" disabled={!selecting || cycling || resetting}>
        <legend>Acoustic source</legend>
        {(Object.keys(stimulusLabels) as SoundStimulus[]).map(stimulus => {
          const item = stimulusLabels[stimulus];
          return <button key={stimulus} type="button" className={state.selectedStimulus === stimulus ? 'is-selected' : ''} aria-pressed={state.selectedStimulus === stimulus} aria-label={`Select ${item.label}: ${item.detail}`} onClick={() => onSelectStimulus(stimulus)}><i>{item.mark}</i><b>{item.label}</b><span>{item.detail}</span></button>;
        })}
      </fieldset>

      <fieldset className="console-lever" disabled={!setting || cycling || resetting}>
        <legend>Pressure</legend>
        <div className={`lever-track lever-${displayedIntensity ?? 'neutral'}`} aria-hidden="true"><i /><span /></div>
        <button type="button" className={displayedIntensity === 'low' ? 'is-selected' : ''} aria-pressed={displayedIntensity === 'low'} onClick={() => onSetIntensity('low')}>Low</button>
        <button type="button" className={displayedIntensity === 'strong' ? 'is-selected' : ''} aria-pressed={displayedIntensity === 'strong'} onClick={() => onSetIntensity('strong')}>Strong</button>
      </fieldset>

      <div className="console-actions">
        <button className="console-reset" type="button" disabled={!canReset || cycling || resetting} onClick={onReset}><i aria-hidden="true" />{resetting ? 'Re-cocking…' : 'Reset flywheel'}</button>
        <button className="console-trigger" type="button" disabled={!canTrigger || cycling || resetting} onClick={onTrigger} aria-label={state.stage === 'anticipation-retest' ? 'Trigger the retest' : 'Trigger the first sound exposure'}><i aria-hidden="true" /><b>{cycling ? 'Sounding' : 'Trigger'}</b><span>{state.stage === 'anticipation-retest' ? 'Retest' : 'Exposure I'}</span></button>
      </div>
      <footer className="console-status" aria-live="polite"><i aria-hidden="true" /><span>{cycling ? 'Circuit engaged · observe the subject' : resetting ? 'Flywheel returning to zero' : state.stage === 'anticipation-retest' ? anticipationReady ? `Retest armed at ${displayedIntensity} · subject behavior preceded activation` : 'Apparatus silent · observe the subject before touching the plunger' : state.selectedStimulus ? `${stimulusLabels[state.selectedStimulus].label} circuit selected` : 'Awaiting configuration'}</span></footer>
    </section>
  );
}
