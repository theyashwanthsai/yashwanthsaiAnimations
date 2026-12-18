import {Audio} from '@remotion/media';
import {loadFont as loadCaveatBrush} from '@remotion/google-fonts/CaveatBrush';
import {loadFont as loadKalam} from '@remotion/google-fonts/Kalam';
import {getLength, getPointAtLength, getSubpaths, getTangentAtLength} from '@remotion/paths';
import React from 'react';
import {AbsoluteFill, random, staticFile, useCurrentFrame} from 'remotion';
import rough from 'roughjs';
import tlJson from '../data/samples/whiteboard.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, lerp} from '../lib/anim';
import type {VoLine} from '../timeline';
import {captionChunks} from './Captions';
import {makeClock} from './clock';

// Style sample: whiteboard-explainer. The same story drawn on one big board (about 2.2 screens wide and 3 tall)
// by a marker that leads every stroke. Black ink, one accent (red) for the thing that matters in each patch, Kalam
// handwriting. The camera glides from patch to patch along the arrows, then pulls back so the whole board reads as one
// diagram: you -> the first second -> the fog -> the catch -> water -> back into you.
//
//   A (you, 13.8)        B (first second, proton)
//   D (cooled, caught)   C (380,000 years of fog)
//   E (water)            F (the payoff, in words)
// with a long return arrow from E up the left margin into A.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const WHITEBOARD_FRAMES = K.tl.totalFrames;

const BOARD = '#FBFBF8';
const INK = '#1C1C1C';
const RED = '#E0403A';
const HAND = loadKalam('normal', {weights: ['700'], subsets: ['latin']}).fontFamily;
const BRUSH = loadCaveatBrush('normal', {weights: ['400'], subsets: ['latin']}).fontFamily;

const fr = (t: number) => Math.round(t * FPS);
const cueT = (name: string) => K.cue(name);

// ---------------------------------------------------------------- the drawing schedule, built once
type Stroke = {d: string; len: number; at: number; end: number; color: string; w: number};
type Wash = {d: string; at: number; color: string};
type Text = {text: string; x: number; y: number; size: number; font: string; color: string; at: number; end: number; align: 'left' | 'center'};
type Op = {at: number; end: number; tip: (p: number) => {x: number; y: number}};

const gen = rough.generator();
const strokes: Stroke[] = [];
const washes: Wash[] = [];
const texts: Text[] = [];
const ops: Op[] = [];

type Shape = {kind: 'path'; d: string} | {kind: 'circle'; x: number; y: number; r: number} | {kind: 'ellipse'; x: number; y: number; rx: number; ry: number};
const P = (d: string): Shape => ({kind: 'path', d});
const O = (x: number, y: number, r: number): Shape => ({kind: 'circle', x, y, r});
const E = (x: number, y: number, rx: number, ry: number): Shape => ({kind: 'ellipse', x, y, rx, ry});

// an arrow: a shaft, then a two-line head along the shaft's last tangent
const arrow = (d: string, head = 40): Shape[] => {
  const len = getLength(d);
  const tip = getPointAtLength(d, len) ?? {x: 0, y: 0};
  const tan = getTangentAtLength(d, len) ?? {x: 1, y: 0};
  const a = Math.atan2(tan.y, tan.x);
  const side = (s: number) => {
    const b = a + Math.PI + s * 0.5;
    return P(`M ${tip.x} ${tip.y} L ${(tip.x + head * Math.cos(b)).toFixed(1)} ${(tip.y + head * Math.sin(b)).toFixed(1)}`);
  };
  return [P(d), side(1), side(-1)];
};

