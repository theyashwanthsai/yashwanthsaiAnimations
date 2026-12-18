import React from 'react';
import {ci, springZ} from '../lib/anim';
import {emWidth} from '../lib/text';
import {C, SANS} from '../theme';
import {VoLine} from '../timeline';

// A character's speech bubble (flat-cosmos skill): cream box, ink outline, one flat drop shadow, a tail to the speaker.
// It pops out of the speaker 0.12 s before the line, shows each phrase on its voice time, and holds 0.35 s after the
// line ends. The box is sized for the whole line up front, so nothing reflows as words appear. Draw it inside an <svg>
// in 1080x1920 coordinates; (x, y) is the box center and `to` is where the tail points.
export const SpeechBubble: React.FC<{line: VoLine; t: number; x: number; y: number; to: {x: number; y: number}; size?: number}> = ({
  line,
  t,
  x,
  y,
  to,
  size = 46,
}) => {
  const tIn = line.start - 0.12;
  const tOut = line.end + 0.35;
  if (t < tIn || t > tOut + 0.2) return null;
  const pop = springZ(t - tIn, 0.55, 20);
  const out = ci(t, [tOut, tOut + 0.16], [1, 0]);
  const w = emWidth(line.text) * size + 56;
  const h = size * 1.3 + 28;
  const bottom = y + h / 2;
  // tail: a wedge from the bottom edge, leaning toward the speaker
  const bx = Math.max(x - w / 2 + 44, Math.min(x + w / 2 - 44, x + (to.x - x) * 0.5));
  const tail = `M ${bx - 20} ${bottom - 2} L ${to.x} ${to.y} L ${bx + 20} ${bottom - 2} Z`;
  const box = <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={30} />;
  const scale = pop * (0.9 + 0.1 * out);
  return (
    <g transform={`translate(${bx} ${bottom}) scale(${scale}) translate(${-bx} ${-bottom})`} opacity={Math.min(1, pop * 2.5) * out}>
      <g fill={C.ink} opacity={0.25} transform="translate(0 7)">
        {box}
        <path d={tail} />
      </g>
      <g fill={C.ink} stroke={C.ink} strokeWidth={8} strokeLinejoin="round">
        {box}
        <path d={tail} />
      </g>
      <g fill={C.cream}>
        {box}
        <path d={tail} />
      </g>
      <text x={x} y={y + size * 0.36} textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize={size} fill={C.ink}>
        {line.chunks.map((c, i) => (
          <tspan key={i} opacity={t >= c.start - 0.06 ? 1 : 0}>
            {c.text + (i < line.chunks.length - 1 ? ' ' : '')}
          </tspan>
        ))}
      </text>
    </g>
  );
};
