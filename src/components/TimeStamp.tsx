import React from 'react';
import {AbsoluteFill, Easing, interpolateColors, useCurrentFrame} from 'remotion';
import {ci, EASE_IO, EASE_OUT} from '../lib/anim';
import {C, SANS, SERIF} from '../theme';
import {FPS, TL} from '../timeline';

// "Time since the Big Bang" — the film's one persistent piece of information (top, under the platform UI).
const YEAR = 3.156e7;
const S = (id: string) => TL.scenes.find((s) => s.id === id)!;
const cue = (n: keyof typeof TL.cues) => TL.cues[n];

const SUP: Record<string, string> = {'-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'};
const sup = (s: string) => s.split('').map((ch) => SUP[ch] ?? ch).join('');
const plural = (n: number, unit: string) => `${n.toLocaleString('en-US')} ${unit}${n === 1 ? '' : 's'}`;

/** Human-readable cosmic time for a value in seconds. */
export const fmtCosmic = (sec: number): string => {
  const yr = sec / YEAR;
  if (yr >= 1e9) return `${(yr / 1e9).toFixed(1)} billion years`;
  if (yr >= 1e6) return `${Math.round(yr / 1e6)} million years`;
  if (yr >= 1) return plural(Math.round(yr), 'year');
  if (sec >= 86400) return plural(Math.round(sec / 86400), 'day');
  if (sec >= 3600) return plural(Math.round(sec / 3600), 'hour');
  if (sec >= 60) return plural(Math.round(sec / 60), 'minute');
  if (sec >= 1) return plural(Math.round(sec), 'second');
  if (sec >= 1e-6) return `${sec.toFixed(Math.min(6, Math.ceil(-Math.log10(sec))))} seconds`;
  return `10${sup(String(Math.round(Math.log10(Math.max(sec, 1e-40)))))} seconds`;
};

// count: interpolate in log space (default) or linearly (lin), with an easing curve
type Seg = {from: number; to: number; text?: string; count?: [number, number]; lin?: boolean; ease?: (x: number) => number; key: string};
const AGE = 13.8e9 * YEAR;
const GALAXY_ERA = 4e8 * YEAR; // the first galaxies formed a few hundred million years after the Big Bang
const EASE_IN = Easing.in(Easing.quad);
const SEGS: Seg[] = [
  // the rewind runs in two gears that match the picture: billions of years roll back while galaxies are still
  // on screen, and only once they melt into hot gas (rewind.melt) does the clock race down to 10^-32 s
  {from: S('rewind').start, to: cue('rewind.melt'), count: [AGE, GALAXY_ERA], lin: true, ease: EASE_IN, key: 'rewind'},
  {from: cue('rewind.melt'), to: S('rewind').end - 0.15, count: [GALAXY_ERA, 1e-32], ease: EASE_IN, key: 'rewind'},
  {from: S('rewind').end - 0.15, to: S('quarks').start, text: '10⁻³² seconds', key: 'infl'},
  {from: S('quarks').start, to: S('reactor').start, text: '0.000001 seconds', key: 'quark'},
  {from: S('reactor').start, to: cue('fog.count'), text: '3 minutes', key: 'bbn'},
  {from: cue('fog.count'), to: cue('fog.count') + 1.6, count: [180, 380000 * YEAR], key: 'fogc'},
  // the CMB scene is a flash-forward to today: the stamp steps aside (below) instead of jumping to "today" and back
  {from: cue('fog.count') + 1.6, to: S('stars').start, text: '380,000 years', key: 'rec'},
  {from: S('stars').start, to: cue('payoff.today'), text: '100 million years', key: 'stars'},
  {from: cue('payoff.today'), to: cue('payoff.today') + 1.4, count: [1e8 * YEAR, AGE], key: 'nowc'},
  {from: cue('payoff.today') + 1.4, to: S('end').end, text: '13.8 billion years', key: 'now'},
];

const valueAt = (t: number): {text: string; key: string} | null => {
  const s = SEGS.find((g) => t >= g.from && t < g.to);
  if (!s) return null;
  if (s.text) return {text: s.text, key: s.key};
  const [a, b] = s.count!;
  const x = ci(t, [s.from, s.to], [0, 1], s.ease ?? EASE_IO);
  const v = s.lin ? a + (b - a) * x : Math.pow(10, Math.log10(a) + (Math.log10(b) - Math.log10(a)) * x);
  return {text: fmtCosmic(v), key: s.key};
};

export const TimeStamp: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const now = valueAt(t);
  if (!now) return null;
  // flip animation when the segment changes: the first segment with this key (one key may span two segments)
  const seg = SEGS.find((g) => g.key === now.key)!;
  const local = (t - seg.from) * FPS;
  const prev = SEGS[SEGS.indexOf(seg) - 1];
  const contiguous = prev && Math.abs(prev.to - seg.from) < 0.01;
  const inY = contiguous ? ci(local, [0, 9], [28, 0], EASE_OUT) : ci(local, [0, 12], [20, 0], EASE_OUT);
  const inO = ci(local, [0, 8], [0, 1]);
  // legibility: ink while the universe is white-hot or orange, cream otherwise. Switched under the
  // rewind flash and at the reactor -> fog cut, never mid-scene (a half-way mix is unreadable).
  const ink = ci(t, [S('rewind').end - 0.75, S('rewind').end - 0.45], [0, 1]) * ci(t, [S('fog').start - 0.2, S('fog').start + 0.2], [1, 0]);
  const color = interpolateColors(ink, [0, 1], [C.cream, C.ink]);
  // the whole stamp fades out at the very end (the title takes over) and steps aside for the CMB flash-forward
  const endFade = ci(t, [TL.cues['end.title'] - 0.2, TL.cues['end.title'] + 0.3], [1, 0]);
  const aside = ci(t, [S('cmb').start - 0.3, S('cmb').start + 0.05], [0, 1]) * ci(t, [S('stars').start - 0.05, S('stars').start + 0.3], [1, 0]);
  if (aside >= 1) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity: endFade * (1 - aside)}}>
      <div style={{position: 'absolute', top: 214, left: 0, right: 0, textAlign: 'center'}}>
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: 24,
            letterSpacing: '0.16em',
            color,
            opacity: 0.72,
            textTransform: 'uppercase',
          }}
        >
          Time since the Big Bang
        </div>
        <div
          style={{
            marginTop: 6,
            fontFamily: SERIF,
            fontWeight: 900,
            fontSize: 62,
            color,
            translate: `0px ${inY}px`,
            opacity: inO,
            fontVariantNumeric: 'lining-nums tabular-nums',
          }}
        >
          {now.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