/** Rough-draws shapes in order between two cue times; each stroke gets a time slice by its length. */
const draw = (name: string, shapes: Shape[], {color = INK, w = 7, seed = 1, rough: roughness = 0.9} = {}) => {
  const at = fr(cueT(`draw.${name}`));
  const end = fr(cueT(`draw.${name}.end`));
  const opts = {seed, roughness, bowing: 0.8, disableMultiStroke: true, stroke: color, strokeWidth: w};
  const ds: string[] = [];
  shapes.forEach((s, i) => {
    const o = {...opts, seed: seed * 31 + i};
    const dr = s.kind === 'path' ? gen.path(s.d, o) : s.kind === 'circle' ? gen.circle(s.x, s.y, s.r * 2, o) : gen.ellipse(s.x, s.y, s.rx * 2, s.ry * 2, o);
    gen.toPaths(dr).forEach((p) => getSubpaths(p.d).forEach((sp) => ds.push(sp)));
  });
  const lens = ds.map((d) => getLength(d));
  const total = lens.reduce((a, b) => a + b, 0);
  let acc = 0;
  ds.forEach((d, i) => {
    const s0 = at + ((end - at) * acc) / total;
    acc += lens[i];
    const s1 = at + ((end - at) * acc) / total;
    strokes.push({d, len: lens[i], at: s0, end: s1, color, w});
    ops.push({at: s0, end: s1, tip: (p) => getPointAtLength(d, lens[i] * p) ?? {x: 0, y: 0}});
  });
};

