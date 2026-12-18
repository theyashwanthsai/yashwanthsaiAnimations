import timeline from './data/timeline.json';
import vo from './data/vo.json';

// The master clock: built by skills/explainer-studio/scripts/build-timeline.mjs from the voiceover timings and docs/early-universe/beats.mjs.
export const TL = timeline;
export const VO = vo;
export const FPS = timeline.fps;
export const TOTAL_FRAMES = timeline.totalFrames;

export type SceneId = (typeof timeline.scenes)[number]['id'];
export type CueName = keyof typeof timeline.cues;

export const scene = (id: string) => {
  const s = timeline.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown scene ${id}`);
  return s;
};

/** Cue time in frames, relative to the start of `sceneId` (what useCurrentFrame() returns inside the scene). */
export const cueF = (name: CueName, sceneId: string) =>
  Math.round((timeline.cues[name] - scene(sceneId).start) * FPS);

/** Scene length in frames. */
export const sceneLen = (id: string) => scene(id).endFrame - scene(id).startFrame;

/** Crossfade overlap between consecutive scenes, frames. */
export const XFADE = 12;
