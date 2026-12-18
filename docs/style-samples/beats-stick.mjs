// Stick-figure sample: the shared cues, plus this look's picture cues and its light, comic sound effects.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-stick.mjs --out src/data/samples/stick.json
import {sampleCues} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  // picture cues this look adds (src/samples/StickFigure.tsx reads them)
  cues['hook.wave'] = r3(q['hook.explain'] + 0.2); // the proton pops out of the glass
  cues['birth.snap'] = q['birth.made']; // three quarks snap into a proton
  cues['catch.electron'] = r3(q['catch.proton'] + 0.2); // the electron zips in
  cues['you.splash'] = r3(q['you.hydrogen'] + 0.8); // the hydrogen lands in the glass
  cues['you.gulp'] = r3(q['you.inside'] + 0.35);
  cues['you.glow'] = r3(q['you.carry'] + 0.35); // the proton lights up in the chest
  cues['you.hi'] = r3(q['you.carry'] + 0.65);

  hit('pop', q['hook.body'], 0.4); // "your atoms" label
  hit('thud', q['hook.number'], 0.6); // 13.8 BILLION lands
  // a beat of silence, then the reaction cut
  hit('snap', q['hook.years'], 0.7); // zoom punch
  hit('pop', q['hook.years'] + 0.1, 0.5); // WHAT?!
  hit('bloop', q['hook.wave'], 0.6); // the proton pops out of the water
  hit('pop', q['hook.wave'] + 0.2, 0.45); // its bubble
  hit('flash', scene('birth').start, 0.6);
  for (let i = 0; i < 8; i++) hit('tick', q['birth.first'] + i * 0.33, 0.22, ((i % 3) - 1) * 0.4); // the stopwatch
  for (let i = 0; i < 5; i++) hit('bubble', q['birth.first'] + 0.2 + i * 0.45, 0.25, ((i * 2) % 3) - 1); // quarks zip about
  hit('born', q['birth.snap'], 0.8);
  hit('snap', q['birth.snap'] + 0.13, 0.4, 0.6);
  hit('snap', q['birth.snap'] + 0.27, 0.35, -0.6);
  hit('pop', q['birth.snap'] + 0.27, 0.45); // Ta-da!
  hit('counter', q['fog.years'], 0.45);
  for (let i = 0; i < 6; i++) hit('tick', q['fog.years'] + 0.3 + i / 1.6, 0.12, i % 2 ? 0.3 : -0.3); // footsteps
  hit('pop', q['fog.glow'], 0.45); // "Are we there yet?"
  hit('cool', q['catch.cool'], 0.3);
  hit('pop', q['catch.cool'] + 0.33, 0.4); // Brr!
  hit('dodge', q['catch.electron'], 0.5, 0.6);
  hit('catch', q['catch.catch'], 0.85); // reaction cut on the catch
  hit('pop', q['catch.catch'] + 0.1, 0.45); // Gotcha!
  hit('pop', q['catch.hydrogen'], 0.5); // HYDROGEN label
  hit('whoosh', q['you.hydrogen'], 0.35); // it falls
  hit('bloop', q['you.splash'], 0.7);
  for (let i = 0; i < 5; i++) hit('twinkle', q['you.water'] + i * 0.14, 0.3, ((i % 3) - 1) * 0.5);
  hit('pop', q['you.water'] + 0.4, 0.35); // "in every drop" label
  hit('bubble', q['you.gulp'], 0.5);
  hit('bubble', q['you.gulp'] + 0.25, 0.45);
  hit('shimmer', q['you.glow'], 0.4);
  hit('pop', q['you.hi'], 0.45); // Hi again!
  hit('chime', q['end.title'], 0.6);
};
