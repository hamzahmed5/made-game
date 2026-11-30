import { RELAY_SEQUENCE, type EnvironmentalPuzzleState, type RelayOperation } from '../engine/environmentalPuzzle';

interface Props {
  state: EnvironmentalPuzzleState;
  resolving: boolean;
  onOperate: (operation: RelayOperation) => void;
}

const relayCopy: Record<RelayOperation, { mark: string; title: string; detail: string }> = {
  'ground-coil': { mark: 'I', title: 'Ground coil', detail: 'Drain the live induction spine' },
  'lock-brake': { mark: 'II', title: 'Lock brake', detail: 'Catch the counterweight teeth' },
  'prime-lift': { mark: 'III', title: 'Prime lift', detail: 'Put tension into the chain' },
};

export function CounterweightRelay({ state, resolving, onOperate }: Props) {
  const relayActive = state.stage === 'restore-relay';
  const cleared = state.flags.obstructionCleared;
  const expected = RELAY_SEQUENCE[state.relaySequence.length];
  return (
    <>
      <div className={`puzzle-carriage solution-${state.solution} ${cleared ? 'is-cleared' : ''} ${resolving ? 'is-resolving' : ''}`} aria-hidden="true">
        <span className="carriage-rail" /><span className="carriage-chain chain-a" /><span className="carriage-chain chain-b" />
        <span className="carriage-beam beam-a" /><span className="carriage-beam beam-b" /><span className="carriage-coil"><i /><i /><i /><i /></span>
        <span className="carriage-arc arc-a" /><span className="carriage-arc arc-b" /><span className="carriage-dust" />
        <span className="carriage-counterweight"><i /><b>Ⅳ</b></span>
      </div>

      <section className={`counterweight-relay ${relayActive ? 'is-active' : ''} ${state.flags.relayRestored ? 'is-restored' : ''}`} aria-label="Counterweight relay">
        <header><small>Frankenstein service works</small><strong>Counterweight Relay № II</strong></header>
        <div className="relay-gauge" aria-hidden="true"><i style={{ transform: `rotate(${-58 + state.relaySequence.length * 38}deg)` }} /><span>{state.flags.relayRestored ? 'TENSION HELD' : 'LINE UNSAFE'}</span></div>
        <div className="relay-sequence" role={relayActive ? 'group' : undefined} aria-label={relayActive ? 'Restore the relay in mechanical order' : undefined}>
          {RELAY_SEQUENCE.map((operation, index) => {
            const done = state.relaySequence.includes(operation);
            return <button
              key={operation}
              type="button"
              className={`relay-control relay-${operation.replace(/^[^-]+-/, '')} ${done ? 'is-done' : ''} ${expected === operation ? 'is-next' : ''}`}
              disabled={!relayActive || done}
              onClick={() => onOperate(operation)}
              aria-label={`${relayCopy[operation].title}. ${relayCopy[operation].detail}`}
            ><i>{relayCopy[operation].mark}</i><b>{relayCopy[operation].title}</b><span>{relayCopy[operation].detail}</span><em aria-hidden="true">{done ? '✓' : index + 1}</em></button>;
          })}
        </div>
        <footer><i aria-hidden="true" /><span>{relayActive ? state.relayMistakes ? 'Sequence discharged — begin again at ground' : 'Read the engraved order before touching the teeth' : state.flags.relayRestored ? 'Grounded · braked · primed' : 'Relay awaiting Victor'}</span></footer>
      </section>

      <div className={`puzzle-safety-pawl ${state.solution === 'guarded-lift' ? 'is-required' : ''} ${state.flags.solutionPrepared ? 'is-engaged' : ''}`} aria-hidden="true"><i /><span>SAFETY<br />PAWL</span></div>
      <div className={`puzzle-emergency-release ${state.solution === 'forceful-clearance' ? 'is-required' : ''} ${state.flags.solutionPrepared ? 'is-pulled' : ''}`} aria-hidden="true"><i /><span>EMERGENCY<br />DROP</span></div>
      <div className={`puzzle-threshold ${cleared ? 'is-open' : ''}`} aria-hidden="true"><span /><i /></div>
    </>
  );
}
