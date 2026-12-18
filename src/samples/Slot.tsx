import React from 'react';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {PAD, useSceneFrame} from '../components/Scene';
import {ci, EASE_EXIT, EASE_OUT} from '../lib/anim';
import type {Clock} from './clock';

// One scene of a style sample, on that sample's own clock, with PAD frames of overlap on each side of a cut.
// 'zoom' crosses with a slight zoom-through (flat cosmos); 'slide' rises in and drifts up out, like paper (editorial);
// 'cut' is a hard cut on the boundary, like a shot change (3D story).
type Mode = 'zoom' | 'slide' | 'cut';

const Wrap: React.FC<{len: number; first: boolean; last: boolean; mode: Mode; children: React.ReactNode}> = ({
  len,
  first,
  last,
  mode,
  children,
}) => {
  const f = useSceneFrame();
  if (mode === 'cut') {
    if ((!first && f < 0) || (!last && f >= len)) return null;
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const fadeIn = first ? 1 : ci(f, [-PAD, PAD], [0, 1]);
  const fadeOut = last ? 1 : ci(f, [len - PAD, len + PAD], [1, 0]);
  if (mode === 'slide') {
    const yin = first ? 0 : ci(f, [-PAD, PAD + 6], [70, 0], EASE_OUT);
    const yout = last ? 0 : ci(f, [len - PAD, len + PAD], [0, -50], EASE_EXIT);
    return <AbsoluteFill style={{opacity: fadeIn * fadeOut, translate: `0px ${yin + yout}px`}}>{children}</AbsoluteFill>;
  }
  const zin = first ? 1 : ci(f, [-PAD, PAD + 6], [0.94, 1], EASE_OUT);
  const zout = last ? 1 : ci(f, [len - PAD, len + PAD], [1, 1.07], EASE_EXIT);
  return <AbsoluteFill style={{opacity: fadeIn * fadeOut, scale: String(zin * zout)}}>{children}</AbsoluteFill>;
};

export const Slot: React.FC<{
  clock: Clock;
  id: string;
  first?: boolean;
  last?: boolean;
  mode?: Mode;
  children: React.ReactNode;
}> = ({clock, id, first = false, last = false, mode = 'zoom', children}) => {
  const {durationInFrames} = useVideoConfig();
  const s = clock.scene(id);
  const from = first ? -PAD : s.startFrame - PAD;
  const end = last ? durationInFrames : s.endFrame + PAD;
  return (
    <Sequence name={id} from={from} durationInFrames={end - from} layout="absolute-fill">
      <Wrap len={s.endFrame - s.startFrame} first={first} last={last} mode={mode}>
        {children}
      </Wrap>
    </Sequence>
  );
};