const wash = (name: string, d: string, color = RED) => washes.push({d, at: fr(cueT(`draw.${name}.end`)), color});
const circleD = (x: number, y: number, r: number) => `M ${x - r} ${y} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Handwriting that writes itself left to right, from `draw.<name>` to `draw.<name>.end`. */
const write = (name: string, text: string, x: number, y: number, size: number, {font = HAND, color = INK, align = 'left' as 'left' | 'center', from = 0, to = 1} = {}) => {
  const a = fr(cueT(`draw.${name}`));
  const b = fr(cueT(`draw.${name}.end`));
  const at = lerp(a, b, from);
  const end = lerp(a, b, to);
  texts.push({text, x, y, size, font, color, at, end, align});
  const wEst = text.length * size * (font === BRUSH ? 0.42 : 0.5);
  const x0 = align === 'center' ? x - wEst / 2 : x;
  ops.push({at, end, tip: (p) => ({x: x0 + wEst * p, y: y + size * 0.85 - 10 * Math.sin(p * text.length * 2.2) ** 2})});
};

// ---- patch A (780, 560): you, and the claim
draw('person', [P('M 500 225 C 455 225 425 260 425 300 C 425 345 460 375 500 375 C 545 375 575 340 575 300 C 575 255 545 225 500 225'), P('M 410 425 Q 500 395 590 425 L 615 705 L 385 705 Z'), P('M 418 445 L 345 650'), P('M 582 445 L 655 650'), P('M 445 705 L 432 935 L 395 945'), P('M 555 705 L 568 935 L 605 945')], {seed: 3});
const ATOMS: [number, number][] = [[465, 480], [540, 498], [490, 566], [560, 604], [452, 650], [528, 658]];
draw('atoms', ATOMS.map(([x, y]) => O(x, y, 15)), {color: RED, w: 6, seed: 5, rough: 0.6});
ATOMS.forEach(([x, y]) => wash('atoms', circleD(x, y, 15)));
write('num', '13.8', 720, 160, 210, {font: BRUSH, color: RED});
write('billion', 'BILLION', 730, 405, 92);
write('years', 'YEARS OLD', 730, 515, 92);
draw('under', [P('M 728 645 Q 950 628 1190 640')], {color: RED, w: 9, seed: 7});
write('q', '?', 600, 105, 170, {font: BRUSH});
draw('arrowAB', arrow('M 1010 760 C 1180 900 1360 880 1490 700'), {seed: 9});

// ---- patch B (1860, 560): the first second
draw('watch', [O(1700, 270, 110), P('M 1700 160 L 1700 128'), P('M 1672 122 L 1728 122'), P('M 1700 270 L 1700 188'), P('M 1700 270 L 1752 300')], {seed: 11});
write('sec', '1st second', 1845, 215, 84);
const burst = Array.from({length: 29}, (_, i) => {
  const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
  const r = i % 2 === 0 ? 250 : 185;
  return `${i === 0 ? 'M' : 'L'} ${(1860 + r * Math.cos(a)).toFixed(1)} ${(645 + r * 0.92 * Math.sin(a)).toFixed(1)}`;
}).join(' ');
draw('burst', [P(burst)], {seed: 13});
const CORE: [number, number][] = [[1838, 625], [1884, 632], [1860, 672]];
const SOUP: [number, number][] = [[1745, 560], [1985, 575], [1720, 700], [2000, 700], [1800, 790], [1930, 790], [1790, 490], [1935, 495], [1700, 630], [2025, 640]];
draw('quarks', [...SOUP, ...CORE].map(([x, y]) => O(x, y, 12)), {w: 6, seed: 15, rough: 0.5});
draw('proton', [O(1860, 643, 72)], {color: RED, w: 9, seed: 17});
wash('proton', circleD(1860, 643, 72));
draw('plabel', [P('M 1995 905 Q 1950 820 1915 712')], {color: RED, w: 6, seed: 19});
write('plabel', 'proton', 1960, 905, 76, {color: RED, from: 0.3});
draw('arrowBC', arrow('M 1765 905 C 1735 1030 1760 1130 1810 1215'), {seed: 21});

// ---- patch C (1860, 1640): 380,000 years of fog
write('years380', '380,000 years', 1860, 1205, 132, {font: BRUSH, color: RED, align: 'center'});
const cloud = (() => {
  const n = 11;
  const pt = (a: number, k: number) => [1860 + 380 * k * Math.cos(a), 1665 + 200 * k * Math.sin(a)];
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x, y] = pt(a, 1);
    if (i === 0) d += `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    else {
      const [cx, cy] = pt(a - Math.PI / n, 1.32);
      d += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
})();
draw('cloud', [P(cloud)], {seed: 23});
const hatch = [-260, -170, -80, 10, 100, 190].map((c) => {
  // short diagonals inside an ellipse (rx 300, ry 140) around the cloud's centre
  const xs = [-1, 1].map((s) => c + s * 120);
  const seg = xs.map((dx) => [1860 + dx, 1665 + (dx - c) * 0.9]);
  return P(`M ${seg[0][0]} ${seg[0][1]} L ${seg[1][0]} ${seg[1][1]}`);
});
draw('hatch', hatch, {w: 4, seed: 25, rough: 0.6});
draw('drift', [O(1640, 1700, 38), P('M 1622 1700 L 1658 1700'), P('M 1640 1682 L 1640 1718'), ...arrow('M 1690 1690 C 1770 1630 1830 1730 1910 1670 S 2030 1610 2070 1640', 30)], {color: RED, w: 7, seed: 27});
const glow = Array.from({length: 12}, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + 0.2;
  const r0 = [1860 + 470 * Math.cos(a), 1665 + 262 * Math.sin(a)];
  const r1 = [1860 + 530 * Math.cos(a), 1665 + 300 * Math.sin(a)];
  return P(`M ${r0[0].toFixed(1)} ${r0[1].toFixed(1)} L ${r1[0].toFixed(1)} ${r1[1].toFixed(1)}`);
});
draw('glow', glow, {w: 6, seed: 29});
write('foglabel', 'glowing fog', 1860, 1985, 72, {align: 'center'});
draw('arrowCD', arrow('M 1400 1800 C 1360 1850 1300 1860 1235 1825'), {seed: 31});

