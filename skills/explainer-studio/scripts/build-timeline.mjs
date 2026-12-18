// Builds the film's master clock, timeline.json, from the voiceover timings in vo.json (explainer-studio skill,
// "Timing first"). Scenes come from the script's scene ids. Named cues and SFX hits come from a small beats module
// that you write for each film. Picture and sound both read this one file, so they can't drift apart.
//
// Usage, from your project's root:
//   node <skill>/scripts/build-timeline.mjs --beats docs/<film>/beats.mjs
// Options: --vo src/data/vo.json  --out src/data/timeline.json  --fps 30  --size 1080x1920  --lead 0.35
//
// A beats module exports one function. It fills `cues` and calls `hit`:
//   export default ({C, scene, cues, hit, r3}) => {
//     cues['hook.title'] = C('hook', 0, 1);   // scene id, line index within the scene, chunk index ('end' = line end), offset s
//     hit('pop', cues['hook.title'], 0.6);    // SFX type, picture time (the sound lands 1 frame later), gain, pan -1..1
//   };
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : dflt;
};
const VO = resolve(opt('vo', 'src/data/vo.json'));
const OUT = resolve(opt('out', 'src/data/timeline.json'));
const BEATS = opt('beats', null);
const FPS = Number(opt('fps', 30));
const [WIDTH, HEIGHT] = opt('size', '1080x1920').split('x').map(Number);
const LEAD = Number(opt('lead', 0.35)); // a scene's picture arrives this long before its first word
const r3 = (x) => Math.round(x * 1000) / 1000;

const vo = JSON.parse(readFileSync(VO, 'utf8'));

// ---- scenes: consecutive, gap-free, ordered by first appearance in the script
const order = [];
for (const l of vo.lines) if (!order.includes(l.scene)) order.push(l.scene);
const lines = (id) => vo.lines.filter((l) => l.scene === id);
const scenes = order.map((id, i) => {
  const start = i === 0 ? 0 : lines(id)[0].start - LEAD;
  const next = order[i + 1];
  const end = next ? lines(next)[0].start - LEAD : vo.duration;
  return {id, start: r3(start), end: r3(end), startFrame: Math.round(start * FPS), endFrame: Math.round(end * FPS)};
});
const totalFrames = Math.round(vo.duration * FPS);
scenes[scenes.length - 1].endFrame = totalFrames;
const scene = (id) => {
  const s = scenes.find((x) => x.id === id);
  if (!s) throw new Error(`no scene ${id}`);
  return s;
};

// ---- named cues: [scene, lineIndexWithinScene, chunkIndex | 'end', offsetSeconds]
const C = (sceneId, line, chunk, off = 0) => {
  const l = lines(sceneId)[line];
  if (!l) throw new Error(`no line ${line} in ${sceneId}`);
  const c = chunk === 'end' ? {start: l.end} : l.chunks[chunk];
  if (!c) throw new Error(`no chunk ${chunk} in ${sceneId}/${line}`);
  return r3(c.start + off);
};

// ---- SFX hits land 1 frame after their picture event (see the impact, then hear it)
const cues = {};
const sfx = [];
const hit = (type, t, gain = 1, pan = 0) => sfx.push({type, time: r3(t + 1 / FPS), gain, pan});

if (BEATS) {
  const mod = await import(pathToFileURL(resolve(BEATS)).href);
  await mod.default({C, scene, scenes, cues, hit, r3, FPS});
}

const out = {fps: FPS, width: WIDTH, height: HEIGHT, duration: vo.duration, totalFrames, scenes, cues, sfx};
mkdirSync(dirname(OUT), {recursive: true});
writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`timeline: ${totalFrames} frames, ${scenes.length} scenes, ${Object.keys(cues).length} cues, ${sfx.length} sfx`);
for (const s of scenes) console.log(`  ${s.id.padEnd(10)} ${s.start.toFixed(2).padStart(6)} - ${s.end.toFixed(2).padStart(6)}  (${s.endFrame - s.startFrame} f)`);
