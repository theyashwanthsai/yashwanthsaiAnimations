import type {VoLine} from '../timeline';

// A style sample's clock. All three samples share one voice (src/data/samples/vo.json, from docs/style-samples/script.json);
// each has its own timeline (src/data/samples/<style>.json) with that look's sound effects, built by build-timeline.mjs.
export type SampleTimeline = {
  fps: number;
  width: number;
  height: number;
  duration: number;
  totalFrames: number;
  scenes: {id: string; start: number; end: number; startFrame: number; endFrame: number}[];
  cues: Record<string, number>;
  sfx: {type: string; time: number; gain: number; pan: number}[];
};

export const makeClock = (tl: SampleTimeline, lines: VoLine[]) => {
  const scene = (id: string) => {
    const s = tl.scenes.find((x) => x.id === id);
    if (!s) throw new Error(`Unknown scene ${id}`);
    return s;
  };
  const cue = (name: string) => {
    const t = tl.cues[name];
    if (t === undefined) throw new Error(`Unknown cue ${name}`);
    return t;
  };
  return {
    tl,
    fps: tl.fps,
    lines,
    scene,
    cue,
    /** Cue in frames from the start of `sceneId`: what useSceneFrame() returns inside that scene. */
    cueF: (name: string, sceneId: string) => Math.round((cue(name) - scene(sceneId).start) * tl.fps),
    /** Cue in frames from the start of the film. */
    cueAbs: (name: string) => Math.round(cue(name) * tl.fps),
    sceneLen: (id: string) => scene(id).endFrame - scene(id).startFrame,
  };
};

export type Clock = ReturnType<typeof makeClock>;
