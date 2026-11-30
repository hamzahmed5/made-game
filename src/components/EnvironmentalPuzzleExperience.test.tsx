import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  initialOpeningState,
  reduceOpening,
  type CommunicationResponse,
  type DoctorResponse,
  type FireResponse,
  type FirstContactChoice,
  type OpeningAction,
  type OutsideResponse,
} from '../engine/opening';
import { initialSoundExperimentState, reduceSoundExperiment, type ExperimentTreatment, type SoundIntensity, type SoundStimulus } from '../engine/soundExperiment';
import {
  BLOCKAGE_TARGET,
  CREATURE_TARGET,
  initialEnvironmentalPuzzleState,
  reduceEnvironmentalPuzzle,
  RELAY_SEQUENCE,
  RELAY_TARGET,
  solutionTarget,
  type EnvironmentalPuzzleState,
} from '../engine/environmentalPuzzle';
import { EnvironmentalPuzzleExperience } from './EnvironmentalPuzzleExperience';

interface OpeningRoute {
  first: FirstContactChoice;
  doctor: DoctorResponse;
  communication: CommunicationResponse;
  fire: FireResponse;
  outside: OutsideResponse;
}

const PROTECTIVE: OpeningRoute = { first: 'gentle', doctor: 'comfort', communication: 'reassure', fire: 'protect', outside: 'stay-close' };
const MIXED: OpeningRoute = { first: 'cautious', doctor: 'comfort', communication: 'honest', fire: 'observe', outside: 'explain' };
const WOUNDED: OpeningRoute = { first: 'clinical', doctor: 'anger', communication: 'withdraw', fire: 'push', outside: 'retreat' };

function completedOpening(route: OpeningRoute) {
  const actions: OpeningAction[] = [
    { type: 'witness-creation' }, { type: 'introduce-doctor' }, { type: 'begin-first-contact' },
    { type: 'choose-first-contact', choice: route.first }, { type: 'trigger-accident' }, { type: 'register-fear' },
    { type: 'face-creature-fear' }, { type: 'choose-doctor-response', choice: route.doctor }, { type: 'hear-first-feeling' },
    { type: 'invite-communication' }, { type: 'choose-communication-response', choice: route.communication }, { type: 'recognize-relationship' },
    { type: 'demonstrate-fire' }, { type: 'acknowledge-fire-pain' }, { type: 'choose-fire-response', choice: route.fire },
    { type: 'open-exterior' }, { type: 'resolve-door' }, { type: 'witness-outside' }, { type: 'acknowledge-lantern-recall' },
    { type: 'process-outside' }, { type: 'choose-outside-response', choice: route.outside },
  ];
  return actions.reduce(reduceOpening, initialOpeningState());
}

function completedExperiment(route: OpeningRoute, stimulus: SoundStimulus, intensity: SoundIntensity, treatment: ExperimentTreatment) {
  let state = initialSoundExperimentState(completedOpening(route))!;
  state = reduceSoundExperiment(state, { type: 'acknowledge-briefing' });
  state = { ...state, player: { x: 45, y: 86 } };
  state = reduceSoundExperiment(state, { type: 'engage-console' });
  state = reduceSoundExperiment(state, { type: 'select-stimulus', stimulus });
  state = reduceSoundExperiment(state, { type: 'set-intensity', intensity });
  state = reduceSoundExperiment(state, { type: 'complete-first-exposure' });
  state = reduceSoundExperiment(state, { type: 'acknowledge-response' });
  state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment });
  state = reduceSoundExperiment(state, { type: 'reset-apparatus' });
  return reduceSoundExperiment(state, { type: 'complete-retest' });
}

function atHistory(route = PROTECTIVE, stimulus: SoundStimulus = 'music-box', intensity: SoundIntensity = 'low', treatment: ExperimentTreatment = 'stop'): EnvironmentalPuzzleState {
  let state = initialEnvironmentalPuzzleState(completedExperiment(route, stimulus, intensity, treatment))!;
  state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-aftershock' });
  state = { ...state, player: { x: BLOCKAGE_TARGET.x, y: BLOCKAGE_TARGET.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'inspect-blockage' });
  state = reduceEnvironmentalPuzzle(state, { type: 'acknowledge-inspection' });
  state = { ...state, player: { x: RELAY_TARGET.x, y: RELAY_TARGET.y } };
  state = reduceEnvironmentalPuzzle(state, { type: 'engage-relay' });
  for (const operation of RELAY_SEQUENCE) state = reduceEnvironmentalPuzzle(state, { type: 'operate-relay', operation });
  state = { ...state, player: { x: CREATURE_TARGET.x, y: CREATURE_TARGET.y } };
  return reduceEnvironmentalPuzzle(state, { type: 'request-strength' });
}

