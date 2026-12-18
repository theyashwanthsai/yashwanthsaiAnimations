import {Audio} from '@remotion/media';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {noise2D} from '@remotion/noise';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import tlJson from '../data/samples/math.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, EASE_POP, lerp, springAt} from '../lib/anim';
import type {VoLine} from '../timeline';
import {captionChunks} from './Captions';
import {makeClock} from './clock';

// Style sample: math-explainer, Remotion + KaTeX route. The same story as a derivation on a dark board: a 100-dot
// fraction grid (62 hydrogen), quarks that become a proton as u + u + d → p⁺ builds, one log time axis from 10⁻⁶ s to
// 13.8 Gyr that every scene rides, a cooling curve T(t) that crosses 3,000 K at 380,000 yr, p⁺ + e⁻ → H, and H gliding
// into 2H + O → H₂O. Things transform instead of cutting, so the film is one continuous board, timed by absolute cues.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const MATH_FRAMES = K.tl.totalFrames;

// ---------------------------------------------------------------- the look: one color per concept, all film
const BG = '#111418';
const CHALK = '#ECEFF1';
const QUARK = '#A77BD0'; // purple: quarks u, d
const PROTON = '#F0645A'; // red: p⁺
const ELECTRON = '#5DB8E8'; // blue: e⁻
const HYD = '#F2D649'; // yellow: H
const OXY = '#55C7B2'; // teal: O
const TEMP = '#7CC36A'; // green: temperature T
const SANS = loadInter('normal', {weights: ['500', '600'], subsets: ['latin']}).fontFamily;

const col = (c: string, tex: string) => `{\\color{${c}}${tex}}`;
const tex = (s: string) => katex.renderToString(s, {throwOnError: false, output: 'html'});

// KaTeX fonts load lazily; ask for every face we use before the first frame, then let the fonts settle.
const fontHandle = typeof document === 'undefined' ? null : delayRender('KaTeX fonts');
if (fontHandle !== null) {
  const faces = ['1em KaTeX_Main', 'italic 1em KaTeX_Main', 'bold 1em KaTeX_Main', 'italic 1em KaTeX_Math', '1em KaTeX_Size1', '1em KaTeX_AMS'];
  Promise.all(faces.map((f) => document.fonts.load(f)))
    .then(() => document.fonts.ready)
    .then(() => continueRender(fontHandle))
    .catch(() => continueRender(fontHandle));
}

const cf = (name: string) => K.cueAbs(name);
const sf = (id: string) => K.scene(id).startFrame;

// ---------------------------------------------------------------- the time axis (shared by every scene from birth on)
const AX0 = 170;
const AX1 = 900;
const AXY = 1300;
const LMIN = -6; // log10(seconds): 10⁻⁶ s
const LMAX = 17.64; // 13.8 Gyr = 4.35e17 s
const L380K = 13.08; // 380,000 yr = 1.2e13 s
const LYR = 7.5; // 1 yr = 3.16e7 s
const ax = (l: number) => AX0 + ((l - LMIN) / (LMAX - LMIN)) * (AX1 - AX0);

// the cooling curve, schematic in log-log: falls to 3,000 K at 380,000 yr, keeps falling after
const GTOP = 800;
const Y3K = 1120;
const curveY = (l: number) => (l <= L380K ? lerp(GTOP, Y3K, (l - LMIN) / (L380K - LMIN)) : Y3K + ((l - L380K) / (LMAX - L380K)) * 110);

// ---------------------------------------------------------------- primitives
/** Write-on: the term wipes in left to right over `dur` frames with a short fade, like a stroke then fill. */
const writeStyle = (frame: number, at: number, dur = 18): React.CSSProperties => {
  const p = ci(frame, [at, at + dur], [0, 1], EASE_OUT);
  return {clipPath: `inset(-20% ${(1 - p) * 104}% -20% -4%)`, opacity: ci(frame, [at, at + 6], [0, 1])};
};

/** A KaTeX expression centered on (x, y), written on at frame `at`. */
const Tex: React.FC<{s: string; x: number; y: number; size: number; at: number; out?: number; color?: string; anchor?: 'center' | 'left' | 'right'}> = ({
  s,
  x,
  y,
  size,
  at,
  out = Infinity,
  color = CHALK,
  anchor = 'center',
}) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > out + 10) return null;
  const tx = anchor === 'center' ? '-50%' : anchor === 'left' ? '0%' : '-100%';
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: `${tx} -50%`,
        fontSize: size,
        color,
        whiteSpace: 'nowrap',
        ...writeStyle(frame, at),
        opacity: ci(frame, [at, at + 6], [0, 1]) * (Number.isFinite(out) ? ci(frame, [out, out + 10], [1, 0]) : 1),
      }}
      dangerouslySetInnerHTML={{__html: tex(s)}}
    />
  );
};

