// Map sample: the shared cues, plus this look's paper-and-marker sound effects. One continuous camera, so whooshes
// carry the camera moves and pops carry every tag that slaps onto the chart.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-map.mjs --out src/data/samples/map.json
import {sampleCues} from './cues.mjs';

export default ({cues, hit, r3, C}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  hit('pop', 0.07, 0.35); // the YOU pin drops
  hit('tick', q['hook.atoms'], 0.35); // marker circle
  hit('pop', q['hook.body'], 0.55); // YOU tag slaps on
  for (let i = 0; i < 6; i++) hit('tick', q['hook.body'] + 0.2 + i * 0.12, 0.18, ((i % 3) - 1) * 0.3); // subtitle types
  hit('thud', q['hook.number'] + 0.03, 0.8); // the rubber stamp
  hit('whoosh', q['hook.explain'], 0.6); // the pull-out reveals the atlas
  hit('whoosh', q['birth.first'] - 0.4, 0.5); // the dive to the top of the chart
  for (let i = 0; i < 6; i++) hit('bubble', q['birth.first'] + 0.4 + i * 0.35, 0.25, ((i * 2) % 3) - 1); // quark soup
  for (let i = 0; i < 3; i++) hit('snap', q['birth.made'] - 0.15 + i * 0.08, 0.55, i - 1); // quarks snap into protons
  hit('pop', q['birth.made'] + 0.35, 0.5); // PROTON tag
  hit('whoosh', q['fog.years'] - 0.1, 0.4); // pull back over the fog
  hit('counter', q['fog.years'] + 0.15, 0.5); // the measuring line counts 380,000 years
  hit('tick', q['fog.years'] + 1.7, 0.4); // its end tick
  hit('swell', q['fog.drift'], 0.25); // the marker route draws through the fog
  hit('shimmer', q['fog.glow'], 0.35); // the fog glows
  hit('whoosh', q['catch.cool'] - 0.2, 0.45); // down to the coast
  hit('cool', q['catch.cool'] + 0.2, 0.3); // the fog thins
  hit('catch', q['catch.catch'], 0.85); // the electron is caught
  hit('tick', q['catch.catch'] + 0.05, 0.3); // marker circle
  hit('pop', q['catch.hydrogen'], 0.55); // HYDROGEN tag
  hit('whoosh', q['you.hydrogen'], 0.45); // the dotted voyage to the world card
  hit('bloop', q['you.water'], 0.65); // the water drop
  hit('pop', q['you.water'] + 0.27, 0.45); // WATER tag
  hit('tick', q['you.inside'], 0.35); // marker circle on you
  hit('whoosh', q['you.carry'] - 0.1, 0.6); // the payoff pull-back
  hit('tick', q['you.first'], 0.35); // circle on the first second
  hit('chime', q['end.title'] + 0.33, 0.55); // the end tag
};
