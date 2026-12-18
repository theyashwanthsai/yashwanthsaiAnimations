import {Audio} from '@remotion/media';
import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, interpolateColors, random, staticFile, useCurrentFrame} from 'remotion';
import {Grain} from '../components/Grain';
import {Chip} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import tlJson from '../data/samples/editorial.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_IO, EASE_OUT, EASE_POP, lerp, rnd, springAt} from '../lib/anim';
import {emWidth} from '../lib/text';
import {SANS, SERIF, SERIF_ITALIC} from '../theme';
import type {VoLine} from '../timeline';
import {Captions} from './Captions';
import {makeClock} from './clock';
import {Slot} from './Slot';

// Style sample 2 of 3: editorial-explainer, Newsprint scheme. The same story as an argument: every scene makes one
// claim and shows its evidence. Big sourced numbers, word-by-word type with a highlight box, photo cards (labelled
// illustrations), dashed red circles, a chapter card and a running timeline. Paper grain, no gloss, no glow.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const EDITORIAL_FRAMES = K.tl.totalFrames;

const PAPER = '#F2EEE4';
const INK = '#141414';
const HI = '#FFE14D';
const RED = '#E4322B';
const MUTED = '#5B5348';
const fmt = (v: number, d = 0) => new Intl.NumberFormat('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}).format(v);

// ---------------------------------------------------------------- devices
/** Highlight reveal: a yellow box wipes in left to right behind the words, over 8 frames. */
const Marker: React.FC<{at: number; size: number; family?: string; italic?: boolean; weight?: number; children: React.ReactNode}> = ({
  at,
  size,
  family = SANS,
  italic = false,
  weight = 800,
  children,
}) => {
  const f = useSceneFrame();
  const wipe = ci(f, [at, at + 8], [0, 1], EASE_OUT);
  return (
    <span style={{position: 'relative', display: 'inline-block', padding: `0 ${size * 0.14}px`}}>
      <span style={{position: 'absolute', left: 0, right: 0, top: size * 0.16, bottom: size * 0.04, background: HI, scale: `${wipe} 1`, transformOrigin: 'left center'}} />
      <span style={{position: 'relative', fontFamily: family, fontStyle: italic ? 'italic' : 'normal', fontWeight: weight, fontSize: size, color: INK, lineHeight: 1.12}}>
        {children}
      </span>
    </span>
  );
};

/** Dashed circle: a red dashed ellipse draws itself around the thing that matters, over 15 frames. */
const DashedCircle: React.FC<{id: string; at: number; cx: number; cy: number; rx: number; ry: number; rot?: number}> = ({id, at, cx, cy, rx, ry, rot = -6}) => {
  const f = useSceneFrame();
  const p = ci(f, [at, at + 15], [0, 1], EASE_OUT);
  if (p <= 0) return null;
  const tf = `rotate(${rot} ${cx} ${cy})`;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
      <defs>
        <mask id={`dc-${id}`} maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={tf} fill="none" stroke="#FFFFFF" strokeWidth={24} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
        </mask>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={tf} fill="none" stroke={RED} strokeWidth={7} strokeDasharray="24 15" strokeLinecap="round" mask={`url(#dc-${id})`} />
    </svg>
  );
};

/** Boxed label: black box, white uppercase Inter 800. */
const BoxLabel: React.FC<{at: number; x: number; y: number; text: string; size?: number; hi?: boolean}> = ({at, x, y, text, size = 30, hi = false}) => {
  const f = useSceneFrame();
  if (f < at) return null;
  const s = ci(f, [at, at + 8], [0.85, 1], EASE_POP);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: '-50% -50%',
        scale: String(s),
        opacity: ci(f, [at, at + 4], [0, 1]),
        padding: `${size * 0.28}px ${size * 0.5}px`,
        background: hi ? HI : INK,
        color: hi ? INK : '#FFFFFF',
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        clipPath: hi ? `inset(0 ${100 - ci(f, [at, at + 8], [0, 100], EASE_OUT)}% 0 0)` : undefined,
      }}
    >
      {text}
    </div>
  );
};

