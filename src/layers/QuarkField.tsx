import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, random, useCurrentFrame} from 'remotion';
import {Ball} from '../components/Art';
import {ci} from '../lib/anim';
import {stampClear} from '../lib/zones';
import {TL} from '../timeline';

// The quark-gluon soup, continuous across the QUARKS and PROTON scenes.
// Hot = fast Brownian jitter. As the PROTON scene goes on, the soup thins and cools around our hero.
const S = (id: string) => TL.scenes.find((s) => s.id === id)!;
const N = 72;
const Q = new Array(N).fill(0).map((_, i) => ({
  x: 110 + random(`qx${i}`) * 860,
  y: 270 + random(`qy${i}`) * 1110,
  r: 13 + random(`qr${i}`) * 8,
  col: (['red', 'teal', 'blue'] as const)[i % 3],
  sp: 0.8 + random(`qs${i}`) * 0.6,
}));

/** Position of quark i at a frame (shared with labels so a pointer can track a moving quark). */
export const quarkPos = (i: number, frame: number) => {
  const t = frame / TL.fps;
  const q = Q[i];
  const amp = ci(t, [S('quarks').start, TL.cues['proton.born']], [46, 30]);
  const k = frame * 0.045 * q.sp;
  let x = q.x + amp * noise2D(`qnx${i}`, k, 0) + 14 * noise2D(`qjx${i}`, frame * 0.4, 1);
  let y = q.y + amp * noise2D(`qny${i}`, k, 3) + 14 * noise2D(`qjy${i}`, frame * 0.4, 5);
  // clear a calm zone around the hero once the proton forms
  const dx = x - 540;
  const dy = y - 860;
  const d = Math.hypot(dx, dy);
  const push = ci(t, [TL.cues['proton.snap'] - 0.3, TL.cues['proton.born']], [0, 1]) * Math.max(0, 330 - d);
  x += (dx / (d || 1)) * push;
  y += (dy / (d || 1)) * push;
  return {x, y};
};

export const QuarkField: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / TL.fps;
  const start = S('quarks').start;
  const birth = TL.cues['proton.born'];
  const end = S('proton').end;
  if (t < start - 0.4 || t > end + 0.4) return null;
  const appear = ci(t, [start - 0.3, start + 0.4], [0, 1]);
  const leave = ci(t, [end - 0.3, end + 0.3], [1, 0]);
  return (
    <AbsoluteFill style={{opacity: appear * leave}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {Q.map((q, i) => {
          const {x, y} = quarkPos(i, frame);
          // keep the caption band clean
          const band = ci(y, [1330, 1400], [1, 0]);
          const thin = ci(t, [birth, end], [1, i % 2 === 0 ? 0.25 : 0.9]);
          return <Ball key={i} x={x} y={y} r={q.r} color={q.col} opacity={band * thin * 0.95 * stampClear(x, y)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
