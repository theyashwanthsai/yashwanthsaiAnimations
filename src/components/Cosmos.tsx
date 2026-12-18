import React from 'react';
import {random} from 'remotion';
import {C} from '../theme';

/** Sparse, deterministic starfield with slow twinkle. Only used where stars exist in the story. */
export const Starfield: React.FC<{
  frame: number;
  count?: number;
  seed?: string;
  opacity?: number;
  yMin?: number;
  yMax?: number;
}> = ({frame, count = 70, seed = 'stars', opacity = 1, yMin = 0, yMax = 1920}) => (
  <g opacity={opacity}>
    {new Array(count).fill(0).map((_, i) => {
      const x = random(`${seed}x${i}`) * 1080;
      const y = yMin + random(`${seed}y${i}`) * (yMax - yMin);
      const r = 0.8 + random(`${seed}r${i}`) * 2.2;
      const ph = random(`${seed}p${i}`) * Math.PI * 2;
      const tw = 0.55 + 0.45 * Math.sin(frame * 0.07 + ph);
      return <circle key={i} cx={x} cy={y} r={r} fill={i % 7 === 0 ? C.yellow : C.cream} opacity={tw * (0.35 + 0.65 * random(`${seed}o${i}`))} />;
    })}
  </g>
);

// ---- The human bust used in the hook and the payoff (same shape = visual callback)
export const BUST = {
  head: {cx: 540, cy: 740, r: 112},
  // shoulders and chest, fading out toward the caption band
  body: 'M 236 1440 L 236 1060 C 236 950 300 892 410 872 C 450 866 480 858 492 846 L 588 846 C 600 858 630 866 670 872 C 780 892 844 950 844 1060 L 844 1440 Z',
  neck: {x: 488, y: 822, w: 104, h: 60},
};

const inBust = (x: number, y: number) => {
  const {cx, cy, r} = BUST.head;
  if ((x - cx) ** 2 + (y - cy) ** 2 < (r - 14) ** 2) return true;
  if (y > 905 && y < 1380 && x > 262 && x < 818) {
    // rounded shoulders
    if (y < 1000) {
      const halfW = 260 + (y - 905) * 0.12;
      return Math.abs(x - 540) < halfW - 20;
    }
    return true;
  }
  return false;
};

export type Atom = {x: number; y: number; h: boolean; d: number; ph: number};
/** ~62% of the atoms in a human body are hydrogen (by count). */
export const BUST_ATOMS: Atom[] = (() => {
  const out: Atom[] = [];
  let i = 0;
  while (out.length < 150 && i < 5000) {
    const x = 250 + random(`ax${i}`) * 580;
    const y = 630 + random(`ay${i}`) * 770;
    i++;
    if (!inBust(x, y)) continue;
    if (out.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < 34 * 34)) continue;
    out.push({x, y, h: random(`ah${i}`) < 0.62, d: Math.hypot(x - 540, y - 1060), ph: random(`ap${i}`) * Math.PI * 2});
  }
  return out;
})();

/** The hydrogen atom nearest a point. */
export const nearestH = (x: number, y: number) =>
  BUST_ATOMS.filter((a) => a.h).reduce((best, a) => (Math.hypot(a.x - x, a.y - y) < Math.hypot(best.x - x, best.y - y) ? a : best));
/** The hook dives into this atom; the payoff pulls back out of the same one (visual callback). */
export const DIVE_ATOM = nearestH(540, 1000);

export const Bust: React.FC<{opacity?: number; id: string}> = ({opacity = 1, id}) => (
  <g opacity={opacity}>
    <defs>
      <linearGradient id={`bust-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3A2C8C" />
        <stop offset="0.7" stopColor="#261B6A" />
        <stop offset="1" stopColor="#261B6A" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={`bustfade-${id}`} x1="0" y1="600" x2="0" y2="1440" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#3A2C8C" />
        <stop offset="0.72" stopColor="#2A1F70" />
        <stop offset="1" stopColor="#2A1F70" stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x={BUST.neck.x} y={BUST.neck.y} width={BUST.neck.w} height={BUST.neck.h} fill="#33267C" />
    <path d={BUST.body} fill={`url(#bustfade-${id})`} />
    <circle cx={BUST.head.cx} cy={BUST.head.cy} r={BUST.head.r} fill="#3A2C8C" />
    <path
      d={`M ${BUST.head.cx - BUST.head.r * 0.72} ${BUST.head.cy - BUST.head.r * 0.7} A ${BUST.head.r} ${BUST.head.r} 0 0 1 ${BUST.head.cx + BUST.head.r * 0.2} ${BUST.head.cy - BUST.head.r * 0.98}`}
      stroke={C.lilac}
      strokeWidth={5}
      fill="none"
      strokeLinecap="round"
      opacity={0.55}
    />
  </g>
);
