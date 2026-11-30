// CreatureDisplay — original SVG pixel-art characters
// Inspired by the MADE sprite sheet aesthetic:
// green-skinned Frankenstein monster, white-robed ghost girl
// drawn as SVG pixel blocks (rect elements on a grid)

interface CreatureDisplayProps {
  expression: string;   // neutral | afraid | angry | hopeful | sad
  eventId: string;
}

// Which character + pose to show
function getCharacter(expression: string, eventId: string): 'frankenstein' | 'ghost' {
  // Ghost for sad/afraid/early events; Frankenstein for confrontation/anger
  if (expression === 'angry' || eventId.includes('confrontation') || eventId.includes('decision') || eventId.includes('resolve')) {
    return 'frankenstein';
  }
  return 'ghost';
}

// ── Frankenstein SVG (inspired by the green-skin bolts character) ─────────
// 24×40 pixel grid, each rect is 8px
function FrankensteinSVG({ expression }: { expression: string }) {
  const angry  = expression === 'angry';
  const sad    = expression === 'sad';
  const afraid = expression === 'afraid';

  // Color palette from the sprite sheet
  const skin   = '#5a8c3a';   // green skin
  const skinDk = '#3d6128';   // dark green (shadow)
  const coat   = '#4a3a6e';   // purple coat
  const coatDk = '#2e2448';   // dark purple
  const vest   = '#8b6020';   // brown vest
  const pants  = '#2a2a3a';   // dark pants
  const bolt   = '#8a9090';   // neck bolts
  const eye    = angry ? '#ff4040' : afraid ? '#c0c0ff' : '#202828';
  const brow   = angry ? '#1a0a0a' : '#2a1a0a';
  const scar   = '#7aaa50';   // lighter scar line
  const hair   = '#1a1a1a';
  const sole   = '#1a1210';

  return (
    <svg
      viewBox="0 0 192 320"
      width="192"
      height="320"
      style={{ imageRendering: 'pixelated' }}
      aria-label="The Creature — Frankenstein's monster"
      role="img"
    >
      {/* ── Neck bolts ── */}
      <rect x="40"  y="96"  width="16" height="8"  fill={bolt} />
      <rect x="136" y="96"  width="16" height="8"  fill={bolt} />
      <rect x="40"  y="88"  width="8"  height="8"  fill={bolt} />
      <rect x="144" y="88"  width="8"  height="8"  fill={bolt} />

      {/* ── Head ── */}
      <rect x="56"  y="24"  width="80" height="80" fill={skin} />
      {/* flat top */}
      <rect x="56"  y="16"  width="80" height="16" fill={skin} />
      <rect x="64"  y="8"   width="64" height="16" fill={skin} />
      {/* shadow sides */}
      <rect x="56"  y="24"  width="8"  height="80" fill={skinDk} />
      <rect x="128" y="24"  width="8"  height="80" fill={skinDk} />

      {/* ── Hair ── */}
      <rect x="64"  y="8"   width="64" height="8"  fill={hair} />
      <rect x="56"  y="16"  width="8"  height="8"  fill={hair} />
      <rect x="128" y="16"  width="8"  height="8"  fill={hair} />

      {/* ── Brow ── */}
      <rect x="64"  y="40"  width="24" height="8"  fill={brow} />
      <rect x="104" y="40"  width="24" height="8"  fill={brow} />
      {/* angry brow slant */}
      {angry && <>
        <rect x="64"  y="32"  width="16" height="8"  fill={brow} />
        <rect x="112" y="32"  width="16" height="8"  fill={brow} />
      </>}

      {/* ── Eyes ── */}
      <rect x="68"  y="48"  width="16" height="16" fill="#f0f0e0" />
      <rect x="108" y="48"  width="16" height="16" fill="#f0f0e0" />
      <rect x="72"  y="52"  width="8"  height="8"  fill={eye} />
      <rect x="112" y="52"  width="8"  height="8"  fill={eye} />
      {/* pupils */}
      <rect x="74"  y="54"  width="4"  height="4"  fill="#080808" />
      <rect x="114" y="54"  width="4"  height="4"  fill="#080808" />

      {/* ── Nose ── */}
      <rect x="88"  y="64"  width="16" height="8"  fill={skinDk} />
      <rect x="84"  y="72"  width="8"  height="8"  fill={skinDk} />
      <rect x="100" y="72"  width="8"  height="8"  fill={skinDk} />

      {/* ── Mouth ── */}
      <rect x="72"  y="84"  width="48" height="8"  fill={skinDk} />
      {angry
        ? <rect x="76"  y="88"  width="40" height="4"  fill="#8a2020" />
        : sad
          ? <>
              <rect x="76"  y="88"  width="8"  height="4"  fill="#6a4030" />
              <rect x="108" y="88"  width="8"  height="4"  fill="#6a4030" />
            </>
          : <rect x="80"  y="88"  width="32" height="4"  fill="#6a8060" />
      }

      {/* ── Scar on forehead ── */}
      <rect x="92"  y="28"  width="8"  height="4"  fill={scar} />
      <rect x="96"  y="32"  width="4"  height="8"  fill={scar} />

      {/* ── Neck ── */}
      <rect x="80"  y="104" width="32" height="16" fill={skin} />

      {/* ── Coat/shoulders ── */}
      <rect x="40"  y="120" width="112" height="8"  fill={coat} />
      {/* lapels */}
      <rect x="80"  y="120" width="16" height="40" fill={vest} />
      <rect x="96"  y="120" width="16" height="40" fill={vest} />
      {/* coat body */}
      <rect x="40"  y="128" width="40"  height="80" fill={coat} />
      <rect x="112" y="128" width="40"  height="80" fill={coat} />
      <rect x="40"  y="120" width="8"   height="88" fill={coatDk} />
      <rect x="144" y="120" width="8"   height="88" fill={coatDk} />

      {/* ── Arms ── */}
      {/* left arm */}
      <rect x="16"  y="128" width="32" height="88" fill={coat} />
      <rect x="16"  y="128" width="8"  height="88" fill={coatDk} />
      {/* left hand */}
      <rect x="8"   y="208" width="40" height="24" fill={skin} />
      <rect x="8"   y="224" width="8"  height="16" fill={skinDk} />
      <rect x="16"  y="224" width="8"  height="20" fill={skin} />
      <rect x="24"  y="224" width="8"  height="20" fill={skin} />
      <rect x="32"  y="224" width="8"  height="18" fill={skin} />
      <rect x="40"  y="224" width="8"  height="14" fill={skin} />

      {/* right arm */}
      <rect x="144" y="128" width="32" height="88" fill={coat} />
      <rect x="168" y="128" width="8"  height="88" fill={coatDk} />
      {/* right hand */}
      <rect x="144" y="208" width="40" height="24" fill={skin} />
      <rect x="168" y="224" width="8"  height="16" fill={skinDk} />
      <rect x="144" y="224" width="8"  height="14" fill={skin} />
      <rect x="152" y="224" width="8"  height="18" fill={skin} />
      <rect x="160" y="224" width="8"  height="20" fill={skin} />
      <rect x="168" y="224" width="8"  height="20" fill={skin} />

      {/* ── Torso ── */}
      <rect x="80"  y="128" width="32" height="80" fill={vest} />
      {/* skull belt buckle */}
      <rect x="84"  y="196" width="24" height="12" fill="#808080" />
      <rect x="88"  y="198" width="6"  height="4"  fill="#303030" />
      <rect x="98"  y="198" width="6"  height="4"  fill="#303030" />
      <rect x="90"  y="202" width="12" height="4"  fill="#303030" />

      {/* ── Pants ── */}
      <rect x="64"  y="208" width="64" height="72" fill={pants} />
      <rect x="64"  y="208" width="8"  height="72" fill="#1a1a28" />
      <rect x="120" y="208" width="8"  height="72" fill="#1a1a28" />
      {/* legs split */}
      <rect x="80"  y="248" width="8"  height="32" fill="#1a1a28" />

      {/* ── Boots ── */}
      <rect x="56"  y="280" width="40" height="24" fill="#3a2820" />
      <rect x="96"  y="280" width="40" height="24" fill="#3a2820" />
      <rect x="56"  y="296" width="40" height="8"  fill={sole} />
      <rect x="96"  y="296" width="40" height="8"  fill={sole} />
      {/* boot toe bulk */}
      <rect x="48"  y="288" width="16" height="16" fill="#3a2820" />
      <rect x="128" y="288" width="16" height="16" fill="#3a2820" />
    </svg>
  );
}

