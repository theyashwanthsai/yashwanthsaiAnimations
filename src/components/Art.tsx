import React from 'react';
import {C} from '../theme';

// Shared flat-vector art (flat-cosmos skill): one shading layer per object, glow only on light sources.

const shade: Record<string, [string, string, string]> = {
  coral: ['#FF9AA8', C.coral, '#D23C5C'],
  slate: ['#AEB7E0', C.slate, '#555F92'],
  teal: ['#A8F0E8', C.teal, '#2A9C93'],
  blue: ['#B4C4FF', C.blue, '#4459C9'],
  yellow: ['#FFF0B8', C.yellow, '#E0A82E'],
  orange: ['#FFD0A0', C.orange, '#D9701F'],
  cream: ['#FFFFFF', C.cream, '#E8D3B0'],
  red: ['#FF9E8E', '#F0524A', '#B8302C'],
  violet: ['#5A4AB0', C.violet, '#191248'],
};
const glowColor: Record<string, string> = {
  cream: C.cream,
  yellow: C.yellow,
  teal: C.teal,
  coral: C.coral,
  blue: C.blue,
  orange: C.orange,
  magenta: C.magenta,
  white: '#FFFFFF',
};

/** Put once inside every <svg> that uses Ball / Glow. */
export const ArtDefs: React.FC = () => (
  <defs>
    {Object.entries(shade).map(([k, [hi, base, lo]]) => (
      <radialGradient key={k} id={`b-${k}`} cx="0.36" cy="0.3" r="0.78">
        <stop offset="0" stopColor={hi} />
        <stop offset="0.5" stopColor={base} />
        <stop offset="1" stopColor={lo} />
      </radialGradient>
    ))}
    {Object.entries(glowColor).map(([k, c]) => (
      <radialGradient key={k} id={`gl-${k}`} cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor={c} stopOpacity="0.9" />
        <stop offset="0.35" stopColor={c} stopOpacity="0.35" />
        <stop offset="1" stopColor={c} stopOpacity="0" />
      </radialGradient>
    ))}
  </defs>
);

export const Ball: React.FC<{
  x: number;
  y: number;
  r: number;
  color: keyof typeof shade;
  opacity?: number;
}> = ({x, y, r, color, opacity = 1}) => (
  <g opacity={opacity}>
    <circle cx={x} cy={y} r={r} fill={`url(#b-${color})`} />
    <ellipse cx={x - r * 0.34} cy={y - r * 0.4} rx={r * 0.26} ry={r * 0.15} fill="#FFFFFF" opacity={0.35} />
  </g>
);

export const Glow: React.FC<{x: number; y: number; r: number; color: keyof typeof glowColor; opacity?: number}> = ({
  x,
  y,
  r,
  color,
  opacity = 1,
}) => <circle cx={x} cy={y} r={r} fill={`url(#gl-${color})`} opacity={opacity} />;

export type Mood = 'neutral' | 'happy' | 'joy' | 'surprised' | 'worried' | 'wink' | 'awe' | 'sleep';

