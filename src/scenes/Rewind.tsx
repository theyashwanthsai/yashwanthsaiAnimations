import React from 'react';
import {AbsoluteFill, Easing, random} from 'remotion';
import {Glow} from '../components/Art';
import {useSceneFrame} from '../components/Scene';
import {ci} from '../lib/anim';
import {stampClear} from '../lib/zones';
import {C} from '../theme';
import {cueF, sceneLen} from '../timeline';

// REWIND — "Rewind the universe, and everything squeezes together, hotter and hotter."
// Motion metaphor: run expansion backwards. Galaxies rush to one point while the color heats to white.
// On "hotter and hotter" (rewind.melt) the galaxies melt into hot gas: from there on, the clock is earlier than any galaxy.
const N = 34;
const GAL = new Array(N).fill(0).map((_, i) => {
  const a = random(`ga${i}`) * Math.PI * 2;
  const r0 = 260 + random(`gr${i}`) * 900;
  const cols = ['cream', 'lilac', 'teal', 'yellow', 'coral'] as const;
  return {
    a,
    r0,
    size: 0.6 + random(`gs${i}`) * 0.9,
    rot: random(`gt${i}`) * 360,
    spin: (random(`gw${i}`) - 0.5) * 3,
    col: cols[i % cols.length],
    spiral: random(`gk${i}`) > 0.35,
  };
});
const STARS = new Array(90).fill(0).map((_, i) => ({
  a: random(`sa${i}`) * Math.PI * 2,
  r0: 120 + random(`sr${i}`) * 1100,
  s: 1 + random(`ss${i}`) * 2,
}));
const colHex: Record<string, string> = {cream: C.cream, lilac: C.lilac, teal: C.teal, yellow: C.yellow, coral: C.coral};
const CXR = 540;
const CYR = 840;

const Galaxy: React.FC<{x: number; y: number; s: number; rot: number; col: string; spiral: boolean; heat: number; melt: number}> = ({
  x,
  y,
  s,
  rot,
  col,
  spiral,
  heat,
  melt,
}) => {
  const c = heat > 0.6 ? C.cream : colHex[col];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {/* the glow is the gas: it stays and swells while the shape (the stars of a spiral) melts away */}
      <circle r={46 * (1 + 0.6 * melt)} fill="url(#gl-cream)" opacity={0.35 + heat * 0.4} />
      <g opacity={1 - melt} transform={`scale(${1 + 0.5 * melt})`}>
        {spiral ? (
          <>
            <path d="M -30 4 C -26 -16 2 -20 14 -8" stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
            <path d="M 30 -4 C 26 16 -2 20 -14 8" stroke={c} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.85} />
          </>
        ) : (
          <ellipse rx={26} ry={12} fill={c} opacity={0.75} />
        )}
        <circle r={7} fill={C.cream} />
      </g>
    </g>
  );
};

export const Rewind: React.FC = () => {
  const f = useSceneFrame();
  const len = sceneLen('rewind');
  const go = cueF('rewind.go', 'rewind');
  const flash = cueF('rewind.flash', 'rewind');
  const meltF = cueF('rewind.melt', 'rewind');
  const melt = ci(f, [meltF - 10, meltF + 4], [0, 1]);
  // squeeze factor: 1 -> 0, accelerating (the rewind speeds up as density rises)
  const sq = (fr: number) => 1 - ci(fr, [go - 6, flash], [0, 1], Easing.bezier(0.6, 0, 0.9, 0.55));
  const s = sq(f);
  const sPrev = sq(f - 3);
  const heat = 1 - s;
  const core = ci(f, [flash - 30, flash, len], [0, 260, 900]);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {STARS.map((st, i) => {
          const r = st.r0 * s;
          const rp = st.r0 * sPrev;
          const x = CXR + Math.cos(st.a) * r;
          const y = CYR + Math.sin(st.a) * r;
          const xp = CXR + Math.cos(st.a) * rp;
          const yp = CYR + Math.sin(st.a) * rp;
          return (
            <g key={i}>
              <line x1={x} y1={y} x2={xp} y2={yp} stroke={C.cream} strokeWidth={st.s} opacity={0.5 * stampClear(x, y)} strokeLinecap="round" />
              <circle cx={x} cy={y} r={st.s} fill={C.cream} opacity={0.8 * stampClear(x, y)} />
            </g>
          );
        })}
        {GAL.map((g, i) => {
          const r = g.r0 * s;
          const rp = g.r0 * sPrev;
          const x = CXR + Math.cos(g.a) * r;
          const y = CYR + Math.sin(g.a) * r;
          const xp = CXR + Math.cos(g.a) * rp;
          const yp = CYR + Math.sin(g.a) * rp;
          return (
            <g key={i} opacity={ci(s, [0.03, 0.12], [0, 1]) * stampClear(x, y, 100)}>
              <line x1={x} y1={y} x2={xp} y2={yp} stroke={colHex[g.col]} strokeWidth={10 * g.size} opacity={0.35 * (1 - 0.6 * melt)} strokeLinecap="round" />
              <Galaxy x={x} y={y} s={g.size * (0.55 + 0.45 * s)} rot={g.rot + f * g.spin} col={g.col} spiral={g.spiral} heat={heat} melt={melt} />
            </g>
          );
        })}
        <Glow x={CXR} y={CYR} r={core} color="white" opacity={ci(f, [flash - 30, flash], [0, 1])} />
        <circle cx={CXR} cy={CYR} r={ci(f, [flash - 8, flash + 2], [0, 34])} fill="#FFFFFF" />
      </svg>
      <AbsoluteFill style={{backgroundColor: '#FFFFFF', opacity: ci(f, [flash, flash + 2, len + 8], [0, 0.85, 0])}} />
    </AbsoluteFill>
  );
};
