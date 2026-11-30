import { useState } from 'react';
import type { Traits } from '../engine/types';
import { traitLabel } from '../engine/traits';

interface TraitsPanelProps {
  traits: Traits;
  memoryCount: number;
}

const TRAIT_INFO: {
  key: keyof Traits;
  label: string;
  cssClass: string;
}[] = [
  { key: 'trust',    label: 'Trust',      cssClass: 'trust'     },
  { key: 'empathy',  label: 'Empathy',    cssClass: 'empathy'   },
  { key: 'fear',     label: 'Fear',       cssClass: 'fear'      },
  { key: 'anger',    label: 'Anger',      cssClass: 'anger'     },
  { key: 'selfWorth',label: 'Self-Worth', cssClass: 'selfworth' },
];

export function TraitsPanel({ traits, memoryCount }: TraitsPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="traits-toggle-btn"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close character state panel' : 'Open character state panel'}
        aria-expanded={open}
        aria-controls="traits-panel"
      >
        <span aria-hidden="true">◈</span>
        <span>State</span>
      </button>

      <aside
        className={`traits-panel${open ? ' open' : ''}`}
        id="traits-panel"
        aria-label="Character state"
      >
        <div className="traits-panel-title">The Creature's State</div>

        {TRAIT_INFO.map(({ key, label, cssClass }) => (
          <div className="trait-item" key={key}>
            <div className="trait-header">
              <span className="trait-name">{label}</span>
              <span className="trait-label">{traitLabel(traits[key])}</span>
            </div>
            <div
              className="trait-bar-track"
              role="progressbar"
              aria-valuenow={traits[key]}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${label}: ${traitLabel(traits[key])}`}
            >
              <div
                className={`trait-bar-fill ${cssClass}`}
                style={{ width: `${traits[key]}%` }}
              />
            </div>
          </div>
        ))}

        <div className="memory-count">
          {memoryCount} {memoryCount === 1 ? 'memory' : 'memories'} recorded
        </div>

        <p
          style={{
            fontSize: '0.68rem',
            color: 'var(--col-faint)',
            lineHeight: 1.5,
            marginTop: '0.5rem',
          }}
        >
          These traits describe the fictional Creature, not you. They are not
          psychological measurements.
        </p>
      </aside>
    </>
  );
}
