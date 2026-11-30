import { useState, useEffect, useRef } from 'react';
import type { GameState, Choice } from '../engine/types';
import type { StoryEvent } from '../engine/types';
import { TraitsPanel } from './TraitsPanel';
import { CreatureDisplay } from './CreatureDisplay';
import { getDialogue } from '../services/dialogueService';

const TOTAL_STEPS = 10;

interface StoryScreenProps {
  gameState: GameState;
  currentEvent: StoryEvent;
  onChoice: (choice: Choice) => void;
  onReset: () => void;
}

export function StoryScreen({
  gameState,
  currentEvent,
  onChoice,
  onReset,
}: StoryScreenProps) {
  const [dialogue, setDialogue] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const narrativeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDialogue('');
    setChoosing(false);
    getDialogue(gameState).then((result) => setDialogue(result.text));
    narrativeRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentEvent.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleChoice(choice: Choice) {
    if (choosing) return;
    setChoosing(true);
    setTimeout(() => onChoice(choice), 300);
  }

  // Pick background from the pixel art sheet (IMG_9636.PNG has lab + hall + library + bedroom)
  const bgImage = currentEvent.locationImage
    ? `/assets/${currentEvent.locationImage}`
    : '/assets/locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg';

  const expression = currentEvent.creatureExpression ?? 'neutral';
  const visitedCount = gameState.stepIndex;
  const currentStep = gameState.stepIndex;

  return (
    <div className="story-screen">
      {/* Scene background */}
      <div className="scene-bg" aria-hidden="true">
        <div className="scene-bg-image" style={{ backgroundImage: `url('${bgImage}')` }} />
        <div className="scene-bg-vignette" />
      </div>

      {/* Header bar */}
      <header className="story-header">
        <div className="story-header-title">MADE</div>
        <nav className="progress-track" aria-label="Story progress">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => {
            const cls =
              i < visitedCount ? 'progress-pip visited'
              : i === currentStep ? 'progress-pip current'
              : 'progress-pip';
            return (
              <div key={i} className={cls}
                aria-label={`Step ${i + 1}${i < visitedCount ? ': visited' : i === currentStep ? ': current' : ''}`}
              />
            );
          })}
        </nav>
      </header>

      {/* Two-column main area */}
      <main className="story-main">

        {/* RIGHT COLUMN: creature — rendered first in DOM, placed right via CSS grid */}
        <div className="story-creature-col">
          <CreatureDisplay expression={expression} eventId={currentEvent.id} />
        </div>

        {/* LEFT COLUMN: narrative + choices */}
        <div className="story-text-col" ref={narrativeRef}>

          <article className="narrative-panel">
            <div className="narrative-top-line" aria-hidden="true" />
            <p className="narrative-text">{currentEvent.narrativeText}</p>
            {dialogue && (
              <div className="creature-speech" aria-label="The Creature speaks">
                <span className="creature-speech-name">The Creature</span>
                <p className="creature-speech-text">"{dialogue}"</p>
              </div>
            )}
          </article>

          <section className="choices-section" aria-label="Your choices">
            <div className="choices-label">What do you do?</div>
            {currentEvent.choices.map((choice, index) => (
              <button
                key={choice.id}
                className={`choice-btn${choosing ? ' choosing' : ''}`}
                onClick={() => handleChoice(choice)}
                disabled={choosing}
                aria-label={choice.text}
              >
                <span className="choice-key">{String.fromCharCode(65 + index)}</span>
                <span className="choice-text">{choice.text}</span>
              </button>
            ))}
          </section>

        </div>
      </main>

      {/* Traits panel */}
      <TraitsPanel traits={gameState.traits} memoryCount={gameState.memories.length} />

      {/* Footer */}
      <footer className="story-footer">
        <span className="story-step-label">
          Part {Math.min(currentStep + 1, TOTAL_STEPS)} / {TOTAL_STEPS}
        </span>
        <button className="btn-ghost-sm" onClick={() => setShowResetConfirm(true)}>
          Reset Story
        </button>
      </footer>

      {/* Reset dialog */}
      {showResetConfirm && (
        <div className="dialog-overlay" onClick={() => setShowResetConfirm(false)}
          role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="dialog-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="dialog-title" id="reset-title">Erase this story?</h2>
            <p className="dialog-body">
              Your progress will be lost. The Creature's journey will be forgotten.
            </p>
            <div className="dialog-actions">
              <button className="btn-secondary" onClick={() => setShowResetConfirm(false)}>Keep playing</button>
              <button className="btn-primary" onClick={() => { setShowResetConfirm(false); onReset(); }}>Erase</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
