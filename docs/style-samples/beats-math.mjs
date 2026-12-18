// Math-explainer sample: the shared cues, plus this look's quiet board sounds: a tick as each term writes on, soft
// pops for labels, a snap when the quarks bind, a counter while t rides the log axis, a catch, a chime on the payoff.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-math.mjs --out src/data/samples/math.json
import {sampleCues} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  const f = (n) => n / 30; // term offsets in the composition are in frames
  for (let i = 0; i < 10; i++) hit('tick', q['hook.atoms'] + i * 0.08, 0.18, ((i % 3) - 1) * 0.4); // the 100 dots appear
  for (let i = 0; i < 6; i++) hit('twinkle', q['hook.body'] + i * 0.1, 0.22, ((i % 3) - 1) * 0.3); // 62 turn yellow
  hit('pop', q['hook.body'] + f(14), 0.3); // 62/100 = H
  [0, 6, 12].forEach((o) => hit('tick', q['hook.number'] + f(o), 0.3)); // age = 13.8 × 10⁹
  hit('tick', q['hook.years'], 0.3); // yr
  hit('whoosh', q['hook.years'] + f(6), 0.2); // the ring draws
  hit('pop', q['hook.explain'], 0.3); // the question
  hit('whoosh', scene('birth').start, 0.35); // the time axis draws
  hit('pop', q['birth.first'], 0.35); // the rider lands on 10⁻⁶ s
  [0, 8, 14, 22, 28].forEach((o) => hit('tick', q['birth.first'] + f(o), 0.28)); // u + u + d
  hit('snap', q['birth.made'], 0.6); // quarks bind
  hit('tick', q['birth.made'] + f(6), 0.3); // → p⁺
  hit('pop', q['birth.made'] + f(12), 0.35); // p⁺ label
  hit('whoosh', scene('fog').start, 0.25); // the T axis draws
  hit('counter', q['fog.years'], 0.5); // t rides from 10⁻⁶ s to 380,000 yr
  for (let i = 0; i < 5; i++) hit('ping', q['fog.drift'] + 0.1 + i * 0.4, 0.22, ((i * 2) % 3) - 1); // light scatters in the fog
  hit('cool', q['catch.cool'], 0.3); // crosses 3,000 K
  hit('pop', q['catch.cool'] + f(10), 0.35); // the crossing flashes
  hit('pop', q['catch.proton'], 0.35); // the proton
  hit('whoosh', q['catch.proton'] + f(8), 0.25); // the electron spirals in
  hit('catch', q['catch.catch'], 0.75);
  hit('tick', q['catch.hydrogen'], 0.3); // → H
  hit('pop', q['catch.hydrogen'] + f(10), 0.35); // H circled
  hit('whoosh', q['you.hydrogen'], 0.3); // H glides into 2H + O
  hit('snap', q['you.water'], 0.55); // the molecule bonds
  hit('bloop', q['you.water'] + f(4), 0.4);
  hit('whoosh', q['you.inside'], 0.3); // the grid returns
  for (let i = 0; i < 6; i++) hit('twinkle', q['you.inside'] + 0.1 + i * 0.1, 0.2, ((i % 3) - 1) * 0.3);
  hit('whoosh', q['you.carry'], 0.3); // the rider runs to 13.8 Gyr
  hit('shimmer', q['you.first'], 0.45); // the brace spans all of time
  cues['end.number'] = r3(q['end.title'] + 0.9);
  hit('chime', cues['end.number'], 0.55); // the hook's number returns, circled
};
