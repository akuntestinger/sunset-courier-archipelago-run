// Sunset Courier tuning: one place for the numbers flight, render and HUD share.
export const COURSE = {
  rings: 12,
  ringRadius: 30,
  sunsetSeconds: 175,
  maxSpeed: 108,        // knots on the HUD tape
  stallSpeed: 42,
  liftSpeed: 52,
  ceiling: 420,
  startRunway: { x: 0, z0: -170, z1: 150, halfWidth: 17 },
  endRunway: { x: 60, z0: 5480, z1: 5860, halfWidth: 27 },
};
export const PALETTE = {
  ink: '#160f2e', cream: '#fff3d6', amber: '#ffb347', gold: '#ffd166',
  cyan: '#5ee7df', teal: '#0e7c86', coral: '#ff6b5e', sea: '#14608a',
  seaDeep: '#0a3a63', sand: '#f2d492', leaf: '#2e9e5b', leafDark: '#1c6b3e',
  rock: '#b56545', rockDark: '#7c3f2c',
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// Deterministic scatter so every pilot flies the same archipelago.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
