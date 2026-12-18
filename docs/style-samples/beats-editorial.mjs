// Editorial sample: the shared cues, plus this look's paper-and-print sound effects.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-editorial.mjs --out src/data/samples/editorial.json
import {sampleCues, wordTimes} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  // the claim types on word by word: "Most of the atoms" / "in your body"
  [...wordTimes(C, 'hook', 0, 0, 4), ...wordTimes(C, 'hook', 0, 1, 3)].forEach((t, i) => {
    cues[`hook.w${i}`] = r3(t);
    hit('tick', t, 0.28, ((i % 3) - 1) * 0.3);
  });
  hit('pop', q['hook.number'], 0.4); // source chip
  hit('counter', q['hook.number'] + 0.1, 0.5); // 13.8 counts up
  hit('pop', q['hook.years'], 0.45); // highlight wipes in
  hit('whoosh', q['hook.explain'], 0.5); // chapter card
  hit('tick', q['hook.explain'] + 0.35, 0.3); // its rule draws
  hit('whoosh', scene('birth').start, 0.45); // the photo card slides in
  for (let i = 0; i < 4; i++) hit('tick', q['birth.first'] + 0.1 + i * 0.08, 0.25); // ruler ticks
  hit('pop', q['birth.first'] + 0.5, 0.4); // marker drops on "1 SEC"
  hit('pop', q['birth.newborn'], 0.3); // source chip
  hit('snap', q['birth.made'], 0.7); // quarks snap into a proton
  hit('whoosh', q['birth.made'] + 0.2, 0.25); // the dashed circle draws
  hit('pop', q['birth.made'] + 0.5, 0.35); // PROTON label
  hit('whoosh', q['fog.years'] - 0.1, 0.35); // marker slides to 380,000 years
  hit('counter', q['fog.years'], 0.5);
  hit('pop', q['fog.glow'], 0.4); // highlight on "of fog"
  hit('pop', q['catch.cool'], 0.35); // 3,000 kelvin
  hit('pop', q['catch.proton'], 0.5); // proton
  hit('whoosh', q['catch.catch'] - 0.35, 0.35); // electron slides in
  hit('catch', q['catch.catch'], 0.8);
  hit('pop', q['catch.hydrogen'], 0.55); // HYDROGEN highlight
  hit('whoosh', q['catch.hydrogen'] + 0.3, 0.25); // dashed circle
  hit('whoosh', scene('you').start, 0.4); // the glass card
  hit('counter', q['you.water'], 0.45); // the bar grows
  hit('whoosh', q['you.inside'] + 0.2, 0.25); // dashed circle on hydrogen
  hit('whoosh', q['you.carry'] - 0.2, 0.45); // end card
  hit('pop', q['you.first'], 0.5); // highlight
  cues['end.number'] = r3(q['end.title'] + 0.9);
  hit('chime', cues['end.number'], 0.55); // the hook's number returns
};
