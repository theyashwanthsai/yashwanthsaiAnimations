import {Audio} from '@remotion/media';
import {loadFont as loadAnton} from '@remotion/google-fonts/Anton';
import {loadFont as loadPlayfair} from '@remotion/google-fonts/PlayfairDisplay';
import {measureText} from '@remotion/layout-utils';
import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import tlJson from '../data/samples/kinetic.json';
import vo from '../data/samples/vo.json';
import {ci, EASE_OUT, springZ} from '../lib/anim';
import type {VoLine} from '../timeline';
import {makeClock} from './clock';

// Style sample: kinetic-type, Ink scheme. The narration is the picture: one phrase on screen at a time, a new layout
// every phrase, and each word lands on its own cue (kw.<phrase>.<word>, shared out from the phrase timings in
// docs/style-samples/beats-kinetic.mjs). Anton for everything, Playfair 900 italic for one word. Background and ink
// swap on every section turn; the accent marks at most one word a phrase. No glows, gradients or shadows.
const K = makeClock(tlJson, vo.lines as VoLine[]);
const FPS = K.fps;
export const KINETIC_FRAMES = K.tl.totalFrames;

const anton = loadAnton('normal', {weights: ['400'], subsets: ['latin']});
const playfair = loadPlayfair('italic', {weights: ['900'], subsets: ['latin']});
const HEAVY = anton.fontFamily;
const CONTRAST = playfair.fontFamily;

const INK = '#0E0E10';
const BONE = '#F4F1EA';
const ACCENT = '#FFD23F';
type Theme = 'ink' | 'paper' | 'accent';
const THEMES: Record<Theme, {bg: string; fg: string}> = {
  ink: {bg: INK, fg: BONE},
  paper: {bg: BONE, fg: INK},
  accent: {bg: ACCENT, fg: INK},
};
const SCENE_THEME: Record<string, Theme> = {hook: 'ink', birth: 'paper', fog: 'ink', catch: 'paper', you: 'ink'};

// ---------------------------------------------------------------- layouts as data
type Move = 'pop' | 'slam' | 'slide' | 'slideR' | 'drop' | 'rise' | 'count' | 'drift' | 'fog' | 'cool';
type Row = {words: string[]; moves: Move[]; w: number; accent?: number; serif?: number; max?: number};
type Phrase = {rows: Row[]; theme: Theme; align: 'left' | 'center'; punch?: number; times?: number[]};

/** A row: its words, one move for all of them or one per word, and the share of the 900 px safe width it fills. */
const r = (text: string, moves: string, w: number, o: {accent?: number; serif?: number; max?: number} = {}): Row => {
  const words = text.split(' ');
  const m = moves.split(' ') as Move[];
  return {words, moves: words.map((_, i) => m[Math.min(i, m.length - 1)]), w, ...o};
};

