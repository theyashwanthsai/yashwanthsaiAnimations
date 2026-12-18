import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ci, EASE_OUT} from '../lib/anim';
import {emWidth} from '../lib/text';
import {C, SANS} from '../theme';
import type {VoLine} from '../timeline';

// Phrase-by-phrase captions for the style samples, from the shared voice's phrase timings. They live in the caption
// band (y 1440-1580) and nothing else does. Two looks: 'stroke' (flat cosmos and 3D story: white Inter 800 with a
// dark stroke, no box, no glow) and 'box' (editorial: an ink box that wipes in left to right).
type Chunk = {text: string; start: number; end: number};

export const captionChunks = (lines: VoLine[]): Chunk[] => {
  const out: Chunk[] = [];
  lines.forEach((line, li) => {
    if (line.speaker) return;
    const next = lines[li + 1];
    line.chunks.forEach((c, k) => {
      const last = k === line.chunks.length - 1;
      const end = last ? Math.min(line.end + 0.3, next ? next.start - 0.02 : line.end + 0.6) : line.chunks[k + 1].start;
      out.push({text: c.text, start: c.start, end});
    });
  });
  return out;
};

const KEYWORDS = new Set(['protons', 'proton', 'hydrogen', 'electron', 'water', 'fog', 'time', 'you']);
const isKey = (w: string) => /\d/.test(w) || KEYWORDS.has(w.toLowerCase().replace(/[^a-z]/g, ''));

export const Captions: React.FC<{
  lines: VoLine[];
  fps: number;
  look: 'stroke' | 'box';
  /** captions run from `from` until `until` (s); outside that the picture already shows the narration as type */
  from?: number;
  until?: number;
  stroke?: string;
}> = ({lines, fps, look, from = 0, until = Infinity, stroke = C.night}) => {
  const frame = useCurrentFrame();
  const t = frame / fps;
  const chunks = React.useMemo(() => captionChunks(lines), [lines]);
  const active = t >= from && t < until ? chunks.find((c) => t >= c.start && t < c.end) : undefined;
  if (!active) return null;
  const local = frame - Math.round(active.start * fps);
  const words = active.text.split(' ');
  const size = Math.min(look === 'box' ? 56 : 66, Math.floor((look === 'box' ? 820 : 880) / emWidth(active.text)));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 90, right: 90, top: 1440, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        {look === 'stroke' ? (
          <div
            style={{
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.12,
              whiteSpace: 'nowrap',
              letterSpacing: '-0.01em',
              color: '#FFFFFF',
              WebkitTextStroke: `12px ${stroke}`,
              paintOrder: 'stroke fill',
              textShadow: '0 5px 0 rgba(0,0,0,0.35)',
              scale: String(ci(local, [0, 4], [0.92, 1])),
              opacity: ci(local, [0, 3], [0, 1]),
            }}
          >
            {words.map((w, i) => (
              <span key={i} style={{color: isKey(w) ? C.yellow : '#FFFFFF'}}>
                {w}{' '}
              </span>
            ))}
          </div>
        ) : (
          <div
            style={{
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: size,
              lineHeight: 1.1,
              whiteSpace: 'nowrap',
              padding: `${size * 0.2}px ${size * 0.38}px`,
              background: '#141414',
              color: '#F2EEE4',
              clipPath: `inset(0 ${100 - ci(local, [0, 6], [0, 100], EASE_OUT)}% 0 0)`,
            }}
          >
            {words.map((w, i) => (
              <span key={i} style={{color: /\d/.test(w) ? '#FFE14D' : '#F2EEE4'}}>
                {w}
                {i < words.length - 1 ? ' ' : ''}
              </span>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
