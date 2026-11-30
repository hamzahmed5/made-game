import { useEffect, useState } from 'react';
import { OpeningExperience } from './components/OpeningExperience';
import { SoundExperimentExperience } from './components/SoundExperimentExperience';
import { EnvironmentalPuzzleExperience } from './components/EnvironmentalPuzzleExperience';
import {
  beginEnvironmentalPuzzleCampaign,
  beginSoundExperimentCampaign,
  CAMPAIGN_SAVE_KEY,
  migrateOpeningSavesToCampaign,
  openingCampaign,
  parseCampaignSave,
  type CampaignState,
} from './engine/campaign';
import { initialOpeningState, LEGACY_OPENING_SAVE_KEY, OLDEST_OPENING_SAVE_KEY, OPENING_SAVE_KEY } from './engine/opening';

function readStoredCampaign(): CampaignState | null {
  const current = parseCampaignSave(localStorage.getItem(CAMPAIGN_SAVE_KEY));
  if (current) return current;
  const migrated = migrateOpeningSavesToCampaign(
    localStorage.getItem(OPENING_SAVE_KEY),
    localStorage.getItem(LEGACY_OPENING_SAVE_KEY),
    localStorage.getItem(OLDEST_OPENING_SAVE_KEY),
  );
  if (migrated) localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(migrated));
  return migrated;
}

export default function App() {
  const [loaded] = useState(() => readStoredCampaign());
  const [screen, setScreen] = useState<'title' | 'game'>('title');
  const [campaign, setCampaign] = useState<CampaignState>(() => loaded ?? openingCampaign(initialOpeningState()));
  const [hasSave, setHasSave] = useState(() => Boolean(loaded));

  useEffect(() => {
    if (screen === 'game') {
      localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(campaign));
      setHasSave(true);
    }
  }, [campaign, screen]);

  const begin = () => {
    const fresh = openingCampaign(initialOpeningState());
    setCampaign(fresh);
    localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(fresh));
    setHasSave(true);
    setScreen('game');
  };

  const resume = () => {
    const saved = readStoredCampaign();
    if (saved) {
      setCampaign(saved);
      setScreen('game');
      return;
    }
    begin();
  };

  const saveCurrent = () => {
    localStorage.setItem(CAMPAIGN_SAVE_KEY, JSON.stringify(campaign));
    setHasSave(true);
  };

  const beginExperiment = () => {
    const next = beginSoundExperimentCampaign(campaign);
    if (next) setCampaign(next);
  };

  const beginPuzzle = () => {
    const next = beginEnvironmentalPuzzleCampaign(campaign);
    if (next) setCampaign(next);
  };

  if (screen === 'game' && campaign.phase === 'opening') return <OpeningExperience state={campaign.state} onChange={state => setCampaign(openingCampaign(state))} onSave={saveCurrent} onExit={() => setScreen('title')} onBeginExperiment={beginExperiment} />;
  if (screen === 'game' && campaign.phase === 'sound-experiment') return <SoundExperimentExperience state={campaign.state} onChange={state => setCampaign({ version: 1, phase: 'sound-experiment', state })} onSave={saveCurrent} onExit={() => setScreen('title')} onBeginPuzzle={beginPuzzle} />;
  if (screen === 'game' && campaign.phase === 'environmental-puzzle') return <EnvironmentalPuzzleExperience state={campaign.state} onChange={state => setCampaign({ version: 1, phase: 'environmental-puzzle', state })} onSave={saveCurrent} onExit={() => setScreen('title')} />;
  return <main className="title-screen-new"><div className="title-art" aria-hidden="true" /><section className="title-copy"><small>A Gothic narrative adventure</small><h1>MADE</h1><p className="tagline">Are monsters born—or does the world make them?</p><div className="title-rule" /><p>You are <strong>Dr. Victor Frankenstein.</strong> The life you made is already standing. What it becomes begins with what you teach it.</p><div className="title-actions"><button className="primary" onClick={begin}>Begin the first breath</button>{hasSave && <button className="secondary" onClick={resume}>Continue the night</button>}</div><footer>Move · Explore · Choose · Be remembered</footer></section></main>;
}