/** Photo card: a white border, a slight tilt, a black caption strip, a slow 20 px drift. The "photo" is a labelled illustration. */
const PhotoCard: React.FC<{at: number; cx: number; cy: number; w: number; h: number; tilt: number; len: number; caption: string; children: React.ReactNode}> = ({
  at,
  cx,
  cy,
  w,
  h,
  tilt,
  len,
  caption,
  children,
}) => {
  const f = useSceneFrame();
  const enter = ci(f, [at, at + 14], [0, 1], EASE_OUT);
  const drift = ci(f, [at, len], [-10, 10]);
  const B = 12;
  const STRIP = 54;
  const iw = w - 2 * B;
  const ih = h - 2 * B - STRIP;
  // uppercase runs wider than the Inter estimate: pad it, and shrink the type until the caption fits the strip
  const capSize = Math.min(22, Math.floor((iw - 36) / (emWidth(caption.toUpperCase()) * 1.1 + 0.06 * caption.length)));
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - w / 2 + drift,
        top: cy - h / 2 + (1 - enter) * 70,
        width: w,
        height: h,
        rotate: `${tilt}deg`,
        opacity: enter,
        background: '#FFFFFF',
        outline: '2px solid rgba(20,20,20,0.16)',
        padding: B,
        boxSizing: 'border-box',
      }}
    >
      <svg width={iw} height={ih} viewBox={`0 0 ${iw} ${ih}`} style={{display: 'block'}}>
        {children}
      </svg>
      <div
        style={{
          height: STRIP,
          background: INK,
          color: PAPER,
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: capSize,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          padding: '0 18px',
          whiteSpace: 'nowrap',
        }}
      >
        {caption}
      </div>
    </div>
  );
};