// ---- patch D (780, 1640): it cooled, and the proton caught an electron
draw('thermo', [P('M 395 1560 L 395 1290 C 395 1255 445 1255 445 1290 L 445 1560'), O(420, 1600, 46), P('M 420 1600 L 420 1440'), ...arrow('M 520 1300 L 520 1500', 32)], {seed: 33});
write('kelvin', '3,000 K', 345, 1680, 64);
draw('proton2', [O(880, 1560, 76), P('M 850 1560 L 910 1560'), P('M 880 1530 L 880 1590')], {color: RED, w: 9, seed: 35});
wash('proton2', circleD(880, 1560, 76));
draw('electron', [O(1135, 1330, 26), P('M 1122 1330 L 1148 1330')], {w: 7, seed: 37});
const spiral = (() => {
  const a0 = Math.atan2(1330 - 1560, 1135 - 880);
  const pts = Array.from({length: 41}, (_, i) => {
    const t = i / 40;
    const r = lerp(340, 178, Math.min(1, t * 1.25));
    const a = a0 + t * Math.PI * 1.85;
    return `${i === 0 ? 'M' : 'L'} ${(880 + r * Math.cos(a)).toFixed(1)} ${(1560 + r * Math.sin(a)).toFixed(1)}`;
  });
  pts[0] = `M ${(880 + 300 * Math.cos(a0)).toFixed(1)} ${(1560 + 300 * Math.sin(a0)).toFixed(1)}`;
  return pts.join(' ');
})();
draw('orbit', arrow(spiral, 34), {w: 6, seed: 39, rough: 0.5});
write('hydrogen', 'HYDROGEN', 780, 1800, 150, {font: BRUSH, color: RED, align: 'center'});
draw('arrowDE', arrow('M 690 1985 C 660 2100 680 2200 730 2290'), {seed: 41});

// ---- patch E (780, 2720): water
draw('molecule', [O(780, 2760, 86), O(675, 2845, 48), O(885, 2845, 48)], {seed: 43});
wash('molecule', circleD(675, 2845, 48));
wash('molecule', circleD(885, 2845, 48));
write('molecule', 'O', 780, 2712, 82, {align: 'center', from: 0.55, to: 0.75});
write('molecule', 'H', 675, 2812, 56, {color: RED, align: 'center', from: 0.75, to: 0.87});
write('molecule', 'H', 885, 2812, 56, {color: RED, align: 'center', from: 0.87, to: 1});
const DROP = 'M 780 2330 C 840 2450 1010 2580 1010 2790 C 1010 2930 900 3020 780 3020 C 660 3020 550 2930 550 2790 C 550 2580 720 2450 780 2330';
draw('drop', [P(DROP), P('M 625 2770 Q 625 2880 690 2935')], {seed: 45});
draw('back', arrow('M 540 2860 C 150 2820 110 1400 150 1080 C 170 900 250 830 375 825', 44), {seed: 47});

// ---- patch F (1860, 2720): the payoff, in words
draw('arrowEF', arrow('M 1030 2700 C 1150 2640 1250 2640 1380 2675'), {seed: 49});
write('carry', 'you carry', 1860, 2360, 112, {align: 'center', to: 0.5});
write('carry', 'a piece of', 1860, 2495, 112, {align: 'center', from: 0.5});
write('first', 'the first second', 1860, 2650, 146, {font: BRUSH, color: RED, align: 'center', to: 0.65});
write('first', 'of time.', 1860, 2815, 146, {font: BRUSH, color: RED, align: 'center', from: 0.65});
draw('ring', [E(1700, 262, 140, 158)], {color: RED, w: 10, seed: 51});

ops.sort((a, b) => a.at - b.at);

// ---------------------------------------------------------------- the board camera
// world point (cx, cy) sits at screen (540, 800) at scale s; between patches it glides in 0.75 s (ease in and out)
type Cam = {x: number; y: number; s: number};
const PATCH = {A: [780, 560], B: [1860, 560], C: [1860, 1640], D: [780, 1640], E: [780, 2720]} as const;
// the whole board (content x 100-2340, y 80-3160) fills the frame; captions are off by then, so it can sit lower
const WHOLE: Cam = {x: 1220, y: 1230, s: 0.41};
const GLIDE = fr(0.75);
const PULL = fr(1.3);
const moves: {at: number; to: keyof typeof PATCH}[] = [
  {at: fr(cueT('cam.B')), to: 'B'},
  {at: fr(cueT('cam.C')), to: 'C'},
  {at: fr(cueT('cam.D')), to: 'D'},
  {at: fr(cueT('cam.E')), to: 'E'},
];
const pullAt = fr(cueT('cam.pull'));