// one entry per caption phrase of the script, in order (vo.json), then the end card
const LAYOUT: Omit<Phrase, 'theme'>[] = [
  {align: 'left', rows: [r('MOST OF THE', 'pop', 0.62), r('ATOMS', 'slam', 1, {accent: 0})]},
  {align: 'center', rows: [r('IN YOUR', 'slide', 0.5), r('BODY', 'drop', 0.78, {accent: 0})]},
  {align: 'center', rows: [r('ARE', 'pop', 0.22), r('13.8', 'count', 0.9, {accent: 0, max: 520}), r('BILLION', 'slideR', 0.82)]},
  {align: 'left', punch: 1, rows: [r('YEARS', 'slide', 0.72), r('OLD.', 'slam', 0.9, {accent: 0, max: 560})]},
  {align: 'center', rows: [r('LET ME', 'rise', 0.46), r('explain.', 'rise', 0.88, {serif: 0})]},
  {align: 'left', rows: [r('IN ITS', 'drop', 0.4), r('FIRST', 'slide', 0.7), r('SECOND,', 'slam', 1, {accent: 0})]},
  {align: 'center', rows: [r('THE NEWBORN', 'slideR', 0.82), r('UNIVERSE', 'rise', 1)]},
  {align: 'center', punch: 1, rows: [r('MADE', 'pop', 0.46), r('PROTONS.', 'slam', 1, {accent: 0})]},
  {align: 'center', rows: [r('FOR', 'drop', 0.22), r('380,000', 'count', 1, {accent: 0}), r('YEARS,', 'slideR', 0.6)]},
  {align: 'left', rows: [r('THEY', 'pop', 0.34), r('DRIFTED', 'drift', 0.86)]},
  {align: 'center', rows: [r('THROUGH A', 'fog', 0.6), r('GLOWING', 'fog', 0.9), r('FOG.', 'fog', 0.72, {accent: 0})]},
  {align: 'left', rows: [r('THEN IT', 'slide', 0.46), r('COOLED,', 'cool', 0.72, {accent: 0})]},
  {align: 'center', rows: [r('AND EACH', 'pop', 0.6), r('PROTON', 'slam', 1, {accent: 0})]},
  {align: 'left', rows: [r('CAUGHT', 'slam', 0.86), r('AN ELECTRON:', 'slideR', 0.95)]},
  {align: 'center', punch: 0, rows: [r('HYDROGEN.', 'slam', 1, {accent: 0})]},
  {align: 'center', rows: [r('THAT', 'pop', 0.36), r('HYDROGEN', 'drop', 0.95)]},
  {align: 'left', rows: [r('IS IN EVERY', 'slide', 0.72), r('DROP OF', 'slide', 0.56), r('WATER', 'slam', 1, {accent: 0})]},
  {align: 'center', punch: 1, rows: [r('INSIDE', 'drop', 0.7), r('YOU.', 'slam', 0.9, {accent: 0, max: 620})]},
  {align: 'left', rows: [r("SO YOU'RE", 'slideR', 0.66), r('CARRYING', 'slide', 1)]},
  {align: 'center', rows: [r('A PIECE OF', 'pop', 0.86)]},
  {align: 'center', punch: 4, rows: [r('THE FIRST', 'rise', 0.6), r('SECOND', 'rise', 0.8), r('OF TIME.', 'slam', 1, {accent: 1})]},
  // the end card: not spoken; the hook's number comes back on the accent color
  {align: 'center', rows: [r('13.8', 'count', 0.86, {max: 500}), r('BILLION YEARS', 'pop', 0.95), r('OLD.', 'slam', 0.5)]},
];

// the narrator's phrases in order, with their scenes, from the shared voice
const SPOKEN = K.lines.flatMap((l) => l.chunks.map((c) => ({text: c.text, scene: l.scene})));
if (SPOKEN.length !== LAYOUT.length - 1) throw new Error(`kinetic: ${SPOKEN.length} phrases in the voice, ${LAYOUT.length - 1} layouts`);

const endFlip = K.cue('end.flip');
const PHRASES: Phrase[] = LAYOUT.map((p, i) => {
  const spoken = SPOKEN[i];
  const words = p.rows.flatMap((row) => row.words);
  if (spoken) {
    // the screen says exactly what the voice says
    const said = spoken.text.split(' ').map((w) => w.toUpperCase());
    if (words.map((w) => w.toUpperCase()).join(' ') !== said.join(' ')) throw new Error(`kinetic: phrase ${i} "${words.join(' ')}" is not "${spoken.text}"`);
    return {...p, theme: SCENE_THEME[spoken.scene], times: words.map((_, k) => K.cue(`kw.${i}.${k}`))};
  }
  return {...p, theme: 'accent', times: [endFlip, endFlip + 0.17, endFlip + 0.27, K.cue('end.old')]};
});
const starts = PHRASES.map((p) => Math.round(p.times![0] * FPS));

// ---------------------------------------------------------------- sizing
// 120 px margins, so the punch (1.08x) on top of the slow push keeps a word at least ~75 px from the edge
const SAFE_L = 120;
const SAFE_W = 840;
const CENTER_Y = 880;
const GAP = 0.2; // word gap, em
const TRACK = -0.02; // tracking, em
const LEADING = 0.94;
const ROW_GAP = 16; // px between rows, so a comma's tail never touches the row below

type Sized = {size: number; height: number};
const sizeRow = (row: Row): Sized => {
  let width = 0;
  row.words.forEach((w, i) => {
    const serif = row.serif === i;
    width += measureText({text: w, fontFamily: serif ? CONTRAST : HEAVY, fontWeight: serif ? '900' : '400', fontSize: 100, letterSpacing: `${TRACK}em`}).width / 100;
    if (row.accent === i) width += 0.16; // the accent box's padding
  });
  width += GAP * (row.words.length - 1);
  const size = Math.min(row.max ?? 440, (SAFE_W * row.w) / width);
  return {size, height: size * LEADING + ROW_GAP};
};

