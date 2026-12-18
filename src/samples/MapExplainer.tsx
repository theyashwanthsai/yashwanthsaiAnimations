import {Audio} from '@remotion/media';
import {loadFont as loadCaveat} from '@remotion/google-fonts/CaveatBrush';
import {loadFont as loadCourier} from '@remotion/google-fonts/CourierPrime';
import {loadFont as loadGaramond} from '@remotion/google-fonts/EBGaramond';
import {loadFont as loadOswald} from '@remotion/google-fonts/Oswald';
import {noise2D} from '@remotion/noise';
import {geoEquirectangular, geoGraticule, geoPath} from 'd3-geo';
import type {GeometryCollection, Topology} from 'topojson-specification';
import rough from 'roughjs';
import {feature, mesh, neighbors} from 'topojson-client';
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import worldJson from 'world-atlas/countries-110m.json';
import {Grain} from '../components/Grain';
import tlJson from '../data/samples/map.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, rnd, springAt} from '../lib/anim';
import type {VoLine} from '../timeline';
import {Captions} from './Captions';
import {makeClock} from './clock';

// Style sample: map-explainer. The same story as a map documentary: one continuous camera over a paper chart. It opens
// tight on YOU on a real world map (Natural Earth 110m via world-atlas), pulls out to show that map is only a card taped
// to the bottom of a bigger chart, "An Atlas of Time", then follows one proton's route down it: the Quark Soup, the
// Great Fog (a measuring line counts 380,000 years), the Hydrogen Coast, and back to you. No cuts; every move has a word.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const MAP_FRAMES = K.tl.totalFrames;

