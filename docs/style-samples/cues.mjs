// The story beats every style sample shares: one voice (script.json), so one set of cues. Each style's beats file
// adds its own sound effects on top, because each look shows these moments in its own way.
// C(scene, line, chunk, offset) is a phrase start in seconds (see build-timeline.mjs).
export const sampleCues = ({C, cues, r3}) => {
  Object.assign(cues, {
    'hook.atoms': C('hook', 0, 0, 0.15),
    'hook.body': C('hook', 0, 1),
    'hook.number': C('hook', 0, 2),
    'hook.years': C('hook', 0, 3),
    'hook.explain': C('hook', 1, 0),
    'birth.first': C('birth', 0, 0),
    'birth.newborn': C('birth', 0, 1),
    'birth.made': C('birth', 0, 2),
    'fog.years': C('fog', 0, 0),
    'fog.drift': C('fog', 0, 1),
    'fog.glow': C('fog', 0, 2),
    'catch.cool': C('catch', 0, 0),
    'catch.proton': C('catch', 0, 1),
    'catch.catch': C('catch', 0, 2, 0.25), // on the stressed "caught"
    'catch.hydrogen': C('catch', 0, 3),
    'you.hydrogen': C('you', 0, 0),
    'you.water': C('you', 0, 1),
    'you.inside': C('you', 0, 2),
    'you.carry': C('you', 1, 0),
    'you.first': C('you', 1, 2),
  });
  cues['end.title'] = r3(cues['you.first'] + 0.2);
};

/** Start times of each word in one caption phrase, spread evenly over the phrase (for word-by-word reveals). */
export const wordTimes = (C, scene, line, chunk, words) => {
  const t0 = C(scene, line, chunk);
  let t1;
  try {
    t1 = C(scene, line, chunk + 1);
  } catch {
    t1 = C(scene, line, 'end');
  }
  return new Array(words).fill(0).map((_, i) => t0 + ((t1 - t0) * i) / words);
};