// ---------------------------------------------------------------- one word
const fmtCount = (target: string, p: number) => {
  const m = target.match(/^([\d.,]+)(.*)$/);
  if (!m) return target;
  const num = Number(m[1].replace(/,/g, ''));
  const dec = (m[1].split('.')[1] ?? '').length;
  return new Intl.NumberFormat('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: m[1].includes(',')}).format(num * p) + m[2];
};

const Word: React.FC<{text: string; move: Move; local: number; size: number; accent: boolean; serif: boolean; theme: Theme}> = ({
  text,
  move,
  local: l,
  size,
  accent,
  serif,
  theme,
}) => {
  const {fg} = THEMES[theme];
  let x = 0;
  let y = 0;
  let scale = 1;
  let opacity = ci(l, [0, 2], [0, 1]);
  let blur = 0;
  let spacing = TRACK;
  let shown = text;
  switch (move) {
    case 'pop':
      scale = ci(l, [0, 3, 6], [0.6, 1.06, 1]);
      break;
    case 'slam':
      scale = ci(l, [0, 3], [1.35, 1]);
      opacity = l >= 0 ? 1 : 0;
      x = l === 3 ? 6 : l === 4 ? -6 : 0;
      break;
    case 'slide':
      x = ci(l, [0, 5], [-70, 0], EASE_OUT);
      break;
    case 'slideR':
      x = ci(l, [0, 5], [70, 0], EASE_OUT);
      break;
    case 'drop':
      y = ci(l, [0, 5], [-60, 0], EASE_OUT);
      break;
    case 'rise':
      y = ci(l, [0, 6], [60, 0], EASE_OUT);
      break;
    case 'count':
      // pops in, counts up over 20 frames, then keeps growing slowly while the number is held (up to 8 %)
      scale = ci(l, [0, 3, 6], [0.8, 1.04, 1]) * ci(l, [20, 50], [1, 1.08]);
      shown = fmtCount(text, ci(l, [0, 20], [0, 1], EASE_OUT));
      break;
    case 'drift':
      // drifts in and never stops drifting
      x = ci(l, [0, 8], [-90, 0], EASE_OUT) + Math.max(0, l) * 0.7;
      y = Math.sin(Math.max(0, l) / 14) * 8;
      break;
    case 'fog':
      opacity = ci(l, [0, 14], [0, 1]);
      blur = ci(l, [0, 14], [18, 0]);
      scale = ci(l, [0, 14], [1.08, 1], EASE_OUT);
      // and keeps wavering, like something seen through fog
      x = Math.sin(Math.max(0, l) / 9) * 10;
      break;
    case 'cool':
      spacing = ci(l, [0, 18], [0.08, TRACK], EASE_OUT);
      break;
  }
  if (l < 0) opacity = 0;
  const box = accent && theme !== 'ink';
  return (
    <span
      style={{
        display: 'inline-block',
        position: 'relative',
        fontFamily: serif ? CONTRAST : HEAVY,
        fontStyle: serif ? 'italic' : 'normal',
        fontWeight: serif ? 900 : 400,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: `${spacing}em`,
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
        color: accent && !box ? ACCENT : fg,
        background: box ? ACCENT : undefined,
        padding: box ? `0 ${size * 0.08}px` : undefined,
        opacity,
        translate: `${x}px ${y}px`,
        scale: String(scale),
        filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
      }}
    >
      {shown}
    </span>
  );
};

// ---------------------------------------------------------------- one phrase
const PhraseView: React.FC<{p: Phrase; idx: number; frame: number}> = ({p, idx, frame}) => {
  const sized = React.useMemo(() => p.rows.map(sizeRow), [p]);
  const start = starts[idx];
  const next = idx + 1 < PHRASES.length ? starts[idx + 1] : KINETIC_FRAMES + 60;
  const times = p.times!;
  // row k's first word index, and its frame
  const firstIdx: number[] = [];
  let acc = 0;
  p.rows.forEach((row) => {
    firstIdx.push(acc);
    acc += row.words.length;
  });
  const wf = (k: number) => Math.round(times[k] * FPS);
  // stack: each row slides the block up as it arrives (spring, no overshoot, ~8 frames)
  const vis = p.rows.map((_, k) => springZ((frame - wf(firstIdx[k])) / FPS, 1, 34));
  const blockH = sized.reduce((s, z, k) => s + z.height * vis[k], 0);
  let top = CENTER_Y - blockH / 2;
  // the swap out: the phrase drops out over the 4 frames before the next one lands
  const out = ci(frame, [next - 4, next], [0, 1]);
  // slow push for the whole time the phrase is up, so nothing holds still
  const drift = 1 + 0.025 * (Math.max(0, frame - start) / FPS);
  // a long hold after the last word gets an underline that draws under the last row
  const lastF = wf(times.length - 1);
  const underline = next - lastF > 24 && idx < PHRASES.length - 1 ? ci(frame, [lastF + 14, lastF + 22], [0, 1], EASE_OUT) : 0;
  const {fg} = THEMES[p.theme];
  return (
    <AbsoluteFill style={{opacity: 1 - out, translate: `0px ${out * 40}px`, scale: String(drift), transformOrigin: `540px ${CENTER_Y}px`}}>
      {p.rows.map((row, k) => {
        const y = top;
        top += sized[k].height * vis[k];
        const last = k === p.rows.length - 1;
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: SAFE_L,
              width: SAFE_W,
              top: y - sized[k].size * (1 - LEADING) * 0.5 + ROW_GAP / 2,
              height: sized[k].size,
              display: 'flex',
              justifyContent: p.align === 'left' ? 'flex-start' : 'center',
              alignItems: 'center',
            }}
          >
            <div style={{position: 'relative', display: 'flex', gap: sized[k].size * GAP, alignItems: 'center'}}>
              {row.words.map((w, i) => (
                <Word
                  key={i}
                  text={w}
                  move={row.moves[i]}
                  local={frame - wf(firstIdx[k] + i)}
                  size={sized[k].size}
                  accent={row.accent === i}
                  serif={row.serif === i}
                  theme={p.theme}
                />
              ))}
              {last && underline > 0 ? (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: -sized[k].size * 0.05 - 26,
                    height: 16,
                    background: p.theme === 'accent' ? fg : ACCENT,
                    scale: `${underline} 1`,
                    transformOrigin: p.align === 'left' ? 'left center' : 'center center',
                  }}
                />
              ) : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- the film
/** Before the first word: an ink type cursor blinks on the accent where "MOST" will land, so frame 0 is never empty. */
const Cursor: React.FC<{frame: number}> = ({frame}) => {
  const z = sizeRow(PHRASES[0].rows[0]);
  return (
    <div
      style={{
        position: 'absolute',
        left: SAFE_L,
        top: CENTER_Y - z.size * 0.42,
        width: z.size * 0.16,
        height: z.size * 0.84,
        background: INK,
        opacity: Math.floor(frame / 4) % 2 === 0 ? 1 : 0.15,
      }}
    />
  );
};

const useFonts = () => {
  const [handle] = React.useState(() => delayRender('kinetic fonts'));
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    Promise.all([anton.waitUntilDone(), playfair.waitUntilDone()]).then(() => {
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);
  return ready;
};

export const SampleKinetic: React.FC = () => {
  const frame = useCurrentFrame();
  const ready = useFonts();
  // the active phrase: the last one whose first word has landed (the first one is up from frame 0)
  let idx = 0;
  for (let i = 0; i < starts.length; i++) if (frame >= starts[i]) idx = i;
  const p = PHRASES[idx];
  // punch: the whole frame zooms 1.0 -> 1.08 in 3 frames on the phrase's key word, back over 10
  const pf = p.punch !== undefined ? frame - Math.round(p.times![p.punch] * FPS) : -1;
  const punch = pf >= 0 ? ci(pf, [0, 3, 13], [1, 1.08, 1]) : 1;
  return (
    // the film opens on the accent and flips to ink on the first word
    <AbsoluteFill style={{backgroundColor: frame < starts[0] ? ACCENT : THEMES[p.theme].bg}}>
      {ready ? (
        <AbsoluteFill style={{scale: String(punch), transformOrigin: `540px ${CENTER_Y}px`}}>
          <PhraseView key={idx} p={p} idx={idx} frame={frame} />
          {frame < starts[0] ? <Cursor frame={frame} /> : null}
        </AbsoluteFill>
      ) : null}
      <Audio name="Mix" src={staticFile('audio/samples/kinetic/mix.wav')} />
    </AbsoluteFill>
  );
};
