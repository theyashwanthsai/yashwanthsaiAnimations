// The beats of "The oldest part of you": named cues and SFX hits, all placed from voiceover phrases.
// Built into src/data/timeline.json by:
//   node skills/explainer-studio/scripts/build-timeline.mjs --beats docs/early-universe/beats.mjs
// C(scene, line, chunk, offset) is a phrase start in seconds; hit(type, time, gain, pan) is an SFX at a picture time.
export default ({C, scene, cues, hit, r3}) => {
  Object.assign(cues, {
    'hook.atoms': C('hook', 0, 0, 0.15),
    'hook.label': C('hook', 0, 1),
    'hook.number': C('hook', 0, 2),
    'hook.yearsOld': C('hook', 0, 3),
    'hook.dive': C('hook', 1, 0, 0.2),
    'rewind.go': C('rewind', 0, 0),
    'rewind.melt': C('rewind', 0, 3), // "hotter and hotter": galaxies melt into hot gas; the clock leaves the galaxy era
    'rewind.flash': scene('rewind').end - 0.2,
    'inflation.stretch': C('inflation', 0, 1, 0.1),
    'inflation.number': C('inflation', 0, 2),
    'inflation.zeros': C('inflation', 0, 3),
    'quarks.label': C('quarks', 0, 3),
    'proton.snap': C('proton', 0, 0, 0.25),
    'proton.born': C('proton', 0, 2, 0.35),
    'proton.label': C('proton', 0, 3),
    'proton.hello': C('proton', 1, 0), // the proton speaks: "Hello, universe!"
    'reactor.chart': C('reactor', 0, 3),
    'reactor.warn': C('reactor', 1, 0), // "Our proton dodged": it sees the collisions coming
    'reactor.dodge': C('reactor', 2, 0), // one sidestep on each of the proton's "Nope!"s
    'reactor.dodge2': C('reactor', 2, 1),
    'reactor.dodge3': C('reactor', 2, 2),
    'fog.count': C('fog', 0, 1),
    'fog.light': C('fog', 1, 0),
    'fog.electrons': C('fog', 1, 2),
    'atom.cool': C('atom', 0, 0),
    'atom.catch': C('atom', 0, 2),
    'atom.label': C('atom', 0, 3),
    'atom.finally': C('atom', 1, 0), // the proton: "Finally!"
    'light.clear': C('light', 0, 0),
    'light.free': C('light', 0, 2),
    'cmb.label': C('cmb', 0, 1),
    'cmb.stretch': C('cmb', 0, 2),
    'stars.collapse': C('stars', 0, 1),
    'stars.ignite': C('stars', 0, 2, 0.15),
    'stars.label': C('stars', 0, 3),
    'payoff.question': C('payoff', 0, 0),
    'payoff.today': C('payoff', 1, 0),
    'payoff.water': C('payoff', 1, 1),
    'payoff.you': C('payoff', 1, 2),
    'payoff.hello': C('payoff', 2, 0), // the proton, from inside you: "Hello, you!"
    'end.glow': C('end', 0, 0),
    'end.title': C('end', 0, 'end', 0.15),
  });

  // derived beats (picture-only, but still on the same clock)
  cues['end.circle'] = r3(cues['payoff.you'] + 0.85);
  cues['end.bubble'] = r3(Math.max(cues['end.circle'] + 0.15, cues['payoff.hello'] - 0.3)); // the callout pops, then the proton talks
  cues['end.wink'] = r3(cues['end.title'] + 0.5);

  // SFX hits: the builder places each sound 1 frame after its picture time
  for (let i = 0; i < 7; i++) hit('twinkle', cues['hook.atoms'] + i * 0.16, 0.5, (i % 3) - 1);
  hit('pop', cues['hook.label'], 0.6);
  hit('thud', cues['hook.number'], 0.8);
  hit('whoosh', cues['hook.dive'] - 0.15, 0.7);
  hit('rewind', cues['rewind.go'], 0.9);
  hit('flash', cues['rewind.flash'], 1.0);
  hit('boom', cues['inflation.stretch'], 1.0);
  hit('thud', cues['inflation.number'], 0.7);
  // the zeros type out with the words: "a hundred trillion" = 100,000,000,000,000 (5 groups), then "trillion" = 4 more groups
  // (the picture reads these tick times back, so each group appears one frame before its tick)
  for (let i = 0; i < 5; i++) hit('tick', cues['inflation.number'] + 0.2 + i * 0.15, 0.35);
  for (let i = 0; i < 4; i++) hit('tick', cues['inflation.zeros'] + i * 0.07, 0.35);
  for (let i = 0; i < 10; i++) hit('bubble', scene('quarks').start + 0.3 + i * 0.37, 0.35, ((i * 7) % 5) / 2 - 1);
  hit('pop', cues['quarks.label'], 0.5);
  for (let i = 0; i < 3; i++) hit('snap', cues['proton.snap'] + 0.2 + i * 0.12, 0.7, i - 1);
  hit('born', cues['proton.born'], 0.9);
  hit('pop', cues['proton.label'], 0.6);
  for (let i = 0; i < 8; i++) hit('fuse', scene('reactor').start + 0.5 + i * 0.62, 0.45, ((i * 3) % 3) - 1);
  hit('pop', cues['reactor.chart'], 0.5);
  hit('dodge', cues['reactor.dodge'], 0.75, -0.6);
  hit('dodge', cues['reactor.dodge2'], 0.75, 0.6);
  hit('dodge', cues['reactor.dodge3'], 0.6, -0.3);
  // a soft pop as each of the proton's speech bubbles appears (0.12 s before its line)
  for (const c of ['proton.hello', 'atom.finally']) hit('pop', cues[c] - 0.12, 0.25, 0.3);
  hit('pop', cues['reactor.dodge'] - 0.12, 0.2);
  hit('counter', cues['fog.count'], 0.5);
  for (let i = 0; i < 6; i++) hit('ping', cues['fog.light'] + 0.15 + i * 0.42, 0.35, ((i * 5) % 3) - 1);
  hit('pop', cues['fog.electrons'], 0.5);
  hit('cool', cues['atom.cool'], 0.28);
  hit('catch', cues['atom.catch'] + 0.25, 0.9);
  hit('pop', cues['atom.label'], 0.6);
  hit('clear', cues['light.clear'], 1.0);
  hit('shimmer', cues['light.free'], 0.8);
  hit('pop', cues['cmb.label'], 0.5);
  hit('stretch', cues['cmb.stretch'], 0.32);
  hit('swell', cues['stars.collapse'], 0.55);
  hit('ignite', cues['stars.ignite'], 0.9);
  for (let i = 1; i < 6; i++) hit('ignite', cues['stars.ignite'] + 0.18 * i + 0.1, 0.45, ((i * 2) % 3) - 1);
  hit('pop', cues['stars.label'], 0.5);
  hit('whoosh', cues['payoff.question'] - 0.3, 0.5);
  hit('counter', cues['payoff.today'], 0.45);
  hit('bloop', cues['payoff.water'], 0.8);
  hit('pop', cues['payoff.water'] + 0.45, 0.35);
  hit('whoosh', cues['payoff.you'] - 0.1, 0.6);
  hit('pop', cues['end.circle'], 0.3);
  hit('shimmer', cues['end.glow'], 0.5);
  hit('pop', cues['end.bubble'], 0.4);
  hit('chime', cues['end.title'], 0.6);
  hit('twinkle', cues['end.wink'], 0.55);
};