/** A paper panel that slides up over the scene: chapter card and end card. */
const Panel: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const f = useSceneFrame();
  if (f < at) return null;
  return (
    <AbsoluteFill style={{translate: `0px ${ci(f, [at, at + 9], [1920, 0], EASE_OUT)}px`, background: PAPER, borderTop: `3px solid ${INK}`}}>
      <AbsoluteFill style={{scale: String(ci(f, [at + 9, at + 170], [1, 1.035])), transformOrigin: '540px 900px'}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      <defs>
        <radialGradient id="ed-vig" cx="540" cy="900" r="1150" gradientUnits="userSpaceOnUse">
          <stop offset="0.55" stopColor={INK} stopOpacity="0" />
          <stop offset="1" stopColor={INK} stopOpacity="0.16" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#ed-vig)" />
    </svg>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- the running timeline: where we are since the Big Bang
const R = {x0: 130, x1: 950, y: 300};
const TICKS = [
  {x: 170, t: '1 sec'},
  {x: 430, t: '3 min'},
  {x: 690, t: '380,000 yr'},
  {x: 930, t: 'today'},
];
const Ruler: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const start = K.scene('birth').start;
  if (t < start - 0.1) return null;
  const wipe = ci(t, [start, start + 0.5], [0, 100], EASE_OUT);
  const out = ci(t, [K.cue('you.carry') - 0.3, K.cue('you.carry')], [1, 0]);
  const drop = ci(t, [K.cue('birth.first') + 0.5, K.cue('birth.first') + 0.8], [0, 1], EASE_POP);
  const x1 = ci(t, [K.cue('fog.years') - 0.1, K.cue('fog.years') + 0.5], [170, 690], EASE_IO);
  const mx = t < K.cue('you.hydrogen') ? x1 : ci(t, [K.cue('you.hydrogen'), K.cue('you.hydrogen') + 0.6], [690, 930], EASE_IO);
  return (
    <AbsoluteFill style={{opacity: out, clipPath: `inset(0 ${100 - wipe}% 0 0)`}}>
      <div style={{position: 'absolute', left: R.x0, top: R.y - 62, fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: '0.08em', color: INK}}>TIME SINCE THE BIG BANG</div>
      <div style={{position: 'absolute', left: R.x1, top: R.y - 58, translate: '-100% 0', fontFamily: SANS, fontWeight: 600, fontSize: 20, letterSpacing: '0.06em', color: MUTED}}>NOT TO SCALE</div>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <line x1={R.x0} y1={R.y} x2={R.x1} y2={R.y} stroke={INK} strokeWidth={4} />
        {TICKS.map((k) => (
          <line key={k.t} x1={k.x} y1={R.y - 11} x2={k.x} y2={R.y + 11} stroke={INK} strokeWidth={4} />
        ))}
        <g opacity={drop} transform={`translate(${mx} ${(1 - drop) * -30})`}>
          <path d={`M -16 ${R.y - 44} L 16 ${R.y - 44} L 0 ${R.y - 20} Z`} fill={RED} />
          <line x1={0} y1={R.y - 22} x2={0} y2={R.y + 18} stroke={RED} strokeWidth={5} />
        </g>
      </svg>
      {TICKS.map((k) => (
        <div key={k.t} style={{position: 'absolute', left: k.x, top: R.y + 22, translate: '-50% 0', fontFamily: SANS, fontWeight: 800, fontSize: 22, letterSpacing: '0.05em', textTransform: 'uppercase', color: Math.abs(k.x - mx) < 4 ? RED : INK}}>
          {k.t}
        </div>
      ))}
    </AbsoluteFill>
  );
};

// ======================================================================= HOOK
const HookScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('hook');
  const num = K.cueF('hook.number', 'hook');
  const yrs = K.cueF('hook.years', 'hook');
  const explain = K.cueF('hook.explain', 'hook');
  const words = ['Most', 'of', 'the', 'atoms', 'in', 'your', 'body'];
  const wordAt = words.map((_, i) => K.cueF(`hook.w${i}`, 'hook'));
  const count = ci(f, [num + 3, num + 27], [0, 13.8], EASE_OUT);
  const numIn = springAt(f, num, FPS, 0.8, 18);
  const Word = (i: number) => {
    const u = ci(f, [wordAt[i], wordAt[i] + 4], [0, 1], EASE_OUT);
    return (
      <span key={i} style={{display: 'inline-block', opacity: u, translate: `0px ${(1 - u) * 14}px`, marginRight: 22}}>
        {words[i]}
      </span>
    );
  };
  return (
    <AbsoluteFill style={{scale: String(ci(f, [0, len], [1, 1.03])), transformOrigin: '540px 800px'}}>
      <div style={{position: 'absolute', left: 120, top: 390, fontFamily: SANS, fontWeight: 800, fontSize: 80, lineHeight: 1.12, color: INK, letterSpacing: '-0.01em'}}>
        <div>{[0, 1, 2, 3].map(Word)}</div>
        <div>{[4, 5, 6].map(Word)}</div>
      </div>
      <Chip at={num} x={120} y={690} text="Planck 2018 · age of the universe" bg={INK} fg={PAPER} size={24} align="left" />
      {f >= num ? (
        <div style={{position: 'absolute', left: 108, top: 730, display: 'flex', alignItems: 'flex-end', gap: 24, opacity: Math.min(1, numIn * 1.4), translate: `0px ${(1 - numIn) * 40}px`}}>
          <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 270, lineHeight: 0.9, color: INK, fontVariantNumeric: 'lining-nums tabular-nums'}}>{count.toFixed(1)}</div>
          <div style={{fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 100, lineHeight: 1, color: INK, paddingBottom: 18}}>billion</div>
        </div>
      ) : null}
      {f >= num ? (
        <div style={{position: 'absolute', left: 104, top: 1010, opacity: ci(f, [num + 6, num + 14], [0, 1])}}>
          <Marker at={yrs} size={104} family={SERIF_ITALIC} italic weight={700}>
            years old.
          </Marker>
        </div>
      ) : null}
      <Panel at={explain}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 700, textAlign: 'center', fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 112, lineHeight: 1.05, color: INK}}>
          The oldest
          <br />
          part of you
        </div>
        <div style={{position: 'absolute', left: 540, top: 970, width: 280, height: 7, translate: '-50% 0', background: RED, scale: `${ci(f, [explain + 8, explain + 18], [0, 1], EASE_OUT)} 1`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1010, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 38, color: MUTED, opacity: ci(f, [explain + 12, explain + 20], [0, 1])}}>
          Where your hydrogen came from
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

