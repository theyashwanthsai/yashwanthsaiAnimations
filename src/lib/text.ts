// Text width without layout measuring, so every frame renders the same: estimated Inter 800 advance widths in em,
// rounded up so the estimate never under-sizes a box.
export const emWidth = (s: string) =>
  [...s].reduce(
    (a, ch) =>
      a + (ch === ' ' ? 0.3 : /[.,:;!?'’]/.test(ch) ? 0.34 : /[0-9]/.test(ch) ? 0.66 : /[mwMW]/.test(ch) ? 0.9 : /[iljtfrI]/.test(ch) ? 0.42 : 0.62),
    0,
  );
