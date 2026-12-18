// Flat-cosmos sample: the shared cues, plus this look's sound effects.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-flat.mjs --out src/data/samples/flat.json
import {sampleCues} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  for (let i = 0; i < 6; i++) hit('twinkle', q['hook.atoms'] + i * 0.16, 0.45, (i % 3) - 1); // hydrogen lights up
  hit('pop', q['hook.body'], 0.5); // HYDROGEN pill
  hit('thud', q['hook.number'], 0.7); // the number pill lands
  hit('pop', q['hook.years'], 0.35); // "OLD"
  hit('whoosh', q['hook.explain'] + 0.2, 0.7); // the dive into one atom
  hit('flash', scene('birth').start, 0.9); // ...comes out white-hot
  hit('pop', q['birth.first'], 0.4); // UNDER 1 SECOND pill
  for (let i = 0; i < 8; i++) hit('bubble', q['birth.first'] + 0.15 + i * 0.3, 0.3, ((i * 3) % 3) - 1); // quark soup
  for (let i = 0; i < 3; i++) hit('snap', q['birth.made'] - 0.2 + i * 0.1, 0.6, i - 1); // quarks snap in threes
  hit('born', q['birth.made'], 0.9);
  hit('pop', q['birth.made'] + 0.35, 0.5); // PROTON pill
  hit('counter', q['fog.years'], 0.5); // 380,000 counts up
  for (let i = 0; i < 6; i++) hit('ping', q['fog.years'] + 0.8 + i * 0.5, 0.3, ((i * 5) % 3) - 1); // light bouncing in the fog
  hit('cool', q['catch.cool'], 0.3); // 3,000 K
  hit('whoosh', q['catch.proton'], 0.35); // an electron comes in
  hit('catch', q['catch.catch'], 0.9);
  hit('pop', q['catch.hydrogen'], 0.6); // HYDROGEN pill
  hit('clear', q['catch.hydrogen'] + 0.4, 0.6); // light streams free
  hit('snap', q['you.hydrogen'] + 0.35, 0.6); // the water molecule bonds
  hit('bloop', q['you.water'], 0.7); // the drop forms
  hit('pop', q['you.water'] + 0.3, 0.35); // WATER pill
  hit('whoosh', q['you.inside'] - 0.1, 0.6); // pull back to the person
  hit('pop', q['you.inside'] + 0.5, 0.35); // YOU pill
  hit('shimmer', q['you.first'], 0.5);
  hit('chime', q['end.title'], 0.6); // the hook's number returns
};
