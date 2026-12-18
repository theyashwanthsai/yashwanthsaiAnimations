// Motion + loudness QA for a rendered film (explainer-studio skill, "QA"). Reports numbers, not "looks good".
// Usage, from your project's root (ffmpeg and ffprobe on PATH):
//   node <skill>/scripts/qa.mjs out/<film>.mp4 [--timeline src/data/timeline.json]
// With a timeline, motion is reported per scene and at every cut; without one, per 5-second block.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const argv = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : dflt;
};
const file = argv.find((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
if (!file || !existsSync(file)) {
  console.error('usage: node qa.mjs <video.mp4> [--timeline src/data/timeline.json]');
  process.exit(2);
}
const video = resolve(file);
const tlPath = resolve(opt('timeline', 'src/data/timeline.json'));
const tl = existsSync(tlPath) ? JSON.parse(readFileSync(tlPath, 'utf8')) : null;
const ff = (args, cwd) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], {cwd, encoding: 'utf8', maxBuffer: 64 << 20});

// 1. format
const probe = spawnSync(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,color_range,color_space,r_frame_rate,nb_frames,sample_rate,bit_rate:format=duration,size', '-of', 'compact', video],
  {encoding: 'utf8'},
);
console.log('FORMAT\n' + probe.stdout.trim().replace(/^/gm, '  '));
const rate = probe.stdout.match(/codec_name=h264[^\n]*?r_frame_rate=(\d+)\/(\d+)/) ?? probe.stdout.match(/r_frame_rate=(\d+)\/(\d+)/);
const fps = tl?.fps ?? (rate && +rate[2] ? +rate[1] / +rate[2] : 30);

// 2. freezes: any still stretch of 0.4 s or more that wasn't planned is a bug
const fz = ff(['-i', video, '-map', '0:v', '-vf', 'freezedetect=n=0.0008:d=0.4', '-f', 'null', '-']);
const freezes = [...fz.stderr.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(2)}s for ${(+m[2]).toFixed(2)}s`);
console.log(`FREEZES (>= 0.4 s): ${freezes.length ? freezes.join(', ') : 'none'}`);

// 3. motion graph: mean luma change between consecutive frames (ffmpeg writes it inside a temp folder, so the
//    filter never sees a drive letter)
const tmp = mkdtempSync(join(tmpdir(), 'qa-'));
ff(['-loglevel', 'error', '-i', video, '-map', '0:v', '-vf', 'scale=270:480,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=motion.txt', '-f', 'null', '-'], tmp);
const v = [...readFileSync(join(tmp, 'motion.txt'), 'utf8').matchAll(/YAVG=([\d.]+)/g)].map((m) => +m[1]);
rmSync(tmp, {recursive: true, force: true});
const blocks = tl
  ? tl.scenes.map((s) => ({id: s.id, a: s.startFrame, b: s.endFrame, t0: s.start, t1: s.end}))
  : Array.from({length: Math.ceil(v.length / (5 * fps))}, (_, k) => ({id: `block ${k + 1}`, a: Math.round(k * 5 * fps), b: Math.round((k + 1) * 5 * fps), t0: k * 5, t1: (k + 1) * 5}));
console.log('MOTION (mean |dY| per frame, 0-255)        median   quietest 1 s   biggest spike');
for (const s of blocks) {
  const a = v.slice(s.a, Math.min(s.b, v.length));
  if (!a.length) continue;
  const med = [...a].sort((x, y) => x - y)[a.length >> 1];
  const w = Math.round(fps);
  let quiet = Infinity;
  for (let i = 0; i + w <= a.length; i++) quiet = Math.min(quiet, a.slice(i, i + w).reduce((p, c) => p + c, 0) / w);
  const mx = Math.max(...a);
  const t1 = Math.min(s.t1, v.length / fps);
  console.log(`  ${s.id.padEnd(10)} ${(s.t0.toFixed(1) + '-' + t1.toFixed(1) + 's').padEnd(13)} ${med.toFixed(2).padStart(15)} ${(Number.isFinite(quiet) ? quiet.toFixed(2) : '-').padStart(14)} ${mx.toFixed(1).padStart(10)} @ ${((s.a + a.indexOf(mx)) / fps).toFixed(2)}s`);
}
if (tl) console.log('  seams (max change within 10 frames of each cut): ' + tl.scenes.slice(1).map((s) => `${s.id} ${Math.max(...v.slice(s.startFrame - 10, s.startFrame + 10)).toFixed(1)}`).join(' | '));

// 4. loudness on the final AAC (the summary comes last; the per-window log lines above it use the same labels)
const lu = ff(['-i', video, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
const last = (re) => {
  const m = [...lu.stderr.matchAll(re)];
  return m.length ? m[m.length - 1][1] : '?';
};
console.log(`LOUDNESS: ${last(/I:\s+(-?[\d.]+) LUFS/g)} LUFS integrated, LRA ${last(/LRA:\s+([\d.]+) LU/g)} LU, true peak ${last(/Peak:\s+(-?[\d.]+) dBFS/g)} dBTP`);
