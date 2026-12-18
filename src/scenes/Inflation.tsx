import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Glow} from '../components/Art';
import {Chip} from '../components/Labels';
import {useSceneFrame} from '../components/Scene';
import {ci, EASE_OUT, springAt} from '../lib/anim';
import {C, SANS, SERIF} from '../theme';
import {cueF, FPS} from '../timeline';

// INFLATION — "In the very first instant, space itself stretched a hundred trillion trillion times."
// The grid IS space (a purposeful grid): its spacing grows exponentially; specks of noise become seeds.
const CXI = 540;
const CYI = 820;
const ZEROS = '100,000,000,000,000,000,000,000,000';

export const Inflation: React.FC = () => {
  const f = useSceneFrame();
  const st = cueF('inflation.stretch', 'inflation');
  const num = cueF('inflation.number', 'inflation');
  const zeros = cueF('inflation.zeros', 'inflation');

  // exponential stretch: spacing 9 px -> ~900 px over 26 frames (x100 on screen standing in for x10^26)
  const p = ci(f, [st, st + 26], [0, 1], EASE_OUT);
  const spacing = 9 * Math.pow(10, 2 * p);
  const radius = 46 * Math.pow(10, 1.8 * p);
  const lines: React.ReactNode[] = [];
  const n = Math.ceil(Math.min(radius, 1200) / spacing) + 1;
  for (let k = -n; k <= n; k++) {
    const o = k * spacing;
    lines.push(<line key={`v${k}`} x1={CXI + o} y1={CYI - radius} x2={CXI + o} y2={CYI + radius} />);
    lines.push(<line key={`h${k}`} x1={CXI - radius} y1={CYI + o} x2={CXI + radius} y2={CYI + o} />);
  }
  const seedPulse = 1 + 0.06 * Math.sin(f * 0.3);
  const numIn = springAt(f, num, FPS, 0.8, 18);
  const nZeros = Math.floor(ci(f, [zeros, zeros + 26], [0, ZEROS.length]));
  const gridOpacity = ci(f, [num - 6, num + 10], [0.55, 0.22]);

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <clipPath id="infl-clip">
            <circle cx={CXI} cy={CYI} r={radius} />
          </clipPath>
        </defs>
        <Glow x={CXI} y={CYI} r={radius * 2.6 + 120} color="white" opacity={0.9} />
        <g clipPath="url(#infl-clip)" stroke="#C2411F" strokeWidth={ci(p, [0, 1], [1.2, 3])} opacity={gridOpacity}>
          {lines}
        </g>
        <circle cx={CXI} cy={CYI} r={radius * seedPulse} fill="none" stroke="#E8663A" strokeWidth={3} opacity={ci(p, [0, 0.4], [0.9, 0])} />
        {/* quantum specks stretched into the seeds of future galaxies */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2 + 0.4;
          const d = (0.35 + 0.12 * (i % 3)) * radius;
          return (
            <ellipse
              key={i}
              cx={CXI + Math.cos(a) * d}
              cy={CYI + Math.sin(a) * d}
              rx={2 + 26 * p}
              ry={2 + 12 * p}
              fill="#E8663A"
              opacity={0.35 * ci(f, [st - 20, st], [0, 1]) * ci(f, [num - 6, num + 8], [1, 0.4])}
            />
          );
        })}
      </svg>

      {/* Editorial big number on a light field: ink type, source chip, digits typed out */}
      {f >= num ? (
        <>
          <Chip at={num + 2} x={540} y={600} text="Cosmic inflation · leading theory" bg={C.ink} fg={C.cream} size={24} />
          <div
            style={{
              position: 'absolute',
              top: 640,
              left: 0,
              right: 0,
              textAlign: 'center',
              fontFamily: SERIF,
              fontWeight: 900,
              fontSize: 230,
              lineHeight: 1,
              color: C.ink,
              fontVariantNumeric: 'lining-nums',
              translate: `0px ${(1 - numIn) * 50}px`,
              opacity: Math.min(1, numIn * 1.5),
              scale: String(0.9 + 0.1 * numIn),
            }}
          >
            ×10<span style={{fontSize: 120, verticalAlign: 'top', position: 'relative', top: 8}}>26</span>
          </div>
          <div
            style={{
              position: 'absolute',
              top: 910,
              left: 90,
              right: 90,
              textAlign: 'center',
              fontFamily: SANS,
              fontWeight: 800,
              fontSize: 37,
              letterSpacing: '0.01em',
              color: C.ink,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            ×{ZEROS.slice(0, Math.max(1, nZeros))}
            <span style={{opacity: 0}}>{ZEROS.slice(Math.max(1, nZeros))}</span>
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