const camera = (f: number): Cam => {
  if (f >= pullAt) {
    const p = ci(f, [pullAt, pullAt + PULL], [0, 1], EASE_IO);
    const [ex, ey] = PATCH.E;
    // ease the scale in log space so the pull-back reads as even
    const s = Math.exp(lerp(Math.log(1.035), Math.log(WHOLE.s), p)) * (1 + 0.035 * ci(f, [pullAt + PULL, WHOLE_END], [0, 1]));
    return {x: lerp(ex, WHOLE.x, p), y: lerp(ey, WHOLE.y, p), s};
  }
  let from: keyof typeof PATCH = 'A';
  let arrived = 0;
  for (const m of moves) {
    if (f < m.at) break;
    if (f < m.at + GLIDE) {
      const p = ci(f, [m.at, m.at + GLIDE], [0, 1], EASE_IO);
      const [ax, ay] = PATCH[from];
      const [bx, by] = PATCH[m.to];
      const push = 1 + 0.035 * ci(m.at, [arrived, m.at], [0, 1]);
      return {x: lerp(ax, bx, p), y: lerp(ay, by, p), s: lerp(push, 1, p)};
    }
    from = m.to;
    arrived = m.at + GLIDE;
  }
  const next = moves.find((m) => m.at > f)?.at ?? pullAt;
  const [x, y] = PATCH[from];
  // a slow push-in while a patch is being drawn, so no beat is static
  return {x, y, s: 1 + 0.035 * ci(f, [arrived, next], [0, 1])};
};
const WHOLE_END = WHITEBOARD_FRAMES;

const toScreen = (c: Cam, x: number, y: number) => ({x: (x - c.x) * c.s + 540, y: (y - c.y) * c.s + 800});

// ---------------------------------------------------------------- the marker
// It sits at the tip of whatever is being drawn. Between drawings close together it lifts and hops; across a longer
// gap it lifts away out of frame and comes back for the next drawing.
const markerAt = (f: number): {x: number; y: number; lift: number} | null => {
  const active = ops.find((o) => f >= o.at && f < o.end);
  if (active) return {...active.tip(ci(f, [active.at, active.end], [0, 1])), lift: 0};
  const prev = [...ops].reverse().find((o) => o.end <= f);
  const next = ops.find((o) => o.at > f);
  const a = prev ? prev.tip(1) : null;
  const b = next ? next.tip(0) : null;
  if (a && b && next && prev && next.at - prev.end <= 18) {
    const p = ci(f, [prev.end, next.at], [0, 1], EASE_IO);
    return {x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), lift: Math.sin(Math.PI * p)};
  }
  if (a && prev && f - prev.end < 12) return {...a, lift: ci(f, [prev.end, prev.end + 12], [0, 3], EASE_OUT)};
  if (b && next && next.at - f < 10) return {...b, lift: ci(f, [next.at - 10, next.at], [3, 0], EASE_OUT)};
  return null;
};

const Marker: React.FC<{x: number; y: number; lift: number}> = ({x, y, lift}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
    <g transform={`translate(${x + lift * 38} ${y - lift * 70}) rotate(24)`} opacity={ci(lift, [2, 3], [1, 0])}>
      <g transform="translate(10 10)" opacity={0.13}>
        <path d="M 0 0 L -10 -24 L -22 -44 L -22 -250 L 22 -250 L 22 -44 L 10 -24 Z" fill="#000" />
      </g>
      <path d="M 0 0 L -10 -24 L 10 -24 Z" fill={INK} />
      <path d="M -10 -24 L -20 -44 L 20 -44 L 10 -24 Z" fill="#8A8A86" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <rect x={-21} y={-212} width={42} height={168} rx={6} fill="#F4F4F0" stroke={INK} strokeWidth={4} />
      <rect x={-21} y={-170} width={42} height={28} fill={RED} stroke={INK} strokeWidth={3} />
      <rect x={-23} y={-262} width={46} height={58} rx={10} fill={INK} />
    </g>
  </svg>
);

