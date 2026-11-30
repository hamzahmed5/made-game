import type { GameState, EndingType } from '../engine/types';
import { ENDING_DATA } from '../engine/endings';
import { getEndingDialogue } from '../services/dialogueService';
import { CreatureDisplay } from './CreatureDisplay';

interface EndingScreenProps {
  gameState: GameState;
  onNewGame: () => void;
  onReset: () => void;
}

const ENDING_EXPRESSION: Record<EndingType, string> = {
  protector:  'hopeful',
  outcast:    'sad',
  avenger:    'angry',
  unfinished: 'neutral',
};

const BG_IMAGES: Record<EndingType, string> = {
  protector:  '/assets/locations/Gemini_Generated_Image_yk53o3yk53o3yk53.jpg',
  outcast:    '/assets/locations/Gemini_Generated_Image_5rfvhw5rfvhw5rfv.jpg',
  avenger:    '/assets/locations/Gemini_Generated_Image_1q4ztp1q4ztp1q4z.jpg',
  unfinished: '/assets/locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg',
};

export function EndingScreen({ gameState, onNewGame, onReset }: EndingScreenProps) {
  const endingType = (gameState.endingType ?? 'unfinished') as EndingType;
  const ending     = ENDING_DATA[endingType];
  const dialogue   = getEndingDialogue(endingType);
  const expression = ENDING_EXPRESSION[endingType];
  const bgImg      = BG_IMAGES[endingType];

  return (
    <div className="ending-screen">
      {/* Background */}
      <div className="ending-bg" aria-hidden="true">
        <div className="ending-bg-image" style={{ backgroundImage: `url('${bgImg}')` }} />
      </div>

      {/* Left: ending text */}
      <main className="ending-content" role="main">
        <div className="ending-ornament" aria-hidden="true">† ✦ †</div>

        <div className="ending-type-label">Ending Reached</div>

        <h1 className="ending-title" style={{ color: ending.color }}>
          {ending.title}
        </h1>

        <p className="ending-subtitle" style={{ color: ending.color }}>
          {ending.subtitle}
        </p>

        <div className="ending-divider" style={{ background: ending.color }} aria-hidden="true" />

        <p className="ending-description">{ending.description}</p>

        {dialogue && (
          <blockquote
            className="ending-quote"
            style={{ borderColor: ending.color }}
            aria-label="The Creature's final words"
          >
            {dialogue}
          </blockquote>
        )}

        <div className="ending-actions">
          <button className="btn-primary" onClick={onNewGame}>Begin Again</button>
          <button className="btn-secondary" onClick={onReset}>Return to Title</button>
        </div>

        <p className="ending-meta">
          {gameState.stepIndex} choices · {gameState.memories.length}{' '}
          {gameState.memories.length === 1 ? 'memory' : 'memories'}
        </p>
      </main>

      {/* Right: live creature display with ending expression */}
      <div className="ending-monster-col">
        <CreatureDisplay
          expression={expression}
          eventId={`ending-${endingType}`}
        />
      </div>
    </div>
  );
}