// ======================================================================= BIRTH
// "In its first second, the newborn universe made protons." The photo card: three quarks snap into one proton.
const CARD1 = {cx: 540, cy: 860, w: 620, h: 600};
const Q_COL = [RED, HI, PAPER];
const Q_TXT = ['u', 'u', 'd'];
const BirthScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('birth');
  const newborn = K.cueF('birth.newborn', 'birth');
  const made = K.cueF('birth.made', 'birth');
  const iw = CARD1.w - 24;
  const ih = CARD1.h - 24 - 54;
  const c = {x: iw / 2, y: ih / 2};
  const g = f < made - 2 ? ci(f, [newborn, made - 2], [0, 0.82], EASE_IO) : 0.82 + 0.18 * springAt(f, made - 2, FPS, 0.5, 22);
  const ring = ci(f, [made, made + 10], [0, 1], EASE_OUT);
  return (
    <AbsoluteFill>
      <PhotoCard at={-4} {...CARD1} tilt={-2} len={len} caption="Illustration · three quarks, one proton">
        <rect width={iw} height={ih} fill="#1E1B26" />
        {new Array(9).fill(0).map((_, i) => {
          const x = rnd(`ebx${i}`, 40, iw - 40) + 30 * noise2D(`ebn${i}`, f * 0.03, 0);
          const y = rnd(`eby${i}`, 40, ih - 40) + 30 * noise2D(`ebm${i}`, 0, f * 0.03);
          return <circle key={i} cx={x} cy={y} r={14} fill={Q_COL[i % 3]} opacity={0.22 * (1 - ring * 0.6)} />;
        })}
        <circle cx={c.x} cy={c.y} r={150} fill="#FFFFFF" fillOpacity={0.06 * ring} stroke={PAPER} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ring} />
        {[0, 1, 2].map((k) => {
          const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3 + (1 - g) * 2;
          const hx = rnd(`eqx${k}`, 90, iw - 90) + 60 * noise2D(`eqn${k}`, f * 0.035, 0);
          const hy = rnd(`eqy${k}`, 90, ih - 90) + 60 * noise2D(`eqm${k}`, 0, f * 0.035);
          const x = lerp(hx, c.x + Math.cos(a) * 72, g);
          const y = lerp(hy, c.y + Math.sin(a) * 72, g);
          return (
            <g key={k}>
              <circle cx={x} cy={y} r={48} fill={Q_COL[k]} />
              <text x={x} y={y + 15} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={44} fill={k === 0 ? PAPER : INK}>
                {Q_TXT[k]}
              </text>
            </g>
          );
        })}
      </PhotoCard>
      <DashedCircle id="birth" at={made + 6} cx={540} cy={836} rx={228} ry={214} />
      <BoxLabel at={made + 15} x={540} y={1228} text="Proton" />
      <Chip at={newborn} x={540} y={420} text="≈ 1 microsecond · Particle Data Group" bg={INK} fg={PAPER} size={22} />
    </AbsoluteFill>
  );
};

