import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Ball, blinkAt, Glow, Mascot, Mood} from '../components/Art';
import {SpeechBubble} from '../components/Speech';
import {bob, ci, EASE_IO, EASE_OUT, springZ} from '../lib/anim';
import {C} from '../theme';
import {LINES, mouthAt, TL} from '../timeline';

// Our hero, one continuous layer from its birth (PROTON) to the moment light breaks free (LIGHT).
// Every pose is a pure function of time, keyed to the voiceover cues.
const cue = (n: keyof typeof TL.cues) => TL.cues[n];
const S = (id: string) => TL.scenes.find((s) => s.id === id)!;
export const HX = 540;
export const HY = 860;
export const HR = 120;

const PHASE0 = -0.35; // where the caught electron enters its orbit
const ORBIT_S = 1.3; // seconds per orbit
const TILT = -18;
export const orbitPoint = (phase: number, r = HR) => {
  const ex = 1.8 * r * Math.cos(phase);
  const ey = 0.56 * r * Math.sin(phase);
  const a = (TILT * Math.PI) / 180;
  return {x: ex * Math.cos(a) - ey * Math.sin(a), y: ex * Math.sin(a) + ey * Math.cos(a)};
};

/** piecewise keyframes with easing between them */
const keys = (t: number, ks: [number, number][], ease = EASE_OUT) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    if (t <= ks[i + 1][0]) {
      return ci(t, [ks[i][0], ks[i + 1][0]], [ks[i][1], ks[i + 1][1]], ease);
    }
  }
  return ks[ks.length - 1][1];
};

// --- dodge (REACTOR): one sidestep on each of the proton's "Nope!"s: left, right, then back toward the middle.
// DODGE_X is where the hero stands before and after each step; the reactor drops a nucleus through each spot it leaves.
export const DODGE_X = [0, -130, 125, -35];
const D1 = TL.cues['reactor.dodge'];
const D2 = Math.max(TL.cues['reactor.dodge2'], D1 + 0.26);
const D3 = Math.max(TL.cues['reactor.dodge3'], D2 + 0.26);
const DODGE: [number, number][] = [
  [D1 - 0.05, DODGE_X[0]],
  [D1 + 0.12, DODGE_X[1]],
  [D2 - 0.05, DODGE_X[1]],
  [D2 + 0.11, DODGE_X[2]],
  [D3 - 0.05, DODGE_X[2]],
  [D3 + 0.09, DODGE_X[3]],
  [D3 + 0.37, 0],
];
const dodgeX = (t: number) => keys(t, DODGE);

// --- the proton's own lines while this layer shows it, each bubble boxed clear of the labels and the time stamp
const HERO_LINES = LINES.filter((l) => l.speaker === 'proton' && ['proton', 'reactor', 'atom'].includes(l.scene));
const BOX: Record<string, {x: number; y: number}> = {proton: {x: 730, y: 590}, reactor: {x: 540, y: 600}, atom: {x: 730, y: 590}};

