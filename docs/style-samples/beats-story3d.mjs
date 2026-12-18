// 3D story sample: the shared cues, plus the shot cuts and the sound effects that carry the action
// (story-short-3d: one narrator, very quiet music, SFX do the work).
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-story3d.mjs --out src/data/samples/story3d.json
import {sampleCues} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  // shot cuts inside scenes land on phrase starts: a new shot every 2-4 s
  cues['shot.cutaway'] = q['hook.number']; // wide -> push in, the body opens
  cues['shot.dive'] = q['hook.explain']; // dive into one hydrogen atom
  cues['shot.snap'] = q['birth.newborn']; // closer on the quarks
  cues['shot.drift'] = q['fog.drift']; // side shot, drifting
  cues['shot.catch'] = r3(q['catch.catch'] - 0.4); // close on the catch
  cues['shot.person'] = q['you.inside']; // back to the person: the loop closes

  hit('whoosh', q['shot.cutaway'] - 0.1, 0.45);
  hit('shimmer', q['shot.cutaway'] + 0.45, 0.5); // the body opens, atoms glow
  for (let i = 0; i < 5; i++) hit('twinkle', q['hook.years'] + i * 0.12, 0.35, (i % 3) - 1); // hydrogen pulses
  hit('whoosh', q['shot.dive'] + 0.3, 0.8);
  hit('flash', scene('birth').start, 1.0);
  for (let i = 0; i < 6; i++) hit('bubble', q['birth.first'] + 0.1 + i * 0.27, 0.3, ((i * 2) % 3) - 1); // quarks whizz
  hit('whoosh', q['shot.snap'], 0.4);
  for (let i = 0; i < 3; i++) hit('snap', q['birth.made'] - 0.2 + i * 0.1, 0.6, i - 1);
  hit('born', q['birth.made'], 0.9);
  hit('swell', q['fog.years'] - 0.2, 0.45); // into the fog
  for (let i = 0; i < 5; i++) hit('ping', q['fog.years'] + 0.9 + i * 0.55, 0.25, ((i * 5) % 3) - 1);
  hit('whoosh', q['shot.drift'], 0.35);
  hit('cool', q['catch.cool'], 0.3);
  hit('whoosh', q['catch.proton'], 0.45); // the electron spirals in
  hit('catch', q['catch.catch'], 1.0);
  hit('shimmer', q['catch.hydrogen'], 0.45);
  hit('bloop', q['you.hydrogen'] + 0.1, 0.6); // the molecule bonds
  hit('whoosh', q['you.water'], 0.45); // pull back: it's inside a drop
  hit('whoosh', q['shot.person'], 0.5);
  hit('shimmer', q['you.first'], 0.5);
  hit('chime', q['end.title'] + 0.4, 0.45);
};