/** Layer fade: in over 10 frames at `a`, out over 10 frames at `b`. */
const fade = (frame: number, a: number, b: number) => ci(frame, [a, a + 10], [0, 1]) * ci(frame, [b, b + 10], [1, 0]);

// ---------------------------------------------------------------- Formula: terms that build, glide and leave
type Term = {k: string; s: string; at?: number};
type Stage = {at: number; terms: Term[]};
type Box = {x: number; y: number; w: number; h: number};

/**
 * One equation row that changes in stages. Each term has a key. A key in two stages glides from its old place to its
 * new one (20 frames, eased); a new key writes on at its own time; a key that leaves fades out over 8 frames.
 * Layouts are measured once from hidden rows, after the KaTeX fonts have loaded.
 */
const Formula: React.FC<{stages: Stage[]; y: number; size: number; out: number; rings?: {k: string; at: number; color: string; stage: number}[]}> = ({
  stages,
  y,
  size,
  out,
  rings = [],
}) => {
  const frame = useCurrentFrame();
  const rowRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const [boxes, setBoxes] = React.useState<Record<string, Box>[] | null>(null);
  const [handle] = React.useState(() => delayRender('measure formula'));
  React.useLayoutEffect(() => {
    let done = false;
    document.fonts.ready.then(() => {
      if (done) return;
      const res = stages.map((_, si) => {
        const row = rowRefs.current[si];
        const m: Record<string, Box> = {};
        row?.querySelectorAll<HTMLElement>('[data-k]').forEach((el) => {
          m[el.dataset.k as string] = {x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight};
        });
        return m;
      });
      setBoxes(res);
      continueRender(handle);
    });
    return () => {
      done = true;
    };
  }, [handle, stages]);

  const rowStyle: React.CSSProperties = {position: 'absolute', left: 0, width: 1080, top: y, translate: '0 -50%', display: 'flex', justifyContent: 'center', alignItems: 'baseline', fontSize: size, color: CHALK, whiteSpace: 'nowrap'};
  const hidden = stages.map((st, si) => (
    <div key={si} ref={(el) => void (rowRefs.current[si] = el)} style={{...rowStyle, visibility: 'hidden'}}>
      {st.terms.map((t) => (
        <span key={t.k} data-k={t.k} style={{padding: `0 ${size * 0.14}px`}} dangerouslySetInnerHTML={{__html: tex(t.s)}} />
      ))}
    </div>
  ));
  if (!boxes || frame < stages[0].at || frame > out + 12) return <>{hidden}</>;

  // which stage are we in
  let si = 0;
  stages.forEach((st, i) => {
    if (frame >= st.at) si = i;
  });
  const cur = stages[si];
  const prev = si > 0 ? stages[si - 1] : null;
  const glide = ci(frame, [cur.at, cur.at + 20], [0, 1], EASE_IO);
  const outFade = ci(frame, [out, out + 10], [1, 0]);
  const top0 = (rowRefs.current[0]?.offsetTop ?? y) - (rowRefs.current[0]?.offsetHeight ?? 0) / 2;

  const visible: React.ReactNode[] = [];
  cur.terms.forEach((t) => {
    const b = boxes[si][t.k];
    const pb = prev ? boxes[si - 1][t.k] : undefined;
    if (!b) return;
    const x = pb ? lerp(pb.x, b.x, glide) : b.x;
    const by = pb ? lerp(pb.y, b.y, glide) : b.y;
    const at = pb ? cur.at : (t.at ?? cur.at);
    if (frame < at) return;
    const ring = rings.find((r) => r.k === t.k && r.stage === si);
    const pulse = ring ? 1 + 0.18 * Math.sin(Math.PI * ci(frame, [ring.at, ring.at + 12], [0, 1])) : 1;
    visible.push(
      <span
        key={`${si}-${t.k}`}
        style={{position: 'absolute', left: x, top: top0 + by, padding: `0 ${size * 0.14}px`, fontSize: size, color: CHALK, whiteSpace: 'nowrap', scale: String(pulse), ...(pb ? {} : writeStyle(frame, at))}}
        dangerouslySetInnerHTML={{__html: tex(t.s)}}
      />,
    );
  });
  // keys that left at this stage's start fade out over 8 frames
  if (prev) {
    prev.terms.forEach((t) => {
      if (cur.terms.some((c) => c.k === t.k)) return;
      const b = boxes[si - 1][t.k];
      const a = ci(frame, [cur.at, cur.at + 8], [1, 0]);
      if (!b || a <= 0) return;
      visible.push(
        <span
          key={`old-${t.k}`}
          style={{position: 'absolute', left: b.x, top: top0 + b.y + ci(frame, [cur.at, cur.at + 8], [0, -24]), padding: `0 ${size * 0.14}px`, fontSize: size, color: CHALK, whiteSpace: 'nowrap', opacity: a}}
          dangerouslySetInnerHTML={{__html: tex(t.s)}}
        />,
      );
    });
  }
  const ringEls = rings
    .filter((r) => r.stage === si && frame >= r.at)
    .map((r) => {
      const b = boxes[si][r.k];
      if (!b) return null;
      const p = ci(frame, [r.at, r.at + 15], [0, 1], EASE_OUT);
      const pad = 14;
      return (
        <svg key={`ring-${r.k}`} style={{position: 'absolute', left: b.x - pad, top: top0 + b.y - pad, overflow: 'visible'}} width={b.w + 2 * pad} height={b.h + 2 * pad}>
          <rect x={0} y={0} width={b.w + 2 * pad} height={b.h + 2 * pad} rx={16} fill="none" stroke={r.color} strokeWidth={3} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        </svg>
      );
    });
  return (
    <>
      {hidden}
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: outFade}}>
        {visible}
        {ringEls}
      </div>
    </>
  );
};

