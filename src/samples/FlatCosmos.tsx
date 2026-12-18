import {Audio} from '@remotion/media';
import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, Easing, interpolateColors, random, staticFile, useCurrentFrame} from 'remotion';
import {ArtDefs, Ball, blinkAt, Glow, Mascot, type Mood} from '../components/Art';
import {BUST_ATOMS, Bust, DIVE_ATOM, nearestH, Starfield} from '../components/Cosmos';
import {Grain} from '../components/Grain';
import {Pill} from '../components/Labels';
import {PAD, useSceneFrame} from '../components/Scene';
import tlJson from '../data/samples/flat.json';
import vo from '../data/samples/vo.json';
import {bob, ci, EASE_EXIT, EASE_IO, EASE_OUT, EASE_POP, lerp, rnd, springAt} from '../lib/anim';
import {emWidth} from '../lib/text';
import {C, SANS} from '../theme';
import type {VoLine} from '../timeline';
import {Captions} from './Captions';
import {makeClock} from './clock';
import {Slot} from './Slot';

// Style sample 1 of 3: flat-cosmos-explainer. The shared 29-second story ("Most of the atoms in your body are
// 13.8 billion years old") in flat vector: indigo space, color = temperature, an original proton mascot, pill labels,
// glow only on light sources, grain. Same voice and story beats as the editorial and 3D samples.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const FLAT_FRAMES = K.tl.totalFrames;
const SVG: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', left: 0, top: 0}}>
    {children}
  </svg>
);

// ---- color = temperature: present-day indigo -> white-hot -> orange -> rose fog -> wine -> clear dark -> indigo
type Key = [t: number, center: string, edge: string];
const KEYS: Key[] = [
  [0, '#241B62', '#0B0A24'],
  [K.cue('hook.explain') + 0.5, '#241B62', '#0B0A24'],
  [K.scene('hook').end - 0.05, '#FFF4E0', '#FFC27A'],
  [K.cue('birth.newborn'), '#FFE9C2', '#FFB060'],
  [K.cue('birth.made'), '#FFB35C', '#E8663A'],
  [K.scene('fog').start + 0.8, '#D2457E', '#5E1A4E'],
  [K.scene('fog').end, '#B23A78', '#4A1544'],
  [K.cue('catch.catch'), '#7E2A66', '#2A0E33'],
  [K.scene('catch').end - 0.3, '#2A1F6E', '#0B0A24'],
  [K.scene('you').start + 0.6, '#241B62', '#0B0A24'],
];
const heat = (t: number): [string, string] => {
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, c0, e0] = KEYS[i];
    const [t1, c1, e1] = KEYS[i + 1];
    if (t <= t1) {
      const x = ci(t, [t0, t1], [0, 1]);
      const s = x * x * (3 - 2 * x);
      return [interpolateColors(s, [0, 1], [c0, c1]), interpolateColors(s, [0, 1], [e0, e1])];
    }
  }
  const last = KEYS[KEYS.length - 1];
  return [last[1], last[2]];
};
const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const [c, e] = heat(frame / FPS);
  return (
    <AbsoluteFill>
      <SVG>
        <defs>
          <radialGradient id="fs-heat" cx="540" cy="820" r="1250" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={c} />
            <stop offset="1" stopColor={e} />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#fs-heat)" />
      </SVG>
    </AbsoluteFill>
  );
};

