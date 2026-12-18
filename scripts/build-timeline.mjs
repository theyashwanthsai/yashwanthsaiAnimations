// Builds src/data/timeline.json from src/data/vo.json — the single clock for picture AND sound.
// Scenes, named cues and SFX hits are all derived from voiceover phrase times; nothing is timed by hand.
// Usage: node scripts/build-timeline.mjs
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const vo = JSON.parse(readFileSync(join(ROOT, 'src/data/vo.json'), 'utf8'));

const FPS = 30;
const LEAD = 0.35; // a scene's picture arrives this long before its first word
const r3 = (x) => Math.round(x * 1000) / 1000;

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

// ---- named cues: [scene, lineIndexWithinScene, chunkIndex, offsetSeconds]
const C = (scene, line, chunk, off = 0) => {
  const l = lines(scene)[line];
  if (!l) throw new Error(`no line ${line} in ${scene}`);
  const c = chunk === 'end' ? {start: l.end} : l.chunks[chunk];
  if (!c) throw new Error(`no chunk ${chunk} in ${scene}/${line}`);
  return r3(c.start + off);
};
const cues = {
  'hook.atoms': C('hook', 0, 0, 0.15),
  'hook.label': C('hook', 0, 1),
  'hook.number': C('hook', 0, 2),
  'hook.yearsOld': C('hook', 0, 3),
  'hook.dive': C('hook', 1, 0, 0.2),
  'rewind.go': C('rewind', 0, 0),
  'rewind.flash': scenes[order.indexOf('rewind')].end - 0.2,
  'inflation.stretch': C('inflation', 0, 1, 0.1),
  'inflation.number': C('inflation', 0, 2),
  'inflation.zeros': C('inflation', 0, 3),
  'quarks.label': C('quarks', 0, 3),
  'proton.snap': C('proton', 0, 0, 0.25),
  'proton.born': C('proton', 0, 2, 0.35),
  'proton.label': C('proton', 0, 3),
  'reactor.chart': C('reactor', 0, 3),
  'reactor.dodge': C('reactor', 1, 0, 0.1),
  'fog.count': C('fog', 0, 1),
  'fog.light': C('fog', 1, 0),
  'fog.electrons': C('fog', 1, 2),
  'atom.cool': C('atom', 0, 0),
  'atom.catch': C('atom', 0, 2),
  'atom.label': C('atom', 0, 3),
  'light.clear': C('light', 0, 0),
  'light.free': C('light', 0, 2),
  'cmb.label': C('cmb', 0, 1),
  'cmb.stretch': C('cmb', 0, 2),
  'stars.collapse': C('stars', 0, 1),
  'stars.ignite': C('stars', 0, 2, 0.15),
  'stars.label': C('stars', 0, 3),
  'payoff.question': C('payoff', 0, 0),
  'payoff.today': C('payoff', 1, 0),
  'payoff.water': C('payoff', 1, 1),
  'payoff.you': C('payoff', 1, 2),
  'end.glow': C('end', 0, 0),
  'end.title': C('end', 0, 'end', 0.15),
};
// derived beats (picture-only, but still on the same clock)
cues['end.circle'] = r3(cues['payoff.you'] + 0.85);
cues['end.bubble'] = r3(cues['end.glow'] + 0.35);
cues['end.wink'] = r3(cues['end.title'] + 0.5);

// ---- SFX hits land 1 frame after their picture event (see the eye, then hear it)
const F1 = 1 / FPS;
const sfx = [];
const hit = (type, t, gain = 1, pan = 0) => sfx.push({type, time: r3(t + F1), gain, pan});
for (let i = 0; i < 7; i++) hit('twinkle', cues['hook.atoms'] + i * 0.16, 0.5, (i % 3) - 1);
hit('pop', cues['hook.label'], 0.6);
hit('thud', cues['hook.number'], 0.8);
hit('whoosh', cues['hook.dive'] - 0.15, 0.7);
hit('rewind', cues['rewind.go'], 0.9);
hit('flash', cues['rewind.flash'], 1.0);
hit('boom', cues['inflation.stretch'], 1.0);
hit('thud', cues['inflation.number'], 0.7);
for (let i = 0; i < 9; i++) hit('tick', cues['inflation.zeros'] + i * 0.07, 0.35);
for (let i = 0; i < 10; i++) hit('bubble', scenes[order.indexOf('quarks')].start + 0.3 + i * 0.37, 0.35, ((i * 7) % 5) / 2 - 1);
hit('pop', cues['quarks.label'], 0.5);
for (let i = 0; i < 3; i++) hit('snap', cues['proton.snap'] + 0.2 + i * 0.12, 0.7, i - 1);
hit('born', cues['proton.born'], 0.9);
hit('pop', cues['proton.label'], 0.6);
for (let i = 0; i < 8; i++) hit('fuse', scenes[order.indexOf('reactor')].start + 0.5 + i * 0.62, 0.45, ((i * 3) % 3) - 1);
hit('pop', cues['reactor.chart'], 0.5);
hit('dodge', cues['reactor.dodge'], 0.75, -0.6);
hit('dodge', cues['reactor.dodge'] + 0.45, 0.75, 0.6);
hit('dodge', cues['reactor.dodge'] + 0.9, 0.6, -0.3);
hit('counter', cues['fog.count'], 0.5);
for (let i = 0; i < 6; i++) hit('ping', cues['fog.light'] + 0.15 + i * 0.42, 0.35, ((i * 5) % 3) - 1);
hit('pop', cues['fog.electrons'], 0.5);
hit('cool', cues['atom.cool'], 0.28);
hit('catch', cues['atom.catch'] + 0.25, 0.9);
hit('pop', cues['atom.label'], 0.6);
hit('clear', cues['light.clear'], 1.0);
hit('shimmer', cues['light.free'], 0.8);
hit('pop', cues['cmb.label'], 0.5);
hit('stretch', cues['cmb.stretch'], 0.32);
hit('swell', cues['stars.collapse'], 0.55);
hit('ignite', cues['stars.ignite'], 0.9);
for (let i = 1; i < 6; i++) hit('ignite', cues['stars.ignite'] + 0.18 * i + 0.1, 0.45, ((i * 2) % 3) - 1);
hit('pop', cues['stars.label'], 0.5);
hit('whoosh', cues['payoff.question'] - 0.3, 0.5);
hit('counter', cues['payoff.today'], 0.45);
hit('bloop', cues['payoff.water'], 0.8);
hit('pop', cues['payoff.water'] + 0.45, 0.35);
hit('whoosh', cues['payoff.you'] - 0.1, 0.6);
hit('pop', cues['end.circle'], 0.3);
hit('shimmer', cues['end.glow'], 0.5);
hit('pop', cues['end.bubble'], 0.4);
hit('chime', cues['end.title'], 0.6);
hit('twinkle', cues['end.wink'], 0.55);

const out = {fps: FPS, width: 1080, height: 1920, duration: vo.duration, totalFrames, scenes, cues, sfx};
writeFileSync(join(ROOT, 'src/data/timeline.json'), JSON.stringify(out, null, 1));
console.log(`timeline: ${totalFrames} frames, ${scenes.length} scenes, ${Object.keys(cues).length} cues, ${sfx.length} sfx`);
for (const s of scenes) console.log(`  ${s.id.padEnd(10)} ${s.start.toFixed(2).padStart(6)} - ${s.end.toFixed(2).padStart(6)}  (${s.endFrame - s.startFrame} f)`);
