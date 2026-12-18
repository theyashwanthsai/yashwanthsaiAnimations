import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ci} from '../lib/anim';
import {C, SANS} from '../theme';
import {FPS, VO} from '../timeline';

// Phrase-by-phrase captions (story-short-3d skill): white Inter 800, dark stroke, no box, no glow.
// They live in the caption band (y 1440-1580); scene graphics stay out of it.
type Chunk = {text: string; start: number; end: number};

const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  VO.lines.forEach((line, li) => {
    const nextLine = VO.lines[li + 1];
    line.chunks.forEach((c, ci2) => {
      const isLast = ci2 === line.chunks.length - 1;
      const holdEnd = isLast
        ? Math.min(line.end + 0.3, nextLine ? nextLine.start - 0.02 : line.end + 0.6)
        : line.chunks[ci2 + 1].start;
      out.push({text: c.text, start: c.start, end: holdEnd});
    });
  });
  return out;
})();

// One accent per idea: numbers and the story's key nouns turn yellow, everything else stays white.
const KEYWORDS = new Set(['proton', 'quarks', 'helium', 'electrons', 'atom', 'microwaves', 'stars', 'you', 'time']);
const isKeyword = (w: string) => /\d/.test(w) || KEYWORDS.has(w.toLowerCase().replace(/[^a-z]/g, ''));

// Every phrase on one line: estimated Inter 800 advance widths in em, rounded up so the estimate never
// under-sizes. No layout measuring at render time, so every frame renders the same.
const BASE = 66;
const MAX_W = 880;
const emWidth = (s: string) =>
  [...s].reduce(
    (a, ch) =>
      a + (ch === ' ' ? 0.3 : /[.,:;!?'’]/.test(ch) ? 0.34 : /[0-9]/.test(ch) ? 0.66 : /[mwMW]/.test(ch) ? 0.9 : /[iljtfrI]/.test(ch) ? 0.42 : 0.62),
    0,
  );
const fitSize = (s: string) => Math.min(BASE, Math.floor(MAX_W / emWidth(s)));

const Word: React.FC<{w: string}> = ({w}) => (
  <span style={{color: isKeyword(w) ? C.yellow : '#FFFFFF'}}>{w} </span>
);

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const active = CHUNKS.find((c) => t >= c.start && t < c.end);
  if (!active) return null;
  const f0 = Math.round(active.start * FPS);
  const local = frame - f0;
  const words = active.text.split(' ');
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 90,
          right: 90,
          top: 1440,
          height: 150,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: SANS,
            fontWeight: 800,
            fontSize: fitSize(active.text),
            lineHeight: 1.12,
            whiteSpace: 'nowrap',
            letterSpacing: '-0.01em',
            textAlign: 'center',
            color: '#FFFFFF',
            WebkitTextStroke: `12px ${C.night}`,
            paintOrder: 'stroke fill',
            textShadow: '0 5px 0 rgba(0,0,0,0.35)',
            scale: String(ci(local, [0, 4], [0.92, 1])),
            opacity: ci(local, [0, 3], [0, 1]),
          }}
        >
          {words.map((w, i) => (
            <Word key={i} w={w} />
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
