// The archipelago: twelve rings on a winding courier route, islands, a canyon
// slalom, a lighthouse leg and two runways. All positions are world units:
// x east, y up, z along the route.
import { COURSE, seeded } from './config.js';

const RING_ROUTE = [
  [0, 62, 420], [-120, 92, 820], [90, 128, 1240], [-40, 84, 1660],
  [-190, 74, 2080], [30, 66, 2500], [210, 96, 2920], [60, 140, 3340],
  [-170, 88, 3780], [-30, 70, 4200], [150, 104, 4640], [60, 66, 5080],
];
export const rings = RING_ROUTE.map(([x, y, z], i) => ({
  x, y, z, r: COURSE.ringRadius, index: i,
  leg: i < 3 ? 'islands' : i < 7 ? 'canyon' : i < 10 ? 'lighthouse' : 'approach',
}));

const rand = seeded(20261219);
export const islands = [];
// Hand-placed hero islands the route actually flies over.
const heroes = [
  { x: 0, z: -40, r: 330, h: 26, palms: 26, village: 7 },          // home field
  { x: -260, z: 700, r: 240, h: 54, palms: 18, village: 4 },
  { x: 300, z: 1150, r: 210, h: 58, palms: 15, village: 0 },
  { x: -330, z: 1550, r: 260, h: 64, palms: 12, village: 5 },
  { x: 340, z: 3350, r: 190, h: 64, palms: 10, village: 0 },
  { x: -330, z: 3950, r: 230, h: 58, palms: 14, village: 6 },
  { x: 330, z: 4550, r: 200, h: 52, palms: 16, village: 0 },
  { x: 60, z: 5670, r: 360, h: 30, palms: 24, village: 9 },        // destination
];
for (const h of heroes) islands.push(makeIsland(h));
for (let i = 0; i < 26; i++) {
  const side = rand() < 0.5 ? -1 : 1;
  islands.push(makeIsland({
    x: side * (520 + rand() * 900), z: -500 + rand() * 6800,
    r: 130 + rand() * 260, h: 34 + rand() * 110,
    palms: 6 + (rand() * 12 | 0), village: rand() < 0.3 ? 4 : 0,
  }));
}
function makeIsland({ x, z, r, h, palms, village }) {
  const trees = [], houses = [];
  for (let i = 0; i < palms; i++) {
    const a = rand() * Math.PI * 2, d = rand() * r * 0.72;
    trees.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, s: 0.7 + rand() * 0.8, lean: rand() - 0.5 });
  }
  for (let i = 0; i < village; i++) {
    const a = rand() * Math.PI * 2, d = r * (0.3 + rand() * 0.4);
    houses.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, s: 0.8 + rand() * 0.7, hue: rand() });
  }
  return { x, z, r, h, trees, houses };
}
// Canyon walls flanking rings 5-7: strata rock boxes either side of a river.
export const cliffs = [];
for (let i = 0; i < 9; i++) {
  const z = 1900 + i * 150;
  cliffs.push({ x: -440 - rand() * 90, z, w: 230, h: 128 + rand() * 52, d: 170 });
  cliffs.push({ x: 460 + rand() * 90, z: z + 70, w: 240, h: 120 + rand() * 56, d: 170 });
}
export const lighthouse = { x: -265, z: 4080, h: 118 };
// A storm cell parked east of the lighthouse leg: dark tower, rain shaft and
// turbulence the pilot must skirt while the crosswind gusts shove the plane.
export const storm = { x: 248, z: 4080, r: 315, h: 340 };
// The clinic village on the west island: drop a flare crate into this ring
// (F key) for bonus points without leaving the ring route.
export const clinic = { x: -330, z: 3950, r: 135 };
// Inner canyon spires between the outer walls, so the slalom leg threads
// rock on both sides instead of crossing open water.
export const spires = [];
for (let i = 0; i < 8; i++) {
  const z = 2020 + i * 155;
  spires.push({ x: -292 - (i % 3) * 26, z, w: 118, h: 104 + (i % 4) * 17, d: 126 });
  spires.push({ x: 298 + ((i + 1) % 3) * 24, z: z + 78, w: 122, h: 98 + ((i + 2) % 4) * 18, d: 126 });
}
export const boats = Array.from({ length: 7 }, (_, i) => ({
  x: (rand() - 0.5) * 1400, z: 300 + i * 780 + rand() * 300, s: 0.8 + rand() * 0.9,
}));
export const clouds = Array.from({ length: 46 }, () => ({
  x: (rand() - 0.5) * 3200, y: 240 + rand() * 260, z: -600 + rand() * 7200, s: 60 + rand() * 150,
}));

// Ground height under a point, for collision and the aircraft shadow.
export function terrainHeight(x, z) {
  let h = 0;
  for (const isl of islands) {
    const d = Math.hypot(x - isl.x, z - isl.z);
    if (d < isl.r) h = Math.max(h, isl.h * Math.cos((d / isl.r) * Math.PI * 0.5) ** 1.4);
  }
  for (const c of cliffs) {
    if (Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) h = Math.max(h, c.h);
  }
  for (const c of spires) {
    if (Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2) h = Math.max(h, c.h);
  }
  const s = COURSE.startRunway, e = COURSE.endRunway;
  if (Math.abs(x - e.x) < 78 && z > e.z0 - 460 && z < e.z1 + 30) h = Math.min(h, 3); // approach corridor
  if (Math.abs(x - s.x) < 70 && z > s.z0 - 30 && z < s.z1 + 420) h = Math.min(h, 9); // climb-out corridor
  if (Math.abs(x - s.x) < s.halfWidth + 26 && z > s.z0 - 30 && z < s.z1 + 30) h = 7; // home strip is level
  if (Math.abs(x - e.x) < e.halfWidth + 30 && z > e.z0 - 30 && z < e.z1 + 30) h = 8; // destination strip
  return h;
}
export function onRunway(x, z, which) {
  const r = which === 'end' ? COURSE.endRunway : COURSE.startRunway;
  return Math.abs(x - r.x) <= r.halfWidth && z >= r.z0 && z <= r.z1;
}