function atResolution(): EnvironmentalPuzzleState {
  let state = reduceEnvironmentalPuzzle(atHistory(), { type: 'acknowledge-history' });
  const target = solutionTarget(state.solution);
  state = { ...state, player: { x: target.x, y: target.y } };
  return reduceEnvironmentalPuzzle(state, { type: 'prepare-solution' });
}

describe('Fallen Conduit authored timing and pause safety', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  function render(state: EnvironmentalPuzzleState, onChange = vi.fn(), onExit = vi.fn()) {
    act(() => root.render(<EnvironmentalPuzzleExperience state={state} onChange={onChange} onSave={() => undefined} onExit={onExit} />));
    return { onChange, onExit };
  }

  it('integrates the approved laboratory painting and explicit puzzle route', () => {
    render(initialEnvironmentalPuzzleState(completedExperiment(PROTECTIVE, 'music-box', 'low', 'stop'))!);
    const game = container.querySelector<HTMLElement>('.environmental-puzzle')!;
    expect(game.classList.contains('location-main-laboratory')).toBe(true);
    expect(game.style.getPropertyValue('--opening-background')).toContain('/assets/locations/IMG_9635.PNG');
    expect(game.dataset.solution).toBe('cooperative-lift');
  });

  it.each([
    ['cooperative', atHistory(), 'willing-strength'],
    ['guarded', atHistory(MIXED, 'bell', 'low', 'repeat'), 'guarded-strength'],
    ['forceful', atHistory(WOUNDED, 'galvanic-hum', 'strong', 'intensify'), 'defiant-distance'],
  ] as const)('holds the %s history performance silently before explanation', (_name, state, performance) => {
    render(state);
    const game = container.querySelector<HTMLElement>('.environmental-puzzle')!;
    expect(game.dataset.historyReady).toBe('false');
    expect(container.querySelector('.puzzle-creature')?.getAttribute('data-performance')).toBe(performance);
    expect(container.querySelector('.puzzle-history-trace')).toBeNull();

    act(() => vi.advanceTimersByTime(1799));
    expect(game.dataset.historyReady).toBe('false');
    act(() => vi.advanceTimersByTime(1));
    expect(game.dataset.historyReady).toBe('true');
    expect(container.querySelector('.puzzle-history-trace')).not.toBeNull();
  });

  it('cancels and rearms the silent history beat around pause', () => {
    const { onChange } = render(atHistory());
    act(() => vi.advanceTimersByTime(600));
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(2000));
    expect(container.querySelector<HTMLElement>('.environmental-puzzle')?.dataset.historyReady).toBe('false');
    act(() => (container.querySelector('.opening-menu nav button') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1799));
    expect(container.querySelector<HTMLElement>('.environmental-puzzle')?.dataset.historyReady).toBe('false');
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector<HTMLElement>('.environmental-puzzle')?.dataset.historyReady).toBe('true');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not commit resolution behind pause and commits once after resume', () => {
    const { onChange } = render(atResolution());
    expect(container.querySelector<HTMLElement>('.environmental-puzzle')?.dataset.resolving).toBe('true');
    act(() => vi.advanceTimersByTime(500));
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(2000));
    expect(onChange).not.toHaveBeenCalled();

    act(() => (container.querySelector('.opening-menu nav button') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1699));
    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].stage).toBe('cross-threshold');
    act(() => vi.advanceTimersByTime(2000));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('cancels pending resolution when exiting to title', () => {
    const { onChange, onExit } = render(atResolution());
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    const buttons = container.querySelectorAll<HTMLButtonElement>('.opening-menu nav button');
    act(() => buttons[3].click());
    act(() => vi.advanceTimersByTime(2000));
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
  });
});