// ---- the number callout: one big pill, the number counts up, an optional last word arrives on its own cue
const fmt = (v: number, d: number) => new Intl.NumberFormat('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}).format(v);
const NumberPill: React.FC<{
  at: number;
  value: number;
  decimals?: number;
  text: string;
  tail?: string;
  tailAt?: number;
  out?: number;
  y?: number;
  color?: string;
}> = ({at, value, decimals = 0, text, tail, tailAt, out, y = 330, color = C.yellow}) => {
  const f = useSceneFrame();
  if (f < at) return null;
  const size = 58;
  const pop = ci(f, [at, at + 10], [0.55, 1], EASE_POP) * (out !== undefined ? ci(f, [out, out + 8], [1, 0.8], EASE_EXIT) : 1);
  const op = ci(f, [at, at + 5], [0, 1]) * (out !== undefined ? ci(f, [out, out + 8], [1, 0]) : 1);
  const final = fmt(value, decimals);
  const now = fmt(ci(f, [at, at + 22], [0, value], EASE_OUT), decimals);
  const numW = emWidth(final) * size * 1.12;
  return (
    <div
      style={{
        position: 'absolute',
        left: 540,
        top: y,
        translate: '-50% -50%',
        scale: String(pop),
        opacity: op,
        padding: `${size * 0.3}px ${size * 0.62}px`,
        borderRadius: 999,
        background: 'rgba(11,10,36,0.9)',
        border: `4px solid ${color}`,
        color,
        fontFamily: SANS,
        fontWeight: 900,
        fontSize: size,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
        display: 'flex',
        gap: size * 0.3,
      }}
    >
      <span style={{display: 'inline-block', width: numW, textAlign: 'right'}}>{now}</span>
      <span>{text}</span>
      {tail ? <span style={{opacity: tailAt !== undefined ? ci(f, [tailAt, tailAt + 6], [0, 1]) : 1}}>{tail}</span> : null}
    </div>
  );
};

// ======================================================================= HOOK
// "Most of the atoms in your body are 13.8 billion years old. Let me explain."
const TARGET = nearestH(600, 1080);
const DIVE = DIVE_ATOM;
const HookScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('hook');
  const atoms = K.cueF('hook.atoms', 'hook');
  const body = K.cueF('hook.body', 'hook');
  const num = K.cueF('hook.number', 'hook');
  const yrs = K.cueF('hook.years', 'hook');
  const dive = K.cueF('hook.explain', 'hook') + 6;
  const push = ci(f, [0, dive], [1, 1.04]);
  const diveScale = ci(f, [dive, len + PAD], [1, 14], Easing.bezier(0.55, 0, 0.9, 0.4));
  const others = ci(f, [dive, dive + 12], [1, 0]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{scale: String(push * diveScale), transformOrigin: `${DIVE.x}px ${DIVE.y}px`}}>
        <SVG>
          <Starfield frame={f} count={60} seed="fh" opacity={0.7 * others} yMax={1400} />
          <Bust id="fh" opacity={ci(f, [dive + 2, dive + 14], [1, 0])} />
          {BUST_ATOMS.map((a, i) => {
            const lit = a.h ? ci(f, [atoms + a.d / 22, atoms + a.d / 22 + 8], [0, 1], EASE_OUT) : 0;
            const tw = 0.75 + 0.25 * Math.sin(f * 0.09 + a.ph);
            return (
              <g key={i} opacity={a === DIVE ? 1 : others}>
                {lit > 0 ? <Glow x={a.x} y={a.y} r={30 * lit} color="teal" opacity={0.7 * tw} /> : null}
                <circle cx={a.x} cy={a.y} r={6 + 3 * lit} fill={lit > 0.5 ? C.teal : C.lilac} opacity={(0.45 + 0.55 * lit) * tw} />
              </g>
            );
          })}
          <Glow x={DIVE.x} y={DIVE.y} r={ci(f, [dive, len], [30, 90])} color="teal" opacity={ci(f, [dive, dive + 10], [0, 1])} />
        </SVG>
        <Pill at={body} x={800} y={1230} text="Hydrogen" color={C.teal} target={{x: TARGET.x, y: TARGET.y}} out={dive - 8} />
      </AbsoluteFill>
      <NumberPill at={num} value={13.8} decimals={1} text="billion years" tail="old" tailAt={yrs} out={dive - 4} />
    </AbsoluteFill>
  );
};

