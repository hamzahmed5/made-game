import { useState } from 'react';

interface TitleScreenProps {
  hasExistingSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
}

export function TitleScreen({ hasExistingSave, onNewGame, onContinue }: TitleScreenProps) {
  const [showCredits, setShowCredits] = useState(false);

  return (
    <div className="title-screen">
      {/* Scene background — lab from IMG_9636 locations section */}
      <div className="title-bg">
        <div
          className="title-bg-img"
          style={{
            backgroundImage: "url('/assets/locations/Gemini_Generated_Image_cw834zcw834zcw83.jpg')",
          }}
          aria-hidden="true"
        />
      </div>

      {/* Frankenstein monster — drawn with SVG in CreatureDisplay */}
      <div className="title-monster-wrap" aria-hidden="true">
        <div className="title-monster-sprite">
          {/* Inline the standing ghost SVG directly for the title */}
          <svg viewBox="0 0 192 320" width="300" height="500"
            style={{ imageRendering: 'pixelated' }}>
            {/* Hair */}
            <rect x="56"  y="8"   width="8"   height="8"   fill="#181010" />
            <rect x="128" y="8"   width="8"   height="8"   fill="#181010" />
            <rect x="48"  y="16"  width="96"  height="8"   fill="#181010" />
            <rect x="40"  y="24"  width="8"   height="8"   fill="#181010" />
            <rect x="144" y="24"  width="8"   height="8"   fill="#181010" />
            <rect x="40"  y="32"  width="16"  height="136" fill="#181010" />
            <rect x="48"  y="32"  width="8"   height="144" fill="#0c0808" />
            <rect x="136" y="32"  width="16"  height="136" fill="#181010" />
            <rect x="136" y="32"  width="8"   height="144" fill="#0c0808" />
            {/* Head */}
            <rect x="56"  y="16"  width="80"  height="72"  fill="#d0c8b8" />
            <rect x="56"  y="16"  width="8"   height="72"  fill="#a09080" />
            <rect x="128" y="16"  width="8"   height="72"  fill="#a09080" />
            {/* Eyes */}
            <rect x="64"  y="36"  width="24"  height="16"  fill="#e8e8f8" />
            <rect x="104" y="36"  width="24"  height="16"  fill="#e8e8f8" />
            <rect x="68"  y="38"  width="16"  height="12"  fill="#c0c8ff" />
            <rect x="108" y="38"  width="16"  height="12"  fill="#c0c8ff" />
            <rect x="72"  y="40"  width="4"   height="4"   fill="#080808" />
            <rect x="112" y="40"  width="4"   height="4"   fill="#080808" />
            {/* Mouth */}
            <rect x="72"  y="68"  width="48"  height="8"   fill="#a09080" />
            <rect x="76"  y="70"  width="40"  height="4"   fill="#908878" />
            {/* Neck */}
            <rect x="80"  y="88"  width="32"  height="16"  fill="#d0c8b8" />
            {/* Body robe */}
            <rect x="48"  y="104" width="96"  height="104" fill="#d8d0c0" />
            <rect x="48"  y="104" width="8"   height="104" fill="#a09080" />
            <rect x="136" y="104" width="8"   height="104" fill="#a09080" />
            {/* Arms */}
            <rect x="24"  y="112" width="32"  height="80"  fill="#d8d0c0" />
            <rect x="24"  y="112" width="8"   height="80"  fill="#a09080" />
            <rect x="136" y="112" width="32"  height="80"  fill="#d8d0c0" />
            <rect x="160" y="112" width="8"   height="80"  fill="#a09080" />
            <rect x="20"  y="184" width="32"  height="16"  fill="#d0c8b8" />
            <rect x="140" y="184" width="32"  height="16"  fill="#d0c8b8" />
            {/* Robe lower */}
            <rect x="40"  y="208" width="112" height="72"  fill="#d8d0c0" />
            <rect x="32"  y="232" width="128" height="56"  fill="#c0b8a8" />
            <rect x="40"  y="264" width="112" height="32"  fill="#a09080" />
            <rect x="56"  y="288" width="80"  height="16"  fill="#a09080" />
            <rect x="64"  y="296" width="64"  height="8"   fill="#787068" />
            {/* Hair lower */}
            <rect x="40"  y="168" width="8"   height="64"  fill="#181010" />
            <rect x="48"  y="176" width="8"   height="48"  fill="#0c0808" />
            <rect x="144" y="168" width="8"   height="64"  fill="#181010" />
            <rect x="136" y="176" width="8"   height="48"  fill="#0c0808" />
          </svg>
        </div>
      </div>

      {/* Main content */}
      <main className="title-content" role="main">
        <div className="title-eyebrow">A gothic narrative</div>

        <h1 className="title-logo">MADE</h1>

        <p className="title-tagline">
          "Are monsters born, or does the world make them?"
        </p>

        <div className="title-divider" aria-hidden="true" />

        <p className="title-intro">
          You wake on a table. A man who built you runs in terror.
          Every choice you make shapes what you become.
        </p>

        <div className="title-actions">
          <button className="btn-primary" onClick={onNewGame}>
            Begin New Story
          </button>
          {hasExistingSave && (
            <button className="btn-secondary" onClick={onContinue}>
              Continue Story
            </button>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="title-footer">
        <button className="btn-ghost-sm" onClick={() => setShowCredits(true)}>Credits</button>
        <button className="btn-ghost-sm" onClick={() => setShowCredits(true)}>About</button>
      </footer>

      {/* Credits dialog */}
      {showCredits && (
        <div
          className="dialog-overlay"
          onClick={() => setShowCredits(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="credits-title"
        >
          <div className="dialog-box" onClick={(e) => e.stopPropagation()}>
            <h2 className="dialog-title" id="credits-title">MADE — Credits</h2>
            <div className="dialog-body">
              <p>A gothic narrative game inspired by Mary Shelley's <em>Frankenstein</em>.</p>
              <p>Built for the Kiroween 2026 hackathon using React, TypeScript, and Vite.</p>
              <p>
                <strong style={{ color: 'var(--col-bone)' }}>Privacy:</strong>{' '}
                Only story progress is stored locally. No personal data collected.
              </p>
              <p>Pixel art and atmospheric images generated with Google Gemini.</p>
            </div>
            <div className="dialog-actions">
              <button className="btn-secondary" onClick={() => setShowCredits(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