// ---------------------------------------------------------------- hook: 100 atoms, 62 of them hydrogen
const GridDots: React.FC<{cx: number; top: number; cell: number; r: number; inAt: number; fillAt: number; a: number}> = ({cx, top, cell, r, inAt, fillAt, a}) => {
  const frame = useCurrentFrame();
  if (a <= 0) return null;
  const left = cx - cell * 5;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: a}}>
      {new Array(100).fill(0).map((_, i) => {
        const row = Math.floor(i / 10);
        const c = i % 10;
        const pop = springAt(frame, inAt + (row + c) * 1.2, FPS, 0.8, 18);
        const isH = i < 62;
        const fill = isH ? ci(frame, [fillAt + i * 0.35, fillAt + i * 0.35 + 6], [0, 1]) : 0;
        const breathe = 1 + 0.06 * Math.sin((frame / FPS) * 2.2 + i * 0.7);
        const stroke = fill > 0 ? HYD : CHALK;
        return (
          <circle
            key={i}
            cx={left + cell * (c + 0.5)}
            cy={top + cell * (row + 0.5)}
            r={Math.max(0, r * pop * breathe)}
            fill={HYD}
            fillOpacity={0.55 * fill}
            stroke={stroke}
            strokeOpacity={fill > 0 ? 1 : 0.45}
            strokeWidth={3}
          />
        );
      })}
    </svg>
  );
};

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const end = sf('birth') - 6;
  const a = ci(frame, [end, end + 10], [1, 0]);
  if (a <= 0) return null;
  const n0 = cf('hook.number');
  const yrs = cf('hook.years');
  return (
    <AbsoluteFill style={{opacity: a}}>
      <GridDots cx={540} top={300} cell={60} r={21} inAt={0} fillAt={cf('hook.body')} a={1} />
      <Tex s={`\\tfrac{62}{100}\\ \\text{atoms} = ${col(HYD, '\\mathrm{H}')}`} x={540} y={985} size={56} at={cf('hook.body') + 14} />
      <Formula
        y={1135}
        size={84}
        out={end}
        stages={[
          {
            at: n0,
            terms: [
              {k: 'age', s: '\\text{age}', at: n0},
              {k: 'eq', s: '=', at: n0 + 6},
              {k: 'num', s: '13.8 \\times 10^{9}', at: n0 + 12},
              {k: 'yr', s: '\\text{yr}', at: yrs},
            ],
          },
        ]}
        rings={[{k: 'num', at: yrs + 6, color: CHALK, stage: 0}]}
      />
      {/* pause on a question */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 1262,
          textAlign: 'center',
          fontFamily: SANS,
          fontWeight: 500,
          fontSize: 54,
          color: CHALK,
          opacity: ci(frame, [cf('hook.explain'), cf('hook.explain') + 10], [0, 0.85]),
          translate: `0 ${ci(frame, [cf('hook.explain'), cf('hook.explain') + 16], [18, 0], EASE_OUT)}px`,
        }}
      >
        How can an atom be that old?
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- birth: u + u + d → p⁺
const Quark: React.FC<{x: number; y: number; label: string}> = ({x, y, label}) => (
  <>
    <svg style={{position: 'absolute', left: x - 56, top: y - 56}} width={112} height={112}>
      <circle cx={56} cy={56} r={46} fill={QUARK} fillOpacity={0.4} stroke={QUARK} strokeWidth={3} />
    </svg>
    <div style={{position: 'absolute', left: x, top: y, translate: '-50% -54%', fontSize: 58, color: CHALK}} dangerouslySetInnerHTML={{__html: tex(`\\mathrm{${label}}`)}} />
  </>
);

