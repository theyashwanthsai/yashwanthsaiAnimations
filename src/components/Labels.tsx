import React from 'react';
import {useSceneFrame} from './Scene';
import {ci, EASE_OUT, EASE_POP} from '../lib/anim';
import {C, SANS} from '../theme';

/**
 * Pill label (flat-cosmos skill): dark fill, 3 px yellow border, Inter 800 uppercase,
 * pointer line + dot to the thing it names. Pops in at `at` (scene frame).
 */
export const Pill: React.FC<{
  at: number;
  x: number;
  y: number;
  text: string;
  target?: {x: number; y: number};
  color?: string;
  size?: number;
  out?: number;
}> = ({at, x, y, text, target, color = C.yellow, size = 34, out}) => {
  const frame = useSceneFrame();
  const f = frame - at;
  if (f < 0) return null;
  const pop = ci(f, [0, 10], [0.55, 1], EASE_POP);
  const op = ci(f, [0, 5], [0, 1]) * (out !== undefined ? ci(frame, [out, out + 8], [1, 0]) : 1);
  const line = ci(f, [3, 12], [0, 1], EASE_OUT);
  return (
    <>
      {target ? (
        <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: op}}>
          <line
            x1={x}
            y1={y}
            x2={x + (target.x - x) * line}
            y2={y + (target.y - y) * line}
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <circle cx={target.x} cy={target.y} r={7 * line} fill={color} />
        </svg>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          translate: '-50% -50%',
          scale: String(pop),
          opacity: op,
          padding: `${size * 0.3}px ${size * 0.66}px`,
          borderRadius: 999,
          background: 'rgba(11,10,36,0.9)',
          border: `3px solid ${color}`,
          color,
          fontFamily: SANS,
          fontWeight: 800,
          fontSize: size,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </>
  );
};

/** Editorial source chip (editorial skill): boxed, uppercase, small. */
export const Chip: React.FC<{
  at: number;
  x: number;
  y: number;
  text: string;
  bg?: string;
  fg?: string;
  size?: number;
  align?: 'center' | 'left' | 'right';
  caps?: boolean;
}> = ({at, x, y, text, bg = C.ink, fg = C.cream, size = 24, align = 'center', caps = true}) => {
  const frame = useSceneFrame();
  const f = frame - at;
  if (f < 0) return null;
  const wipe = ci(f, [0, 8], [0, 100], EASE_OUT);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        translate: align === 'center' ? '-50% -50%' : align === 'right' ? '-100% -50%' : '0 -50%',
        padding: `${size * 0.32}px ${size * 0.55}px`,
        background: bg,
        color: fg,
        fontFamily: SANS,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: caps ? '0.08em' : '0.02em',
        textTransform: caps ? 'uppercase' : 'none',
        whiteSpace: 'nowrap',
        clipPath: `inset(0 ${100 - wipe}% 0 0)`,
      }}
    >
      {text}
    </div>
  );
};

/** Editorial highlight: a box wipes in left-to-right behind the words. */
export const HighlightText: React.FC<{
  at: number;
  children: React.ReactNode;
  bg?: string;
  fg?: string;
  size?: number;
  weight?: number;
  family?: string;
}> = ({at, children, bg = C.yellow, fg = C.ink, size = 56, weight = 800, family = SANS}) => {
  const frame = useSceneFrame();
  const f = frame - at;
  const wipe = ci(f, [0, 8], [0, 1], EASE_OUT);
  const textOp = ci(f, [2, 7], [0, 1]);
  return (
    <span style={{position: 'relative', display: 'inline-block', padding: `0 ${size * 0.22}px`}}>
      <span
        style={{
          position: 'absolute',
          inset: `${size * 0.06}px 0`,
          background: bg,
          scale: `${wipe} 1`,
          transformOrigin: 'left center',
        }}
      />
      <span
        style={{
          position: 'relative',
          color: fg,
          fontFamily: family,
          fontWeight: weight,
          fontSize: size,
          opacity: textOp,
        }}
      >
        {children}
      </span>
    </span>
  );
};
