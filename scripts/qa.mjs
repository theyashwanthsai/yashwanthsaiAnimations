// Motion + loudness QA for a rendered film (explainer-studio skill, step 7). Reports numbers, not "looks good".
// Usage: node scripts/qa.mjs [out/early-universe.mp4]
import {spawnSync} from 'node:child_process';
import {readFileSync, rmSync} from 'node:fs';
import {dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const file = process.argv[2] ?? 'out/early-universe.mp4';
const tl = JSON.parse(readFileSync(join(ROOT, 'src/data/timeline.json'), 'utf8'));
const ff = (args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], {cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20});

// 1. format
const probe = spawnSync(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'stream=codec_name,profile,pix_fmt,color_range,color_space,r_frame_rate,nb_frames,sample_rate,bit_rate:format=duration,size', '-of', 'compact', file],
  {cwd: ROOT, encoding: 'utf8'},
);
console.log('FORMAT\n' + probe.stdout.trim().replace(/^/gm, '  '));

// 2. freezes: any still stretch >= 0.4 s that wasn't planned is a bug
const fz = ff(['-i', file, '-map', '0:v', '-vf', 'freezedetect=n=0.0008:d=0.4', '-f', 'null', '-']);
const freezes = [...fz.stderr.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)].map((m) => `${(+m[1]).toFixed(2)}s for ${(+m[2]).toFixed(2)}s`);
console.log(`FREEZES (>= 0.4 s): ${freezes.length ? freezes.join(', ') : 'none'}`);

// 3. motion graph: mean luma change between consecutive frames, per scene
const motionFile = relative(ROOT, join(ROOT, 'out', 'qa-motion.txt')).replace(/\\/g, '/');
ff(['-loglevel', 'error', '-i', file, '-map', '0:v', '-vf', `scale=270:480,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=${motionFile}`, '-f', 'null', '-']);
const v = [...readFileSync(join(ROOT, motionFile), 'utf8').matchAll(/YAVG=([\d.]+)/g)].map((m) => +m[1]);
rmSync(join(ROOT, motionFile), {force: true});
console.log('MOTION (mean |dY| per frame, 0-255)        median   quietest 1 s   biggest spike');
for (const s of tl.scenes) {
  const a = v.slice(s.startFrame, Math.min(s.endFrame, v.length));
  if (!a.length) continue;
  const med = [...a].sort((x, y) => x - y)[a.length >> 1];
  let quiet = Infinity;
  for (let i = 0; i + 30 <= a.length; i++) quiet = Math.min(quiet, a.slice(i, i + 30).reduce((p, c) => p + c, 0) / 30);
  const mx = Math.max(...a);
  console.log(`  ${s.id.padEnd(10)} ${(s.start.toFixed(1) + '-' + s.end.toFixed(1) + 's').padEnd(13)} ${med.toFixed(2).padStart(15)} ${quiet.toFixed(2).padStart(14)} ${mx.toFixed(1).padStart(10)} @ ${((s.startFrame + a.indexOf(mx)) / tl.fps).toFixed(2)}s`);
}
console.log('  seams (max change within 10 frames of each cut): ' + tl.scenes.slice(1).map((s) => `${s.id} ${Math.max(...v.slice(s.startFrame - 10, s.startFrame + 10)).toFixed(1)}`).join(' | '));

// 4. loudness on the final AAC
const lu = ff(['-i', file, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
// the summary comes last; the per-window log lines above it use the same labels
const last = (re) => {
  const m = [...lu.stderr.matchAll(re)];
  return m.length ? m[m.length - 1][1] : '?';
};
console.log(`LOUDNESS: ${last(/I:\s+(-?[\d.]+) LUFS/g)} LUFS integrated, LRA ${last(/LRA:\s+([\d.]+) LU/g)} LU, true peak ${last(/Peak:\s+(-?[\d.]+) dBFS/g)} dBTP`);