const Birth: React.FC = () => {
  const frame = useCurrentFrame();
  const s = sf('birth');
  const e = sf('fog') - 4;
  const a = fade(frame, s - 6, e);
  if (a <= 0) return null;
  const made = cf('birth.made');
  const first = cf('birth.first');
  const pull = springAt(frame, made - 6, FPS, 0.8, 14);
  const t = frame / FPS;
  const homes = [
    [300, 470],
    [760, 420],
    [560, 700],
  ];
  const tri = [-90, 30, 150].map((d) => [540 + 66 * Math.cos((d * Math.PI) / 180), 560 + 66 * Math.sin((d * Math.PI) / 180)]);
  const ringP = ci(frame, [made + 4, made + 20], [0, 1], EASE_OUT);
  return (
    <AbsoluteFill style={{opacity: a}}>
      {['u', 'u', 'd'].map((l, i) => {
        const wx = homes[i][0] + 70 * noise2D('qx', i * 3.1, t * 0.6);
        const wy = homes[i][1] + 60 * noise2D('qy', i * 2.3, t * 0.6);
        const jx = 4 * noise2D('jx', i, t * 3);
        const jy = 4 * noise2D('jy', i, t * 3);
        return <Quark key={i} x={lerp(wx, tri[i][0], pull) + jx} y={lerp(wy, tri[i][1], pull) + jy} label={l} />;
      })}
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <circle cx={540} cy={560} r={140} fill={PROTON} fillOpacity={0.12 * ringP} stroke={PROTON} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ringP} transform="rotate(-90 540 560)" />
      </svg>
      <Tex s={col(PROTON, 'p^{+}')} x={720} y={420} size={64} at={made + 12} />
      <Formula
        y={900}
        size={88}
        out={e}
        stages={[
          {
            at: first,
            terms: [
              {k: 'u1', s: col(QUARK, '\\mathrm{u}'), at: first},
              {k: 'p1', s: '+', at: first + 8},
              {k: 'u2', s: col(QUARK, '\\mathrm{u}'), at: first + 14},
              {k: 'p2', s: '+', at: first + 22},
              {k: 'd', s: col(QUARK, '\\mathrm{d}'), at: first + 28},
              {k: 'to', s: '\\to', at: made},
              {k: 'p', s: col(PROTON, 'p^{+}'), at: made + 6},
            ],
          },
        ]}
        rings={[{k: 'p', at: made + 22, color: PROTON, stage: 0}]}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the dot that rides time: its log-time at each frame
const riderL = (frame: number) => {
  const birth = ci(frame, [cf('birth.first'), cf('birth.first') + 1], [LMIN, LMIN]);
  const fog = ci(frame, [cf('fog.years'), cf('fog.drift') + 6], [LMIN, L380K]); // linear in log time, so the readout never stalls
  const now = ci(frame, [cf('you.carry'), cf('you.first')], [L380K, LMAX], EASE_IO);
  if (frame < cf('fog.years')) return birth;
  if (frame < cf('you.carry')) return fog;
  return now;
};

const fmtYears = (l: number) => {
  if (l < 0) return `10^{${Math.round(l)}}\\,\\text{s}`;
  if (l < LYR) return `${Math.max(1, Math.round(10 ** l)).toLocaleString('en-US')}\\,\\text{s}`.replace(/,/g, '{,}');
  const y = 10 ** l / 3.156e7;
  const r = l >= L380K - 0.001 ? 380000 : Number(y.toPrecision(2));
  return `${Math.round(r).toLocaleString('en-US').replace(/,/g, '{,}')}\\,\\text{yr}`;
};

const TimeAxis: React.FC = () => {
  const frame = useCurrentFrame();
  const s = sf('birth');
  const a = ci(frame, [s, s + 10], [0, 1]);
  if (a <= 0) return null;
  const draw = ci(frame, [s, s + 20], [0, 1], EASE_OUT);
  const l = riderL(frame);
  const x = ax(l);
  const marker = ci(frame, [cf('birth.first'), cf('birth.first') + 8], [0, 1], EASE_POP);
  const brace = ci(frame, [cf('you.first'), cf('you.first') + 20], [0, 1], EASE_OUT);
  const ticks: [number, string, number][] = [
    [LMIN, '10^{-6}\\,\\text{s}', 0],
    [0, '1\\,\\text{s}', 1],
    [LYR, '1\\,\\text{yr}', 0],
    [L380K, '380{,}000\\,\\text{yr}', 1],
    [LMAX, '13.8\\,\\text{Gyr}', 0],
  ];
  return (
    <AbsoluteFill style={{opacity: a}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <line x1={AX0} y1={AXY} x2={lerp(AX0, AX1 + 30, draw)} y2={AXY} stroke={CHALK} strokeOpacity={0.4} strokeWidth={2} />
        <path d={`M ${AX1 + 30} ${AXY} l -14 -8 l 0 16 z`} fill={CHALK} fillOpacity={0.4 * ci(draw, [0.9, 1], [0, 1])} />
        {ticks.map(([tl], i) => (
          <line key={i} x1={ax(tl)} x2={ax(tl)} y1={AXY - 10} y2={AXY + 10} stroke={CHALK} strokeOpacity={0.4 * ci(frame, [s + 6 + i * 3, s + 12 + i * 3], [0, 1])} strokeWidth={2} />
        ))}
        {/* brace over the whole axis: the age */}
        {brace > 0 ? (
          <path
            d={`M ${AX0} ${AXY - 46} q 0 -22 22 -22 L ${(AX0 + AX1) / 2 - 22} ${AXY - 68} q 22 0 22 -22 q 0 22 22 22 L ${AX1 - 22} ${AXY - 68} q 22 0 22 22`}
            fill="none"
            stroke={HYD}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - brace}
          />
        ) : null}
        {/* the rider: where in time we are */}
        <line x1={x} x2={x} y1={AXY - 22 * marker} y2={AXY + 22 * marker} stroke={HYD} strokeWidth={4} />
        <circle cx={x} cy={AXY} r={9 * marker} fill={HYD} />
      </svg>
      {ticks.map(([tl, lab, row], i) => (
        <div
          key={i}
          style={{position: 'absolute', left: ax(tl), top: AXY + (row ? 82 : 40), translate: i === ticks.length - 1 ? '-70% -50%' : '-50% -50%', fontSize: 30, color: CHALK, opacity: 0.7 * ci(frame, [s + 8 + i * 3, s + 16 + i * 3], [0, 1])}}
          dangerouslySetInnerHTML={{__html: tex(lab)}}
        />
      ))}
      <Tex s="t" x={AX1 + 50} y={AXY - 2} size={40} at={s + 10} />
      <Tex s={`13.8\\,\\text{Gyr}`} x={(AX0 + AX1) / 2} y={AXY - 118} size={56} at={cf('you.first') + 10} color={HYD} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- fog + catch: the cooling curve T(t)
const CURVE_STEPS = 120;
const curvePath = (l1: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= CURVE_STEPS; i++) {
    const l = LMIN + ((l1 - LMIN) * i) / CURVE_STEPS;
    pts.push(`${i ? 'L' : 'M'} ${ax(l).toFixed(1)} ${curveY(l).toFixed(1)}`);
  }
  return pts.join(' ');
};

const Graph: React.FC = () => {
  const frame = useCurrentFrame();
  const s = sf('fog');
  const e = sf('you') + 6;
  const a = fade(frame, s - 4, e) * ci(frame, [cf('catch.proton'), cf('catch.proton') + 14], [1, 0.45]);
  if (a <= 0) return null;
  const yDraw = ci(frame, [s, s + 16], [0, 1], EASE_OUT);
  const cool = cf('catch.cool');
  const l = Math.min(riderL(frame), L380K);
  const lCurve = frame < cool ? l : ci(frame, [cool + 6, cool + 40], [L380K, LMAX], EASE_IO);
  const t = frame / FPS;
  // the fog: everything before 380,000 yr is opaque; light scatters off free electrons
  const fogA = ci(frame, [cf('fog.drift'), cf('fog.drift') + 14], [0, 1]) * ci(frame, [cool + 4, cool + 24], [1, 0]);
  const glow = ci(frame, [cf('fog.glow'), cf('fog.glow') + 20], [0, 1]);
  const x380 = ax(L380K);
  const dash = ci(frame, [cool, cool + 16], [0, 1], EASE_OUT);
  const flash = ci(frame, [cool + 10, cool + 30], [0, 1]);
  return (
    <AbsoluteFill style={{opacity: a}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {fogA > 0 ? (
          <g opacity={fogA}>
            <rect x={AX0} y={GTOP - 20} width={x380 - AX0} height={AXY - GTOP + 8} fill={CHALK} fillOpacity={0.06 + 0.05 * glow} />
            {/* photons: short zig-zags that keep changing direction */}
            {new Array(14).fill(0).map((_, i) => {
              const px = AX0 + 30 + ((i * 97 + t * 60) % (x380 - AX0 - 60));
              const py = GTOP + 30 + ((i * 151) % 420) + 20 * noise2D('py', i, t * 0.8);
              const ang = noise2D('pa', i, Math.floor(t * 4 + i) * 0.37) * Math.PI;
              return (
                <path key={i} d={`M ${px} ${py} l ${14 * Math.cos(ang)} ${14 * Math.sin(ang)} l ${10 * Math.cos(ang + 1.2)} ${10 * Math.sin(ang + 1.2)} l ${14 * Math.cos(ang)} ${14 * Math.sin(ang)}`} fill="none" stroke={CHALK} strokeOpacity={0.55} strokeWidth={2} />
              );
            })}
            {/* protons drifting */}
            {new Array(7).fill(0).map((_, i) => (
              <circle key={i} cx={AX0 + 40 + ((i * 83 + t * 18) % (x380 - AX0 - 80))} cy={GTOP + 60 + ((i * 67) % 380) + 26 * noise2D('dy', i, t * 0.4)} r={10} fill={PROTON} fillOpacity={0.5} stroke={PROTON} strokeWidth={2} />
            ))}
          </g>
        ) : null}
        <line x1={AX0} y1={AXY} x2={AX0} y2={lerp(AXY, GTOP - 30, yDraw)} stroke={CHALK} strokeOpacity={0.4} strokeWidth={2} />
        <path d={curvePath(Math.max(LMIN + 0.01, lCurve))} fill="none" stroke={TEMP} strokeWidth={4} strokeOpacity={ci(frame, [cf('fog.years'), cf('fog.years') + 4], [0, 1])} />
        {dash > 0 ? <line x1={AX0} y1={Y3K} x2={lerp(AX0, x380, dash)} y2={Y3K} stroke={TEMP} strokeWidth={2.5} strokeDasharray="12 10" /> : null}
        {dash > 0 ? <line x1={x380} y1={Y3K} x2={x380} y2={lerp(Y3K, AXY, dash)} stroke={CHALK} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="6 8" /> : null}
        {flash > 0 && flash < 1 ? <circle cx={x380} cy={Y3K} r={12 + 50 * flash} fill="none" stroke={TEMP} strokeOpacity={1 - flash} strokeWidth={3} /> : null}
        {frame >= cf('fog.years') ? <circle cx={ax(l)} cy={curveY(l)} r={10} fill={HYD} /> : null}
      </svg>
      <Tex s={col(TEMP, 'T')} x={AX0} y={GTOP - 62} size={52} at={s + 8} out={cf('catch.proton') - 6} />
      <Tex s={col(TEMP, '3{,}000\\,\\text{K}')} x={AX0 + 18} y={Y3K - 36} size={40} at={cool + 4} anchor="left" />
      <div style={{position: 'absolute', left: AX0 + 22, top: AXY - 52, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: CHALK, opacity: 0.75 * fogA}}>opaque</div>
    </AbsoluteFill>
  );
};

// the live readout over the curve: t counts up the log axis
const Readout: React.FC = () => {
  const frame = useCurrentFrame();
  const s = cf('fog.years');
  const a = fade(frame, s - 2, cf('catch.proton') - 10);
  if (a <= 0) return null;
  const l = riderL(frame);
  return (
    <div style={{position: 'absolute', left: 540, top: 470, translate: '-50% -50%', fontSize: 92, color: CHALK, opacity: a, whiteSpace: 'nowrap'}} dangerouslySetInnerHTML={{__html: tex(`t = ${fmtYears(l)}`)}} />
  );
};

// ---------------------------------------------------------------- catch + you: the atom, then the water molecule
const ATX = 540;
const ATY = 400;
const Atom: React.FC = () => {
  const frame = useCurrentFrame();
  const p0 = cf('catch.proton');
  const cc = cf('catch.catch');
  const hy = cf('catch.hydrogen');
  const water = cf('you.water');
  const inside = cf('you.inside');
  const a = fade(frame, p0 - 4, inside);
  if (a <= 0) return null;
  const t = frame / FPS;
  // the electron spirals in from upper right and settles on the orbit at "caught"
  const R = 130;
  const inP = ci(frame, [p0 + 8, cc], [0, 1], EASE_IO);
  const ang = -0.6 + 7.5 * inP + (frame > cc ? (frame - cc) * 0.16 : 0);
  const r = lerp(320, R, inP);
  const shrink = ci(frame, [cf('you.hydrogen'), cf('you.hydrogen') + 20], [1, 0], EASE_IO); // the atom collapses to one H ball
  const ex = ATX + r * Math.cos(ang) * shrink;
  const ey = ATY + r * Math.sin(ang) * shrink * 0.9;
  const isH = ci(frame, [hy, hy + 8], [0, 1]);
  const pPop = springAt(frame, p0, FPS, 0.8, 16);
  const flash = ci(frame, [cc, cc + 16], [0, 1]);
  // water: O in the middle, H at 104.5°; this H glides to the left slot, the other pops in
  const wP = springAt(frame, water - 4, FPS, 0.8, 14);
  const bond = 104.5 / 2;
  const L = 150;
  const hL = [ATX - L * Math.sin((bond * Math.PI) / 180), ATY + 20 + L * Math.cos((bond * Math.PI) / 180)];
  const hR = [ATX + L * Math.sin((bond * Math.PI) / 180), ATY + 20 + L * Math.cos((bond * Math.PI) / 180)];
  const hx = lerp(ATX, hL[0], wP);
  const hyy = lerp(ATY, hL[1], wP);
  const bob = 6 * Math.sin(t * 2);
  const sway = Math.min(1, wP) * 7 * Math.sin(t * 1.7); // the molecule rocks on its bonds
  const asH = frame >= cf('you.hydrogen') + 10;
  return (
    <AbsoluteFill style={{opacity: a, rotate: `${sway.toFixed(2)}deg`, transformOrigin: `${ATX}px ${ATY + 20}px`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {/* orbit */}
        <circle cx={ATX} cy={ATY} r={R * shrink} fill="none" stroke={isH > 0 ? HYD : CHALK} strokeOpacity={0.25 + 0.5 * isH} strokeWidth={2} strokeDasharray="8 8" opacity={ci(frame, [cc - 10, cc], [0, 1])} />
        {flash > 0 && flash < 1 ? <circle cx={ex} cy={ey} r={18 + 50 * flash} fill="none" stroke={ELECTRON} strokeOpacity={1 - flash} strokeWidth={3} /> : null}
        {/* water: O and the second H */}
        {wP > 0.01 ? (
          <g>
            <line x1={ATX} y1={ATY + 20} x2={hx} y2={hyy} stroke={CHALK} strokeOpacity={0.5 * Math.min(1, wP)} strokeWidth={3} />
            <line x1={ATX} y1={ATY + 20} x2={lerp(ATX, hR[0], wP)} y2={lerp(ATY + 20, hR[1], wP)} stroke={CHALK} strokeOpacity={0.5 * Math.min(1, wP)} strokeWidth={3} />
            <circle cx={ATX} cy={ATY + 20 + bob * 0.3} r={74 * Math.min(1.1, wP)} fill={OXY} fillOpacity={0.4} stroke={OXY} strokeWidth={3} />
            <circle cx={lerp(ATX, hR[0], wP)} cy={lerp(ATY + 20, hR[1], wP)} r={42 * Math.min(1.1, wP)} fill={HYD} fillOpacity={0.5} stroke={HYD} strokeWidth={3} />
          </g>
        ) : null}
        {/* the proton, which becomes the H ball */}
        <circle cx={hx} cy={hyy + bob * 0.5} r={lerp(42, 56, shrink) * pPop} fill={asH ? HYD : PROTON} fillOpacity={0.45} stroke={asH ? HYD : PROTON} strokeWidth={3} />
        {/* the electron */}
        {frame >= p0 + 8 && shrink > 0.02 ? <circle cx={ex} cy={ey} r={17} fill={ELECTRON} fillOpacity={0.6} stroke={ELECTRON} strokeWidth={3} /> : null}
      </svg>
      <div style={{position: 'absolute', left: hx, top: hyy + bob * 0.5, translate: '-50% -54%', fontSize: 50, color: CHALK, opacity: ci(frame, [p0 + 4, p0 + 10], [0, 1])}} dangerouslySetInnerHTML={{__html: tex(asH ? '\\mathrm{H}' : 'p^{+}')}} />
      {wP > 0.3 ? (
        <>
          <div style={{position: 'absolute', left: ATX, top: ATY + 20, translate: '-50% -54%', fontSize: 58, color: CHALK}} dangerouslySetInnerHTML={{__html: tex('\\mathrm{O}')}} />
          <div style={{position: 'absolute', left: hR[0], top: hR[1], translate: '-50% -54%', fontSize: 50, color: CHALK, opacity: ci(wP, [0.3, 0.8], [0, 1])}} dangerouslySetInnerHTML={{__html: tex('\\mathrm{H}')}} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

const Reaction: React.FC = () => {
  const p0 = cf('catch.proton');
  const cc = cf('catch.catch');
  const hy = cf('catch.hydrogen');
  const yh = cf('you.hydrogen');
  const water = cf('you.water');
  return (
    <Formula
      y={690}
      size={92}
      out={cf('you.inside')}
      stages={[
        {
          at: p0,
          terms: [
            {k: 'p', s: col(PROTON, 'p^{+}'), at: p0 + 4},
            {k: 'plus', s: '+', at: cc - 6},
            {k: 'e', s: col(ELECTRON, 'e^{-}'), at: cc},
            {k: 'to', s: '\\to', at: hy - 4},
            {k: 'H', s: col(HYD, '\\mathrm{H}'), at: hy},
          ],
        },
        {
          at: yh,
          terms: [
            {k: '2', s: col(HYD, '2'), at: yh + 12},
            {k: 'H', s: col(HYD, '\\mathrm{H}')},
            {k: 'plus2', s: '+', at: yh + 18},
            {k: 'O', s: col(OXY, '\\mathrm{O}'), at: yh + 24},
            {k: 'to', s: '\\to'},
            {k: 'w', s: `${col(HYD, '\\mathrm{H}_2')}${col(OXY, '\\mathrm{O}')}`, at: water},
          ],
        },
      ]}
      rings={[
        {k: 'H', at: hy + 10, color: HYD, stage: 0},
        {k: 'w', at: water + 16, color: CHALK, stage: 1},
      ]}
    />
  );
};

// ---------------------------------------------------------------- you: the grid returns, and the age is the whole axis
const Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const inside = cf('you.inside');
  const carry = cf('you.carry');
  const firstC = cf('you.first');
  const endN = cf('end.number');
  const a = ci(frame, [inside, inside + 12], [0, 1]);
  if (a <= 0) return null;
  const push = ci(frame, [inside, MATH_FRAMES], [1, 1.04]);
  return (
    <AbsoluteFill style={{opacity: a}}>
      <div style={{position: 'absolute', inset: 0, scale: String(push), transformOrigin: '540px 600px'}}>
        <GridDots cx={540} top={290} cell={54} r={19} inAt={inside - 20} fillAt={inside + 2} a={1} />
      </div>
      <Tex s={`62\\%\\ \\text{of your atoms are}\\ ${col(HYD, '\\mathrm{H}')}`} x={540} y={895} size={54} at={inside + 16} />
      <Formula
        y={1035}
        size={70}
        out={MATH_FRAMES + 20}
        stages={[
          {
            at: carry,
            terms: [
              {k: 'age', s: `\\text{age}(${col(HYD, '\\mathrm{H}')})`, at: carry},
              {k: 'eq', s: '=', at: carry + 10},
              {k: 'num', s: '13.8 \\times 10^{9}\\,\\text{yr}', at: firstC},
            ],
          },
        ]}
        rings={[{k: 'num', at: endN, color: HYD, stage: 0}]}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- captions: chalk sans, keywords in their symbol color
const KEY: Record<string, string> = {protons: PROTON, proton: PROTON, electron: ELECTRON, hydrogen: HYD, water: OXY};
const MathCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const chunks = React.useMemo(() => captionChunks(K.lines), []);
  const active = chunks.find((c) => t >= c.start && t < c.end);
  if (!active) return null;
  const local = frame - Math.round(active.start * FPS);
  const words = active.text.split(' ');
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1450, height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: ci(local, [0, 4], [0, 1])}}>
      <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 54, color: CHALK, whiteSpace: 'nowrap', translate: `0 ${ci(local, [0, 6], [10, 0], EASE_OUT)}px`}}>
        {words.map((w, i) => (
          <span key={i} style={{color: KEY[w.toLowerCase().replace(/[^a-z]/g, '')] ?? CHALK}}>
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

export const SampleMath: React.FC = () => {
  const frame = useCurrentFrame();
  // a very slow drift of the whole board, so no beat is ever still
  const dx = 7 * Math.sin((frame / FPS) * 0.55);
  const dy = 5 * Math.cos((frame / FPS) * 0.43);
  return (
    <AbsoluteFill style={{backgroundColor: BG}}>
      <AbsoluteFill style={{translate: `${dx.toFixed(2)}px ${dy.toFixed(2)}px`}}>
        <Hook />
        <Birth />
        <Graph />
        <TimeAxis />
        <Readout />
        <Atom />
        <Reaction />
        <Finale />
      </AbsoluteFill>
      <MathCaptions />
      <Audio name="Mix" src={staticFile('audio/samples/math/mix.wav')} />
    </AbsoluteFill>
  );
};