// ── Ghost SVG (inspired by the white-robed long-hair figure) ──────────────
// Poses: standing, bowing, floor, rising
function GhostSVG({ expression }: { expression: string }) {
  const sad    = expression === 'sad';
  const afraid = expression === 'afraid';
  const hopeful = expression === 'hopeful';

  const robe    = '#d8d0c0';
  const robeDk  = '#a09080';
  const robeSh  = '#c0b8a8';
  const hair    = '#181010';
  const hairDk  = '#0c0808';
  const skin    = '#d0c8b8';
  const eyeCol  = '#c0c8ff';

  if (sad) {
    // Bowed/grieving pose — figure hunched forward
    return (
      <svg viewBox="0 0 192 320" width="192" height="320"
        style={{ imageRendering: 'pixelated' }}
        aria-label="The Creature — grieving" role="img">
        {/* Hair falls forward covering face */}
        <rect x="48"  y="80"  width="96"  height="8"   fill={hair} />
        <rect x="40"  y="88"  width="112" height="8"   fill={hair} />
        <rect x="32"  y="96"  width="80"  height="96"  fill={hair} />
        <rect x="40"  y="96"  width="96"  height="8"   fill={hairDk} />
        {/* cascading hair strands */}
        <rect x="32"  y="96"  width="8"   height="120" fill={hair} />
        <rect x="40"  y="96"  width="8"   height="140" fill={hairDk} />
        <rect x="48"  y="96"  width="8"   height="160" fill={hair} />
        <rect x="56"  y="96"  width="8"   height="150" fill={hairDk} />
        <rect x="64"  y="96"  width="8"   height="160" fill={hair} />
        <rect x="72"  y="104" width="8"   height="150" fill={hairDk} />
        <rect x="80"  y="104" width="8"   height="140" fill={hair} />
        {/* Barely visible face */}
        <rect x="80"  y="96"  width="48"  height="40"  fill={skin} />
        <rect x="88"  y="112" width="8"   height="8"   fill={eyeCol} />
        <rect x="104" y="112" width="8"   height="8"   fill={eyeCol} />
        {/* Body hunched */}
        <rect x="40"  y="140" width="112" height="80"  fill={robe} />
        <rect x="40"  y="140" width="8"   height="80"  fill={robeDk} />
        <rect x="144" y="140" width="8"   height="80"  fill={robeDk} />
        {/* Arms reaching down */}
        <rect x="24"  y="148" width="24"  height="56"  fill={robe} />
        <rect x="144" y="148" width="24"  height="56"  fill={robe} />
        <rect x="24"  y="196" width="24"  height="16"  fill={skin} />
        <rect x="144" y="196" width="24"  height="16"  fill={skin} />
        {/* Robe pools on floor */}
        <rect x="32"  y="220" width="128" height="48"  fill={robe} />
        <rect x="24"  y="236" width="144" height="32"  fill={robeSh} />
        <rect x="32"  y="256" width="128" height="16"  fill={robeDk} />
        <rect x="48"  y="264" width="96"  height="8"   fill={robeDk} />
        {/* Hair ends */}
        <rect x="32"  y="216" width="8"   height="32"  fill={hair} />
        <rect x="40"  y="236" width="8"   height="16"  fill={hairDk} />
        <rect x="48"  y="256" width="8"   height="8"   fill={hair} />
      </svg>
    );
  }

  if (afraid) {
    // Cowering pose — crouching, arms up
    return (
      <svg viewBox="0 0 192 320" width="192" height="320"
        style={{ imageRendering: 'pixelated' }}
        aria-label="The Creature — afraid" role="img">
        {/* Hair wild */}
        <rect x="56"  y="128" width="80"  height="8"   fill={hair} />
        <rect x="48"  y="136" width="96"  height="8"   fill={hairDk} />
        <rect x="32"  y="136" width="24"  height="80"  fill={hair} />
        <rect x="136" y="136" width="24"  height="80"  fill={hair} />
        <rect x="40"  y="144" width="8"   height="88"  fill={hairDk} />
        <rect x="144" y="144" width="8"   height="88"  fill={hairDk} />
        {/* Head */}
        <rect x="64"  y="136" width="64"  height="56"  fill={skin} />
        {/* Wide scared eyes */}
        <rect x="68"  y="148" width="20"  height="16"  fill="#f0f0ff" />
        <rect x="104" y="148" width="20"  height="16"  fill="#f0f0ff" />
        <rect x="72"  y="150" width="12"  height="12"  fill={eyeCol} />
        <rect x="108" y="150" width="12"  height="12"  fill={eyeCol} />
        <rect x="76"  y="152" width="4"   height="4"   fill="#080808" />
        <rect x="112" y="152" width="4"   height="4"   fill="#080808" />
        {/* Open mouth */}
        <rect x="76"  y="172" width="40"  height="12"  fill="#200808" />
        <rect x="80"  y="174" width="32"  height="8"   fill="#400010" />
        {/* Arms raised in fear */}
        <rect x="16"  y="136" width="24"  height="72"  fill={robe} />
        <rect x="152" y="136" width="24"  height="72"  fill={robe} />
        <rect x="8"   y="136" width="16"  height="8"   fill={robe} />
        <rect x="168" y="136" width="16"  height="8"   fill={robe} />
        <rect x="8"   y="136" width="16"  height="24"  fill={skin} />
        <rect x="168" y="136" width="16"  height="24"  fill={skin} />
        {/* Crouching body */}
        <rect x="48"  y="192" width="96"  height="64"  fill={robe} />
        <rect x="48"  y="192" width="8"   height="64"  fill={robeDk} />
        <rect x="136" y="192" width="8"   height="64"  fill={robeDk} />
        {/* Robe on floor */}
        <rect x="32"  y="248" width="128" height="40"  fill={robe} />
        <rect x="40"  y="264" width="112" height="24"  fill={robeSh} />
        <rect x="48"  y="280" width="96"  height="8"   fill={robeDk} />
        {/* Hair ends */}
        <rect x="32"  y="216" width="8"   height="32"  fill={hair} />
        <rect x="152" y="216" width="8"   height="32"  fill={hair} />
      </svg>
    );
  }

  if (hopeful) {
    // Rising pose — figure rising, arms slightly extended
    return (
      <svg viewBox="0 0 192 320" width="192" height="320"
        style={{ imageRendering: 'pixelated' }}
        aria-label="The Creature — rising with hope" role="img">
        {/* Long hair */}
        <rect x="56"  y="24"  width="8"   height="8"   fill={hair} />
        <rect x="128" y="24"  width="8"   height="8"   fill={hair} />
        <rect x="48"  y="32"  width="96"  height="8"   fill={hair} />
        <rect x="40"  y="40"  width="16"  height="96"  fill={hair} />
        <rect x="136" y="40"  width="16"  height="96"  fill={hair} />
        <rect x="48"  y="40"  width="8"   height="104" fill={hairDk} />
        <rect x="136" y="40"  width="8"   height="104" fill={hairDk} />
        {/* Head */}
        <rect x="56"  y="32"  width="80"  height="72"  fill={skin} />
        {/* soft hopeful eyes — half-open */}
        <rect x="64"  y="52"  width="20"  height="12"  fill="#e8e8f8" />
        <rect x="108" y="52"  width="20"  height="12"  fill="#e8e8f8" />
        <rect x="68"  y="54"  width="12"  height="8"   fill={eyeCol} />
        <rect x="112" y="54"  width="12"  height="8"   fill={eyeCol} />
        <rect x="70"  y="56"  width="4"   height="4"   fill="#080808" />
        <rect x="114" y="56"  width="4"   height="4"   fill="#080808" />
        {/* gentle smile */}
        <rect x="72"  y="84"  width="8"   height="8"   fill={robeDk} />
        <rect x="80"  y="88"  width="32"  height="8"   fill={robeDk} />
        <rect x="112" y="84"  width="8"   height="8"   fill={robeDk} />
        {/* Neck + body */}
        <rect x="80"  y="104" width="32"  height="16"  fill={skin} />
        <rect x="48"  y="120" width="96"  height="96"  fill={robe} />
        <rect x="48"  y="120" width="8"   height="96"  fill={robeDk} />
        <rect x="136" y="120" width="8"   height="96"  fill={robeDk} />
        {/* Arms reaching outward */}
        <rect x="8"   y="128" width="48"  height="16"  fill={robe} />
        <rect x="136" y="128" width="48"  height="16"  fill={robe} />
        <rect x="8"   y="128" width="24"  height="16"  fill={skin} />
        <rect x="160" y="128" width="24"  height="16"  fill={skin} />
        {/* Robe flowing */}
        <rect x="40"  y="216" width="112" height="64"  fill={robe} />
        <rect x="32"  y="240" width="128" height="48"  fill={robeSh} />
        <rect x="40"  y="272" width="112" height="24"  fill={robeDk} />
        <rect x="56"  y="288" width="80"  height="16"  fill={robeDk} />
        {/* Hair falls */}
        <rect x="40"  y="136" width="8"   height="96"  fill={hair} />
        <rect x="144" y="136" width="8"   height="96"  fill={hair} />
      </svg>
    );
  }

  // Default: standing, neutral/neutral-sad
  return (
    <svg viewBox="0 0 192 320" width="192" height="320"
      style={{ imageRendering: 'pixelated' }}
      aria-label="The Creature — standing" role="img">
      {/* Long hair hangs on both sides */}
      <rect x="56"  y="8"   width="8"   height="8"   fill={hair} />
      <rect x="128" y="8"   width="8"   height="8"   fill={hair} />
      <rect x="48"  y="16"  width="96"  height="8"   fill={hair} />
      <rect x="40"  y="24"  width="8"   height="8"   fill={hair} />
      <rect x="144" y="24"  width="8"   height="8"   fill={hair} />
      {/* Hair strands left */}
      <rect x="40"  y="32"  width="16"  height="136" fill={hair} />
      <rect x="48"  y="32"  width="8"   height="144" fill={hairDk} />
      {/* Hair strands right */}
      <rect x="136" y="32"  width="16"  height="136" fill={hair} />
      <rect x="136" y="32"  width="8"   height="144" fill={hairDk} />

      {/* Head */}
      <rect x="56"  y="16"  width="80"  height="72"  fill={skin} />
      <rect x="56"  y="16"  width="8"   height="72"  fill={robeDk} />
      <rect x="128" y="16"  width="8"   height="72"  fill={robeDk} />

      {/* Eyes — hollow, pale */}
      <rect x="64"  y="36"  width="24"  height="16"  fill="#e8e8f8" />
      <rect x="104" y="36"  width="24"  height="16"  fill="#e8e8f8" />
      <rect x="68"  y="38"  width="16"  height="12"  fill={eyeCol} />
      <rect x="108" y="38"  width="16"  height="12"  fill={eyeCol} />
      <rect x="72"  y="40"  width="4"   height="4"   fill="#080808" />
      <rect x="112" y="40"  width="4"   height="4"   fill="#080808" />

      {/* Thin lips — neutral expression */}
      <rect x="72"  y="68"  width="48"  height="8"   fill={robeDk} />
      <rect x="76"  y="70"  width="40"  height="4"   fill="#908878" />

      {/* Neck */}
      <rect x="80"  y="88"  width="32"  height="16"  fill={skin} />

      {/* Body robe */}
      <rect x="48"  y="104" width="96"  height="104" fill={robe} />
      <rect x="48"  y="104" width="8"   height="104" fill={robeDk} />
      <rect x="136" y="104" width="8"   height="104" fill={robeDk} />
      <rect x="80"  y="104" width="32"  height="8"   fill={robeSh} />

      {/* Arms hanging */}
      <rect x="24"  y="112" width="32"  height="80"  fill={robe} />
      <rect x="24"  y="112" width="8"   height="80"  fill={robeDk} />
      <rect x="136" y="112" width="32"  height="80"  fill={robe} />
      <rect x="160" y="112" width="8"   height="80"  fill={robeDk} />
      {/* Hands */}
      <rect x="20"  y="184" width="32"  height="16"  fill={skin} />
      <rect x="140" y="184" width="32"  height="16"  fill={skin} />

      {/* Robe lower flows to ground */}
      <rect x="40"  y="208" width="112" height="72"  fill={robe} />
      <rect x="32"  y="232" width="128" height="56"  fill={robeSh} />
      <rect x="40"  y="264" width="112" height="32"  fill={robeDk} />
      <rect x="56"  y="288" width="80"  height="16"  fill={robeDk} />
      <rect x="64"  y="296" width="64"  height="8"   fill="#787068" />

      {/* Hair lower strands */}
      <rect x="40"  y="168" width="8"   height="64"  fill={hair} />
      <rect x="48"  y="176" width="8"   height="48"  fill={hairDk} />
      <rect x="144" y="168" width="8"   height="64"  fill={hair} />
      <rect x="136" y="176" width="8"   height="48"  fill={hairDk} />
    </svg>
  );
}

