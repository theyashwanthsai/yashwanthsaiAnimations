// Kinetic-type sample: the shared cues, a cue for every word, and this look's sound effects.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-kinetic.mjs --out src/data/samples/kinetic.json
//
// Kokoro returns no word timings, so each phrase's time is shared out over its words by the length of their spoken
// form (script.json's `say`): "13.8" weighs as "thirteen point eight". Cues are `kw.<phrase>.<word>`, where <phrase>
// counts every caption phrase of the script in order (0-22), the same order KineticType.tsx reads from vo.json.
import {readFileSync} from 'node:fs';
import {sampleCues} from './cues.mjs';

const script = JSON.parse(readFileSync(new URL('./script.json', import.meta.url), 'utf8'));
const norm = (w) => w.toLowerCase().replace(/[^a-z']/g, '');
const letters = (w) => w.replace(/[^A-Za-z0-9]/g, '').length;

/** Spoken weight of each shown word: its letters, plus the extra spoken words a number expands into. */
const weights = (shown, said) => {
  const s = said.split(' ');
  const out = [];
  let j = 0;
  shown.forEach((w, i) => {
    if (/\d/.test(w)) {
      // a number: take spoken words until the next shown word comes up
      const next = shown[i + 1] ? norm(shown[i + 1]) : null;
      let wt = 0;
      while (j < s.length && norm(s[j]) !== next) wt += letters(s[j++]) + 1.5;
      out.push(wt);
    } else {
      out.push(letters(s[j++] ?? w) + 1.5);
    }
  });
  return out;
};

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;

  // ---- one cue per word
  let p = 0;
  const lineIdx = {};
  for (const line of script.lines) {
    const li = (lineIdx[line.scene] = (lineIdx[line.scene] ?? -1) + 1);
    line.chunks.forEach((text, k) => {
      const shown = text.split(' ');
      const w = weights(shown, (line.say ?? line.chunks)[k]);
      const t0 = C(line.scene, li, k);
      // the last phrase of a line ends at the line's end; leave its trailing breath out of the share-out
      const t1 = k < line.chunks.length - 1 ? C(line.scene, li, k + 1) : C(line.scene, li, 'end');
      const span = (t1 - t0) * 0.92;
      const sum = w.reduce((a, b) => a + b, 0);
      let acc = 0;
      w.forEach((x, i) => {
        cues[`kw.${p}.${i}`] = r3(t0 + (span * acc) / sum);
        acc += x;
      });
      p++;
    });
  }
  const W = (ph, i) => cues[`kw.${ph}.${i}`];

  // the end card: after the last word, the hook's number comes back on the accent color
  cues['end.flip'] = r3(C('you', 1, 'end') + 0.15);

  // ---- sound: a thump on slams, a whoosh on slides, a tick on counts, a snap on every flip. Not on every word.
  hit('snap', W(0, 0), 0.5); // flip from the accent to ink on the first word
  hit('thud', W(0, 3), 0.6); // ATOMS
  hit('pop', W(1, 2), 0.35); // BODY
  hit('counter', W(2, 1), 0.5); // 13.8 counts up
  hit('whoosh', W(3, 0), 0.35); // YEARS slides
  hit('thud', W(3, 1), 0.75); // OLD.
  hit('whoosh', W(4, 2), 0.4); // explain.
  hit('snap', W(5, 0), 0.55); // flip to paper
  hit('thud', W(5, 3), 0.55); // SECOND
  hit('whoosh', W(6, 2), 0.35); // UNIVERSE stacks
  hit('thud', W(7, 1), 0.8); // PROTONS.
  hit('snap', W(8, 0), 0.55); // flip to ink
  hit('counter', W(8, 1), 0.5); // 380,000
  hit('whoosh', W(9, 1), 0.4); // DRIFTED
  hit('swell', W(10, 2) - 0.2, 0.3); // FOG. rolls in
  hit('snap', W(11, 0), 0.55); // flip to paper
  hit('cool', W(11, 2), 0.35); // COOLED tightens
  hit('pop', W(12, 2), 0.4); // PROTON
  hit('catch', W(13, 0), 0.7); // CAUGHT
  hit('whoosh', W(13, 2), 0.3); // ELECTRON slides in
  hit('thud', W(14, 0), 0.85); // HYDROGEN.
  hit('snap', W(15, 0), 0.55); // flip to ink
  hit('pop', W(16, 5), 0.45); // WATER
  hit('thud', W(17, 1), 0.7); // YOU.
  hit('whoosh', W(18, 2), 0.35); // CARRYING
  hit('thud', W(20, 4), 0.6); // TIME.
  hit('snap', q['end.flip'], 0.6); // flip to the accent
  hit('counter', q['end.flip'] + 0.05, 0.45);
  hit('chime', q['end.flip'] + 0.4, 0.55); // OLD.
  cues['end.old'] = r3(q['end.flip'] + 0.4);
  void scene;
};
