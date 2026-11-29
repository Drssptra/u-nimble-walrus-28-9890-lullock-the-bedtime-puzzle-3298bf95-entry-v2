// Small deterministic helpers: a seeded random stream and angle math, so
// the same seed always builds the same night.

/** Mulberry32: a tiny seeded PRNG with a full 32-bit period. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp `value` into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Linear interpolation. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Smooth ease-in-out over [0, 1]. */
export function easeInOut(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/**
 * Shortest signed difference from angle `from` to angle `to`, in degrees,
 * in (-180, 180].
 */
export function angleDifference(from, to) {
  let diff = (to - from) % 360;
  if (diff <= -180) diff += 360;
  if (diff > 180) diff -= 360;
  return diff;
}

/** Degrees to radians. */
export function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}