// ======================================================================= BIRTH
// "In its first second, the newborn universe made protons." Quarks boil, then snap together in threes.
const PROTONS = [
  {x: 540, y: 840, r: 110},
  {x: 230, y: 520, r: 50},
  {x: 850, y: 500, r: 46},
  {x: 690, y: 560, r: 34},
  {x: 170, y: 860, r: 40},
  {x: 905, y: 830, r: 44},
  {x: 250, y: 1190, r: 52},
  {x: 835, y: 1210, r: 48},
  {x: 520, y: 1320, r: 34},
];
// hot plasma: light sources, so they may glow
const HEAT = [
  {x: 300, y: 700, r: 320},
  {x: 790, y: 1000, r: 340},
  {x: 480, y: 1210, r: 280},
  {x: 820, y: 520, r: 260},
];
const QCOL = ['red', 'teal', 'blue'] as const;
// the hero is born at 0.85 of its size and springs up, so its quarks land exactly where the mascot draws them
const BORN_AT = 0.85;
const QUARKS = PROTONS.flatMap((p, pi) =>
  [0, 1, 2].map((k) => {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3;
    const size = pi === 0 ? BORN_AT : 1;
    return {
      pi,
      k,
      color: QCOL[k],
      hx: rnd(`qx${pi}-${k}`, 160, 920),
      hy: rnd(`qy${pi}-${k}`, 440, 1260),
      a,
      slot: 0.5 * p.r * size,
      r: 0.22 * p.r * size,
    };
  }),
);
const BirthScene: React.FC = () => {
  const f = useSceneFrame();
  const first = K.cueF('birth.first', 'birth');
  const newborn = K.cueF('birth.newborn', 'birth');
  const made = K.cueF('birth.made', 'birth');
  const len = K.sceneLen('birth');
  const push = ci(f, [0, len + PAD], [1, 1.05]);
  const gather = f < made - 2 ? ci(f, [newborn, made - 2], [0, 0.82], EASE_IO) : 0.82 + 0.18 * springAt(f, made - 2, FPS, 0.5, 22);
  const born = springAt(f, made, FPS, 0.5, 16);
  const hero = PROTONS[0];
  const face = ci(f, [made + 4, made + 14], [0, 1]);
  const heroMood: Mood = f < made + 22 ? 'surprised' : 'happy';
  const flash = ci(f, [-PAD, 6], [1, 0]);
  return (
    <AbsoluteFill style={{scale: String(push)}}>
      <SVG>
        <Glow x={540} y={840} r={700} color="cream" opacity={0.55} />
        {HEAT.map((h, i) => (
          <Glow key={i} x={h.x + 60 * Math.sin(f * 0.03 + i * 1.9)} y={h.y + 40 * Math.cos(f * 0.025 + i)} r={h.r} color="orange" opacity={0.4 * ci(f, [made, made + 30], [1, 0.45])} />
        ))}
        {QUARKS.map((q, i) => {
          const p = PROTONS[q.pi];
          if (f >= made) return null; // from here on every proton draws its own quarks
          const swirl = (1 - gather) * 2.2;
          const sx = p.x + Math.cos(q.a + swirl) * q.slot;
          const sy = p.y + Math.sin(q.a + swirl) * q.slot;
          const jx = q.hx + 70 * noise2D(`qa${i}`, f * 0.04, 0);
          const jy = q.hy + 70 * noise2D(`qb${i}`, 0, f * 0.04);
          const x = lerp(jx, sx, gather);
          const y = lerp(jy, sy, gather);
          const r = lerp(22, q.r, ci(gather, [0.5, 1], [0, 1]));
          return (
            <g key={i}>
              <Glow x={x} y={y} r={r * 2.4} color="orange" opacity={0.35 * (1 - ci(f, [made, made + 12], [0, 1]))} />
              <Ball x={x} y={y} r={r} color={q.color} />
            </g>
          );
        })}
        {f >= made
          ? PROTONS.slice(1).map((p, i) => {
              const s = springAt(f, made + 2 + i * 2, FPS, 0.5, 16);
              const by = bob(f, FPS, 5, 0.25, i * 1.7);
              return (
                <g key={i} opacity={ci(s, [0, 0.4], [0, 1])}>
                  <Glow x={p.x} y={p.y + by} r={p.r * 2.6 * s} color="coral" opacity={0.35 * ci(f, [made, made + 20], [1, 0.3])} />
                  <Ball x={p.x} y={p.y + by} r={p.r * s} color="coral" />
                  {[0, 1, 2].map((k) => {
                    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3 + (f - made) * 0.03;
                    return <Ball key={k} x={p.x + Math.cos(a) * 0.5 * p.r} y={p.y + by + Math.sin(a) * 0.5 * p.r} r={0.22 * p.r} color={QCOL[k]} opacity={0.9} />;
                  })}
                </g>
              );
            })
          : null}
        {f >= made ? (
          <>
            <circle cx={hero.x} cy={hero.y} r={ci(f, [made, made + 16], [hero.r, hero.r * 3])} fill="none" stroke={C.cream} strokeWidth={6} opacity={ci(f, [made, made + 16], [0.9, 0])} />
            <Mascot
              id="fs-birth"
              x={hero.x}
              y={hero.y + bob(f, FPS, 6, 0.25)}
              r={hero.r * (BORN_AT + (1 - BORN_AT) * Math.min(1.25, born))}
              sx={1 + 0.12 * Math.exp(-(f - made) / 5) * Math.cos((f - made) * 0.7)}
              sy={1 - 0.12 * Math.exp(-(f - made) / 5) * Math.cos((f - made) * 0.7)}
              mood={heroMood}
              blink={blinkAt(f, FPS, 9)}
              quarks={ci(f, [made + 10, made + 30], [1, 0])}
              face={face}
              glow={0.5 * ci(f, [made, made + 24], [1, 0.25])}
            />
          </>
        ) : null}
      </SVG>
      <Pill at={first} x={540} y={330} text="Age: under 1 second" size={44} />
      <Pill at={made + 10} x={540} y={1120} text="Proton" target={{x: 540, y: 968}} />
      <AbsoluteFill style={{background: C.cream, opacity: flash}} />
    </AbsoluteFill>
  );
};

