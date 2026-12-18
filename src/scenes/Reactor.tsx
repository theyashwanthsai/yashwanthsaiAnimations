import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {Ball, Glow} from '../components/Art';
import {Chip} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import {HX, HY} from '../layers/Hero';
import {ci, EASE_OUT} from '../lib/anim';
import {C, SANS} from '../theme';
import {cueF, FPS, sceneLen, TL} from '../timeline';

// REACTOR — "For a few minutes, the whole universe was a nuclear reactor, fusing protons and neutrons
// into helium. Our proton dodged every collision."
// Fusion events are read from the same timeline as their "fuse" sounds.
const N = 34;
const NUC = new Array(N).fill(0).map((_, i) => ({
  x: 100 + random(`nx${i}`) * 880,
  y: 400 + random(`ny${i}`) * 720,
  r: 17 + random(`nr${i}`) * 4,
  kind: random(`nk${i}`) < 0.55 ? ('coral' as const) : ('slate' as const),
  sp: 0.7 + random(`ns${i}`) * 0.6,
}));
const start = TL.scenes.find((s) => s.id === 'reactor')!.start;
const FUSES = TL.sfx
  .filter((s) => s.type === 'fuse')
  .map((s, i) => {
    let x = 0;
    let y = 0;
    let k = 0;
    do {
      x = 170 + random(`fx${i}-${k}`) * 740;
      y = 430 + random(`fy${i}-${k}`) * 680;
      k++;
    } while (Math.hypot(x - HX, y - HY) < 260 && k < 50);
    return {f: Math.round((s.time - 1 / FPS - start) * FPS), x, y, a: random(`fa${i}`) * Math.PI};
  });

const Helium: React.FC<{x: number; y: number; s: number; rot: number}> = ({x, y, s, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <Ball x={-13} y={-13} r={17} color="coral" />
    <Ball x={13} y={-13} r={17} color="slate" />
    <Ball x={-13} y={13} r={17} color="slate" />
    <Ball x={13} y={13} r={17} color="coral" />
  </g>
);

export const Reactor: React.FC = () => {
  const f = useSceneFrame();
  const len = sceneLen('reactor');
  const chart = cueF('reactor.chart', 'reactor');
  const dodge = cueF('reactor.dodge', 'reactor');
  const fill = ci(f, [chart + 4, chart + 22], [0, 1], EASE_OUT);

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {NUC.map((n, i) => {
          const k = f * 0.03 * n.sp;
          let x = n.x + 60 * noise2D(`nnx${i}`, k, 0) + 6 * noise2D(`njx${i}`, f * 0.5, 2);
          let y = n.y + 60 * noise2D(`nny${i}`, k, 4) + 6 * noise2D(`njy${i}`, f * 0.5, 6);
          const dx = x - HX;
          const dy = y - HY;
          const d = Math.hypot(dx, dy);
          const push = Math.max(0, 250 - d);
          x += (dx / (d || 1)) * push;
          y += (dy / (d || 1)) * push;
          return <Ball key={i} x={x} y={y} r={n.r} color={n.kind} opacity={ci(y, [1130, 1180], [1, 0]) * ci(y, [330, 390], [0, 1])} />;
        })}
        {FUSES.map((e, i) => {
          const u = f - e.f;
          if (u < -10) return null;
          // a proton and a neutron rush in, then a helium nucleus is left behind
          const k = ci(u, [-10, 0], [1, 0], EASE_OUT);
          const ox = Math.cos(e.a) * 70 * k;
          const oy = Math.sin(e.a) * 70 * k;
          const drift = Math.max(0, u) * 0.4;
          return (
            <g key={i}>
              {u < 0 ? (
                <>
                  <Ball x={e.x - ox} y={e.y - oy} r={18} color="coral" />
                  <Ball x={e.x + ox} y={e.y + oy} r={18} color="slate" />
                </>
              ) : (
                <>
                  <Glow x={e.x} y={e.y} r={ci(u, [0, 10], [40, 150])} color="white" opacity={ci(u, [0, 12], [1, 0])} />
                  <circle cx={e.x} cy={e.y} r={ci(u, [0, 12], [20, 110], EASE_OUT)} fill="none" stroke={C.cream} strokeWidth={ci(u, [0, 12], [8, 0])} />
                  <Helium x={e.x + drift * Math.cos(e.a + 1)} y={e.y - drift * 0.6} s={ci(u, [0, 8], [0.4, 1], EASE_OUT)} rot={u * 0.8 + i * 20} />
                </>
              )}
            </g>
          );
        })}
        {/* two near-misses for the dodge */}
        {[0, 1].map((i) => {
          const at = dodge + (i === 0 ? 3 : 15);
          const u = f - at;
          if (u < -8 || u > 10) return null;
          const dir = i === 0 ? 1 : -1;
          const x = HX - dir * 620 + dir * ci(u, [-8, 10], [0, 1240]);
          return (
            <g key={`m${i}`}>
              <line x1={x - dir * 120} y1={HY - 4} x2={x} y2={HY - 4} stroke={C.cream} strokeWidth={14} strokeLinecap="round" opacity={0.35} />
              <Ball x={x} y={HY - 4} r={22} color={i === 0 ? 'slate' : 'coral'} />
            </g>
          );
        })}
      </svg>

      {/* Editorial data bar (editorial-explainer skill): one claim, one source */}
      {f >= chart ? (
        <div style={{position: 'absolute', left: 120, right: 120, top: 1206, opacity: ci(f, [chart, chart + 6, len - 2, len + 6], [0, 1, 1, 0])}}>
          <Chip at={chart} x={0} y={-10} text="By mass · Big Bang nucleosynthesis" align="left" size={22} />
          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 26, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: C.cream, letterSpacing: '0.04em'}}>
            <span>HYDROGEN 75%</span>
            <span style={{color: C.yellow, opacity: ci(fill, [0.7, 1], [0, 1])}}>HELIUM 25%</span>
          </div>
          <div style={{position: 'relative', height: 40, marginTop: 10, background: 'rgba(11,10,36,0.55)', borderRadius: 6, overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${75 * Math.min(1, fill * 1.33)}%`, background: C.coral}} />
            <div style={{position: 'absolute', left: '75%', top: 0, bottom: 0, width: `${25 * ci(fill, [0.75, 1], [0, 1])}%`, background: C.yellow}} />
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
