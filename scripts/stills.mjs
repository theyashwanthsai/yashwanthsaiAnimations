// Stills QA (explainer-studio skill: "look before you fix"): one bundle, one browser, many frames,
// then contact sheets so a whole film can be reviewed at a glance.
// Usage: node scripts/stills.mjs [t1 t2 ...]   (times in seconds; default = a spread across every scene)
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, rmSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'out', 'stills');
const tl = JSON.parse(readFileSync(join(ROOT, 'src/data/timeline.json'), 'utf8'));

const argTimes = process.argv.slice(2).map(Number).filter((x) => !Number.isNaN(x));
const times = argTimes.length
  ? argTimes
  : tl.scenes.flatMap((s) => {
      const len = s.end - s.start;
      const n = len > 6 ? 4 : len > 3.5 ? 3 : 2;
      return new Array(n).fill(0).map((_, i) => s.start + (len * (i + 0.6)) / (n + 0.2));
    });

rmSync(OUT, {recursive: true, force: true});
mkdirSync(OUT, {recursive: true});

console.time('bundle');
const serveUrl = await bundle({entryPoint: join(ROOT, 'src/index.ts'), rspack: true});
console.timeEnd('bundle');
const browser = await openBrowser('chrome', {chromiumOptions: {gl: 'angle'}});
const composition = await selectComposition({serveUrl, id: 'EarlyUniverse', puppeteerInstance: browser});

const files = [];
for (const [i, t] of times.entries()) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * tl.fps));
  const scene = tl.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame)?.id ?? '?';
  const file = join(OUT, `s${String(i).padStart(3, '0')}.png`);
  const t0 = Date.now();
  await renderStill({
    serveUrl,
    composition,
    frame,
    output: file,
    imageFormat: 'png',
    puppeteerInstance: browser,
    chromiumOptions: {gl: 'angle'},
    overwrite: true,
  });
  files.push(file);
  console.log(`${String(i).padStart(3)}  f${String(frame).padStart(4)}  ${(frame / tl.fps).toFixed(2).padStart(6)}s  ${scene.padEnd(9)}  ${Date.now() - t0} ms`);
}
await browser.close({silent: true});

// contact sheets: 4 x 2 tiles of 360 x 640
const per = 8;
for (let s = 0; s * per < files.length; s++) {
  const start = s * per;
  const n = Math.min(per, files.length - start);
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel', 'error',
    '-start_number', String(start),
    '-i', join(OUT, 's%03d.png'),
    '-frames:v', '1',
    '-vf', `scale=360:640,tile=4x2:nb_frames=${n}:padding=6:color=0x222222`,
    join(OUT, `sheet-${s}.png`),
  ]);
  console.log(`sheet-${s}.png  stills ${start}-${start + n - 1}`);
}
