import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, interpolateColors, random, useCurrentFrame} from 'remotion';
import {Ball, Glow} from '../components/Art';
import {ci, EASE_OUT} from '../lib/anim';
import {C} from '../theme';
import {lineClear} from '../lib/zones';
import {TL} from '../timeline';
import {HX, HY} from './Hero';

// FOG -> ATOM -> LIGHT, one continuous layer: plasma fog, free electrons, scattering photons,
// recombination everywhere, then the fog clears from the center and light escapes in straight lines.
const S = (id: string) => TL.scenes.find((s) => s.id === id)!;
const cue = (n: keyof typeof TL.cues) => TL.cues[n];
const FPSL = TL.fps;
const T0 = S('fog').start;
const T1 = S('light').end;

const BLOBS = new Array(12).fill(0).map((_, i) => ({
  x: 60 + random(`fbx${i}`) * 960,
  y: 260 + random(`fby${i}`) * 1080,
  r: 300 + random(`fbr${i}`) * 260,
  g: i % 4,
}));

const E_N = 24;
const ELEC = new Array(E_N).fill(0).map((_, i) => {
  let x = 0;
  let y = 0;
  let k = 0;
  do {
    x = 110 + random(`ex${i}-${k}`) * 860;
    y = 400 + random(`ey${i}-${k}`) * 900;
    k++;
  } while (Math.hypot(x - HX, y - HY) < 240 && k < 60);
  return {x, y, sp: 0.8 + random(`es${i}`) * 0.6};
});
const P_N = 12; // background protons that also catch electrons (recombination happens everywhere)
const PROT = ELEC.slice(0, P_N).map((e, i) => ({x: e.x + (random(`px${i}`) - 0.5) * 120, y: e.y + (random(`py${i}`) - 0.5) * 120}));

const amp = (t: number) => ci(t, [T0, cue('atom.cool'), cue('atom.catch')], [42, 40, 12]);

export const electronPos = (i: number, frame: number) => {
  const t = frame / FPSL;
  const e = ELEC[i];
  const a = amp(t);
  const k = frame * 0.05 * e.sp;
  const fx = e.x + a * noise2D(`enx${i}`, k, 0) + (a / 4) * noise2D(`ejx${i}`, frame * 0.6, 1);
  const fy = e.y + a * noise2D(`eny${i}`, k, 2) + (a / 4) * noise2D(`ejy${i}`, frame * 0.6, 3);
  if (i >= P_N) return {x: fx, y: fy};
  const cap = cue('atom.catch') + 0.12 + i * 0.07;
  const p = PROT[i];
  const ph = ((t - cap) / 1.1) * Math.PI * 2 + i;
  const ox = p.x + Math.cos(ph) * 40;
  const oy = p.y + Math.sin(ph) * 14;
  const m = ci(t, [cap - 0.35, cap], [0, 1], EASE_OUT);
  return {x: fx + (ox - fx) * m, y: fy + (oy - fy) * m};
};

// photons: zigzag between scattering points (an electron at each bounce)
const PH_N = 7;
const SEG = 9; // frames per bounce
const WAY = new Array(PH_N).fill(0).map((_, p) =>
  new Array(60).fill(0).map((__, k) => {
    // photon 2 carries the "Light" label in the fog scene: its first bounces stay in the left column,
    // so the label's pointer never crosses our hero
    const labelled = p === 2 && k < 10;
    let x = 0;
    let y = 0;
    let j = 0;
    do {
      x = 120 + random(`wx${p}-${k}-${j}`) * (labelled ? 260 : 840);
      y = (labelled ? 560 : 400) + random(`wy${p}-${k}-${j}`) * (labelled ? 560 : 900);
      j++;
    } while (Math.hypot(x - HX, y - HY) < 230 && j < 60);
    return {x, y};
  }),
);
const photonStart = (p: number) => Math.round((cue('fog.light') - 0.2) * FPSL) + p * 5;
export const photonPos = (p: number, frame: number) => {
  const fr = Math.max(0, frame - photonStart(p));
  const k = Math.floor(fr / SEG);
  const u = (fr % SEG) / SEG;
  const a = WAY[p][k % 60];
  const b = WAY[p][(k + 1) % 60];
  return {x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k, u};
};

const FREE = new Array(46).fill(0).map((_, i) => ({
  x: 80 + random(`frx${i}`) * 920,
  y: 280 + random(`fry${i}`) * 1080,
  d: random(`frd${i}`) * 6,
}));