// ======================================================================= FOG
const CARD2 = {cx: 540, cy: 1092, w: 600, h: 470};
const FogScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('fog');
  const years = K.cueF('fog.years', 'fog');
  const glow = K.cueF('fog.glow', 'fog');
  const count = ci(f, [years + 2, years + 26], [0, 380000], EASE_OUT);
  const iw = CARD2.w - 24;
  const ih = CARD2.h - 24 - 54;
  const t = f + 8;
  return (
    <AbsoluteFill>
      <Chip at={years} x={540} y={440} text="Planck 2018" bg={INK} fg={PAPER} size={24} />
      {f >= years ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontFamily: SERIF, fontWeight: 900, fontSize: 210, lineHeight: 1, color: INK, fontVariantNumeric: 'lining-nums tabular-nums', opacity: ci(f, [years, years + 6], [0, 1])}}>
          {fmt(count)}
        </div>
      ) : null}
      {f >= years ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 690, textAlign: 'center', opacity: ci(f, [years + 8, years + 16], [0, 1])}}>
          <span style={{fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 92, color: INK}}>years </span>
          <Marker at={glow} size={92} family={SERIF_ITALIC} italic weight={700}>
            of fog
          </Marker>
        </div>
      ) : null}
      <PhotoCard at={-2} {...CARD2} tilt={2} len={len} caption="Illustration · the glowing fog">
        <defs>
          {[
            ['ed-f1', '#FF9F45'],
            ['ed-f2', RED],
            ['ed-f3', '#D2457E'],
          ].map(([id, col]) => (
            <radialGradient key={id} id={id} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={col} stopOpacity="0.85" />
              <stop offset="1" stopColor={col} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <rect width={iw} height={ih} fill="#3A1410" />
        {new Array(7).fill(0).map((_, i) => (
          <ellipse key={i} cx={rnd(`efx${i}`, 0, iw) + 50 * Math.sin(t * 0.02 + i)} cy={rnd(`efy${i}`, 0, ih) + 20 * Math.cos(t * 0.017 + i)} rx={rnd(`efr${i}`, 140, 240)} ry={rnd(`efq${i}`, 90, 150)} fill={`url(#ed-f${(i % 3) + 1})`} />
        ))}
        {new Array(16).fill(0).map((_, i) => (
          <circle key={i} cx={rnd(`epx${i}`, 20, iw - 20) + 14 * noise2D(`epn${i}`, t * 0.02, 0)} cy={rnd(`epy${i}`, 20, ih - 20) + 14 * noise2D(`epm${i}`, 0, t * 0.02)} r={6} fill={PAPER} opacity={0.85} />
        ))}
        {new Array(6).fill(0).map((_, i) => {
          // light: short straight hops that keep changing direction (it scatters off loose electrons)
          const pts: string[] = [];
          let x = rnd(`ezx${i}`, 60, iw - 60);
          let y = rnd(`ezy${i}`, 60, ih - 60);
          const hops = Math.min(14, Math.floor(t / 6));
          pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
          for (let s = 0; s < hops; s++) {
            const a = random(`eza${i}-${s}`) * Math.PI * 2;
            x = Math.min(iw - 10, Math.max(10, x + Math.cos(a) * 34));
            y = Math.min(ih - 10, Math.max(10, y + Math.sin(a) * 34));
            pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
          }
          return <polyline key={i} points={pts.slice(-7).join(' ')} fill="none" stroke={HI} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />;
        })}
      </PhotoCard>
    </AbsoluteFill>
  );
};

// ======================================================================= CATCH
// "Then it cooled, and each proton caught an electron: hydrogen." Proton + electron = hydrogen.
const ROW = 830;
const CatchScene: React.FC = () => {
  const f = useSceneFrame();
  const cool = K.cueF('catch.cool', 'catch');
  const proton = K.cueF('catch.proton', 'catch');
  const caught = K.cueF('catch.catch', 'catch');
  const hyd = K.cueF('catch.hydrogen', 'catch');
  const pIn = springAt(f, proton, FPS, 0.8, 16);
  const eX = ci(f, [caught - 14, caught], [1150, 470], EASE_OUT);
  const hIn = springAt(f, caught + 4, FPS, 0.8, 16);
  const ph = (f - caught) * 0.12;
  const orbit = {rx: 128, ry: 48, rot: -15};
  const oa = (orbit.rot * Math.PI) / 180;
  const ox = orbit.rx * Math.cos(ph);
  const oy = orbit.ry * Math.sin(ph);
  const sign = (at: number) => ci(f, [at, at + 6], [0, 1]);
  const tIn = springAt(f, cool, FPS, 0.8, 18);
  return (
    <AbsoluteFill>
      <Chip at={cool} x={540} y={410} text="Planck 2018 · temperature then" bg={INK} fg={PAPER} size={24} />
      {f >= cool ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 445, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 22, opacity: Math.min(1, tIn * 1.4), translate: `0px ${(1 - tIn) * 36}px`}}>
          {/* the display serif has no ≈, so the sign is set in the sans */}
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 104, lineHeight: 1, paddingBottom: 26, color: interpolateColors(f, [cool + 4, cool + 40], [RED, INK])}}>≈</div>
          <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 184, lineHeight: 0.9, color: interpolateColors(f, [cool + 4, cool + 40], [RED, INK]), fontVariantNumeric: 'lining-nums tabular-nums'}}>3,000</div>
          <div style={{fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 80, lineHeight: 1, color: INK, paddingBottom: 12}}>kelvin</div>
        </div>
      ) : null}
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        {f >= proton ? (
          <g transform={`translate(205 ${ROW}) scale(${pIn})`}>
            <circle r={88} fill={RED} />
            <text y={22} textAnchor="middle" fontFamily={SERIF_ITALIC} fontStyle="italic" fontWeight={700} fontSize={70} fill={PAPER}>
              p⁺
            </text>
          </g>
        ) : null}
        <text x={355} y={ROW + 32} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={100} fill={INK} opacity={sign(proton + 6)}>
          +
        </text>
        {f >= caught - 14 ? (
          <g transform={`translate(${eX} ${ROW})`}>
            <circle r={34} fill={INK} />
            <text y={11} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={30} fill={PAPER}>
              e⁻
            </text>
          </g>
        ) : null}
        <text x={592} y={ROW + 32} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={100} fill={INK} opacity={sign(caught)}>
          =
        </text>
        {f >= caught + 4 ? (
          <g transform={`translate(815 ${ROW}) scale(${hIn})`}>
            <ellipse rx={orbit.rx} ry={orbit.ry} transform={`rotate(${orbit.rot})`} fill="none" stroke={INK} strokeWidth={4} />
            <circle r={62} fill={RED} />
            <text y={17} textAnchor="middle" fontFamily={SERIF_ITALIC} fontStyle="italic" fontWeight={700} fontSize={52} fill={PAPER}>
              p⁺
            </text>
            <circle cx={ox * Math.cos(oa) - oy * Math.sin(oa)} cy={ox * Math.sin(oa) + oy * Math.cos(oa)} r={17} fill={INK} />
          </g>
        ) : null}
      </svg>
      <BoxLabel at={proton + 4} x={205} y={1004} text="Proton" size={28} />
      <BoxLabel at={caught - 4} x={470} y={1004} text="Electron" size={28} />
      <BoxLabel at={hyd} x={815} y={1004} text="Hydrogen" size={34} hi />
      <DashedCircle id="catch" at={hyd + 6} cx={815} cy={ROW} rx={176} ry={122} rot={-4} />
    </AbsoluteFill>
  );
};

