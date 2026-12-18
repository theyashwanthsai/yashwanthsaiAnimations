import {Easing, interpolate, random} from 'remotion';

// Motion vocabulary — numbers, not adjectives (explainer-studio skill)
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1); // entrances
export const EASE_EXIT = Easing.bezier(0.7, 0, 0.84, 0); // exits, 40-50% shorter
export const EASE_POP = Easing.bezier(0.34, 1.56, 0.64, 1); // labels
export const EASE_IO = Easing.bezier(0.45, 0, 0.55, 1); // camera moves

/** Clamped interpolate. */
export const ci = (
  x: number,
  input: readonly number[],
  output: readonly number[],
  easing?: (t: number) => number,
) =>
  interpolate(x, input as number[], output as number[], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });

/**
 * Closed-form damped spring step response, 0 -> 1. Pure in t (no per-frame state).
 * zeta 1.0 = no overshoot (text), 0.8 = one small bounce (cards), 0.5 = two bounces (characters).
 */
export const springZ = (tSec: number, zeta = 0.5, omega = 16): number => {
  if (tSec <= 0) return 0;
  if (zeta >= 1) return 1 - Math.exp(-omega * tSec) * (1 + omega * tSec);
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return (
    1 -
    Math.exp(-zeta * omega * tSec) *
      (Math.cos(wd * tSec) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tSec))
  );
};

/** Spring that starts at frame `at` (frames), returns 0..1(+overshoot). */
export const springAt = (frame: number, at: number, fps: number, zeta = 0.5, omega = 16) =>
  springZ((frame - at) / fps, zeta, omega);

/** Idle "alive" float, deterministic. */
export const bob = (frame: number, fps: number, amp = 6, hz = 0.25, phase = 0) =>
  amp * Math.sin(2 * Math.PI * hz * (frame / fps) + phase);

/** Seeded random in [a, b). */
export const rnd = (seed: string | number, a = 0, b = 1) => a + (b - a) * random(seed);

/** Smoothstep 0..1. */
export const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
