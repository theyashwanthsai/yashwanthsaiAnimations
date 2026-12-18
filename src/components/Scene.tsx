import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {ci, EASE_EXIT, EASE_OUT} from '../lib/anim';
import {scene} from '../timeline';

/** Frames of overlap on each side of a cut. Scenes cross-fade with a slight zoom-through. */
export const PAD = 8;

/** Frame relative to the scene's own start (0 = first frame of the scene's time slot). */
export const useSceneFrame = () => useCurrentFrame() - PAD;

const Wrap: React.FC<{len: number; first: boolean; last: boolean; children: React.ReactNode}> = ({
  len,
  first,
  last,
  children,
}) => {
  const f = useSceneFrame();
  const fadeIn = first ? 1 : ci(f, [-PAD, PAD], [0, 1]);
  const fadeOut = last ? 1 : ci(f, [len - PAD, len + PAD], [1, 0]);
  const zin = first ? 1 : ci(f, [-PAD, PAD + 6], [0.94, 1], EASE_OUT);
  const zout = last ? 1 : ci(f, [len - PAD, len + PAD], [1, 1.07], EASE_EXIT);
  return (
    <AbsoluteFill style={{opacity: fadeIn * fadeOut, scale: String(zin * zout)}}>{children}</AbsoluteFill>
  );
};

/** Places a scene on the master timeline with PAD frames of cross-fade on both sides. */
export const SceneSlot: React.FC<{id: string; first?: boolean; last?: boolean; children: React.ReactNode}> = ({
  id,
  first = false,
  last = false,
  children,
}) => {
  const {durationInFrames} = useVideoConfig();
  const s = scene(id);
  const from = first ? 0 : s.startFrame - PAD;
  const end = last ? durationInFrames : s.endFrame + PAD;
  return (
    <Sequence name={id} from={from - (first ? PAD : 0)} durationInFrames={end - from + (first ? PAD : 0)} layout="absolute-fill">
      <Wrap len={s.endFrame - s.startFrame} first={first} last={last}>
        {children}
      </Wrap>
    </Sequence>
  );
};