export const Plasma: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPSL;
  if (t < T0 - 0.4 || t > T1 + 0.4) return null;
  const clearT = cue('light.clear');
  const freeT = cue('light.free');
  const density = ci(t, [T0 - 0.2, T0 + 1.3], [0, 1]);
  const R = ci(t, [clearT, clearT + 1.5], [0, 1500], EASE_OUT);
  const cool = ci(t, [cue('atom.cool'), S('atom').end], [0, 1]);
  const fogCols = [
    interpolateColors(cool, [0, 1], ['#F27BA5', '#7E3A86']),
    interpolateColors(cool, [0, 1], [C.magenta, '#5B2470']),
    interpolateColors(cool, [0, 1], ['#FF9AAE', '#9A4C8E']),
    interpolateColors(cool, [0, 1], ['#B04A9A', '#3E1A5A']),
  ];
  const layerOut = ci(t, [T1 - 0.2, T1 + 0.3], [1, 0]);
  const clearF = Math.round(clearT * FPSL);
  const scatter = ci(t, [clearT, clearT + 0.2], [1, 0]);

  return (
    <AbsoluteFill style={{opacity: layerOut}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          {fogCols.map((c, i) => (
            <radialGradient key={i} id={`fog-${i}`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={c} stopOpacity="0.62" />
              <stop offset="0.55" stopColor={c} stopOpacity="0.3" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>

        {/* electrons & background protons (behind the fog's front layers) */}
        {PROT.map((p, i) => (
          <Ball key={`p${i}`} x={p.x + 8 * noise2D(`ppx${i}`, frame * 0.02, 0)} y={p.y} r={15} color="coral" opacity={0.85 * density * ci(p.y, [1300, 1380], [1, 0]) * ci(p.y, [340, 400], [0, 1])} />
        ))}
        {ELEC.map((_, i) => {
          const {x, y} = electronPos(i, frame);
          return (
            <g key={`e${i}`} opacity={density * ci(y, [1300, 1380], [1, 0]) * ci(y, [340, 400], [0, 1])}>
              <Glow x={x} y={y} r={26} color="teal" opacity={0.7} />
              <Ball x={x} y={y} r={8} color="teal" />
            </g>
          );
        })}

        {/* scattering photons: they zigzag until the fog clears ("The fog cleared"), then the web of trails fades */}
        {scatter > 0
          ? new Array(PH_N).fill(0).map((_, p) => {
              if (frame < photonStart(p)) return null;
              const {x, y, k, u} = photonPos(p, Math.min(frame, clearF));
              const trail: string[] = [];
              for (let j = 3; j >= 1; j--) {
                const w = WAY[p][Math.max(0, k - j + 1) % 60];
                trail.push(`${w.x},${w.y}`);
              }
              trail.push(`${x},${y}`);
              const hit = WAY[p][k % 60];
              return (
                <g key={`ph${p}`} opacity={ci(frame, [photonStart(p), photonStart(p) + 6], [0, 1])}>
                  <g opacity={scatter}>
                    <polyline points={trail.join(' ')} fill="none" stroke={C.yellow} strokeWidth={4} opacity={0.45} strokeLinejoin="round" />
                    <circle cx={hit.x} cy={hit.y} r={10 + 26 * u} fill="none" stroke={C.teal} strokeWidth={3 * (1 - u)} opacity={1 - u} />
                    <Ball x={hit.x} y={hit.y} r={8} color="teal" opacity={1 - u * 0.7} />
                  </g>
                  {frame < clearF ? (
                    <>
                      <Glow x={x} y={y} r={46} color="yellow" />
                      <circle cx={x} cy={y} r={9} fill={C.cream} />
                    </>
                  ) : null}
                </g>
              );
            })
          : null}

        {/* light breaks free: straight lines outward. The seven scattering photons go straight the moment the fog
            clears; the rest of the light floods out on "broke free". Lines fade out of the stamp and caption zones. */}
        {t >= clearT
          ? [
              ...new Array(PH_N).fill(0).map((_, p) => ({...photonPos(p, clearF), d: 0, t0: clearT, sp: 16, max: 150})),
              ...FREE.map((ph) => ({...ph, t0: freeT, sp: 38, max: 220})),
            ].map((ph, i) => {
              const u = (t - ph.t0) * FPSL - ph.d;
              if (u < 0) return null;
              const dx = ph.x - HX;
              const dy = ph.y - HY;
              const dd = Math.hypot(dx, dy) || 1;
              const hx = ph.x + (dx / dd) * u * ph.sp;
              const hy = ph.y + (dy / dd) * u * ph.sp;
              const tl = Math.min(u * ph.sp, ph.max);
              const x1 = hx - (dx / dd) * tl;
              const y1 = hy - (dy / dd) * tl;
              return (
                <g key={`fr${i}`} opacity={ci(u, [0, 3], [0, 1]) * lineClear(x1, y1, hx, hy)}>
                  <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={C.yellow} strokeWidth={5} strokeLinecap="round" opacity={0.75} />
                  <circle cx={hx} cy={hy} r={7} fill={C.cream} />
                </g>
              );
            })
          : null}

        {/* the fog itself, clearing from the center outward */}
        {BLOBS.map((b, i) => {
          const x = b.x + 70 * noise2D(`fbnx${i}`, frame * 0.008, 0);
          const y = b.y + 50 * noise2D(`fbny${i}`, frame * 0.008, 3);
          const d = Math.hypot(x - HX, y - HY);
          const keep = ci(R - d, [-180, 160], [1, 0]);
          return <circle key={`b${i}`} cx={x} cy={y} r={b.r * (1 + 0.06 * Math.sin(frame * 0.03 + i))} fill={`url(#fog-${b.g})`} opacity={density * keep} />;
        })}
        {/* the flash of release */}
        <Glow x={HX} y={HY} r={ci(t, [clearT, clearT + 1.2], [100, 1400])} color="cream" opacity={ci(t, [clearT, clearT + 0.3, freeT + 0.6], [0, 0.55, 0])} />
      </svg>
    </AbsoluteFill>
  );
};