export const Hero: React.FC = () => {
  const frame = useCurrentFrame();
  const fps = TL.fps;
  const t = frame / fps;
  const snap = cue('proton.snap');
  const born = cue('proton.born');
  const end = S('light').end;
  if (t < snap - 0.5 || t > end + 0.5) return null;

  // out before the cut: the CMB scene's Earth fades in at the same spot, and a ghosted face would read as the proton turning into Earth
  const opacity = ci(t, [end - 0.55, end - 0.25], [1, 0]);

  // --- phase A: three quarks snap together (each spring timed so its first contact = its "snap" sound)
  const quarkStart = [0, 1, 2].map((i) => snap + 0.05 + 0.12 * i);
  const angles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  const from = [
    {x: HX - 40, y: HY - 360},
    {x: HX + 330, y: HY + 160},
    {x: HX - 320, y: HY + 210},
  ];
  const spin = (t - snap) * 1.1;

  // --- body
  const grow = t < born ? 0 : springZ(t - born, 0.5, 14);
  const r = HR * grow;
  const face = ci(t, [born + 0.22, born + 0.42], [0, 1]);
  const quarksVis = ci(t, [born, born + 0.7], [1, 0.28]);

  // --- dodge (REACTOR)
  const dx = dodgeX(t);
  const vel = Math.abs(dodgeX(t + 1 / fps) - dx);
  // --- reach for an electron (FOG)
  const fe = cue('fog.electrons');
  const reach = keys(t, [
    [fe - 0.1, 0],
    [fe + 0.25, 1],
    [fe + 0.75, 1],
    [fe + 1.2, 0],
  ], EASE_IO);
  // --- hops (squash & stretch: crouch 1.2x0.75 -> takeoff 0.85x1.28 -> land 1.25x0.75, volume kept)
  const hopAt = [cue('proton.label'), cue('atom.catch') + 0.15, cue('light.free') + 0.3];
  let hopY = 0;
  let sx = 1;
  let sy = 1;
  for (const h of hopAt) {
    const u = t - h;
    if (u >= -0.12 && u < 0) {
      const k = ci(u, [-0.12, 0], [0, 1]);
      sx *= 1 + 0.18 * k;
      sy *= 1 - 0.22 * k;
    } else if (u >= 0 && u < 0.42) {
      const air = u / 0.42;
      hopY -= 70 * 4 * air * (1 - air);
      const st = u < 0.12 ? ci(u, [0, 0.12], [1, 0]) : 0;
      sx *= 1 - 0.13 * st;
      sy *= 1 + 0.22 * st;
    } else if (u >= 0.42 && u < 0.72) {
      const land = 1 - springZ(u - 0.42, 0.5, 22);
      sx *= 1 + 0.2 * Math.max(0, land);
      sy *= 1 - 0.22 * Math.max(0, land);
    }
  }
  // stretch along the dodge direction
  sx *= 1 + Math.min(0.18, vel * 0.012);
  sy *= 1 - Math.min(0.12, vel * 0.008);

  const x = HX + dx + 34 * reach;
  const y = HY + bob(frame, fps, 6, 0.3) + hopY;
  const rotate = 9 * reach - dx * 0.04;

  // --- mood & gaze
  const ac = cue('atom.catch');
  const lc = cue('light.clear');
  let mood: Mood = 'happy';
  if (t >= cue('proton.label') && t < cue('proton.label') + 1.0) mood = 'joy';
  if (t >= cue('reactor.warn') && t < D3 + 0.3) mood = 'worried';
  if (t >= D3 + 0.3 && t < D3 + 0.9) mood = 'joy';
  if (t >= S('fog').start + 0.3) mood = 'neutral';
  if (t >= fe + 0.75 && t < S('atom').start) mood = 'worried';
  if (t >= ac + 0.1) mood = 'joy';
  if (t >= ac + 1.0) mood = 'happy';
  if (t >= lc) mood = 'awe';
  if (t >= cue('light.free') + 0.25) mood = 'joy';
  const speaking = HERO_LINES.find((l) => t >= l.start && t < l.end);
  if (speaking?.scene === 'atom') mood = 'joy'; // "Finally!"
  const lookX = t < S('fog').start ? Math.sin(t * 0.9) * 0.8 : t < fe ? Math.sin(t * 1.6) : t < ac ? 1 : Math.sin(t * 0.7) * 0.5;
  const lookY = t >= lc ? -1 : 0;
  const blink = mood === 'joy' ? 0 : blinkAt(frame, fps, 11);

  // --- electron: approach (ATOM) then orbit
  const coolT = cue('atom.cool') + 0.3;
  const capture = orbitPoint(PHASE0);
  const approach = ci(t, [coolT, ac], [0, 1], EASE_OUT);
  const ax = (1 - approach) ** 2 * 1010 + 2 * (1 - approach) * approach * 940 + approach ** 2 * (HX + capture.x);
  const ay = (1 - approach) ** 2 * 470 + 2 * (1 - approach) * approach * 1060 + approach ** 2 * (HY + capture.y);
  const orbiting = t >= ac;
  const phase = PHASE0 + ((t - ac) / ORBIT_S) * Math.PI * 2;
  const glow = ci(t, [born, born + 0.4, S('fog').start, lc, lc + 0.8], [0, 0.55, 0.4, 0.3, 0]);

  return (
    <AbsoluteFill style={{opacity}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {t < born + 0.05
          ? [0, 1, 2].map((i) => {
              const k = springZ(t - quarkStart[i], 0.5, 16);
              const a = angles[i] + spin;
              const tx = HX + Math.cos(a) * 60;
              const ty = HY + Math.sin(a) * 60;
              const qx = from[i].x + (tx - from[i].x) * k;
              const qy = from[i].y + (ty - from[i].y) * k;
              const col = (['red', 'teal', 'blue'] as const)[i];
              return (
                <g key={i} opacity={ci(t, [snap - 0.5, snap - 0.2], [0, 1])}>
                  <Glow x={qx} y={qy} r={70} color={i === 0 ? 'coral' : i === 1 ? 'teal' : 'blue'} opacity={0.5} />
                  <Ball x={qx} y={qy} r={30} color={col} />
                </g>
              );
            })
          : null}
        {t >= born && t < born + 0.5 ? (
          <circle
            cx={HX}
            cy={HY}
            r={ci(t, [born, born + 0.5], [HR * 0.8, HR * 2.6], EASE_OUT)}
            fill="none"
            stroke={C.cream}
            strokeWidth={ci(t, [born, born + 0.5], [10, 0])}
            opacity={0.9}
          />
        ) : null}
        {grow > 0 ? (
          <Mascot
            id="hero"
            x={x}
            y={y}
            r={r}
            mood={mood}
            look={{x: lookX, y: lookY}}
            blink={blink}
            sx={sx}
            sy={sy}
            rotate={rotate}
            glow={glow}
            quarks={quarksVis}
            quarkSpin={spin}
            face={face}
            electron={orbiting ? {phase, show: ci(t, [ac, ac + 0.25], [0, 1]), tilt: TILT} : undefined}
            talk={speaking ? mouthAt(speaking, t) : undefined}
          />
        ) : null}
        {t >= coolT && !orbiting ? (
          <g>
            <Glow x={ax} y={ay} r={50} color="teal" opacity={0.9} />
            <Ball x={ax} y={ay} r={16} color="teal" />
          </g>
        ) : null}
        {HERO_LINES.map((l, i) => (
          <SpeechBubble
            key={i}
            line={l}
            t={t}
            {...BOX[l.scene]}
            to={l.scene === 'reactor' ? {x, y: y - r * sy - 12} : {x: x + 0.45 * r, y: y - 0.85 * r}}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