export function CreatureDisplay({ expression, eventId }: CreatureDisplayProps) {
  const char = getCharacter(expression, eventId);

  // Glow color per expression
  const glowColors: Record<string, string> = {
    neutral: 'rgba(42,112,96,0.3)',
    hopeful: 'rgba(64,192,120,0.5)',
    sad:     'rgba(60,60,120,0.4)',
    angry:   'rgba(192,48,16,0.5)',
    afraid:  'rgba(80,48,160,0.4)',
  };
  const glowColor = glowColors[expression] ?? glowColors.neutral;

  return (
    <div
      className="creature-stage"
      aria-label={`The Creature — ${expression}`}
    >
      {/* Atmospheric ground glow */}
      <div
        className="creature-ground-glow"
        style={{ background: `radial-gradient(ellipse at 50% 100%, ${glowColor} 0%, transparent 70%)` }}
        aria-hidden="true"
      />

      {/* Animated sprite wrapper */}
      <div
        className={`creature-sprite-wrap anim-${expression}`}
        aria-hidden="true"
      >
        {char === 'frankenstein'
          ? <FrankensteinSVG expression={expression} />
          : <GhostSVG expression={expression} />
        }
      </div>

      {/* Expression label */}
      <div className="creature-label">
        — {char === 'frankenstein' ? 'the creature' : 'the shadow'} —
      </div>
    </div>
  );
}
