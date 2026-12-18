// Whiteboard sample: the shared cues, the board's drawing schedule and this look's sound effects.
//   node skills/explainer-studio/scripts/build-timeline.mjs --vo src/data/samples/vo.json --beats docs/style-samples/beats-whiteboard.mjs --out src/data/samples/whiteboard.json
// Every drawing is a pair of cues, `draw.<name>` and `draw.<name>.end`: it starts on the word that names it and
// finishes before the next phrase. The composition draws from these cues and the score puts a marker squeak under each.
import {sampleCues} from './cues.mjs';

export default ({C, scene, cues, hit, r3}) => {
  sampleCues({C, cues, r3});
  const q = cues;
  const draw = (name, t, dur) => {
    cues[`draw.${name}`] = r3(t);
    cues[`draw.${name}.end`] = r3(t + dur);
  };
  const move = (name, t) => {
    cues[`cam.${name}`] = r3(t);
    hit('whoosh', t + 0.1, 0.22); // paper whoosh as the camera glides to the next patch
  };

  // patch A: you, and the claim
  draw('person', q['hook.atoms'], 1.0);
  draw('atoms', q['hook.body'], 0.5);
  draw('num', q['hook.number'], 0.6);
  draw('billion', q['hook.number'] + 0.65, 0.8);
  draw('years', q['hook.years'], 0.6);
  draw('under', q['hook.years'] + 0.6, 0.3);
  draw('q', q['hook.explain'] + 0.25, 0.6);
  // patch B: the first second
  move('B', scene('birth').start - 0.15);
  draw('arrowAB', scene('birth').start - 0.15, 0.7);
  draw('watch', q['birth.first'], 0.8);
  draw('sec', q['birth.first'] + 0.6, 0.6);
  draw('burst', q['birth.newborn'], 0.7);
  draw('quarks', q['birth.newborn'] + 0.6, 0.7);
  draw('proton', q['birth.made'], 0.5);
  draw('plabel', q['birth.made'] + 0.4, 0.4);
  // patch C: the fog
  move('C', scene('fog').start - 0.15);
  draw('arrowBC', scene('fog').start - 0.15, 0.7);
  draw('years380', q['fog.years'], 1.2);
  draw('cloud', q['fog.years'] + 1.3, 1.0);
  draw('hatch', q['fog.years'] + 2.3, 0.25);
  draw('drift', q['fog.drift'], 0.6);
  draw('glow', q['fog.glow'], 0.8);
  draw('foglabel', q['fog.glow'] + 0.6, 0.6);
  // patch D: the catch
  move('D', scene('catch').start - 0.15);
  draw('arrowCD', scene('catch').start - 0.15, 0.7);
  draw('thermo', q['catch.cool'], 0.7);
  draw('kelvin', q['catch.cool'] + 0.5, 0.4);
  draw('proton2', q['catch.proton'], 0.5);
  draw('electron', C('catch', 0, 2), 0.25);
  draw('orbit', q['catch.catch'], 0.7);
  draw('hydrogen', q['catch.hydrogen'], 0.6);
  // patch E: water, back into you, and the pull-back
  move('E', scene('you').start - 0.15);
  draw('arrowDE', scene('you').start - 0.15, 0.7);
  draw('molecule', q['you.hydrogen'], 0.8);
  draw('drop', q['you.water'], 1.0);
  draw('back', q['you.inside'], 1.2);
  cues['cam.pull'] = r3(q['you.inside'] + 0.25);
  hit('whoosh', q['you.inside'] + 0.35, 0.35);
  draw('arrowEF', q['you.carry'] - 0.1, 0.5);
  draw('carry', q['you.carry'] + 0.3, 1.0);
  draw('first', q['you.first'], 1.3);
  draw('ring', q['you.first'] + 1.3, 0.6);

  // a few accents on top of the squeaks
  hit('pop', q['draw.num'], 0.3); // 13.8
  hit('tick', q['draw.under.end'], 0.3);
  hit('pop', q['draw.q.end'], 0.25);
  hit('snap', q['draw.proton.end'], 0.5); // three quarks circled into a proton
  hit('ping', q['draw.glow'] + 0.3, 0.25);
  hit('catch', q['draw.orbit.end'], 0.6); // the electron is caught
  hit('pop', q['draw.hydrogen'], 0.35);
  hit('bloop', q['draw.drop.end'], 0.45);
  hit('chime', q['draw.ring.end'], 0.5); // the first second, circled
};
