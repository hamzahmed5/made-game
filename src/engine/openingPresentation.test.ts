import { describe, expect, it } from 'vitest';
import { initialOpeningState, reduceOpening } from './opening';
import { OPENING_LOCATIONS, OPENING_STAGE_PRESENTATION, presentationForStage, restartOpeningStage } from './openingPresentation';

describe('authored opening presentation', () => {
  it('maps every canonical stage to a known authored location', () => {
    for (const presentation of Object.values(OPENING_STAGE_PRESENTATION)) {
      expect(OPENING_LOCATIONS[presentation.locationId]).toBeDefined();
      expect(presentation.objective.length).toBeGreaterThan(4);
      expect(presentation.entryPosition.x).toBeGreaterThanOrEqual(0);
      expect(presentation.floorY).toBeGreaterThan(70);
    }
  });

  it('only enables movement for the four story-driven approach beats', () => {
    const authored = Object.values(OPENING_STAGE_PRESENTATION)
      .filter(stage => stage.movement === 'authored')
      .map(stage => stage.stage);
    expect(authored).toEqual(['first-contact', 'accident-setup', 'fire-lesson', 'exterior-threshold']);
    expect(presentationForStage('first-contact').interaction?.action).toEqual({ type: 'begin-first-contact' });
    expect(presentationForStage('accident-setup').interaction?.action).toEqual({ type: 'trigger-accident' });
    expect(presentationForStage('fire-lesson').interaction?.action).toEqual({ type: 'demonstrate-fire' });
    expect(presentationForStage('exterior-threshold').interaction?.action).toEqual({ type: 'open-exterior' });
  });

  it('authors glass and exterior attention independently of actor animation', () => {
    expect(presentationForStage('glass-impact').attentionTarget).toBe('broken-glass');
    expect(presentationForStage('fear').attentionTarget).toBe('broken-glass');
    expect(presentationForStage('doctor-response').attentionTarget).toBe('doctor');
    expect(presentationForStage('fire-pain').attentionTarget).toBe('fire');
    expect(presentationForStage('door-cooperation').attentionTarget).toBe('door');
    expect(presentationForStage('lantern-recall').attentionTarget).toBe('lantern');
    expect(presentationForStage('outside-sensation').locationId).toBe('laboratory-grounds');
    expect(presentationForStage('outside-sensation').attentionTarget).toBe('environment');
  });

  it('restarts blocking without duplicating canonical memories or effects', () => {
    let state = initialOpeningState();
    state = reduceOpening(state, { type: 'witness-creation' });
    state = reduceOpening(state, { type: 'introduce-doctor' });
    state = reduceOpening(state, { type: 'begin-first-contact' });
    state = reduceOpening(state, { type: 'choose-first-contact', choice: 'gentle' });
    const moved = { ...state, player: { x: 9, y: 72 }, facing: 'right' as const };
    const restarted = restartOpeningStage(moved);
    expect(restarted.stage).toBe('accident-setup');
    expect(restarted.player).toEqual(presentationForStage('accident-setup').entryPosition);
    expect(restarted.memories).toEqual(state.memories);
    expect(restarted.traits).toEqual(state.traits);
    expect(restarted.choiceHistory).toEqual(state.choiceHistory);
  });
});
