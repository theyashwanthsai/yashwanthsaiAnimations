import React from 'react';
import {AbsoluteFill, interpolateColors, useCurrentFrame} from 'remotion';
import {TL} from '../timeline';

// Color = temperature. The background follows the universe as it cools:
// present-day indigo -> rewind heats to white -> orange plasma -> rose fog -> wine -> transparent dark -> starlight.
const S = (id: string) => TL.scenes.find((s) => s.id === id)!;
const cue = (n: keyof typeof TL.cues) => TL.cues[n];

type Key = [t: number, center: string, edge: string];
const KEYS: Key[] = [
  [0, '#241B62', '#0B0A24'],
  [S('rewind').start + 0.3, '#241B62', '#0B0A24'],
  [S('rewind').start + 2.4, '#6A2470', '#1E0F3A'],
  [S('rewind').end - 0.5, '#FFB76B', '#C2411F'],
  [S('rewind').end, '#FFF4E0', '#FFC27A'],
  [cue('inflation.stretch'), '#FFF4E0', '#FFB35C'],
  [S('inflation').end, '#FFC062', '#E8663A'],
  [S('quarks').start + 0.6, '#FF9F45', '#C2411F'],
  [S('proton').end, '#FF9548', '#B23A2C'],
  [S('reactor').end - 1, '#F2675A', '#8E2A3E'],
  [S('fog').start + 1.6, '#D2457E', '#5E1A4E'],
  [S('fog').end, '#B23A78', '#4A1544'],
  [cue('atom.catch'), '#7E2A66', '#2A0E33'],
  [S('atom').end, '#6A2460', '#220B2E'],
  [cue('light.clear') + 0.9, '#2A1F6E', '#0B0A24'],
  [S('cmb').start, '#1A1550', '#08071C'],
  [S('stars').start + 0.5, '#0D0B24', '#040310'],
  [cue('stars.ignite'), '#0D0B24', '#040310'],
  [cue('stars.ignite') + 1.2, '#1E1858', '#070618'],
  [S('payoff').start + 0.5, '#241B62', '#0B0A24'],
  [S('end').end, '#241B62', '#0B0A24'],
];

const sample = (t: number): [string, string] => {
  if (t <= KEYS[0][0]) return [KEYS[0][1], KEYS[0][2]];
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, c0, e0] = KEYS[i];
    const [t1, c1, e1] = KEYS[i + 1];
    if (t >= t0 && t <= t1) {
      const x = (t - t0) / Math.max(1e-6, t1 - t0);
      const s = x * x * (3 - 2 * x);
      return [interpolateColors(s, [0, 1], [c0, c1]), interpolateColors(s, [0, 1], [e0, e1])];
    }
  }
  const last = KEYS[KEYS.length - 1];
  return [last[1], last[2]];
};

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const [center, edge] = sample(frame / TL.fps);
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <radialGradient id="bg-heat" cx="540" cy="820" r="1250" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor={center} />
            <stop offset="1" stopColor={edge} />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#bg-heat)" />
      </svg>
    </AbsoluteFill>
  );
};
