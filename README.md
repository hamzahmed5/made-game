# MADE — Are Monsters Born, or Are They Made?

A gothic, choice-driven narrative game inspired by Mary Shelley's *Frankenstein*. You play Dr. Victor Frankenstein. The Creature you made is already standing, and what it becomes depends on how you treat it.

**▶ Play in the browser:** https://hamzahmed5.github.io/made-game/play/
**🎬 Demo video:** see the Devpost submission

## How it plays

The game has three connected phases. Choices made early carry into the later ones.

1. **The Opening (Prologue).** First contact, a shattered retort, a lesson with fire, and the Creature's first time outside. Every choice shifts hidden traits (trust, empathy, fear, anger, self-worth) and creates memories the Creature keeps.
2. **Experiment I: The Sound Chamber.** Configure the Resonance Apparatus (source and pressure), observe the Creature's response, then stop, repeat or intensify. A retest shows whether it has learned to anticipate the sound. How close it stands to Victor depends on the earlier phase.
3. **Obstruction I: The Fallen Conduit.** An environmental puzzle: inspect the wreck, restore the counterweight relay in the right order (Ground → Brake → Prime), then ask the Creature for help. Its history decides the route: **cooperative lift**, **guarded lift** or **forceful clearance**.

Victor's Record keeps a log of everything the Creature remembers. Progress saves automatically, and *Continue the night* resumes it.

### Controls
- Move: **WASD** / **arrow keys**
- Interact: **E**
- Menu (resume, restart stage, save, exit): **Esc**

## Tech
React 18 · TypeScript · Vite · Vitest (unit/component tests) · Playwright (end-to-end route tests).

## Run locally
```bash
npm install
npm run dev      # start the dev server
npm test         # run the unit and component tests
npm run build    # production build to dist/
```

## Repository layout
- `src/`: game engine, phases, components and data
- `public/assets/`: artwork (characters, locations)
- `tests/e2e/`: Playwright tests for the three Phase 3 routes
- `play/`: the built game served by GitHub Pages

## Built with Kiro
Kiro was used in building the game's UI/UX.

## Credits
Story inspired by *Frankenstein* (Mary Shelley, 1818, public domain). Artwork was generated with Google Gemini.

## License
MIT. See [LICENSE](LICENSE).
