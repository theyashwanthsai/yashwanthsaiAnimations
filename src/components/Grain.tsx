import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame} from 'remotion';

// Film grain: 8 pre-rendered tiles (skills/explainer-studio/scripts/make-grain.mjs), swapped every 2 frames, 7% overlay.
// Tiled with <Img> (not a CSS background) so the renderer waits for every tile to load.
const TILE = 320;
const COLS = Math.ceil(1080 / TILE) + 1;
const ROWS = Math.ceil(1920 / TILE) + 1;

export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
  const frame = useCurrentFrame();
  const step = Math.floor(frame / 2);
  const src = staticFile(`grain/g${step % 8}.png`);
  const ox = -Math.floor(random(`gx${step}`) * TILE);
  const oy = -Math.floor(random(`gy${step}`) * TILE);
  return (
    <AbsoluteFill style={{mixBlendMode: 'overlay', opacity, pointerEvents: 'none', overflow: 'hidden'}}>
      {new Array(COLS * ROWS).fill(0).map((_, k) => (
        <Img
          key={k}
          src={src}
          style={{position: 'absolute', left: ox + (k % COLS) * TILE, top: oy + Math.floor(k / COLS) * TILE, width: TILE, height: TILE}}
        />
      ))}
    </AbsoluteFill>
  );
};
