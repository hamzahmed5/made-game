import { useEffect, useRef } from 'react';

interface Props {
  saved: boolean;
  onResume: () => void;
  onRestart: () => void;
  onSave: () => void;
  onExit: () => void;
}

export function OpeningMenu({ saved, onResume, onRestart, onSave, onExit }: Props) {
  const menuRef = useRef<HTMLElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    resumeRef.current?.focus();
    const menu = menuRef.current;
    if (!menu) return;
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const controls = Array.from(menu.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    menu.addEventListener('keydown', trapFocus);
    return () => menu.removeEventListener('keydown', trapFocus);
  }, []);

  return (
    <div className="opening-menu-layer" role="presentation">
      <button className="opening-menu-scrim" type="button" aria-label="Resume the game" onClick={onResume} />
      <section ref={menuRef} className="opening-menu" role="dialog" aria-modal="true" aria-labelledby="opening-menu-title">
        <div className="opening-menu-seal" aria-hidden="true">M</div>
        <small>Victor Frankenstein · Field ledger</small>
        <h2 id="opening-menu-title">The night is paused.</h2>
        <p>What has already been taught remains. You may return to the beginning of this beat without erasing earlier consequences.</p>
        <nav aria-label="Game menu">
          <button ref={resumeRef} className="opening-menu-primary" type="button" onClick={onResume}><span>01</span><b>Resume</b><em>Return to the laboratory</em></button>
          <button type="button" onClick={onRestart}><span>02</span><b>Restart stage</b><em>Restore this beat’s authored blocking</em></button>
          <button type="button" onClick={onSave}><span>03</span><b>{saved ? 'Progress saved' : 'Save & continue'}</b><em>{saved ? 'The record is secure' : 'Write the current state to the record'}</em></button>
          <button type="button" onClick={onExit}><span>04</span><b>Exit to title</b><em>Your saved night remains</em></button>
        </nav>
        <footer><kbd>Esc</kbd> Resume</footer>
      </section>
    </div>
  );
}
