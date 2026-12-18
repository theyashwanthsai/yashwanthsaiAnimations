// Stills QA (explainer-studio skill: "look before you fix"): one bundle, one browser, many frames, then contact
// sheets, so a whole film can be reviewed at a glance before any full render.
// Usage, from your Remotion project's root (ffmpeg on PATH):
//   node <skill>/scripts/stills.mjs [t1 t2 ...] [--comp MyComp] [--entry src/index.ts] [--timeline src/data/timeline.json] [--gl angle]
// Times are in seconds. By default: a spread across every scene of the timeline, or one still every 2 s without one.
// Writes out/stills/sNNN.png and 4x2 contact sheets out/stills/sheet-N.png.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';

const argv = process.argv.slice(2);
const FLAGS = ['--comp', '--entry', '--timeline', '--gl'];
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : dflt;
};
const taken = new Set(FLAGS.flatMap((f) => (argv.indexOf(f) >= 0 ? [argv.indexOf(f), argv.indexOf(f) + 1] : [])));
const argTimes = argv.filter((_, i) => !taken.has(i)).map(Number).filter((x) => !Number.isNaN(x));

// Remotion's packages are resolved from your project, not from this script's folder
const req = createRequire(join(process.cwd(), 'package.json'));
const {bundle} = req('@remotion/bundler');
const {getCompositions, openBrowser, renderStill} = req('@remotion/renderer');

const OUT = resolve('out', 'stills');
const tlPath = resolve(opt('timeline', 'src/data/timeline.json'));
const tl = existsSync(tlPath) ? JSON.parse(readFileSync(tlPath, 'utf8')) : null;
const gl = opt('gl', 'angle'); // three.js scenes need a GL backend; 'angle' works on Windows and macOS

rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT, {recursive: true});

console.time('bundle');
const serveUrl = await bundle({entryPoint: resolve(opt('entry', 'src/index.ts')), rspack: true});
console.timeEnd('bundle');
const browser = await openBrowser('chrome', {chromiumOptions: {gl}});
const comps = await getCompositions(serveUrl, {puppeteerInstance: browser});
const wanted = opt('comp', null);
const composition = wanted ? comps.find((c) => c.id === wanted) : comps[0];
if (!composition) throw new Error(`composition ${wanted} not found; this project has: ${comps.map((c) => c.id).join(', ')}`);
const fps = composition.fps;
const seconds = composition.durationInFrames / fps;

const times = argTimes.length
  ? argTimes
  : tl
    ? tl.scenes.flatMap((s) => {
        const len = s.end - s.start;
        const n = len > 6 ? 4 : len > 3.5 ? 3 : 2;
        return new Array(n).fill(0).map((_, i) => s.start + (len * (i + 0.6)) / (n + 0.2));
      })
    : Array.from({length: Math.max(1, Math.floor(seconds / 2))}, (_, i) => 1 + i * 2);

const files = [];
for (const [i, t] of times.entries()) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * fps));
  const scene = tl?.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame)?.id ?? '';
  const file = join(OUT, `s${String(i).padStart(3, '0')}.png`);
  const t0 = Date.now();
  await renderStill({serveUrl, composition, frame, output: file, imageFormat: 'png', puppeteerInstance: browser, chromiumOptions: {gl}, overwrite: true});
  files.push(file);
  console.log(`${String(i).padStart(3)}  f${String(frame).padStart(4)}  ${(frame / fps).toFixed(2).padStart(6)}s  ${scene.padEnd(9)}  ${Date.now() - t0} ms`);
}
await browser.close({silent: true});

// contact sheets: 4 x 2 tiles of 360 x 640 (tiles keep the composition's aspect when it isn't 9:16)
const per = 8;
const tw = 360;
const th = Math.round((tw * composition.height) / composition.width);
for (let s = 0; s * per < files.length; s++) {
  const start = s * per;
  const n = Math.min(per, files.length - start);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-start_number', String(start), '-i', join(OUT, 's%03d.png'), '-frames:v', '1', '-vf', `scale=${tw}:${th},tile=4x2:nb_frames=${n}:padding=6:color=0x222222`, join(OUT, `sheet-${s}.png`)]);
  console.log(`sheet-${s}.png  stills ${start}-${start + n - 1}`);
}