/** Our hero: an original proton mascot. Local coordinates, centered at (x, y), radius r. */
export const Mascot: React.FC<{
  id: string;
  x: number;
  y: number;
  r: number;
  mood?: Mood;
  look?: {x: number; y: number};
  blink?: number; // 0 open .. 1 closed
  sx?: number;
  sy?: number;
  rotate?: number;
  glow?: number;
  quarks?: number; // visibility of the 3 inner quarks
  quarkSpin?: number; // radians
  face?: number; // 0..1 face visibility
  electron?: {phase: number; show: number; tilt?: number};
  opacity?: number;
  talk?: number; // set while talking: 0 shut .. 1 wide open, from the voice (lip flaps)
}> = ({
  id,
  x,
  y,
  r,
  mood = 'happy',
  look = {x: 0, y: 0},
  blink = 0,
  sx = 1,
  sy = 1,
  rotate = 0,
  glow = 0,
  quarks = 0,
  quarkSpin = 0,
  face = 1,
  electron,
  opacity = 1,
  talk,
}) => {
  const eyeOpen = Math.max(0.08, 1 - blink);
  const big = mood === 'surprised' || mood === 'awe';
  const ery = (big ? 0.27 : 0.23) * r;
  const erx = (big ? 0.21 : 0.19) * r;
  const pr = (big ? 0.09 : 0.11) * r;
  const px = look.x * 0.06 * r;
  const py = look.y * 0.06 * r;
  const ink = C.ink;
  const tilt = electron?.tilt ?? -18;
  const orx = 1.8 * r;
  const ory = 0.56 * r;
  const ePos = (ph: number) => {
    const ex = orx * Math.cos(ph);
    const ey = ory * Math.sin(ph);
    const a = (tilt * Math.PI) / 180;
    return {x: ex * Math.cos(a) - ey * Math.sin(a), y: ex * Math.sin(a) + ey * Math.cos(a), front: Math.sin(ph) > 0};
  };
  const e = electron ? ePos(electron.phase) : null;
  const orbitHalf = (front: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const ph = front ? (i / 40) * Math.PI : Math.PI + (i / 40) * Math.PI;
      const p = ePos(ph);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return pts.join(' ');
  };
  const electronDot = e ? (
    <g opacity={electron!.show}>
      <circle cx={e.x} cy={e.y} r={0.42 * r} fill="url(#gl-teal)" />
      <circle cx={e.x} cy={e.y} r={0.13 * r} fill="url(#b-teal)" />
    </g>
  ) : null;

  const eye = (side: -1 | 1) => {
    const cx = side * 0.31 * r;
    const cy = -0.08 * r;
    const closedArc = mood === 'joy' || (mood === 'wink' && side === 1) || mood === 'sleep';
    if (closedArc) {
      const d = mood === 'sleep'
        ? `M ${cx - erx * 0.9} ${cy + 0.02 * r} Q ${cx} ${cy + 0.12 * r} ${cx + erx * 0.9} ${cy + 0.02 * r}`
        : `M ${cx - erx * 0.95} ${cy + 0.06 * r} Q ${cx} ${cy - 0.18 * r} ${cx + erx * 0.95} ${cy + 0.06 * r}`;
      return <path d={d} stroke={ink} strokeWidth={0.065 * r} fill="none" strokeLinecap="round" />;
    }
    return (
      <g transform={`translate(${cx} ${cy}) scale(1 ${eyeOpen}) translate(${-cx} ${-cy})`}>
        <ellipse cx={cx} cy={cy} rx={erx} ry={ery} fill="#FFFFFF" />
        <circle cx={cx + px} cy={cy + py + 0.02 * r} r={pr} fill={ink} />
        <circle cx={cx + px - pr * 0.35} cy={cy + py - pr * 0.3} r={pr * 0.32} fill="#FFFFFF" />
      </g>
    );
  };

  const mouth = () => {
    const y0 = 0.3 * r;
    if (talk !== undefined) {
      const open = Math.max(0, Math.min(1, talk));
      const h = (0.04 + 0.2 * open) * r;
      const w = (0.12 + 0.05 * open) * r;
      const cy = y0 + 0.05 * r;
      return (
        <g>
          <ellipse cx={0} cy={cy} rx={w} ry={h / 2} fill={ink} />
          {open > 0.3 ? <ellipse cx={0} cy={cy + h * 0.24} rx={w * 0.55} ry={h * 0.17} fill="#FF7A8C" /> : null}
        </g>
      );
    }
    switch (mood) {
      case 'surprised':
      case 'awe':
        return <ellipse cx={0} cy={y0 + 0.04 * r} rx={0.085 * r} ry={0.11 * r} fill={ink} />;
      case 'worried':
        return (
          <path
            d={`M ${-0.14 * r} ${y0 + 0.06 * r} Q ${-0.05 * r} ${y0 - 0.02 * r} 0 ${y0 + 0.04 * r} Q ${0.06 * r} ${y0 + 0.1 * r} ${0.14 * r} ${y0 + 0.02 * r}`}
            stroke={ink}
            strokeWidth={0.055 * r}
            fill="none"
            strokeLinecap="round"
          />
        );
      case 'joy':
      case 'wink':
        return (
          <path
            d={`M ${-0.2 * r} ${y0 - 0.02 * r} Q 0 ${y0 + 0.05 * r} ${0.2 * r} ${y0 - 0.02 * r} Q ${0.14 * r} ${y0 + 0.26 * r} 0 ${y0 + 0.26 * r} Q ${-0.14 * r} ${y0 + 0.26 * r} ${-0.2 * r} ${y0 - 0.02 * r} Z`}
            fill={ink}
          />
        );
      case 'sleep':
        return <ellipse cx={0} cy={y0 + 0.04 * r} rx={0.05 * r} ry={0.04 * r} fill={ink} />;
      default:
        return (
          <path
            d={`M ${-0.16 * r} ${y0} Q 0 ${y0 + (mood === 'neutral' ? 0.08 : 0.17) * r} ${0.16 * r} ${y0}`}
            stroke={ink}
            strokeWidth={0.06 * r}
            fill="none"
            strokeLinecap="round"
          />
        );
    }
  };

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`} opacity={opacity}>
      {glow > 0 ? <circle r={2.3 * r} fill="url(#gl-coral)" opacity={glow} /> : null}
      {electron ? (
        <polyline points={orbitHalf(false)} fill="none" stroke={C.teal} strokeWidth={3} opacity={0.5 * electron.show} />
      ) : null}
      {e && !e.front ? electronDot : null}
      <g transform={`scale(${sx} ${sy})`}>
        <clipPath id={`mc-${id}`}>
          <circle r={r} />
        </clipPath>
        <circle r={r} fill="#D23C5C" />
        <circle cx={-0.1 * r} cy={-0.12 * r} r={0.97 * r} fill={C.coral} clipPath={`url(#mc-${id})`} />
        <ellipse cx={-0.42 * r} cy={-0.5 * r} rx={0.24 * r} ry={0.13 * r} fill="#FFFFFF" opacity={0.32} transform={`rotate(-32 ${-0.42 * r} ${-0.5 * r})`} />
        {quarks > 0
          ? [0, 1, 2].map((i) => {
              const a = quarkSpin + (i * 2 * Math.PI) / 3 - Math.PI / 2;
              const col = (['coral', 'teal', 'blue'] as const)[i];
              return (
                <g key={i} opacity={quarks}>
                  <circle cx={Math.cos(a) * 0.5 * r} cy={Math.sin(a) * 0.5 * r} r={0.22 * r} fill={`url(#b-${col === 'coral' ? 'red' : col})`} />
                </g>
              );
            })
          : null}
        <g opacity={face}>
          <ellipse cx={-0.53 * r} cy={0.17 * r} rx={0.12 * r} ry={0.07 * r} fill="#FFB0BE" opacity={0.75} />
          <ellipse cx={0.53 * r} cy={0.17 * r} rx={0.12 * r} ry={0.07 * r} fill="#FFB0BE" opacity={0.75} />
          {mood === 'worried' ? (
            <>
              <path d={`M ${-0.45 * r} ${-0.38 * r} L ${-0.2 * r} ${-0.32 * r}`} stroke={C.ink} strokeWidth={0.05 * r} strokeLinecap="round" />
              <path d={`M ${0.45 * r} ${-0.38 * r} L ${0.2 * r} ${-0.32 * r}`} stroke={C.ink} strokeWidth={0.05 * r} strokeLinecap="round" />
            </>
          ) : null}
          {eye(-1)}
          {eye(1)}
          {mouth()}
        </g>
      </g>
      {electron ? (
        <polyline points={orbitHalf(true)} fill="none" stroke={C.teal} strokeWidth={3} opacity={0.6 * electron.show} />
      ) : null}
      {e && e.front ? electronDot : null}
    </g>
  );
};

/** Deterministic blink: returns 0..1 closed amount. Blinks every ~3.2 s with a seeded offset. */
export const blinkAt = (frame: number, fps: number, offset = 0) => {
  const period = Math.round(3.2 * fps);
  const p = (frame + offset) % period;
  if (p < 0) return 0;
  return p < 2 ? p / 2 : p < 4 ? 1 - (p - 2) / 2 : 0;
};
