import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initialOpeningState, reduceOpening, type OpeningAction } from '../engine/opening';
import { initialSoundExperimentState, reduceSoundExperiment, type SoundExperimentState } from '../engine/soundExperiment';
import { SoundExperimentExperience } from './SoundExperimentExperience';

function completedOpening() {
  const actions: OpeningAction[] = [
    { type: 'witness-creation' }, { type: 'introduce-doctor' }, { type: 'begin-first-contact' },
    { type: 'choose-first-contact', choice: 'gentle' }, { type: 'trigger-accident' }, { type: 'register-fear' },
    { type: 'face-creature-fear' }, { type: 'choose-doctor-response', choice: 'comfort' }, { type: 'hear-first-feeling' },
    { type: 'invite-communication' }, { type: 'choose-communication-response', choice: 'reassure' }, { type: 'recognize-relationship' },
    { type: 'demonstrate-fire' }, { type: 'acknowledge-fire-pain' }, { type: 'choose-fire-response', choice: 'protect' },
    { type: 'open-exterior' }, { type: 'resolve-door' }, { type: 'witness-outside' }, { type: 'acknowledge-lantern-recall' },
    { type: 'process-outside' }, { type: 'choose-outside-response', choice: 'stay-close' },
  ];
  return actions.reduce(reduceOpening, initialOpeningState());
}

function firstExposure(): SoundExperimentState {
  let state = initialSoundExperimentState(completedOpening())!;
  state = reduceSoundExperiment(state, { type: 'acknowledge-briefing' });
  state = { ...state, player: { x: 45, y: 86 } };
  state = reduceSoundExperiment(state, { type: 'engage-console' });
  state = reduceSoundExperiment(state, { type: 'select-stimulus', stimulus: 'music-box' });
  return reduceSoundExperiment(state, { type: 'set-intensity', intensity: 'low' });
}

function anticipationRetest(treatment: 'stop' | 'repeat' | 'intensify' = 'stop'): SoundExperimentState {
  let state = reduceSoundExperiment(firstExposure(), { type: 'complete-first-exposure' });
  state = reduceSoundExperiment(state, { type: 'acknowledge-response' });
  state = reduceSoundExperiment(state, { type: 'choose-treatment', treatment });
  return reduceSoundExperiment(state, { type: 'reset-apparatus' });
}

describe('sound experiment pause cancellation', () => {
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

  function render(state: SoundExperimentState, onChange: (next: SoundExperimentState) => void) {
    act(() => root.render(<SoundExperimentExperience state={state} onChange={onChange} onSave={() => undefined} onExit={() => undefined} />));
  }

  it('opening the menu cancels first-exposure commit behind pause', () => {
    const onChange = vi.fn();
    render(firstExposure(), onChange);
    act(() => (container.querySelector('.console-trigger') as HTMLButtonElement).click());
    expect(container.querySelector('.sound-experiment')?.classList.contains('sound-is-cycling')).toBe(true);
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1600));
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('.opening-menu')).not.toBeNull();
  });

  it('opening the menu cancels retest commit behind pause', () => {
    const onChange = vi.fn();
    render(anticipationRetest(), onChange);
    act(() => vi.advanceTimersByTime(1800));
    act(() => (container.querySelector('.console-trigger') as HTMLButtonElement).click());
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1600));
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('[data-stage="anticipation-retest"]')).not.toBeNull();
  });

  it('integrates the approved laboratory painting through the Phase 2 root', () => {
    const onChange = vi.fn();
    render(initialSoundExperimentState(completedOpening())!, onChange);
    const game = container.querySelector<HTMLElement>('.sound-experiment')!;
    expect(game.classList.contains('location-main-laboratory')).toBe(true);
    expect(game.style.getPropertyValue('--opening-background')).toContain('/assets/locations/IMG_9635.PNG');
  });

  it.each([
    ['stop', 'anticipation-watch'],
    ['repeat', 'brace'],
    ['intensify', 'pre-emptive-retreat'],
  ] as const)('holds the %s anticipation pose before revealing explanation or retest control', (treatment, performance) => {
    const onChange = vi.fn();
    render(anticipationRetest(treatment), onChange);
    const game = container.querySelector<HTMLElement>('.sound-experiment')!;
    const trigger = container.querySelector<HTMLButtonElement>('.console-trigger')!;

    expect(game.dataset.anticipationReady).toBe('false');
    expect(container.querySelector('.experiment-creature')?.getAttribute('data-performance')).toBe(performance);
    expect(container.querySelector('.experiment-trace')).toBeNull();
    expect(container.querySelector('.experiment-subtitle')).toBeNull();
    expect(trigger.disabled).toBe(true);

    act(() => vi.advanceTimersByTime(1799));
    expect(game.dataset.anticipationReady).toBe('false');
    act(() => vi.advanceTimersByTime(1));
    expect(game.dataset.anticipationReady).toBe('true');
    expect(game.classList.contains('anticipation-is-settled')).toBe(true);
    expect(container.querySelector('.experiment-trace')).not.toBeNull();
    expect(trigger.disabled).toBe(false);
  });

  it('cancels and rearms the silent anticipation beat around pause', () => {
    const onChange = vi.fn();
    render(anticipationRetest(), onChange);
    act(() => vi.advanceTimersByTime(600));
    act(() => (container.querySelector('.opening-menu-trigger') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1800));
    expect(container.querySelector<HTMLElement>('.sound-experiment')?.dataset.anticipationReady).toBe('false');

    act(() => (container.querySelector('.opening-menu nav button') as HTMLButtonElement).click());
    act(() => vi.advanceTimersByTime(1799));
    expect(container.querySelector<HTMLElement>('.sound-experiment')?.dataset.anticipationReady).toBe('false');
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector<HTMLElement>('.sound-experiment')?.dataset.anticipationReady).toBe('true');
    expect(onChange).not.toHaveBeenCalled();
  });
});
