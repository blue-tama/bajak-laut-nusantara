// world.js — the charted sea: its size, island layout, wind, and the
// seeded random that keeps every voyage's layout stable.
export const WORLD_W = 3600;
export const WORLD_H = 2600;

/** mulberry32: a small deterministic random generator. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a value between lo and hi. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Shortest signed angle difference, in radians. */
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The wind: a direction (radians, the way the wind blows toward) and a
 * strength 0..1. It wanders slowly so no heading stays fast forever. */
export function makeWind(rng) {
  return { angle: rng() * Math.PI * 2, strength: 0.55 + rng() * 0.3, drift: 0 };
}

export function updateWind(wind, dt, rng) {
  wind.drift += (rng() - 0.5) * dt * 0.12;
  wind.angle += wind.drift * dt * 0.25;
  wind.strength = clamp(wind.strength + (rng() - 0.5) * dt * 0.05, 0.25, 1);
}

/** How fast the wind lets a ship sail on a heading: 1 with the wind at its
 * back, ~0.3 straight into it. */
export function windFactor(heading, wind) {
  const d = Math.abs(angleDiff(heading, wind.angle));
  return 0.3 + 0.7 * (0.5 + 0.5 * Math.cos(d)) * (0.45 + 0.55 * wind.strength);
}

export const WIND_NAMES = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];

export function windName(angle) {
  const i = Math.round((((angle + Math.PI / 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8;
  return WIND_NAMES[i];
}