const GARAMOND = loadGaramond('normal', {weights: ['600'], subsets: ['latin']}).fontFamily;
const OSWALD = loadOswald('normal', {weights: ['600'], subsets: ['latin']}).fontFamily;
const COURIER = loadCourier('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;
const HAND = loadCaveat('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;

// the paper map (map-explainer skill, "The look, in numbers")
const SEA = '#9DB8BD';
const LAND = '#F0E6D0';
const PASTELS = ['#E9C9B1', '#E4D7A5', '#C9D9B5', '#D7C8DE'];
const COAST = '#5B4636';
const BORDER = '#7A6553';
const INK = '#3D3128';
const RED = '#D22F27';
const CARD = '#F6EEDC';
const TAPE = 'rgba(237,227,200,0.72)';
const DESK = '#2E241D';
const ELECTRON = '#2F5C8A';

// ---------------------------------------------------------------- the chart, in world units (1000 x 1900)
const SHEET = {w: 1000, h: 1900};
const BB = {x: 500, y: 250}; // the Big Bang: the top of the chart
const P0 = {x: 548, y: 402}; // where our proton is born
const H = {x: 482, y: 1112}; // where it catches its electron
const CARD_R = {x: 200, y: 1350, w: 600, h: 300}; // the world map card
const proj = geoEquirectangular()
  .scale(CARD_R.w / (2 * Math.PI))
  .translate([CARD_R.x + CARD_R.w / 2, CARD_R.y + CARD_R.h / 2]);
const YOU_LL: [number, number] = [78.5, 17.4];
const YOU = (() => {
  const p = proj(YOU_LL)!;
  return {x: p[0], y: p[1]};
})();

// the world map, built once
const topo = worldJson as unknown as Topology<{countries: GeometryCollection}>;
const countries = feature(topo, topo.objects.countries).features;
const nb = neighbors(topo.objects.countries.geometries);
const colorIx: number[] = [];
countries.forEach((_, i) => {
  const used = new Set(nb[i].filter((j) => j < i).map((j) => colorIx[j]));
  let c = i % 4;
  for (let k = 0; k < 4 && used.has(c); k++) c = (c + 1) % 4;
  colorIx[i] = c;
});
const gp = geoPath(proj);
const COUNTRY_D = countries.map((f) => gp(f) ?? '');
const BORDER_D = gp(mesh(topo, topo.objects.countries, (a, b) => a !== b)) ?? '';
const COAST_D = gp(mesh(topo, topo.objects.countries, (a, b) => a === b)) ?? '';
const GRAT_D = gp(geoGraticule().step([10, 10])()) ?? '';

// fantasy lands of the atlas: smooth closed blobs
const blob = (cx: number, cy: number, rx: number, ry: number, seed: string, n = 14) => {
  const pts = new Array(n).fill(0).map((_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + rnd(`${seed}${i}`, -0.13, 0.13) + 0.06 * Math.sin(a * 3 + rnd(seed, 0, 6));
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });
  let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    if (i === 0) d += `M${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
};
const LANDS = [
  {d: blob(500, 290, 250, 180, 'soup'), fill: PASTELS[0]},
  {d: blob(500, 760, 390, 270, 'fog', 16), fill: PASTELS[3]},
  {d: blob(495, 1150, 230, 150, 'coast'), fill: PASTELS[2]},
  {d: blob(140, 520, 70, 50, 'isle1', 9), fill: PASTELS[1]},
  {d: blob(880, 1020, 60, 80, 'isle2', 9), fill: PASTELS[1]},
];

// the proton's route, as a smooth polyline sampled once
const catmull = (ctrl: number[][], per = 24) => {
  const out: number[][] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(
        [0, 1].map(
          (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
        ),
      );
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
};
const ROUTE1 = catmull([
  [P0.x, P0.y],
  [470, 525],
  [605, 640],
  [420, 760],
  [585, 880],
  [455, 1000],
  [H.x, H.y],
]);
const ROUTE2 = catmull([
  [H.x, H.y],
  [400, 1235],
  [520, 1330],
  [YOU.x, YOU.y],
]);
/** The first `p` (0..1) of a polyline, and its tip. */
const partial = (pts: number[][], p: number) => {
  const len: number[] = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const want = len[len.length - 1] * Math.min(1, Math.max(0, p));
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (len[i] <= want) {
      out.push(pts[i]);
      continue;
    }
    const f = (want - len[i - 1]) / (len[i] - len[i - 1] || 1);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
    break;
  }
  return out;
};

// quarks in the soup, and the nine protons they become
const PROTONS = [
  P0,
  {x: 400, y: 250},
  {x: 590, y: 220},
  {x: 470, y: 340},
  {x: 640, y: 320},
  {x: 360, y: 380},
  {x: 520, y: 170},
  {x: 680, y: 410},
  {x: 330, y: 290},
];
const QUARK_COL = ['#C2453B', '#4E7F4A', '#3E5F9A'];
const QUARKS = PROTONS.flatMap((p, pi) =>
  [0, 1, 2].map((k) => ({
    pi,
    k,
    x0: 500 + rnd(`qx${pi}${k}`, -190, 190),
    y0: 290 + rnd(`qy${pi}${k}`, -125, 125),
  })),
);

// ---------------------------------------------------------------- the one continuous camera
type Key = [t: number, x: number, y: number, z: number];
const T = K.cue;
const KEYS: Key[] = [
  [0, YOU.x, YOU.y, 8.5],
  [T('hook.explain') - 0.05, YOU.x + 2, YOU.y - 3, 9.6], // slow push while the claim lands
  [T('hook.explain') + 1.25, 500, 950, 0.6], // "Let me explain": pull all the way out
  [T('birth.first') - 0.45, 500, 940, 0.62],
  [T('birth.first') + 0.75, 500, 330, 2.0], // "In its first second": dive to the top of the chart
  [T('birth.made') + 0.8, 520, 345, 2.3],
  [T('fog.years') + 0.45, 560, 760, 1.1], // "For 380,000 years": pull back over the fog
  [T('fog.glow') + 1.1, 540, 800, 1.18],
  [T('catch.cool') + 0.6, 495, 1125, 2.4], // "Then it cooled": down to the coast
  [T('you.hydrogen') - 0.1, 500, 1125, 2.75],
  [T('you.water') - 0.15, YOU.x, YOU.y - 10, 4.2], // "That hydrogen...": glide to the world card
  [T('you.carry') - 0.1, YOU.x, YOU.y - 6, 5.0],
  [T('you.first') - 0.15, 500, 950, 0.6], // "So you're carrying": the payoff pull-back
  [K.tl.duration, 500, 950, 0.64],
];
const FOCAL = {x: 540, y: 820};
const camAt = (t: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
  const [t0, x0, y0, z0] = KEYS[i];
  const [t1, x1, y1, z1] = KEYS[i + 1];
  const e = EASE_IO(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))));
  const z = z0 * (z1 / z0) ** e;
  // center moves in proportion to 1/zoom, so the screen speed stays even through a big zoom
  const w = Math.abs(z1 / z0 - 1) > 0.15 ? (1 / z - 1 / z0) / (1 / z1 - 1 / z0) : e;
  return {x: x0 + (x1 - x0) * w, y: y0 + (y1 - y0) * w, z};
};
type Cam = ReturnType<typeof camAt>;
const toScreen = (c: Cam, x: number, y: number) => ({x: FOCAL.x + (x - c.x) * c.z, y: FOCAL.y + (y - c.y) * c.z});

// ---------------------------------------------------------------- ink: boiling marker strokes in screen space
const gen = rough.generator();
const boilSeed = (frame: number) => 1 + Math.floor(frame / 3);
const RoughD: React.FC<{d: string; seed: number; color?: string; width?: number; draw?: number; dash?: string; opacity?: number}> = ({
  d,
  seed,
  color = RED,
  width = 9,
  draw = 1,
  dash,
  opacity = 1,
}) => {
  const paths = gen.toPaths(gen.path(d, {roughness: 1.1, bowing: 0.6, seed, stroke: color, strokeWidth: width, disableMultiStroke: true}));
  return (
    <>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={opacity}
          pathLength={dash ? undefined : 1}
          strokeDasharray={dash ?? '1 1'}
          strokeDashoffset={dash ? undefined : 1 - draw}
        />
      ))}
    </>
  );
};
const polyD = (pts: {x: number; y: number}[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');

/** Marker circle: a rough red ring draws itself around the subject in 12 frames. */
const MarkerRing: React.FC<{frame: number; at: number; x: number; y: number; r: number; seed: string; out?: number}> = ({frame, at, x, y, r, seed, out}) => {
  const p = ci(frame, [at, at + 12], [0, 1], EASE_OUT);
  const op = out === undefined ? 1 : ci(frame, [out, out + 8], [1, 0]);
  if (p <= 0 || op <= 0) return null;
  const s = boilSeed(frame) + Math.floor(rnd(seed, 0, 50));
  const path = gen.toPaths(gen.ellipse(x, y, r * 2.15, r * 1.85, {roughness: 1.3, seed: s, strokeWidth: 9}));
  return (
    <>
      {path.map((q, i) => (
        <path key={i} d={q.d} fill="none" stroke={RED} strokeWidth={9} strokeLinecap="round" opacity={op} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
      ))}
    </>
  );
};

// ---------------------------------------------------------------- paper devices
/** Paper tag: cream card, colored bar, tape, Oswald title, a Courier subtitle that types itself on the next word. */
const Tag: React.FC<{frame: number; at: number; typeAt?: number; x: number; y: number; title: string; sub: string; bar: string; tilt?: number; out?: number}> = ({
  frame,
  at,
  typeAt,
  x,
  y,
  title,
  sub,
  bar,
  tilt = -2,
  out = Infinity,
}) => {
  if (frame < at) return null;
  const s = ci(frame, [at, at + 6], [1.15, 1], EASE_OUT);
  const op = ci(frame, [at, at + 3], [0, 1]) * (Number.isFinite(out) ? ci(frame, [out, out + 8], [1, 0]) : 1);
  const ty = typeAt ?? at + 8;
  const n = Math.floor(ci(frame, [ty, ty + sub.length * 1.1], [0, sub.length]));
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: '-50% 0',
        rotate: `${tilt}deg`,
        scale: String(s),
        opacity: op,
        background: CARD,
        borderLeft: `14px solid ${bar}`,
        padding: '16px 26px 16px 22px',
        boxShadow: '0 6px 0 rgba(46,36,29,0.22), 0 14px 26px rgba(46,36,29,0.25)',
        whiteSpace: 'nowrap',
      }}
    >
      <div style={{position: 'absolute', left: '50%', top: -18, width: 130, height: 34, background: TAPE, translate: '-50% 0', rotate: '5deg'}} />
      <div style={{fontFamily: OSWALD, fontWeight: 600, fontSize: 50, color: INK, letterSpacing: '0.03em', lineHeight: 1.05}}>{title}</div>
      <div style={{fontFamily: COURIER, fontSize: 27, color: INK, marginTop: 6, minHeight: 32}}>
        {sub.slice(0, n)}
        <span style={{opacity: n < sub.length && frame % 10 < 5 ? 1 : 0}}>▍</span>
      </div>
    </div>
  );
};

const Hand: React.FC<{frame: number; at: number; x: number; y: number; text: string; size?: number; rot?: number; color?: string; out?: number}> = ({
  frame,
  at,
  x,
  y,
  text,
  size = 64,
  rot = -4,
  color = RED,
  out = Infinity,
}) => {
  // handwriting reveals left to right, like a pen
  const p = ci(frame, [at, at + 10], [0, 100], EASE_OUT);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: '-50% -50%',
        rotate: `${rot}deg`,
        fontFamily: HAND,
        fontSize: size,
        color,
        whiteSpace: 'nowrap',
        clipPath: `inset(-20% ${100 - p}% -20% -5%)`,
        opacity: (Number.isFinite(out) ? ci(frame, [out, out + 8], [1, 0]) : 1),
      }}
    >
      {text}
    </div>
  );
};

const PlaceLabel: React.FC<{x: number; y: number; text: string; z: number; op?: number}> = ({x, y, text, z, op = 1}) => {
  const size = Math.min(34, Math.max(17, 24 * Math.sqrt(z)));
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: '-50% -50%',
        fontFamily: GARAMOND,
        fontWeight: 600,
        fontVariant: 'small-caps',
        letterSpacing: '0.12em',
        fontSize: size,
        color: INK,
        whiteSpace: 'nowrap',
        opacity: op,
      }}
    >
      {text}
    </div>
  );
};

// ---------------------------------------------------------------- the sample
const f = (name: string) => K.cueAbs(name);

export const SampleMap: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const cam = camAt(t);
  const S = (x: number, y: number) => toScreen(cam, x, y);
  const seed = boilSeed(frame);

  // story state
  const form = ci(frame, [f('birth.made') - 6, f('birth.made') + 6], [0, 1], EASE_OUT); // quarks snap into protons
  const fogOn = ci(frame, [f('hook.explain'), f('hook.explain') + 20, f('birth.first'), f('fog.years') - 10, f('fog.years') + 10], [0.5, 0.8, 0.8, 0.45, 0.88]) * ci(frame, [f('catch.cool'), f('catch.cool') + 30], [1, 0.12]);
  const glow = ci(frame, [f('fog.glow'), f('fog.glow') + 10, f('fog.glow') + 40], [0, 1, 0.55]) * ci(frame, [f('catch.cool'), f('catch.cool') + 20], [1, 0]);
  const route1 = ci(frame, [f('fog.drift'), f('fog.glow') + 36], [0, 1], EASE_IO);
  const route2 = ci(frame, [f('you.hydrogen') + 4, f('you.water') + 4], [0, 1], EASE_IO);
  const measure = ci(frame, [f('fog.years'), f('fog.years') + 50], [0, 1], EASE_OUT);
  const years = Math.round(380000 * ci(frame, [f('fog.years') + 4, f('fog.years') + 56], [0, 1], EASE_OUT));
  const caught = ci(frame, [f('catch.proton'), f('catch.catch')], [0, 1], EASE_IO);
  const endPulse = ci(frame, [f('you.first'), f('you.first') + 20], [0, 1], EASE_OUT);

  // where the hero proton is
  let hero = P0;
  if (frame >= f('fog.drift')) {
    const r1 = partial(ROUTE1, route1);
    hero = {x: r1[r1.length - 1][0], y: r1[r1.length - 1][1]};
  }
  if (frame >= f('you.hydrogen') + 4) {
    const r2 = partial(ROUTE2, route2);
    hero = {x: r2[r2.length - 1][0], y: r2[r2.length - 1][1]};
  }
  const heroS = S(hero.x, hero.y);
  const heroR = Math.max(9, Math.min(40, 14 * cam.z));

  // the electron spirals in on "caught"
  const eAng = (frame / FPS) * 5.5;
  const eRad = heroR * (1.9 + 5 * (1 - caught));
  const showE = frame >= f('catch.proton') - 2;
  const eFade = ci(frame, [f('catch.proton') - 2, f('catch.proton') + 6], [0, 1]);

  const sx = (x: number) => x; // world group uses a transform; this keeps paths in world units
  const worldTf = `translate(${FOCAL.x - cam.x * cam.z} ${FOCAL.y - cam.y * cam.z}) scale(${cam.z})`;

  // label visibility: fade out labels that sit under the caption band or the top safe zone
  const labelOp = (y: number) => ci(y, [150, 230], [0, 1]) * ci(y, [1380, 1430], [1, 0]);

  const fogTop = S(0, 400).y;
  const fogBot = S(0, 1110).y;
  const fogVisible = fogOn > 0.02 && fogBot > -100 && fogTop < 2020;
  const bbS = S(BB.x, BB.y);
  const youS = S(YOU.x, YOU.y);
  const hS = S(H.x, H.y);
  const p0S = S(P0.x, P0.y);
  const mTop = S(830, 405);
  const mBot = S(830, 1100);
  const mTip = {x: mTop.x, y: mTop.y + (mBot.y - mTop.y) * measure};

  return (
    <AbsoluteFill style={{backgroundColor: DESK, overflow: 'hidden'}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <filter id="fogblur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={40} />
          </filter>
          <clipPath id="sheetclip">
            <rect x={0} y={0} width={SHEET.w} height={SHEET.h} />
          </clipPath>
          <clipPath id="cardclip">
            <rect x={CARD_R.x} y={CARD_R.y} width={CARD_R.w} height={CARD_R.h} />
          </clipPath>
          <radialGradient id="seaedge" cx="50%" cy="50%" r="70%">
            <stop offset="60%" stopColor="#000" stopOpacity={0} />
            <stop offset="100%" stopColor="#1B2A2D" stopOpacity={0.1} />
          </radialGradient>
        </defs>
        <g transform={worldTf}>
          {/* the chart sheet */}
          <rect x={-6} y={-6} width={SHEET.w + 12} height={SHEET.h + 12} fill="#1A140F" opacity={0.4} transform="translate(10 14)" />
          <rect x={0} y={0} width={SHEET.w} height={SHEET.h} fill={SEA} />
          <rect x={0} y={0} width={SHEET.w} height={SHEET.h} fill="url(#seaedge)" />
          {/* graticule of the chart */}
          {new Array(19).fill(0).map((_, i) => (
            <line key={`h${i}`} x1={0} x2={SHEET.w} y1={i * 100 + 50} y2={i * 100 + 50} stroke={INK} strokeOpacity={0.14} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          {new Array(10).fill(0).map((_, i) => (
            <line key={`v${i}`} y1={0} y2={SHEET.h} x1={i * 100 + 50} x2={i * 100 + 50} stroke={INK} strokeOpacity={0.14} strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          {/* lands of the atlas, with two soft water lines outside each coast */}
          {LANDS.map((l, i) => (
            <g key={i}>
              <path d={l.d} fill="none" stroke={COAST} strokeOpacity={0.15} strokeWidth={16} vectorEffect="non-scaling-stroke" />
              <path d={l.d} fill="none" stroke={COAST} strokeOpacity={0.25} strokeWidth={8} vectorEffect="non-scaling-stroke" />
              <path d={l.d} fill={l.fill} stroke={COAST} strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          {/* the Big Bang: an ink compass star at the top */}
          {new Array(16).fill(0).map((_, i) => {
            const a = (i / 16) * Math.PI * 2 + frame * 0.002;
            const r = i % 2 ? 26 : 46;
            return <line key={i} x1={BB.x} y1={BB.y} x2={BB.x + Math.cos(a) * r} y2={BB.y + Math.sin(a) * r} stroke={INK} strokeWidth={i % 2 ? 1 : 2} vectorEffect="non-scaling-stroke" />;
          })}
          <circle cx={BB.x} cy={BB.y} r={9} fill="#F6EEDC" stroke={INK} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          {/* quarks, then protons */}
          {QUARKS.map((q, i) => {
            const p = PROTONS[q.pi];
            const a = (q.k / 3) * Math.PI * 2 + frame * 0.05 * (q.pi % 2 ? 1 : -1);
            const tx = p.x + Math.cos(a) * 7;
            const ty = p.y + Math.sin(a) * 7;
            const jx = noise2D(`qx${i}`, frame * 0.04, 0) * 18 * (1 - form);
            const jy = noise2D(`qy${i}`, frame * 0.04, 0) * 18 * (1 - form);
            const x = q.x0 + (tx - q.x0) * form + jx;
            const y = q.y0 + (ty - q.y0) * form + jy;
            if (q.pi === 0 && frame >= f('fog.drift')) return null; // the hero proton is drawn on top, moving
            return <circle key={i} cx={sx(x)} cy={y} r={4.2} fill={QUARK_COL[q.k]} stroke={INK} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />;
          })}
          {PROTONS.map((p, i) =>
            i === 0 && frame >= f('fog.drift') ? null : (
              <circle key={i} cx={p.x} cy={p.y} r={14} fill="none" stroke={INK} strokeWidth={1.6} opacity={ci(frame, [f('birth.made') + i, f('birth.made') + 8 + i], [0, 1])} vectorEffect="non-scaling-stroke" />
            ),
          )}
          {/* the fog: soft paper-white banks over the middle of the chart */}
          <g clipPath="url(#sheetclip)">
          {fogVisible ? <g filter="url(#fogblur)" opacity={fogOn}>
            {new Array(9).fill(0).map((_, i) => {
              const bx = 210 + (i % 3) * 290 + noise2D(`fx${i}`, frame * 0.006, 0) * 60;
              const by = 560 + Math.floor(i / 3) * 190 + noise2D(`fy${i}`, frame * 0.006, 0) * 40;
              return <ellipse key={i} cx={bx} cy={by} rx={170} ry={95} fill={glow > 0.01 ? `rgb(255,${Math.round(248 - 40 * glow)},${Math.round(236 - 90 * glow)})` : '#FBF6EC'} />;
            })}
          </g> : null}
          </g>
          {/* the world map card: a real map, taped to the bottom of the chart */}
          <rect x={CARD_R.x + 6} y={CARD_R.y + 8} width={CARD_R.w} height={CARD_R.h} fill="#1A140F" opacity={0.3} />
          <g clipPath="url(#cardclip)">
            <rect x={CARD_R.x} y={CARD_R.y} width={CARD_R.w} height={CARD_R.h} fill={SEA} />
            <path d={GRAT_D} fill="none" stroke={INK} strokeOpacity={0.2} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
            <path d={COAST_D} fill="none" stroke={COAST} strokeOpacity={0.15} strokeWidth={16} vectorEffect="non-scaling-stroke" />
            <path d={COAST_D} fill="none" stroke={COAST} strokeOpacity={0.25} strokeWidth={8} vectorEffect="non-scaling-stroke" />
            {COUNTRY_D.map((d, i) => (
              <path key={i} d={d} fill={PASTELS[colorIx[i]] ?? LAND} />
            ))}
            <path d={BORDER_D} fill="none" stroke={BORDER} strokeWidth={1} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
            <path d={COAST_D} fill="none" stroke={COAST} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
          </g>
          <rect x={CARD_R.x} y={CARD_R.y} width={CARD_R.w} height={CARD_R.h} fill="none" stroke={INK} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          {[
            [CARD_R.x + 20, CARD_R.y - 4, -30],
            [CARD_R.x + CARD_R.w - 20, CARD_R.y - 4, 30],
            [CARD_R.x + 20, CARD_R.y + CARD_R.h + 4, 30],
            [CARD_R.x + CARD_R.w - 20, CARD_R.y + CARD_R.h + 4, -30],
          ].map(([x, y, r], i) => (
            <rect key={i} x={x - 32} y={y - 10} width={64} height={20} fill={TAPE} transform={`rotate(${r} ${x} ${y})`} />
          ))}
          {/* the sheet's border */}
          <rect x={14} y={14} width={SHEET.w - 28} height={SHEET.h - 28} fill="none" stroke={INK} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
          <rect x={24} y={24} width={SHEET.w - 48} height={SHEET.h - 48} fill="none" stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </g>

        {/* ---- ink in screen space ---- */}
        {/* measuring line through the fog */}
        {measure > 0 && frame < f('catch.cool') + 30 ? (
          <g opacity={ci(frame, [f('catch.cool'), f('catch.cool') + 30], [1, 0])}>
            <line x1={mTop.x} y1={mTop.y} x2={mTip.x} y2={mTip.y} stroke={RED} strokeWidth={6} strokeDasharray="18 12" strokeLinecap="round" />
            <line x1={mTop.x - 22} x2={mTop.x + 22} y1={mTop.y} y2={mTop.y} stroke={RED} strokeWidth={6} strokeLinecap="round" />
            {measure > 0.98 ? <line x1={mBot.x - 22} x2={mBot.x + 22} y1={mBot.y} y2={mBot.y} stroke={RED} strokeWidth={6} strokeLinecap="round" /> : null}
          </g>
        ) : null}
        {/* the proton's route: red marker, boiling */}
        {route1 > 0 ? <RoughD d={polyD(partial(ROUTE1, route1).map(([x, y]) => S(x, y)))} seed={seed} width={Math.max(6, Math.min(10, 5 * cam.z))} /> : null}
        {route2 > 0 ? <RoughD d={polyD(partial(ROUTE2, route2).map(([x, y]) => S(x, y)))} seed={seed + 7} width={Math.max(6, Math.min(10, 5 * cam.z))} dash="2 16" /> : null}
        {/* the hero: our proton, with its electron once caught */}
        {frame >= f('birth.made') - 6 ? (
          <g>
            <circle cx={heroS.x} cy={heroS.y} r={heroR * 1.05} fill={CARD} stroke={RED} strokeWidth={4} opacity={form} />
            {[0, 1, 2].map((k) => {
              const a = (k / 3) * Math.PI * 2 + frame * 0.05;
              return <circle key={k} cx={heroS.x + Math.cos(a) * heroR * 0.45} cy={heroS.y + Math.sin(a) * heroR * 0.45} r={heroR * 0.26} fill={QUARK_COL[k]} opacity={form} />;
            })}
            {showE ? (
              <>
                {caught >= 1 ? <circle cx={heroS.x} cy={heroS.y} r={heroR * 1.9} fill="none" stroke={ELECTRON} strokeWidth={2} strokeDasharray="4 6" /> : null}
                <circle cx={heroS.x + Math.cos(eAng) * eRad} cy={heroS.y + Math.sin(eAng) * eRad} r={Math.max(5, heroR * 0.3)} fill={ELECTRON} stroke={INK} strokeWidth={1.5} opacity={eFade} />
              </>
            ) : null}
          </g>
        ) : null}
        {/* the YOU pin */}
        {(() => {
          const pr = Math.max(10, Math.min(26, 3 * cam.z));
          const bounce = springAt(frame, 2, FPS, 0.5);
          return (
            <g transform={`translate(${youS.x} ${youS.y})`}>
              <ellipse cx={0} cy={2} rx={pr * 0.6} ry={pr * 0.22} fill="#1A140F" opacity={0.3} />
              <g transform={`translate(0 ${-(1 - Math.min(1, bounce)) * 30})`}>
                <path d={`M0,0 L${-pr * 0.55},${-pr * 1.5} A${pr * 0.7},${pr * 0.7} 0 1 1 ${pr * 0.55},${-pr * 1.5} Z`} fill={RED} stroke={INK} strokeWidth={2} />
                <circle cx={0} cy={-pr * 1.85} r={pr * 0.28} fill={CARD} />
              </g>
            </g>
          );
        })()}
        {/* marker circles, each on its word */}
        <MarkerRing frame={frame} at={f('hook.atoms')} x={youS.x} y={youS.y - 30} r={88} seed="you1" out={f('hook.explain') + 6} />
        <MarkerRing frame={frame} at={f('catch.catch')} x={hS.x} y={hS.y} r={heroR * 3} seed="h" />
        <MarkerRing frame={frame} at={f('you.inside')} x={youS.x} y={youS.y - 4 * Math.min(cam.z, 6)} r={Math.max(34, Math.min(95, 19 * cam.z))} seed="you2" />
        <MarkerRing frame={frame} at={f('you.first')} x={bbS.x} y={bbS.y} r={Math.max(36, 50 * cam.z)} seed="bb" />
        {/* the payoff: one line from the first second down to you */}
        {endPulse > 0 ? (
          <RoughD d={polyD([...partial(ROUTE1, 1), ...partial(ROUTE2, 1)].map(([x, y]) => S(x, y)))} seed={seed + 3} width={5} color={RED} opacity={0.55 * endPulse} />
        ) : null}
      </svg>

      {/* ---- paper on top: place labels, tags, props, handwriting ---- */}
      {(() => {
        const L = [
          {x: 500, y: 75, text: 'An Atlas of Time', big: true},
          {x: 330, y: 160, text: 'The Quark Soup'},
          {x: 250, y: 640, text: 'The Great Fog'},
          {x: 560, y: 1235, text: 'Hydrogen Coast'},
          {x: 500, y: 1325, text: 'Today'},
        ];
        return L.map((l, i) => {
          const p = S(l.x, l.y);
          const op = labelOp(p.y) * ci(p.x, [60, 220], [0, 1]) * ci(p.x, [860, 1020], [1, 0]) * (l.big ? ci(cam.z, [1.0, 1.4], [1, 0]) * ci(frame, [f('you.first'), f('you.first') + 6], [1, 0]) : 1);
          if (op <= 0 || p.x < -200 || p.x > 1280) return null;
          return <PlaceLabel key={i} x={p.x} y={p.y} text={l.text} z={l.big ? cam.z * 2.4 : cam.z} op={op} />;
        });
      })()}
      <Hand frame={frame} at={f('hook.atoms') + 6} x={youS.x - 230} y={youS.y - 160} text="you are here" out={f('hook.explain')} />
      <Tag frame={frame} at={f('hook.body')} typeAt={f('hook.body') + 6} x={540} y={300} title="YOU" sub="62% of your atoms: hydrogen" bar={RED} tilt={-2} out={f('hook.explain') + 4} />
      {/* rubber stamp */}
      {frame >= f('hook.number') ? (
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: 1130,
            translate: '-50% -50%',
            rotate: '-7deg',
            scale: String(ci(frame, [f('hook.number'), f('hook.number') + 5], [1.5, 1], EASE_OUT)),
            opacity: ci(frame, [f('hook.number'), f('hook.number') + 3], [0, 0.9]) * ci(frame, [f('hook.explain'), f('hook.explain') + 8], [1, 0]),
            border: `7px double ${RED}`,
            padding: '10px 30px',
            fontFamily: OSWALD,
            fontWeight: 600,
            fontSize: 66,
            color: RED,
            letterSpacing: '0.06em',
            whiteSpace: 'nowrap',
            textAlign: 'center',
            lineHeight: 1,
            mixBlendMode: 'multiply',
          }}
        >
          13.8 BILLION
          <div style={{fontSize: 40, letterSpacing: '0.3em', marginTop: 4}}>YEARS OLD</div>
        </div>
      ) : null}
      <Hand frame={frame} at={f('birth.first')} x={bbS.x + 210} y={bbS.y - 60} text="the first second" size={58} rot={-6} out={f('fog.years')} />
      <Tag frame={frame} at={f('birth.made') + 10} typeAt={f('birth.made') + 14} x={p0S.x + 30} y={p0S.y + 80} title="PROTON" sub="1 microsecond in" bar="#C2453B" tilt={2} out={f('fog.years') - 4} />
      {/* the counter tag rides the tip of the measuring line */}
      {measure > 0 && frame < f('catch.cool') + 20 ? (
        <div
          style={{
            position: 'absolute',
            left: mTip.x - 30,
            top: mTip.y,
            translate: '-100% -50%',
            background: '#141414',
            color: CARD,
            fontFamily: OSWALD,
            fontWeight: 600,
            fontSize: 44,
            padding: '8px 18px',
            whiteSpace: 'nowrap',
            opacity: ci(frame, [f('catch.cool'), f('catch.cool') + 20], [1, 0]),
          }}
        >
          {years.toLocaleString('en-US')} <span style={{fontSize: 28}}>YEARS</span>
        </div>
      ) : null}
      <Hand frame={frame} at={f('fog.glow') + 4} x={S(300, 900).x} y={S(300, 900).y} text="glowing fog" size={60} rot={-8} out={f('catch.cool') + 6} />
      <Hand frame={frame} at={f('catch.cool') + 6} x={hS.x + 260} y={hS.y - 150} text="3,000 K: cool enough!" size={52} rot={-7} out={f('you.hydrogen')} />
      <Tag frame={frame} at={f('catch.hydrogen')} typeAt={f('catch.hydrogen') + 6} x={hS.x + 40} y={hS.y + 130} title="HYDROGEN" sub="1 proton + 1 electron" bar="#4E7F4A" tilt={-2} out={f('you.hydrogen') + 2} />
      {/* water drop prop */}
      {frame >= f('you.water') ? (
        <div
          style={{
            position: 'absolute',
            left: youS.x + 190,
            top: youS.y - 120,
            translate: '-50% -50%',
            scale: String(Math.max(0, springAt(frame, f('you.water'), FPS, 0.5))),
            opacity: ci(frame, [f('you.carry'), f('you.carry') + 8], [1, 0]),
          }}
        >
          <svg width={150} height={190} viewBox="-75 -100 150 190">
            <path d="M0,-90 C30,-40 62,-5 62,30 A62,62 0 1 1 -62,30 C-62,-5 -30,-40 0,-90 Z" fill="#8FB7D6" stroke={INK} strokeWidth={4} />
            <text x={0} y={46} textAnchor="middle" fontFamily={OSWALD} fontWeight={600} fontSize={40} fill={INK}>
              H₂O
            </text>
          </svg>
        </div>
      ) : null}
      <Tag frame={frame} at={f('you.water') + 8} typeAt={f('you.water') + 12} x={youS.x - 120} y={youS.y + 150} title="WATER" sub="2 of its 3 atoms: hydrogen" bar="#3E5F9A" tilt={2} out={f('you.carry')} />
      <Hand frame={frame} at={f('you.first') + 4} x={bbS.x + 20} y={bbS.y - 100} text="13.8 billion years ago" size={52} rot={-4} />
      <Tag frame={frame} at={f('end.title') + 10} typeAt={f('end.title') + 16} x={540} y={1275} title="13.8 BILLION YEARS" sub="from the first second, to you" bar={RED} tilt={-1.5} />

      {/* warm vignette and paper texture */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(60,30,10,0.35) 100%)', pointerEvents: 'none'}} />
      <Grain opacity={0.08} />
      <Captions lines={K.lines} fps={FPS} look="box" />
      <Audio name="Mix" src={staticFile('audio/samples/map/mix.wav')} />
    </AbsoluteFill>
  );
};