// ======================================================================= YOU
const CARD3 = {cx: 540, cy: 735, w: 520, h: 560};
const YouScene: React.FC = () => {
  const f = useSceneFrame();
  const len = K.sceneLen('you');
  const water = K.cueF('you.water', 'you');
  const inside = K.cueF('you.inside', 'you');
  const carry = K.cueF('you.carry', 'you');
  const first = K.cueF('you.first', 'you');
  const endNum = K.cueF('end.number', 'you');
  const grow = ci(f, [water, water + 20], [0, 1], EASE_OUT);
  const iw = CARD3.w - 24;
  const ih = CARD3.h - 24 - 54;
  const BX = 120;
  const BW = 840;
  const hW = BW * 0.62 * grow;
  const oW = BW * 0.38 * grow;
  const gx = iw / 2;
  return (
    <AbsoluteFill>
      <PhotoCard at={-2} {...CARD3} tilt={-1.5} len={len} caption="Illustration · water, H₂O">
        <rect width={iw} height={ih} fill="#DCE7EC" />
        <path d={`M ${gx - 120} 120 L ${gx - 92} 420 L ${gx + 92} 420 L ${gx + 120} 120 Z`} fill="#FFFFFF" fillOpacity={0.5} />
        <path d={`M ${gx - 111} 210 L ${gx - 92} 420 L ${gx + 92} 420 L ${gx + 111} 210 Z`} fill="#8FC1DA" />
        <ellipse cx={gx} cy={210} rx={111} ry={14} fill="#B5D8EA" />
        {new Array(7).fill(0).map((_, i) => {
          const period = 70 + 13 * i;
          const u = ((f + 300 + i * 23) % period) / period;
          return <circle key={i} cx={gx - 70 + i * 23 + 6 * Math.sin(f * 0.1 + i)} cy={lerp(405, 225, u)} r={4 + (i % 3)} fill="#FFFFFF" opacity={0.8 * ci(u, [0, 0.1, 0.85, 1], [0, 1, 1, 0])} />;
        })}
        <path d={`M ${gx - 120} 120 L ${gx - 92} 420 L ${gx + 92} 420 L ${gx + 120} 120`} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <line x1={gx - 88} y1={150} x2={gx - 70} y2={380} stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={0.7} />
      </PhotoCard>
      {f >= water ? (
        <>
          <div style={{position: 'absolute', left: BX, top: 1040, fontFamily: SANS, fontWeight: 800, fontSize: 24, letterSpacing: '0.08em', color: INK}}>ATOMS IN YOUR BODY, BY COUNT</div>
          <div style={{position: 'absolute', left: BX, top: 1105, width: hW, height: 92, background: HI, overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
            <span style={{paddingLeft: 22, fontFamily: SANS, fontWeight: 800, fontSize: 34, color: INK, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>HYDROGEN {Math.round(62 * grow)}%</span>
          </div>
          <div style={{position: 'absolute', left: BX + hW, top: 1105, width: oW, height: 92, background: INK, overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
            <span style={{paddingLeft: 22, fontFamily: SANS, fontWeight: 800, fontSize: 34, color: PAPER, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>OTHER {Math.round(38 * grow)}%</span>
          </div>
        </>
      ) : null}
      <Chip at={water + 20} x={BX} y={1264} text="Freitas, Nanomedicine (1999)" bg={INK} fg={PAPER} size={22} align="left" />
      <DashedCircle id="you" at={inside + 6} cx={BX + (BW * 0.62) / 2} cy={1151} rx={284} ry={68} rot={-2} />
      <Panel at={carry - 6}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 600, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 46, color: INK}}>You’re carrying a piece of</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 690, textAlign: 'center'}}>
          <Marker at={first} size={126} family={SERIF_ITALIC} italic weight={700}>
            the first second
          </Marker>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 850, textAlign: 'center', fontFamily: SERIF_ITALIC, fontStyle: 'italic', fontWeight: 700, fontSize: 126, color: INK, lineHeight: 1.12}}>of time.</div>
        <Chip at={endNum} x={540} y={1110} text="Planck 2018 · age of the universe" bg={INK} fg={PAPER} size={22} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 1150,
            textAlign: 'center',
            fontFamily: SERIF,
            fontWeight: 900,
            fontSize: 92,
            color: RED,
            opacity: ci(f, [endNum + 2, endNum + 10], [0, 1]),
            translate: `0px ${ci(f, [endNum + 2, endNum + 14], [24, 0], EASE_OUT)}px`,
          }}
        >
          13.8 billion years
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

// a 0.5 px film weave on the whole page, seeded per frame
const Weave: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{translate: `${(random(`wx${frame}`) - 0.5).toFixed(2)}px ${(random(`wy${frame}`) - 0.5).toFixed(2)}px`}}>{children}</AbsoluteFill>;
};

export const SampleEditorial: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: PAPER}}>
    <Weave>
      <Ruler />
      <Slot clock={K} id="hook" first mode="slide">
        <HookScene />
      </Slot>
      <Slot clock={K} id="birth" mode="slide">
        <BirthScene />
      </Slot>
      <Slot clock={K} id="fog" mode="slide">
        <FogScene />
      </Slot>
      <Slot clock={K} id="catch" mode="slide">
        <CatchScene />
      </Slot>
      <Slot clock={K} id="you" last mode="slide">
        <YouScene />
      </Slot>
      <Vignette />
      {/* the hook and the end card set the narration as type already, so captions run only between them */}
      <Captions lines={K.lines} fps={FPS} look="box" from={K.cue('hook.explain') - 0.05} until={K.cue('you.carry') - 0.05} />
    </Weave>
    <Grain opacity={0.1} />
    <Audio name="Mix" src={staticFile('audio/samples/editorial/mix.wav')} />
  </AbsoluteFill>
);

