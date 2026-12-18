// The film's beats for build-timeline.mjs: named cues pinned to voiceover phrases, and SFX hits pinned to cues.
//   node <skill-dir>/scripts/build-timeline.mjs --beats docs/<film>/beats.mjs
//
// C(scene, line, chunk, offset) is the start of one caption phrase, in seconds. `line` counts the scene's lines from 0,
// `chunk` counts the line's phrases from 0 ('end' = the end of the line), and `offset` shifts it in seconds.
// hit(type, time, gain, pan) plays a sound one frame after `time`. Types are the names in audio_kit.py's sfx_make.
// scene(id) gives {start, end, startFrame, endFrame}. Every cue lands in timeline.json under its name.
export default ({C, scene, cues, hit}) => {
  cues['hook.claim'] = C('hook', 0, 1); // "is older than the Sun."
  cues['star.boom'] = C('star', 0, 2); // "that exploded"
  cues['payoff.title'] = C('payoff', 0, 2, 0.3); // just after "more than 4.6 billion years old." starts

  hit('pop', cues['hook.claim'], 0.6);
  hit('whoosh', scene('star').start, 0.5, -0.3);
  hit('boom', cues['star.boom'], 0.9);
  hit('shimmer', cues['payoff.title'], 0.45, 0.2);
};
