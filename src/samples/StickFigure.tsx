import {Audio} from '@remotion/media';
import {loadFont as loadPatrick} from '@remotion/google-fonts/PatrickHand';
import React from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import rough from 'roughjs';
import {Grain} from '../components/Grain';
import {useSceneFrame} from '../components/Scene';
import tlJson from '../data/samples/stick.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, EASE_POP, lerp, rnd, springAt} from '../lib/anim';
import type {VoLine} from '../timeline';
import {Captions} from './Captions';
import {makeClock} from './clock';
import {Slot} from './Slot';

// Style sample: stick-figure-explainer. The same story told by two characters: "you", a stick figure holding a glass
// of water (one detail: a hair tuft), and the proton, a small red blob with stick limbs. Poses are joint angles
// (a pose library as data, eased over 8 frames after a 1-frame anticipation). Hard cuts, a reaction cut with a zoom
// punch on each joke beat, hand-drawn bubbles and label arrows (roughjs, fixed seeds), phrase captions in the band.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const STICK_FRAMES = K.tl.totalFrames;

const HAND = loadPatrick('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;
const PAPER = '#F7F5F0';
const EARLY = '#E2DEEC'; // the young universe: the film's second (and last) location color
const LINE = '#151515';
const RED = '#E5483B'; // the accent: the proton, and what it becomes
const GRAY = '#D9D6CE';
const LW = 7; // line weight in world units

// ---------------------------------------------------------------- camera
// scene graphics fade out before the caption band (y 1440-1580); medium shots crop the figure there
const WORLD_MASK = 'linear-gradient(to bottom, #000 0px, #000 1350px, transparent 1425px)';
// A shot is a camera {cx, cy, z}: world point (cx, cy) sits at the screen center, magnified z times.
type Cam = {cx: number; cy: number; z: number};
const toS = (c: Cam, x: number, y: number): [number, number] => [540 + (x - c.cx) * c.z, 960 + (y - c.cy) * c.z];
/** a camera whose world y `gy` lands on screen y `sy` */
const camAt = (cx: number, gy: number, sy: number, z: number): Cam => ({cx, cy: gy - (sy - 960) / z, z});
const World: React.FC<{cam: Cam; children: React.ReactNode}> = ({cam, children}) => (
  <svg width={1080} height={1920} viewBox={`${cam.cx - 540 / cam.z} ${cam.cy - 960 / cam.z} ${1080 / cam.z} ${1920 / cam.z}`} style={{position: 'absolute', left: 0, top: 0, maskImage: WORLD_MASK, WebkitMaskImage: WORLD_MASK}}>
    {children}
  </svg>
);
/** zoom punch for a reaction cut: 1.0 -> 1.15 in 3 frames, then holds */
const punch = (f: number, at: number) => ci(f, [at, at + 3], [1, 1.15], EASE_OUT);

// ---------------------------------------------------------------- rough (hand-drawn) shapes, fixed seeds
const GEN = rough.generator();
type RoughOpts = {stroke?: string; strokeWidth?: number; fill?: string; seed: number; roughness?: number};
const RoughPath: React.FC<{d: string; o: RoughOpts}> = ({d, o}) => {
  const paths = React.useMemo(
    () =>
      GEN.toPaths(
        GEN.path(d, {
          stroke: o.stroke ?? LINE,
          strokeWidth: o.strokeWidth ?? LW,
          fill: o.fill,
          fillStyle: 'solid',
          seed: o.seed,
          roughness: o.roughness ?? 1.1,
          bowing: 1,
          disableMultiStroke: true,
          preserveVertices: false,
        }),
      ),
    [d, o.stroke, o.strokeWidth, o.fill, o.seed, o.roughness],
  );
  return (
    <g>
      {paths.map((p, i) => (
        <path key={i} d={p.d} stroke={p.stroke} strokeWidth={p.strokeWidth} fill={p.fill ?? 'none'} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- poses: joint angles as data
// Angles in degrees. 0 = a limb hanging straight down (the torso: straight up); positive turns toward screen right.
// Arms are relative to the torso, forearms to the upper arm, shins to the thigh.
type Pose = {spine: number; neck: number; shL: number; elL: number; shR: number; elR: number; hipL: number; knL: number; hipR: number; knR: number};
const STAND: Pose = {spine: 0, neck: 0, shL: -14, elL: 4, shR: 14, elR: -4, hipL: -9, knL: 2, hipR: 9, knR: -2};
const POSES = {
  stand: STAND,
  hold: {...STAND, shR: 22, elR: 68}, // glass out in the right hand
  shock: {spine: -6, neck: -6, shL: -125, elL: -30, shR: 125, elR: 30, hipL: -16, knL: 4, hipR: 16, knR: -4},
  wave: {...STAND, shR: 140, elR: 25},
  holdWave: {...STAND, shR: 22, elR: 68, shL: -140, elL: -25},
  shrug: {...STAND, shL: -55, elL: -95, shR: 55, elR: 95},
  cheer: {...STAND, shL: -150, elL: -8, shR: 150, elR: 8, hipL: -14, hipR: 14},
  slump: {spine: 8, neck: 26, shL: -4, elL: 0, shR: 6, elR: 0, hipL: -6, knL: 6, hipR: 8, knR: -6},
  drink: {...STAND, spine: -4, neck: -22, shR: 70, elR: 156},
  chest: {...STAND, neck: 16, shL: -22, elL: 115, shR: 22, elR: -115},
  proud: {...STAND, shL: -42, elL: 52, shR: 42, elR: -52, hipL: -13, hipR: 13},
  reach: {spine: 12, neck: 6, shL: -40, elL: -10, shR: 100, elR: -15, hipL: -22, knL: 4, hipR: 14, knR: -4},
  hug: {...STAND, shL: -25, elL: 120, shR: 25, elR: -120, hipL: -5, hipR: 5}, // shivering
} satisfies Record<string, Pose>;
type PoseName = keyof typeof POSES;
const KEYS = Object.keys(STAND) as (keyof Pose)[];

const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const o = {...a};
  for (const k of KEYS) {
    const d = ((((b[k] - a[k]) % 360) + 540) % 360) - 180; // the shortest arc
    o[k] = a[k] + d * t;
  }
  return o;
};
/** A pose track: [frame, pose] keys. Each change eases over 8 frames after a 1-frame anticipation the other way. */
const poseAt = (track: [number, PoseName | Pose][], f: number): Pose => {
  const get = (p: PoseName | Pose) => (typeof p === 'string' ? POSES[p] : p);
  let cur = get(track[0][1]);
  for (let i = 1; i < track.length; i++) {
    const [at, p] = track[i];
    if (f < at) break;
    const t = f < at + 1 ? ci(f, [at, at + 1], [0, -0.08]) : ci(f, [at + 1, at + 9], [-0.08, 1], EASE_IO);
    cur = mixPose(cur, get(p), t);
  }
  return cur;
};
const walkPose = (f: number, base: Pose, speed = 1): Pose => {
  const s = Math.sin((2 * Math.PI * 0.8 * speed * f) / FPS); // 1.6 steps a second
  return {...base, hipL: -28 * s, knL: Math.max(0, s) * 30, hipR: 28 * s, knR: -Math.max(0, -s) * 30, shL: base.shL + 22 * s, shR: base.shR + 22 * s};
};

// forward kinematics, from the hip up
const dn = (a: number, l: number): [number, number] => [Math.sin((a * Math.PI) / 180) * l, Math.cos((a * Math.PI) / 180) * l];
const add = (p: [number, number], d: [number, number]): [number, number] => [p[0] + d[0], p[1] + d[1]];
type Joints = Record<'hip' | 'sho' | 'head' | 'elL' | 'haL' | 'elR' | 'haR' | 'knL' | 'ftL' | 'knR' | 'ftR', [number, number]> & {tilt: number};
const TORSO = 130;
const joints = (p: Pose, x: number, ground: number, breathe = 0, flip = false): Joints => {
  const m = flip ? -1 : 1;
  const r = (h: [number, number]) => {
    const sho = add(h, dn(180 + m * p.spine, TORSO + breathe));
    const head = add(sho, dn(180 + m * (p.spine + p.neck), 46));
    const elL = add(sho, dn(m * (p.spine + p.shL), 62));
    const haL = add(elL, dn(m * (p.spine + p.shL + p.elL), 62));
    const elR = add(sho, dn(m * (p.spine + p.shR), 62));
    const haR = add(elR, dn(m * (p.spine + p.shR + p.elR), 62));
    const knL = add(h, dn(m * p.hipL, 70));
    const ftL = add(knL, dn(m * (p.hipL + p.knL), 70));
    const knR = add(h, dn(m * p.hipR, 70));
    const ftR = add(knR, dn(m * (p.hipR + p.knR), 70));
    return {hip: h, sho, head, elL, haL, elR, haR, knL, ftL, knR, ftR, tilt: m * (p.spine + p.neck)};
  };
  const probe = r([0, 0]);
  return r([x, ground - Math.max(probe.ftL[1], probe.ftR[1])]);
};

// ---------------------------------------------------------------- faces
type Mouth = 'smile' | 'flat' | 'o' | 'wavy' | 'grin' | 'frown';
type Brow = 'none' | 'up' | 'worried' | 'tired';
type Face = {mouth: Mouth; brow?: Brow; look?: number};
const faceAt = (track: [number, Face][], f: number) => {
  let cur = track[0][1];
  for (const [at, fc] of track) if (f >= at) cur = fc;
  return cur;
};
const MOUTHS: Record<Mouth, string> = {
  smile: 'M -12 9 Q 0 21 12 9',
  flat: 'M -10 14 L 10 14',
  o: '',
  wavy: 'M -14 14 q 4.7 -6 9.3 0 t 9.3 0 t 9.3 0',
  grin: 'M -15 7 Q 0 29 15 7 Z',
  frown: 'M -12 19 Q 0 8 12 19',
};
/** Two dots, two eyebrow dashes and a mouth, in head-local units (head radius 36). Blinks every 2-4 s. */
const FaceMarks: React.FC<{face: Face; f: number; seed: string; sw?: number}> = ({face, f, seed, sw = 5}) => {
  const period = Math.round(rnd(seed, 66, 110));
  const blink = (f + Math.round(rnd(`${seed}o`, 0, 60))) % period < 3;
  const lx = (face.look ?? 0) * 7;
  const brow = face.brow ?? 'none';
  const by = brow === 'up' ? -24 : brow === 'tired' ? -13 : -18;
  const tiltIn = brow === 'worried' ? -5 : 0;
  return (
    <g stroke={LINE} strokeWidth={sw} strokeLinecap="round" fill="none">
      {[-1, 1].map((s) =>
        blink ? (
          <line key={s} x1={s * 12 + lx - 5} y1={-4} x2={s * 12 + lx + 5} y2={-4} />
        ) : brow === 'tired' ? (
          <path key={s} d={`M ${s * 12 + lx - 6} ${-5} Q ${s * 12 + lx} ${-1} ${s * 12 + lx + 6} ${-5}`} />
        ) : (
          <circle key={s} cx={s * 12 + lx} cy={-4} r={4.5} fill={LINE} stroke="none" />
        ),
      )}
      {brow !== 'none'
        ? [-1, 1].map((s) => <line key={`b${s}`} x1={s * 7 + lx} y1={by + tiltIn} x2={s * 18 + lx} y2={by - tiltIn} />)
        : null}
      <g transform={`translate(${lx * 0.6} 0)`}>
        {face.mouth === 'o' ? <ellipse cx={0} cy={16} rx={6} ry={8} /> : <path d={MOUTHS[face.mouth]} fill={face.mouth === 'grin' ? LINE : 'none'} />}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- characters
/** "You": a clean stick figure (no roughjs on figures), with a three-line hair tuft as its one detail. */
const Person: React.FC<{j: Joints; face: Face; f: number; glass?: 'hand' | 'drink' | null; jitter?: number}> = ({j, face, f, glass = 'hand', jitter = 0}) => {
  const jx = jitter ? (rnd(`pj${f}`) - 0.5) * jitter : 0;
  const L = (a: [number, number], b: [number, number]) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
  return (
    <g transform={`translate(${jx} 0)`}>
      <g stroke={LINE} strokeWidth={LW + 1} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {L(j.hip, j.sho)}
        {L(j.sho, j.elL)}
        {L(j.elL, j.haL)}
        {L(j.sho, j.elR)}
        {L(j.elR, j.haR)}
        {L(j.hip, j.knL)}
        {L(j.knL, j.ftL)}
        {L(j.hip, j.knR)}
        {L(j.knR, j.ftR)}
      </g>
      <g transform={`translate(${j.head[0]} ${j.head[1]}) rotate(${j.tilt})`}>
        <circle r={36} fill={PAPER} stroke={LINE} strokeWidth={LW + 1} />
        <g stroke={LINE} strokeWidth={LW - 1} strokeLinecap="round">
          <line x1={-6} y1={-35} x2={-12} y2={-52} />
          <line x1={0} y1={-36} x2={2} y2={-55} />
          <line x1={6} y1={-35} x2={15} y2={-50} />
        </g>
        <FaceMarks face={face} f={f} seed="you" />
      </g>
      {glass ? <Glass x={j.haR[0]} y={j.haR[1]} tilt={glass === 'drink' ? -40 : 0} /> : null}
    </g>
  );
};

/** The glass of water, held at its middle: a hand-drawn tumbler with one flat fill (light gray water). */
const GLASS_W = 60;
const GLASS_H = 80;
const Glass: React.FC<{x: number; y: number; tilt?: number; dots?: number; f?: number}> = ({x, y, tilt = 0, dots = 0, f = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <RoughPath d={`M ${-GLASS_W / 2 + 4} ${-GLASS_H / 2 + 22} L ${-GLASS_W / 2 + 9} ${GLASS_H / 2} L ${GLASS_W / 2 - 9} ${GLASS_H / 2} L ${GLASS_W / 2 - 4} ${-GLASS_H / 2 + 22} Z`} o={{seed: 7, fill: GRAY, stroke: 'none', roughness: 0.6}} />
    {new Array(dots).fill(0).map((_, i) => {
      const tw = 0.6 + 0.4 * Math.sin(f * 0.35 + i * 1.7);
      return <circle key={i} cx={rnd(`gd${i}`, -18, 18)} cy={rnd(`gdy${i}`, -10, 34)} r={3.2 * tw + 1} fill={RED} />;
    })}
    <RoughPath d={`M ${-GLASS_W / 2} ${-GLASS_H / 2} L ${-GLASS_W / 2 + 9} ${GLASS_H / 2} L ${GLASS_W / 2 - 9} ${GLASS_H / 2} L ${GLASS_W / 2} ${-GLASS_H / 2}`} o={{seed: 3, strokeWidth: LW - 1}} />
  </g>
);

/** The proton: a red blob with stick limbs (the film's one accent), face on its body. Body radius 40 at s = 1. */
const Proton: React.FC<{x: number; y: number; s?: number; pose: Pose; face: Face; f: number; flip?: boolean; legs?: boolean; glow?: number}> = ({
  x,
  y,
  s = 1,
  pose,
  face,
  f,
  flip = false,
  legs = true,
  glow = 0,
}) => {
  const m = flip ? -1 : 1;
  const limb = (o: [number, number], a1: number, a2: number, l1: number, l2: number) => {
    const e = add(o, dn(m * a1, l1));
    const h = add(e, dn(m * (a1 + a2), l2));
    return <path d={`M ${o[0]} ${o[1]} L ${e[0]} ${e[1]} L ${h[0]} ${h[1]}`} />;
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {glow > 0 ? <circle r={70} fill={RED} opacity={0.18 * glow} /> : null}
      {glow > 0 ? <circle r={55} fill={RED} opacity={0.2 * glow} /> : null}
      <g stroke={LINE} strokeWidth={LW} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {limb([-30, 4], pose.spine + pose.shL, pose.elL, 32, 30)}
        {limb([30, 4], pose.spine + pose.shR, pose.elR, 32, 30)}
        {legs ? limb([-15, 36], pose.hipL, pose.knL, 30, 28) : null}
        {legs ? limb([15, 36], pose.hipR, pose.knR, 30, 28) : null}
      </g>
      <g transform={`rotate(${m * pose.spine * 0.5})`}>
        <circle r={40} fill={RED} stroke={LINE} strokeWidth={LW} />
        <g transform="translate(0 -2) scale(0.9)">
          <FaceMarks face={face} f={f} seed="proton" />
        </g>
      </g>
    </g>
  );
};
/** proton height from its center to its feet, at s = 1 */
const PROTON_FEET = 94;

const Blob: React.FC<{x: number; y: number; r: number; fill: string; face: Face; f: number; seed: string}> = ({x, y, r, fill, face, f, seed}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={fill} stroke={LINE} strokeWidth={LW - 1} />
    <g transform={`scale(${r / 40})`}>
      <FaceMarks face={face} f={f} seed={seed} sw={6} />
    </g>
  </g>
);

/** Three short motion lines trailing a fast thing, opposite its direction of travel (dx, dy). */
const Speed: React.FC<{x: number; y: number; dx: number; dy: number; r: number; o?: number}> = ({x, y, dx, dy, r, o = 1}) => {
  const n = Math.hypot(dx, dy) || 1;
  const ux = dx / n;
  const uy = dy / n;
  return (
    <g stroke={LINE} strokeWidth={LW - 2} strokeLinecap="round" opacity={o}>
      {[-1, 0, 1].map((k) => {
        const ox = x - ux * (r + 14) - uy * k * r * 0.6;
        const oy = y - uy * (r + 14) + ux * k * r * 0.6;
        const len = k === 0 ? 46 : 30;
        return <line key={k} x1={ox} y1={oy} x2={ox - ux * len} y2={oy - uy * len} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- screen-space devices
/** Speech bubble: hand-drawn rounded box, tail toward (tx, ty); pops 0.8 -> 1.05 -> 1 over 6 frames. Never below y 1380. */
const Bubble: React.FC<{at: number; f: number; x: number; y: number; text: string; tx: number; ty: number; size?: number; until?: number; seed: number}> = ({
  at,
  f,
  x,
  y,
  text,
  tx,
  ty,
  size = 58,
  until = Infinity,
  seed,
}) => {
  if (f < at || f >= until) return null;
  const s = f < at + 4 ? ci(f, [at, at + 4], [0.8, 1.05]) : ci(f, [at + 4, at + 6], [1.05, 1]);
  const w = Math.round(text.length * size * 0.44 + size * 1.1);
  const h = Math.round(size * 1.55);
  const r = h * 0.45;
  const L = x - w / 2;
  const T = y - h / 2;
  // tail base on the bubble edge nearest the target
  const bx = Math.max(L + r, Math.min(L + w - r, lerp(x, tx, 0.35)));
  const below = ty > y;
  const ey = below ? T + h : T;
  const d =
    `M ${L + r} ${T} L ${L + w - r} ${T} Q ${L + w} ${T} ${L + w} ${T + r} L ${L + w} ${T + h - r} Q ${L + w} ${T + h} ${L + w - r} ${T + h} ` +
    `L ${L + r} ${T + h} Q ${L} ${T + h} ${L} ${T + h - r} L ${L} ${T + r} Q ${L} ${T} ${L + r} ${T} Z`;
  const tail = `M ${bx - 18} ${ey} L ${lerp(bx, tx, 0.75)} ${lerp(ey, ty, 0.75)} L ${bx + 18} ${ey}`;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, scale: String(s), transformOrigin: `${bx}px ${ey}px`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <RoughPath d={d} o={{seed, fill: '#FFFFFF', strokeWidth: 6, roughness: 1}} />
        <path d={tail} fill="#FFFFFF" stroke="none" />
        <RoughPath d={tail} o={{seed: seed + 1, strokeWidth: 6, roughness: 0.8}} />
        <rect x={bx - 15} y={below ? ey - 8 : ey + 1} width={30} height={7} fill="#FFFFFF" />
      </svg>
      <div style={{position: 'absolute', left: L, top: T, width: w, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: HAND, fontSize: size, color: LINE, whiteSpace: 'nowrap'}}>
        {text}
      </div>
    </div>
  );
};

/** Label arrow: a handwritten word and a hand-drawn arrow that draws itself to the target over 8 frames. */
const LabelArrow: React.FC<{at: number; f: number; x: number; y: number; text: string; tx: number; ty: number; size?: number; color?: string; bend?: number}> = ({
  at,
  f,
  x,
  y,
  text,
  tx,
  ty,
  size = 64,
  color = LINE,
  bend = 60,
}) => {
  if (f < at) return null;
  const p = ci(f, [at + 2, at + 10], [0, 1], EASE_OUT);
  const pop = ci(f, [at, at + 6], [0.8, 1], EASE_POP);
  const sx = x;
  const sy = y + (ty > y ? size * 0.65 : -size * 0.6);
  const mx = (sx + tx) / 2 + bend;
  const my = (sy + ty) / 2;
  // the head points along the curve's last tangent
  const ang = Math.atan2(ty - my, tx - mx);
  const hd = (a: number) => `${tx - 30 * Math.cos(ang + a)} ${ty - 30 * Math.sin(ang + a)}`;
  return (
    <>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <path d={`M ${sx} ${sy} Q ${mx} ${my} ${tx} ${ty}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        {p >= 1 ? <path d={`M ${hd(0.5)} L ${tx} ${ty} L ${hd(-0.5)}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
      </svg>
      <div style={{position: 'absolute', left: x - 400, width: 800, top: y - size * 0.6, textAlign: 'center', fontFamily: HAND, fontSize: size, lineHeight: 1.2, color, scale: String(pop), whiteSpace: 'nowrap'}}>
        {text}
      </div>
    </>
  );
};

/** Big handwritten title with a rough underline that draws in. */
const Title: React.FC<{at: number; f: number; y: number; text: string; size: number; color?: string; underline?: boolean}> = ({at, f, y, text, size, color = RED, underline = true}) => {
  if (f < at) return null;
  const s = springAt(f, at, FPS, 0.5, 18);
  const u = ci(f, [at + 6, at + 16], [0, 1], EASE_OUT);
  const w = text.length * size * 0.42;
  return (
    <>
      <div style={{position: 'absolute', left: 0, right: 0, top: y - size * 0.6, textAlign: 'center', fontFamily: HAND, fontSize: size, lineHeight: 1.2, color, scale: String(0.6 + 0.4 * s), rotate: '-3deg'}}>
        {text}
      </div>
      {underline ? (
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, clipPath: `inset(0 ${100 - (540 + w / 2) / 10.8 + (1 - u) * (w / 10.8)}% 0 0)`}}>
          <RoughPath d={`M ${540 - w / 2} ${y + size * 0.55} Q 540 ${y + size * 0.48} ${540 + w / 2} ${y + size * 0.4}`} o={{seed: 41, stroke: color, strokeWidth: 8}} />
        </svg>
      ) : null}
    </>
  );
};

/** Short radiating marks around a head: the classic shock lines. */
const ShockLines: React.FC<{x: number; y: number; r: number; f: number}> = ({x, y, r, f}) => (
  <g stroke={LINE} strokeWidth={LW - 1} strokeLinecap="round">
    {[-150, -115, -65, -30].map((a, i) => {
      const k = 1 + 0.12 * Math.sin(f * 1.3 + i);
      const c = Math.cos((a * Math.PI) / 180);
      const s = Math.sin((a * Math.PI) / 180);
      return <line key={a} x1={x + c * r * 1.25 * k} y1={y + s * r * 1.25 * k} x2={x + c * r * 1.7 * k} y2={y + s * r * 1.7 * k} />;
    })}
  </g>
);

const Ground: React.FC<{y: number; x0: number; x1: number; seed: number}> = ({y, x0, x1, seed}) => (
  <RoughPath d={`M ${x0} ${y} L ${x1} ${y}`} o={{seed, strokeWidth: LW - 1, roughness: 1.4}} />
);

// a cloud of fog: overlapping arcs, one light fill
const cloudD = (w: number, h: number) =>
  `M ${-w / 2} ${h / 2} Q ${-w / 2 - h * 0.4} 0 ${-w / 4} ${-h * 0.2} Q ${-w / 5} ${-h * 0.75} 0 ${-h * 0.45} Q ${w / 5} ${-h * 0.85} ${w / 4} ${-h * 0.25} Q ${w / 2 + h * 0.4} 0 ${w / 2} ${h / 2} Z`;
const Cloud: React.FC<{x: number; y: number; w: number; h: number; seed: number; o?: number}> = ({x, y, w, h, seed, o = 1}) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <RoughPath d={cloudD(w, h)} o={{seed, fill: '#F1EEF6', strokeWidth: LW - 2}} />
  </g>
);

// ---------------------------------------------------------------- the person's world
// World: ground at y 1000, the person standing at x 540. Wide shot: z 1.75 with the ground at screen y 1330.
const GY = 1000;
const PX = 540;
const breath = (f: number) => 2.5 * Math.sin((2 * Math.PI * 0.3 * f) / FPS);
const WIDE = (f: number, z0 = 1.75) => camAt(PX, GY, 1330, z0 + f * 0.0004);

// ---------------------------------------------------------------- scenes
const HookScene: React.FC = () => {
  const f = useSceneFrame();
  const id = 'hook';
  const body = K.cueF('hook.body', id);
  const number = K.cueF('hook.number', id);
  const years = K.cueF('hook.years', id);
  const wave = K.cueF('hook.wave', id);
  const explain = K.cueF('hook.explain', id);
  const pose = poseAt(
    [
      [0, 'hold'],
      [number, 'hold'],
      [years, 'shock'],
      [explain, 'hold'],
    ],
    f,
  );
  const face = faceAt(
    [
      [0, {mouth: 'smile', look: 1}],
      [body, {mouth: 'smile', look: 0}],
      [number, {mouth: 'flat', brow: 'up', look: 0}],
      [years, {mouth: 'o', brow: 'up'}],
      [explain, {mouth: 'flat', brow: 'up', look: 1}],
    ],
    f,
  );
  const shock = f >= years && f < explain;
  const j = joints(pose, PX, GY, breath(f));
  // shots: wide -> reaction close-up on the punchline -> medium on the glass
  let cam: Cam;
  if (f < years) cam = camAt(PX, GY, 1330, lerp(1.7, 1.98, ci(f, [0, years], [0, 1], EASE_IO))); // a slow push toward the punchline
  else if (shock) {
    const z = 3.1 * punch(f, years) + (f - years) * 0.004;
    cam = {cx: j.head[0] + 20, cy: j.head[1] + 70, z};
  } else cam = {cx: j.haR[0] - 40, cy: j.haR[1] - 140, z: 3.0 + (f - explain) * 0.004};
  // the proton pops out of the water and waves
  const up = springAt(f, wave, FPS, 0.5, 14);
  const pPose = poseAt(
    [
      [0, 'stand'],
      [wave + 4, 'wave'],
    ],
    f,
  );
  const pWave = f > wave + 10 ? {...pPose, elR: pPose.elR + 22 * Math.sin(((f - wave) * 2 * Math.PI * 2.2) / FPS)} : pPose;
  const [hx, hy] = toS(cam, j.head[0], j.head[1]);
  const pX = j.haR[0];
  const pY = j.haR[1] - 40 - 32 * up;
  const [px, py] = toS(cam, pX, pY);
  return (
    <AbsoluteFill style={{backgroundColor: PAPER}}>
      <World cam={cam}>
        <Ground y={GY} x0={PX - 260} x1={PX + 300} seed={11} />
        {f < years
          ? new Array(14).fill(0).map((_, i) => {
              const at = K.cueF('hook.atoms', id) + i * 2;
              if (f < at) return null;
              const a = rnd(`at${i}`, 0, 6.28) + ((f - at) / FPS) * rnd(`as${i}`, 0.6, 1.2) * (i % 2 ? 1 : -1);
              const r = rnd(`ar${i}`, 80, 150);
              const cy = lerp(j.hip[1], j.sho[1], 0.5);
              return <circle key={i} cx={j.sho[0] + Math.cos(a) * r} cy={cy + Math.sin(a) * r * 1.3} r={7 * ci(f, [at, at + 5], [0, 1], EASE_POP)} fill={GRAY} stroke={LINE} strokeWidth={3} />;
            })
          : null}
        {f >= wave ? (
          <g>
            <defs>
              <clipPath id="hk-glass">
                <rect x={j.haR[0] - 200} y={j.haR[1] - 400} width={400} height={400 - GLASS_H / 2 + 22} />
              </clipPath>
            </defs>
            <g clipPath="url(#hk-glass)">
              <Proton x={pX} y={pY} s={0.42} pose={pWave} face={{mouth: 'grin', look: -0.6}} f={f} legs={false} />
            </g>
          </g>
        ) : null}
        <Person j={j} face={face} f={f} jitter={shock ? 3 : 0} />
        {shock ? <ShockLines x={j.head[0]} y={j.head[1]} r={36} f={f} /> : null}
      </World>
      {f < years ? (
        <>
          <LabelArrow at={body} f={f} x={300} y={560} text="your atoms" tx={toS(cam, j.sho[0] - 20, 0)[0]} ty={toS(cam, 0, j.sho[1] + 60)[1]} size={60} bend={-70} />
          <Title at={number} f={f} y={330} text="13.8 BILLION" size={120} />
          {f >= number + 8 ? (
            <div style={{position: 'absolute', left: 0, right: 0, top: 410, textAlign: 'center', fontFamily: HAND, fontSize: 64, color: LINE, opacity: ci(f, [number + 8, number + 14], [0, 1])}}>years old?</div>
          ) : null}
        </>
      ) : null}
      {shock ? <Bubble at={years + 1} f={f} x={hx - 170} y={hy - 360} text="WHAT?!" tx={hx - 90} ty={hy - 190} size={96} seed={21} /> : null}
      {f >= explain ? <Bubble at={wave + 5} f={f} x={px - 30} y={py - 330} text="Hi! Me again." tx={px} ty={py - 90} size={68} seed={23} /> : null}
    </AbsoluteFill>
  );
};

const QUARK_FILL = '#BDB9B0';
const BirthScene: React.FC = () => {
  const f = useSceneFrame();
  const id = 'birth';
  const first = K.cueF('birth.first', id);
  const snap = K.cueF('birth.snap', id);
  const len = K.sceneLen(id);
  const z = 1 + f * 0.0005;
  const cam: Cam = {cx: 540, cy: 900, z};
  // three groups of three quarks; each group snaps into one proton (ours first, in front)
  const groups = [
    {cx: 540, cy: 900, s: 1.9, at: snap},
    {cx: 850, cy: 660, s: 0.6, at: snap + 4},
    {cx: 230, cy: 1130, s: 0.5, at: snap + 8},
  ];
  const t = f / FPS;
  const quarks = groups.flatMap((g, gi) =>
    [0, 1, 2].map((qi) => {
      const k = gi * 3 + qi;
      const w = rnd(`qw${k}`, 2.2, 3.4);
      const ph = rnd(`qp${k}`, 0, 6.28);
      const fx = (tt: number) => 540 + 290 * Math.sin(w * tt + ph) * Math.cos(0.7 * tt + k);
      const fy = (tt: number) => 900 + 250 * Math.sin(1.3 * w * tt + 2 * ph);
      const free: [number, number] = [fx(t), fy(t)];
      const vel: [number, number] = [fx(t) - fx(t - 0.05), fy(t) - fy(t - 0.05)];
      // gather: fly to the group's center over the 12 frames before the snap
      const g0 = ci(f, [g.at - 12, g.at], [0, 1], EASE_IO);
      const off = dn(qi * 120 + 30, 26 * g.s);
      const x = lerp(free[0], g.cx + off[0], g0);
      const y = lerp(free[1], g.cy + off[1], g0);
      return {k, x, y, vel, g0, gone: f >= g.at};
    }),
  );
  const pPose = poseAt(
    [
      [0, 'cheer'],
      [snap + 26, 'wave'],
    ],
    f,
  );
  const burstR = 260 + 18 * Math.sin(f * 0.25);
  return (
    <AbsoluteFill style={{backgroundColor: EARLY}}>
      <World cam={cam}>
        {/* the newborn universe: a hand-drawn burst behind everything */}
        <g transform={`translate(540 900) rotate(${f * 0.6}) scale(${burstR / 260})`}>
          <RoughPath
            d={
              new Array(14)
                .fill(0)
                .map((_, i) => {
                  const a = (i / 14) * Math.PI * 2;
                  const r = i % 2 ? 230 : 330;
                  return `${i ? 'L' : 'M'} ${Math.cos(a) * r} ${Math.sin(a) * r}`;
                })
                .join(' ') + ' Z'
            }
            o={{seed: 31, fill: '#F2EEE6', strokeWidth: LW - 1}}
          />
        </g>
        {quarks.map((q) =>
          q.gone ? null : (
            <g key={q.k}>
              {q.g0 < 0.5 ? <Speed x={q.x} y={q.y} dx={q.vel[0]} dy={q.vel[1]} r={34} o={1 - q.g0 * 2} /> : null}
              <Blob x={q.x} y={q.y} r={34} fill={QUARK_FILL} face={{mouth: q.k % 2 ? 'grin' : 'o', brow: 'up'}} f={f} seed={`q${q.k}`} />
            </g>
          ),
        )}
        {groups.map((g, gi) => {
          if (f < g.at) return null;
          const s = g.s * (0.3 + 0.7 * springAt(f, g.at, FPS, 0.5, 18));
          return (
            <g key={gi}>
              <Proton x={g.cx} y={g.cy + 4 * Math.sin(f * 0.2 + gi)} s={s} pose={gi === 0 ? pPose : POSES.cheer} face={{mouth: 'grin', brow: gi === 0 ? 'up' : 'none'}} f={f} />
              {f < g.at + 4 ? <circle cx={g.cx} cy={g.cy} r={60 * g.s + (f - g.at) * 25} fill="none" stroke={LINE} strokeWidth={LW - 2} opacity={1 - (f - g.at) / 4} /> : null}
            </g>
          );
        })}
      </World>
      {/* the stopwatch: one sweep for the first second */}
      <Stopwatch f={f} at={first} end={snap} len={len} />
      <Bubble at={snap + 8} f={f} x={540} y={520} text="Ta-da!" tx={540} ty={740} size={84} seed={33} />
    </AbsoluteFill>
  );
};

const Stopwatch: React.FC<{f: number; at: number; end: number; len: number}> = ({f, at, end, len}) => {
  const a = ci(f, [at, end], [0, 360]);
  const s = ci(f, [0, 6], [0.8, 1], EASE_POP);
  const out = ci(f, [end + 10, end + 18], [1, 0]);
  if (out <= 0 || f > len + 8) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, scale: String(s), transformOrigin: '170px 340px', opacity: out}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <RoughPath d="M 170 250 L 170 232 M 150 232 L 190 232" o={{seed: 51, strokeWidth: 7}} />
        <circle cx={170} cy={340} r={88} fill="#FFFFFF" />
        <RoughPath d="M 82 340 A 88 88 0 1 1 258 340 A 88 88 0 1 1 82 340 Z" o={{seed: 52, strokeWidth: 7}} />
        <path d={`M 170 340 L ${170 + 70 * Math.sin((a * Math.PI) / 180)} ${340 - 70 * Math.cos((a * Math.PI) / 180)}`} stroke={RED} strokeWidth={8} strokeLinecap="round" />
        <circle cx={170} cy={340} r={8} fill={LINE} />
      </svg>
      <div style={{position: 'absolute', left: 290, top: 290, fontFamily: HAND, fontSize: 76, color: LINE, whiteSpace: 'nowrap'}}>1 second</div>
    </div>
  );
};

// the fog: two parallax layers of clouds that scroll past a walking proton
const FOG_CLOUDS = new Array(10).fill(0).map((_, i) => ({
  x: i * 260 + rnd(`fcx${i}`, -40, 40),
  y: rnd(`fcy${i}`, 420, 1200),
  w: rnd(`fcw${i}`, 220, 340),
  h: rnd(`fch${i}`, 90, 130),
  far: i % 2 === 0,
}));
const FogWorld: React.FC<{f: number; scroll: number; fade?: number}> = ({f, scroll, fade = 1}) => (
  <>
    {FOG_CLOUDS.map((c, i) => {
      const sp = c.far ? 0.5 : 1;
      const x = ((((c.x - scroll * sp) % 2600) + 2600) % 2600) - 400;
      return <Cloud key={i} x={x} y={c.y + 6 * Math.sin(f * 0.05 + i)} w={c.w * (c.far ? 0.75 : 1)} h={c.h * (c.far ? 0.75 : 1)} seed={60 + i} o={(c.far ? 0.6 : 1) * fade} />;
    })}
    {/* light that keeps scattering: little zigzags bouncing between the clouds */}
    {new Array(7).fill(0).map((_, i) => {
      const per = rnd(`lp${i}`, 24, 40);
      const ph = ((f + rnd(`lo${i}`, 0, 40)) % per) / per;
      const x0 = rnd(`lx${i}`, 120, 960);
      const y0 = rnd(`ly${i}`, 420, 1180);
      const a = rnd(`la${i}`, 0, 6.28) + Math.floor((f + rnd(`lo${i}`, 0, 40)) / per) * 2.1;
      const x = x0 + Math.cos(a) * 160 * ph;
      const y = y0 + Math.sin(a) * 160 * ph;
      const ux = Math.cos(a) * 34;
      const uy = Math.sin(a) * 34;
      return (
        <path
          key={i}
          d={`M ${x - ux} ${y - uy} L ${x - ux / 2 + uy * 0.25} ${y - uy / 2 - ux * 0.25} L ${x - uy * 0.25} ${y + ux * 0.25} L ${x + ux / 2} ${y + uy / 2}`}
          stroke={LINE}
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={Math.sin(ph * Math.PI) * fade}
        />
      );
    })}
  </>
);

const Counter: React.FC<{f: number; at: number; o?: number}> = ({f, at, o = 1}) => {
  const v = Math.round(ci(f, [at, at + 50], [0, 380000], EASE_OUT) / 1000) * 1000;
  const s = ci(f, [at - 4, at + 4], [0.8, 1], EASE_POP);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontFamily: HAND, color: LINE, scale: String(s), opacity: o * ci(f, [at - 4, at], [0, 1])}}>
      <div style={{fontSize: 130, lineHeight: 1}}>{new Intl.NumberFormat('en-US').format(v)}</div>
      <div style={{fontSize: 64, lineHeight: 1.1}}>years of fog</div>
    </div>
  );
};

const FogScene: React.FC = () => {
  const f = useSceneFrame();
  const id = 'fog';
  const years = K.cueF('fog.years', id);
  const drift = K.cueF('fog.drift', id);
  const glow = K.cueF('fog.glow', id);
  const bored = f >= drift;
  const speed = bored ? 0.55 : 1;
  const pose = walkPose(f, bored ? POSES.slump : STAND, speed);
  const s = 1.7;
  const ground = 1120;
  const pY = ground - PROTON_FEET * s + Math.abs(Math.sin((2 * Math.PI * 0.8 * speed * f) / FPS)) * -6;
  const cam: Cam = bored ? {cx: 540, cy: 1010, z: 1.5 + (f - drift) * 0.002} : {cx: 540, cy: 960, z: 1};
  const scroll = f * 4.5;
  const [bx, by] = toS(cam, 540, pY);
  return (
    <AbsoluteFill style={{backgroundColor: EARLY}}>
      <World cam={cam}>
        <FogWorld f={f} scroll={scroll} />
        {/* dashes on the ground scroll by under the walk */}
        {new Array(8).fill(0).map((_, i) => {
          const x = ((((i * 190 - scroll * 1.2) % 1520) + 1520) % 1520) - 220;
          return <line key={i} x1={x} y1={ground} x2={x + 90} y2={ground} stroke={LINE} strokeWidth={LW - 2} strokeLinecap="round" />;
        })}
        <Proton x={540} y={pY} s={s} pose={pose} face={bored ? {mouth: 'flat', brow: 'tired', look: 0} : {mouth: 'smile', look: 1}} f={f} />
      </World>
      <Counter f={f} at={years} />
      <Bubble at={glow} f={f} x={bx} y={by - 300} text="Are we there yet?" tx={bx + 10} ty={by - 120} size={66} seed={35} />
    </AbsoluteFill>
  );
};

const Thermometer: React.FC<{f: number; at: number; x: number; y: number}> = ({f, at, x, y}) => {
  const lvl = ci(f, [at, at + 30], [1, 0.18], EASE_IO);
  return (
    <g transform={`translate(${x} ${y})`}>
      <RoughPath d="M -22 -170 L -22 60 A 40 40 0 1 0 22 60 L 22 -170 A 22 22 0 0 0 -22 -170 Z" o={{seed: 71, fill: '#FFFFFF', strokeWidth: LW - 1}} />
      <circle cx={0} cy={84} r={26} fill={RED} />
      <rect x={-9} y={-150 + 210 * (1 - lvl)} width={18} height={234 - 210 * (1 - lvl)} rx={9} fill={RED} />
      {[-120, -70, -20, 30].map((ty) => (
        <line key={ty} x1={22} y1={ty} x2={40} y2={ty} stroke={LINE} strokeWidth={5} strokeLinecap="round" />
      ))}
    </g>
  );
};

const CatchScene: React.FC = () => {
  const f = useSceneFrame();
  const id = 'catch';
  const cool = K.cueF('catch.cool', id);
  const proton = K.cueF('catch.proton', id);
  const elIn = K.cueF('catch.electron', id);
  const caught = K.cueF('catch.catch', id);
  const hyd = K.cueF('catch.hydrogen', id);
  const clear = ci(f, [cool, cool + 30], [0, 1], EASE_IO);
  const bg = clear < 1 ? `color-mix(in srgb, ${PAPER} ${Math.round(clear * 100)}%, ${EARLY})` : PAPER;
  const ground = 1120;
  const s = 1.7;
  const px = 430;
  const shiver = f >= cool && f < proton;
  const pose = poseAt(
    [
      [0, 'stand'],
      [cool + 6, 'hug'],
      [proton, 'stand'],
      [caught - 10, 'reach'],
      [hyd, 'cheer'],
    ],
    f,
  );
  const face = faceAt(
    [
      [0, {mouth: 'smile', look: 0}],
      [cool + 6, {mouth: 'wavy', brow: 'worried'}],
      [proton, {mouth: 'flat', brow: 'up', look: 1}],
      [caught - 10, {mouth: 'o', brow: 'up', look: 1}],
      [caught, {mouth: 'grin', brow: 'up', look: 0.6}],
    ],
    f,
  );
  const jit = shiver ? (rnd(`sh${f}`) - 0.5) * 8 : 0;
  const pY = ground - PROTON_FEET * s;
  // the electron: zips in from the right on a wobble, gets caught on the cue, then orbits
  const ex = (ff: number) => ci(ff, [elIn, caught], [1150, px + 150], EASE_IO);
  const ey = (ff: number) => pY - 90 + 110 * Math.sin((ff - elIn) * 0.35) * ci(ff, [elIn, caught], [1, 0]);
  const close = f >= caught;
  const orbit = ((f - caught) / FPS) * 2 * Math.PI * 0.45;
  const elX = close ? px + 165 * Math.cos(orbit) : ex(f);
  const elY = close ? pY - 10 + 70 * Math.sin(orbit) : ey(f);
  const front = !close || Math.sin(orbit) > 0;
  const cam: Cam = close ? {cx: px + 30, cy: pY - 60, z: 1.6 * punch(f, caught) + (f - caught) * 0.002} : {cx: lerp(540, 500, ci(f, [proton, caught], [0, 1], EASE_IO)), cy: 960, z: 1 + ci(f, [proton, caught], [0, 0.18], EASE_IO)};
  const [hx, hy] = toS(cam, px, pY);
  const electron = <Blob x={elX} y={elY} r={28} fill="#FFFFFF" face={{mouth: close ? 'grin' : 'o', brow: 'up'}} f={f} seed="el" />;
  return (
    <AbsoluteFill style={{backgroundColor: bg}}>
      <World cam={cam}>
        <FogWorld f={f + 150} scroll={(f + 150) * 4.5 + clear * 900} fade={1 - clear} />
        {!close ? <Thermometer f={f} at={cool} x={800} y={760} /> : null}
        <Ground y={ground} x0={120} x1={960} seed={13} />
        {close ? <ellipse cx={px} cy={pY - 10} rx={165} ry={70} fill="none" stroke={LINE} strokeWidth={3} strokeDasharray="10 12" opacity={0.5} /> : null}
        {!front ? electron : null}
        <g transform={`translate(${jit} 0)`}>
          <Proton x={px} y={pY} s={s} pose={pose} face={face} f={f} />
        </g>
        {front ? electron : null}
        {!close && f >= elIn ? <Speed x={elX} y={elY} dx={ex(f) - ex(f - 2)} dy={ey(f) - ey(f - 2)} r={28} /> : null}
      </World>
      <Bubble at={cool + 10} f={f} x={hx - 40} y={hy - 330} text="Brr!" tx={hx - 10} ty={hy - 140} size={84} seed={37} until={proton} />
      <Bubble at={caught + 2} f={f} x={hx - 150} y={hy - 400} text="Gotcha!" tx={hx - 60} ty={hy - 190} size={84} seed={39} until={hyd} />
      <LabelArrow at={hyd} f={f} x={540} y={330} text="HYDROGEN" tx={hx + 30} ty={hy - 170} size={104} color={RED} bend={-90} />
    </AbsoluteFill>
  );
};

const YouScene: React.FC = () => {
  const f = useSceneFrame();
  const id = 'you';
  const hyd = K.cueF('you.hydrogen', id);
  const splash = K.cueF('you.splash', id);
  const water = K.cueF('you.water', id);
  const inside = K.cueF('you.inside', id);
  const gulp = K.cueF('you.gulp', id);
  const carry = K.cueF('you.carry', id);
  const glowAt = K.cueF('you.glow', id);
  const hi = K.cueF('you.hi', id);
  const first = K.cueF('you.first', id);
  const title = K.cueF('end.title', id);
  const pose = poseAt(
    [
      [0, 'hold'],
      [inside, 'hold'],
      [inside + 3, 'drink'],
      [carry, 'chest'],
      [first, 'proud'],
    ],
    f,
  );
  const face = faceAt(
    [
      [0, {mouth: 'smile', look: 1}],
      [inside, {mouth: 'flat', look: 0}],
      [carry, {mouth: 'o', brow: 'up', look: 0}],
      [first, {mouth: 'grin', brow: 'up', look: 0}],
    ],
    f,
  );
  const j = joints(pose, PX, GY, breath(f));
  // shots: medium on the glass -> wide, the drink -> medium on the chest, the payoff
  const shot = f < inside ? 0 : f < carry ? 1 : 2;
  const cam: Cam =
    shot === 0 ? {cx: j.haR[0] - 20, cy: j.haR[1] - 40, z: 3.1 + f * 0.003} : shot === 1 ? WIDE(f - inside, 1.8) : camAt(PX, GY, 1760, 3.0 + (f - carry) * 0.0015);
  // hydrogen falls into the glass: proton with its electron on a small orbit
  const fall = ci(f, [hyd, splash], [0, 1], (t) => t * t);
  const hX = j.haR[0];
  const hY = lerp(j.haR[1] - 330, j.haR[1] - 10, fall);
  const orb = (f / FPS) * 2 * Math.PI * 0.8;
  const glass = shot === 1 && f >= gulp - 2 ? 'drink' : 'hand';
  const dots = f >= water ? Math.min(9, Math.floor((f - water) / 2) + 1) : 0;
  const glow = ci(f, [glowAt, glowAt + 8], [0, 1], EASE_OUT) * (0.8 + 0.2 * Math.sin(f * 0.3));
  const chestX = (j.sho[0] + j.hip[0]) / 2 + 2;
  const chestY = lerp(j.sho[1], j.hip[1], 0.32);
  const pPose = poseAt(
    [
      [0, 'stand'],
      [hi - 2, 'wave'],
    ],
    f,
  );
  const pWave = f > hi + 4 ? {...pPose, elR: pPose.elR + 22 * Math.sin(((f - hi) * 2 * Math.PI * 2.2) / FPS)} : pPose;
  const [gx, gy] = toS(cam, j.haR[0], j.haR[1]);
  const [cx, cy] = toS(cam, chestX, chestY);
  return (
    <AbsoluteFill style={{backgroundColor: PAPER}}>
      <World cam={cam}>
        <Ground y={GY} x0={PX - 260} x1={PX + 300} seed={11} />
        <Person j={j} face={face} f={f} glass={null} />
        {shot < 2 ? <Glass x={j.haR[0]} y={j.haR[1]} tilt={glass === 'drink' ? -40 : 0} dots={shot === 0 ? dots : 0} f={f} /> : null}
        {shot === 0 && f >= hyd && f < splash ? (
          <g>
            <Speed x={hX} y={hY} dx={0} dy={1} r={18} />
            <Proton x={hX} y={hY} s={0.4} pose={POSES.cheer} face={{mouth: 'grin', brow: 'up'}} f={f} legs={false} />
            <Blob x={hX + 34 * Math.cos(orb)} y={hY + 14 * Math.sin(orb)} r={8} fill="#FFFFFF" face={{mouth: 'smile'}} f={f} seed="el2" />
          </g>
        ) : null}
        {shot === 0 && f >= splash && f < splash + 8
          ? [-1, -0.4, 0.4, 1].map((k) => {
              const p = (f - splash) / 8;
              const x0 = j.haR[0] + k * 14;
              const y0 = j.haR[1] - GLASS_H / 2 + 18;
              return <line key={k} x1={x0 + k * 10 * p} y1={y0 - 10 * p} x2={x0 + k * 26 * p} y2={y0 - 36 * p} stroke={LINE} strokeWidth={4} strokeLinecap="round" opacity={1 - p} />;
            })
          : null}
        {shot === 2 && f >= glowAt ? (
          <Proton x={chestX} y={chestY} s={0.42 * ci(f, [glowAt, glowAt + 8], [0.4, 1], EASE_POP)} pose={pWave} face={{mouth: 'grin', look: 0}} f={f} legs={false} glow={glow} />
        ) : null}
      </World>
      {shot === 0 ? <LabelArrow at={water + 12} f={f} x={790} y={470} text="in every drop" tx={gx + 60} ty={gy - 150} size={72} color={RED} bend={-60} /> : null}
      {shot === 1 ? <LabelArrow at={inside} f={f} x={270} y={560} text="you" tx={toS(cam, j.sho[0] - 30, 0)[0]} ty={toS(cam, 0, j.sho[1] + 30)[1]} size={90} bend={-60} /> : null}
      {shot === 2 ? <Bubble at={hi} f={f} x={cx + 210} y={cy - 210} text="Hi again!" tx={cx + 40} ty={cy - 50} size={66} seed={43} until={title} /> : null}
      {shot === 2 ? <Title at={title} f={f} y={300} text="13.8 BILLION YEARS OLD" size={92} /> : null}
    </AbsoluteFill>
  );
};

export const SampleStickFigure: React.FC = () => (
    <AbsoluteFill style={{backgroundColor: PAPER}}>
      <Slot clock={K} id="hook" first mode="cut">
        <HookScene />
      </Slot>
      <Slot clock={K} id="birth" mode="cut">
        <BirthScene />
      </Slot>
      <Slot clock={K} id="fog" mode="cut">
        <FogScene />
      </Slot>
      <Slot clock={K} id="catch" mode="cut">
        <CatchScene />
      </Slot>
      <Slot clock={K} id="you" last mode="cut">
        <YouScene />
      </Slot>
      <Captions lines={K.lines} fps={FPS} look="stroke" stroke={LINE} />
      <Grain opacity={0.05} />
      <Audio name="Mix" src={staticFile('audio/samples/stick/mix.wav')} />
    </AbsoluteFill>
);