// ---------------------------------------------------------------- layers
const Smudges: React.FC = () => (
  <>
    {Array.from({length: 7}, (_, i) => (
      <ellipse
        key={i}
        cx={200 + random(`sx${i}`) * 2000}
        cy={150 + random(`sy${i}`) * 2900}
        rx={180 + random(`sr${i}`) * 260}
        ry={90 + random(`sq${i}`) * 120}
        fill="#7A7468"
        opacity={0.03}
        transform={`rotate(${(random(`sa${i}`) - 0.5) * 50} ${200 + random(`sx${i}`) * 2000} ${150 + random(`sy${i}`) * 2900})`}
      />
    ))}
  </>
);

const Board: React.FC<{f: number}> = ({f}) => (
  <>
    <svg width={2400} height={3300} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <Smudges />
      {washes.map((w, i) => (f < w.at ? null : <path key={`w${i}`} d={w.d} fill={w.color} opacity={0.15 * ci(f, [w.at, w.at + 6], [0, 1])} />))}
      {strokes.map((s, i) => {
        if (f < s.at) return null;
        const p = ci(f, [s.at, s.end], [0, 1]);
        return (
          <path
            key={i}
            d={s.d}
            fill="none"
            stroke={s.color}
            strokeWidth={s.w}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${s.len + 1} ${s.len + 1}`}
            strokeDashoffset={(s.len + 1) * (1 - p)}
          />
        );
      })}
    </svg>
    {texts.map((t, i) => {
      if (f < t.at) return null;
      const p = ci(f, [t.at, t.end], [0, 1]);
      return (
        <div
          key={`t${i}`}
          style={{
            position: 'absolute',
            left: t.x,
            top: t.y,
            translate: t.align === 'center' ? '-50% 0' : undefined,
            fontFamily: t.font,
            fontWeight: t.font === HAND ? 700 : 400,
            fontSize: t.size,
            lineHeight: 1.1,
            color: t.color,
            whiteSpace: 'nowrap',
            clipPath: `inset(-20% ${(1 - p) * 100}% -20% -5%)`,
          }}
        >
          {t.text}
        </div>
      );
    })}
  </>
);

// phrase captions in ink handwriting, in the caption band; the board writes the last line itself
const KEY = /\d|proton|hydrogen|electron|water|fog/i;
const InkCaptions: React.FC<{until: number}> = ({until}) => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = React.useMemo(() => captionChunks(K.lines), []);
  const c = t < until ? chunks.find((x) => t >= x.start && t < x.end) : undefined;
  if (!c) return null;
  const local = frame - Math.round(c.start * FPS);
  const size = Math.min(70, Math.floor(900 / (c.text.length * 0.5)));
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1440, height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div
        style={{
          fontFamily: HAND,
          fontWeight: 700,
          fontSize: size,
          whiteSpace: 'nowrap',
          color: INK,
          background: 'rgba(251,251,248,0.92)',
          padding: '0 18px',
          borderRadius: 12,
          opacity: ci(local, [0, 3], [0, 1]),
          translate: `0px ${ci(local, [0, 5], [6, 0], EASE_OUT)}px`,
        }}
      >
        {c.text.split(' ').map((w, i) => (
          <span key={i} style={{color: KEY.test(w) ? RED : INK}}>
            {w}{' '}
          </span>
        ))}
      </div>
    </div>
  );
};

export const SampleWhiteboard: React.FC = () => {
  const f = useCurrentFrame();
  const cam = camera(f);
  const m = markerAt(f);
  const ms = m ? toScreen(cam, m.x, m.y) : null;
  return (
    <AbsoluteFill style={{backgroundColor: BOARD, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: 2400, height: 3300, transformOrigin: '0 0', transform: `translate(${540 - cam.x * cam.s}px, ${800 - cam.y * cam.s}px) scale(${cam.s})`}}>
        <Board f={f} />
      </div>
      {ms && m ? <Marker x={ms.x} y={ms.y} lift={m.lift} /> : null}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 60%, rgba(120,96,60,0.10) 100%)', pointerEvents: 'none'}} />
      <InkCaptions until={K.cue('you.carry') - 0.05} />
      <Audio name="Mix" src={staticFile('audio/samples/whiteboard/mix.wav')} />
    </AbsoluteFill>
  );
};
