import React from 'react';
import {AbsoluteFill, interpolateColors, random} from 'remotion';
import {Glow} from '../components/Art';
import {Starfield} from '../components/Cosmos';
import {Pill} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import {bob, ci, EASE_OUT, springZ} from '../lib/anim';
import {C} from '../theme';
import {cueF, FPS, scene, TL} from '../timeline';

// STARS — "About 100 million dark years later, gravity lit the first stars."
// Gravity as motion: gas falls inward and heats (violet -> orange); each star ignites on its own sound hit.
const S0 = scene('stars').start;
const COLLAPSE = TL.cues['stars.collapse'];
// picture leads sound by one frame
const IGNITES = TL.sfx
  .filter((s) => s.type === 'ignite')
  .map((s) => s.time - 1 / FPS)
  .sort((a, b) => a - b);

// center first, then clockwise from the top-left
const CLOUDS = [
  {x: 540, y: 790, r: 230, core: 46},
  {x: 250, y: 545, r: 118, core: 22},
  {x: 836, y: 590, r: 128, core: 24},
  {x: 866, y: 1010, r: 118, core: 22},
  {x: 772, y: 1286, r: 104, core: 19},
  {x: 218, y: 1040, r: 124, core: 23},
].map((c, i) => ({...c, ignite: IGNITES[i] ?? IGNITES[0] + 0.2 * i}));

const LUMPS = CLOUDS.map((_, k) =>
  new Array(7).fill(0).map((__, j) => ({
    dx: (random(`lx${k}-${j}`) - 0.5) * 1.1,
    dy: (random(`ly${k}-${j}`) - 0.5) * 0.8,
    r: 0.42 + random(`lr${k}-${j}`) * 0.3,
  })),
);

const GAS = new Array(120).fill(0).map((_, i) => {
  const k = i < 44 ? 0 : 1 + (i % 5);
  return {
    k,
    a0: random(`ga${i}`) * Math.PI * 2,
    r0: CLOUDS[k].r * (1.05 + random(`gr${i}`) * 1.1),
    sz: 1.6 + random(`gs${i}`) * 2.2,
  };
});

/** 0 -> 1 as a cloud falls in on itself; accelerating, like anything falling. */
const collapse = (t: number, k: number) => Math.pow(ci(t, [COLLAPSE + 0.05 * k, CLOUDS[k].ignite], [0, 1]), 2.2);

export const FirstStars: React.FC = () => {
  const f = useSceneFrame();
  const t = S0 + f / FPS;
  const len = scene('stars').end - S0;
  const push = ci(t, [S0, S0 + len], [1, 1.06]);
  const label = cueF('stars.label', 'stars');
  const center = CLOUDS[0];

  return (
    <AbsoluteFill style={{scale: String(push), transformOrigin: '540px 820px'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Starfield frame={f} count={80} seed="first" opacity={ci(t, [IGNITES[0] + 0.4, IGNITES[5] + 0.6], [0, 0.85])} yMax={1400} />
        {/* gas clouds: lumpy, flat, slowly turning; they shrink and heat as gravity pulls them in */}
        {CLOUDS.map((c, k) => {
          const p = collapse(t, k);
          const gone = ci(t, [c.ignite, c.ignite + 0.3], [1, 0]);
          if (gone <= 0) return null;
          const col = interpolateColors(p, [0, 0.7, 1], ['#3A2F78', '#8A3F8E', C.orange]);
          const core = interpolateColors(p, [0, 0.7, 1], ['#4E40A0', '#C0569C', C.yellow]);
          const spin = (t - S0) * 0.32 + 2.4 * p;
          const cx = c.x + bob(f, FPS, 11, 0.22, k);
          const cy = c.y + bob(f, FPS, 9, 0.17, k + 2);
          const lump = (scale: number) =>
            LUMPS[k].map((l, j) => {
              const s = (1 - 0.95 * p) * scale;
              const ox = (l.dx * Math.cos(spin) - l.dy * Math.sin(spin)) * c.r * s;
              const oy = (l.dx * Math.sin(spin) + l.dy * Math.cos(spin)) * c.r * s;
              return <circle key={j} cx={cx + ox} cy={cy + oy} r={l.r * c.r * (1 - 0.78 * p) * scale} />;
            });
          // group opacity: the lumps merge into one flat silhouette instead of stacking like bubbles
          return (
            <g key={k}>
              <g fill={col} opacity={gone * (0.34 + 0.3 * p)}>
                {lump(1)}
              </g>
              <g fill={core} opacity={gone * (0.3 + 0.4 * p)}>
                {lump(0.5)}
              </g>
            </g>
          );
        })}
        {/* infalling gas: spirals in faster and faster, then the star switches on */}
        {GAS.map((g, i) => {
          const c = CLOUDS[g.k];
          if (t >= c.ignite) return null;
          const p = collapse(t, g.k);
          const rr = g.r0 * (1 - p) + 6;
          const a = g.a0 + (t - S0) * 0.3 + 2.6 * p;
          return (
            <circle
              key={i}
              cx={c.x + Math.cos(a) * rr}
              cy={c.y + Math.sin(a) * rr * 0.85}
              r={g.sz}
              fill={p > 0.6 ? C.yellow : C.lilac}
              opacity={0.5 + 0.4 * p}
            />
          );
        })}
        {/* ignition */}
        {CLOUDS.map((c, k) => {
          const u = t - c.ignite;
          if (u < 0) return null;
          const s = springZ(u, 0.5, 14);
          const R = c.core * s;
          const pulse = 1 + 0.05 * Math.sin(t * 5 + k * 1.7);
          const rot = (t - c.ignite) * 12 + k * 20;
          return (
            <g key={`s${k}`}>
              {u < 0.5 ? (
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={ci(u, [0, 0.5], [c.core, c.core * 5.5], EASE_OUT)}
                  fill="none"
                  stroke={C.cream}
                  strokeWidth={ci(u, [0, 0.5], [k === 0 ? 10 : 6, 0])}
                />
              ) : null}
              <Glow x={c.x} y={c.y} r={R * 4.4 * pulse} color="yellow" opacity={0.85} />
              <g transform={`translate(${c.x} ${c.y}) rotate(${rot})`} opacity={0.55}>
                <ellipse rx={R * 3.2 * pulse} ry={R * 0.1} fill={C.cream} />
                <ellipse rx={R * 0.1} ry={R * 3.2 * pulse} fill={C.cream} />
              </g>
              <circle cx={c.x} cy={c.y} r={R} fill={C.yellow} />
              <circle cx={c.x - R * 0.08} cy={c.y - R * 0.08} r={R * 0.76} fill="#FFFBEF" />
            </g>
          );
        })}
      </svg>
      <Pill at={label} x={540} y={1095} text="First stars" color={C.yellow} target={{x: center.x, y: center.y + center.core + 22}} />
    </AbsoluteFill>
  );
};