// ======================================================================= FOG (+ the catch, which clears it)
const BLOBS = new Array(9).fill(0).map((_, i) => ({
  x: rnd(`bx${i}`, 80, 1000),
  y: rnd(`by${i}`, 360, 1380),
  rx: rnd(`brx${i}`, 300, 520),
  ry: rnd(`bry${i}`, 180, 330),
  layer: i % 3,
  ph: rnd(`bp${i}`, 0, Math.PI * 2),
  fill: ['fs-fog-m', 'fs-fog-c', 'fs-fog-o'][i % 3],
}));
/** Rose fog: big soft ellipses in three parallax layers. `abs` is frames since the fog began, so it flows across the cut. */
const FogLayer: React.FC<{abs: number; opacity: number}> = ({abs, opacity}) => (
  <g opacity={opacity}>
    {BLOBS.map((b, i) => {
      const speed = [0.3, 0.6, 1][b.layer];
      const x = b.x + 170 * Math.sin((2 * Math.PI * abs) / (30 * 22) * speed + b.ph);
      const y = b.y + 40 * Math.sin((2 * Math.PI * abs) / (30 * 14) + b.ph);
      return <ellipse key={i} cx={x} cy={y} rx={b.rx} ry={b.ry} fill={`url(#${b.fill})`} />;
    })}
  </g>
);
const FOG_START = K.scene('fog').startFrame;

/** Light in the fog: it can't go far before it hits a loose electron and bounces (seeded random walk, closed form). */
const SEG = 12;
const walk = (i: number, t: number) => {
  let x = rnd(`px${i}`, 180, 900);
  let y = rnd(`py${i}`, 460, 1280);
  const n = Math.floor(t / SEG);
  for (let s = 0; s <= n; s++) {
    const a = random(`pa${i}-${s}`) * Math.PI * 2;
    const dt = s < n ? SEG : t - n * SEG;
    x += Math.cos(a) * 9 * dt;
    y += Math.sin(a) * 9 * dt;
    if (x < 140) x = 280 - x;
    if (x > 940) x = 1880 - x;
    if (y < 440) y = 880 - y;
    if (y > 1320) y = 2640 - y;
  }
  return {x, y};
};
const Photons: React.FC<{t: number; n?: number; opacity?: number}> = ({t, n = 10, opacity = 1}) => (
  <g opacity={opacity}>
    {new Array(n).fill(0).map((_, i) => {
      const p = walk(i, t);
      const q = walk(i, Math.max(0, t - 5));
      return (
        <g key={i}>
          <line x1={q.x} y1={q.y} x2={p.x} y2={p.y} stroke={C.yellow} strokeWidth={4} strokeLinecap="round" opacity={0.55} />
          <Glow x={p.x} y={p.y} r={26} color="yellow" opacity={0.8} />
          <circle cx={p.x} cy={p.y} r={6} fill={C.cream} />
        </g>
      );
    })}
  </g>
);
const Electrons: React.FC<{t: number; opacity?: number}> = ({t, opacity = 1}) => (
  <g opacity={opacity}>
    {new Array(8).fill(0).map((_, i) => {
      const x = rnd(`ex${i}`, 180, 900) + 120 * noise2D(`exn${i}`, t * 0.012, 0);
      const y = rnd(`ey${i}`, 480, 1260) + 120 * noise2D(`eyn${i}`, 0, t * 0.012);
      return (
        <g key={i}>
          <Glow x={x} y={y} r={24} color="teal" opacity={0.5} />
          <Ball x={x} y={y} r={9} color="teal" />
        </g>
      );
    })}
  </g>
);

const FogScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('fog');
  const years = K.cueF('fog.years', 'fog');
  const drift = K.cueF('fog.drift', 'fog');
  const t = f + PAD;
  // starts where the birth shot's proton ends (540, 840), so the cross-fade shows one proton, not two; ends where the catch picks up
  const drifted = ci(f, [0, len], [0, 1], EASE_IO);
  const x = lerp(540, 640, drifted);
  const asleep = f >= drift + 6;
  return (
    <AbsoluteFill style={{scale: String(ci(f, [0, len + PAD], [1, 1.04]))}}>
      <SVG>
        <FogLayer abs={K.scene('fog').startFrame - FOG_START + t} opacity={1} />
        <Electrons t={t} />
        <Photons t={t} />
        <Mascot id="fs-fog" x={x} y={lerp(845, 880, drifted) + bob(f, FPS, 8, 0.22)} r={105} mood={asleep ? 'sleep' : 'neutral'} blink={asleep ? 0 : blinkAt(f, FPS, 3)} look={{x: 0.6, y: -0.2}} />
      </SVG>
      <NumberPill at={years} value={380000} text="years" />
    </AbsoluteFill>
  );
};

// ======================================================================= CATCH
// "Then it cooled, and each proton caught an electron: hydrogen."
const TILT = -18;
const ePos = (r: number, ph: number) => {
  const ex = 1.8 * r * Math.cos(ph);
  const ey = 0.56 * r * Math.sin(ph);
  const a = (TILT * Math.PI) / 180;
  return {x: ex * Math.cos(a) - ey * Math.sin(a), y: ex * Math.sin(a) + ey * Math.cos(a)};
};
const CatchScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('catch');
  const cool = K.cueF('catch.cool', 'catch');
  const proton = K.cueF('catch.proton', 'catch');
  const caught = K.cueF('catch.catch', 'catch');
  const hyd = K.cueF('catch.hydrogen', 'catch');
  const t = f + PAD;
  // continues the fog shot's drift and bob exactly, so the cross-fade shows one proton, not two
  const hx = lerp(640, 540, ci(f, [0, proton], [0, 1], EASE_IO));
  const hy = lerp(880, 860, ci(f, [0, proton], [0, 1], EASE_IO)) + bob(f + K.sceneLen('fog'), FPS, 8, 0.22);
  const R = 105;
  const PH0 = 0.35;
  const mood: Mood = f < cool + 4 ? 'sleep' : f < caught ? 'surprised' : f < caught + 26 ? 'joy' : 'happy';
  const k = f >= caught ? Math.exp(-(f - caught) / 6) * Math.cos((f - caught) * 0.6) : 0;
  // the electron spirals in from the right and lands on the orbit, with a short comet tail
  const land = ePos(R, PH0);
  const epath = (ff: number) => {
    const u = ci(ff, [proton, caught], [0, 1], EASE_IO);
    const wob = (1 - u) * 90 * Math.sin(u * 3 * Math.PI);
    const px = lerp(640, 540, ci(ff, [0, proton], [0, 1], EASE_IO));
    const py = lerp(880, 860, ci(ff, [0, proton], [0, 1], EASE_IO)) + bob(ff + K.sceneLen('fog'), FPS, 8, 0.22);
    return {x: lerp(1010, px + land.x, u) + wob * 0.4, y: lerp(520, py + land.y, u) + wob};
  };
  const {x: ex, y: ey} = epath(f);
  const tail = new Array(7)
    .fill(0)
    .map((_, i) => epath(f - i))
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  return (
    <AbsoluteFill style={{scale: String(ci(f, [0, len + PAD], [1, 1.04]))}}>
      <SVG>
        <FogLayer abs={K.scene('catch').startFrame - FOG_START + t} opacity={ci(f, [cool, hyd + 10], [1, 0])} />
        <Electrons t={t + K.sceneLen('fog')} opacity={ci(f, [cool, caught], [1, 0])} />
        <Photons t={t + K.sceneLen('fog')} n={8} opacity={ci(f, [hyd - 4, hyd + 4], [1, 0])} />
        {f >= hyd
          ? new Array(12).fill(0).map((_, i) => {
              const a = (i * 2 * Math.PI) / 12 + 0.26;
              const d = 150 + 24 * (f - hyd);
              const x = hx + Math.cos(a) * d;
              const y = hy + Math.sin(a) * d;
              const x0 = hx + Math.cos(a) * (d - 90);
              const y0 = hy + Math.sin(a) * (d - 90);
              const clear = ci(y, [1340, 1420], [1, 0]) * ci(y, [400, 470], [0, 1]);
              return <line key={i} x1={x0} y1={y0} x2={x} y2={y} stroke={C.yellow} strokeWidth={6} strokeLinecap="round" opacity={0.8 * clear} />;
            })
          : null}
        {f >= proton && f < caught ? (
          <g>
            <polyline points={tail} fill="none" stroke={C.teal} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={0.45} />
            <Glow x={ex} y={ey} r={50} color="teal" opacity={0.9} />
            <Ball x={ex} y={ey} r={15} color="teal" />
          </g>
        ) : null}
        {f >= caught ? (
          <circle cx={hx} cy={hy} r={ci(f, [caught, caught + 16], [R, R * 3.2])} fill="none" stroke={C.teal} strokeWidth={6} opacity={ci(f, [caught, caught + 16], [0.9, 0])} />
        ) : null}
        <Mascot
          id="fs-catch"
          x={hx}
          y={hy}
          r={R}
          mood={mood}
          blink={mood === 'sleep' ? 0 : blinkAt(f, FPS, 5)}
          look={f < caught ? {x: 1, y: -0.6} : {x: 0, y: 0}}
          sx={1 + 0.16 * k}
          sy={1 - 0.16 * k}
          electron={f >= caught ? {phase: PH0 + (f - caught) * 0.15, show: 1, tilt: TILT} : undefined}
        />
      </SVG>
      <Pill at={cool} x={540} y={330} text="≈ 3,000 K" size={52} color={C.orange} />
      <Pill at={hyd} x={540} y={1140} text="Hydrogen" color={C.teal} target={{x: 540, y: 978}} />
    </AbsoluteFill>
  );
};

// ======================================================================= YOU
// "That hydrogen is in every drop of water inside you. So you're carrying a piece of the first second of time."
const O = {x: 540, y: 965, r: 120};
const H1 = {x: 408, y: 850};
const H2 = {x: 672, y: 850};
const DROP_C = {x: 540, y: 900};
const CHEST = {x: 540, y: 1090};
const DROP_PATH = 'M 540 560 C 640 700 805 800 805 965 A 265 265 0 1 1 275 965 C 275 800 440 700 540 560 Z';
// bubbles that rise through the drop, inside its outline: x, radius, speed (px a frame) and phase
const BUBBLES = [
  [440, 7, 1.4, 0],
  [500, 10, 1.1, 130],
  [565, 6, 1.7, 260],
  [615, 9, 1.25, 60],
  [470, 5, 1.5, 200],
  [645, 8, 1.0, 330],
];
const YouScene: React.FC = () => {
  const f = useSceneFrame();
  const hyd = K.cueF('you.hydrogen', 'you');
  const water = K.cueF('you.water', 'you');
  const inside = K.cueF('you.inside', 'you');
  const carry = K.cueF('you.carry', 'you');
  const end = K.cueF('end.title', 'you');
  const bond = ci(f, [hyd, hyd + 18], [0, 1], EASE_IO);
  const oIn = springAt(f, hyd + 2, FPS, 0.6, 14);
  const h2In = springAt(f, hyd + 5, FPS, 0.6, 14);
  const drop = ci(f, [water, water + 16], [0, 1], EASE_OUT);
  const pull = ci(f, [inside, inside + 32], [0, 1], EASE_IO);
  const s = Math.pow(0.17, pull);
  const cx = lerp(DROP_C.x, CHEST.x, pull);
  const cy = lerp(DROP_C.y, CHEST.y, pull);
  const push = ci(f, [carry, K.sceneLen('you') + PAD], [1, 1.06]);
  // the catch shot's proton, carried on without a jump: same bob, same electron phase
  const catchLen = K.sceneLen('catch');
  const heroR = lerp(105, 80, bond);
  const hx = lerp(540, H1.x, bond);
  const hy = lerp(860 + bob(f + catchLen + K.sceneLen('fog'), FPS, 8, 0.22), H1.y, bond);
  const ePhase = 0.35 + (f + catchLen - K.cueF('catch.catch', 'catch')) * 0.15;
  // the hold in the drop never sits still: the drop breathes, bubbles rise, and the molecule rocks once it has bonded
  // (ramped in with the bond, so the cut from the catch shot doesn't jump)
  const breathe = 1 + 0.012 * drop * Math.sin(f * 0.12);
  const rock = bond * (1 - pull);
  return (
    <AbsoluteFill style={{scale: String(push), transformOrigin: `${CHEST.x}px ${CHEST.y}px`}}>
      <SVG>
        <Starfield frame={f} count={50} seed="fy" opacity={0.55} yMax={1380} />
        <g opacity={ci(pull, [0.25, 0.8], [0, 1])}>
          <Bust id="fy" />
          {BUST_ATOMS.map((a, i) => (
            <circle key={i} cx={a.x} cy={a.y} r={a.h ? 7 : 5} fill={a.h ? C.teal : C.lilac} opacity={(a.h ? 0.85 : 0.45) * (0.75 + 0.25 * Math.sin(f * 0.09 + a.ph))} />
          ))}
          <Glow x={CHEST.x} y={CHEST.y} r={70 * (1 + 0.12 * Math.sin(f * 0.15))} color="teal" opacity={0.8 * pull} />
        </g>
        <g transform={`translate(${cx} ${cy}) scale(${s * breathe}) translate(${-DROP_C.x} ${-DROP_C.y})`}>
          <path d={DROP_PATH} fill={C.teal} opacity={0.16 * drop + 0.5 * pull} />
          <path d={DROP_PATH} fill="none" stroke={C.cream} strokeWidth={6 / Math.max(s, 0.35)} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - drop} strokeLinejoin="round" />
          <path d="M 330 900 A 220 220 0 0 1 420 760" fill="none" stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" opacity={0.35 * drop} />
          {BUBBLES.map(([bx, br, bv, bo], i) => {
            const k = Math.max(0, (f * bv + bo) % 390) / 390;
            return <circle key={i} cx={bx + 10 * Math.sin(f * 0.06 + i)} cy={1160 - 390 * k} r={br} fill={C.cream} opacity={0.4 * drop * (1 - pull) * ci(k, [0, 0.15, 0.8, 1], [0, 1, 1, 0])} />;
          })}
          <g transform={`rotate(${5 * rock * Math.sin(f * 0.07)} ${O.x} ${O.y - 40}) translate(0 ${rock * bob(f, FPS, 7, 0.3)})`}>
          <Ball x={O.x} y={O.y} r={O.r * Math.max(0, oIn)} color="red" />
          <Ball x={lerp(1200, H2.x, h2In)} y={H2.y + bob(f, FPS, 4, 0.25, 1.3) * (1 - pull)} r={62} color="coral" />
          <Mascot
            id="fs-you"
            x={hx}
            y={hy}
            r={heroR}
            mood={f >= carry ? 'happy' : 'joy'}
            blink={blinkAt(f, FPS, 2)}
            electron={{phase: ePhase, show: 1 - bond, tilt: TILT}}
          />
          </g>
        </g>
      </SVG>
      <Pill at={water + 9} x={850} y={1200} text="Water" color={C.teal} target={{x: 760, y: 1110}} out={inside - 4} />
      <Pill at={inside + 18} x={820} y={560} text="You" target={{x: 628, y: 676}} />
      <NumberPill at={end} value={13.8} decimals={1} text="billion years old" />
    </AbsoluteFill>
  );
};

export const SampleFlatCosmos: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.night}}>
    <svg width={0} height={0} style={{position: 'absolute'}}>
      <ArtDefs />
      <defs>
        {[
          ['fs-fog-m', C.magenta],
          ['fs-fog-c', C.coral],
          ['fs-fog-o', C.orange],
        ].map(([id, c]) => (
          <radialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={c} stopOpacity="0.55" />
            <stop offset="0.6" stopColor={c} stopOpacity="0.22" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
    </svg>
    <Sky />
    <Slot clock={K} id="hook" first>
      <HookScene />
    </Slot>
    <Slot clock={K} id="birth">
      <BirthScene />
    </Slot>
    <Slot clock={K} id="fog">
      <FogScene />
    </Slot>
    <Slot clock={K} id="catch">
      <CatchScene />
    </Slot>
    <Slot clock={K} id="you" last>
      <YouScene />
    </Slot>
    <Captions lines={K.lines} fps={FPS} look="stroke" />
    <Grain />
    <Audio name="Mix" src={staticFile('audio/samples/flat/mix.wav')} />
  </AbsoluteFill>
);
