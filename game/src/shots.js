// Staged screenshot states (?shot=1..4): real flight states placed on four
// legs of the route so the maker can photograph the game as it truly renders.
import { rings } from './world.js';

export function stageShot(f, n) {
  const legs = [
    // 1: just airborne off the home runway, ring 1 ahead over the bay.
    { x: -38, y: 44, z: 215, heading: 0.10, pitch: 0.14, roll: -0.22, speed: 68, throttle: 0.82, ring: 0, cleared: 0, timeLeft: 168 },
    // 2: canyon slalom, banked hard toward ring 6 between the strata walls.
    { x: -60, y: 82, z: 2260, heading: 0.30, pitch: 0.02, roll: 0.72, speed: 96, throttle: 0.94, ring: 5, cleared: 5, timeLeft: 118 },
    // 3: lighthouse leg in a crosswind gust, ring 9 by the tower.
    { x: -72, y: 98, z: 3540, heading: -0.16, pitch: 0.04, roll: -0.42, speed: 88, throttle: 0.9, ring: 8, cleared: 8, timeLeft: 74, warning: 'CROSSWIND GUST', warningT: 2 },
    // 4: final approach, gear down, lit runway ahead at last light.
    { x: 168, y: 74, z: 5100, heading: -0.13, pitch: -0.10, roll: -0.14, speed: 64, throttle: 0.42, ring: 12, cleared: 12, timeLeft: 38, message: 'COURSE CLEAR — LINE UP ON THE LIT RUNWAY', messageT: 3 },
  ];
  const leg = legs[n - 1] || legs[0];
  Object.assign(f, leg, {
    mode: 'flying', airborne: true, gearDown: n === 4 || n === 1,
    hull: n === 3 ? 76 : 94, ringScore: leg.cleared * 820, elapsed: 175 - leg.timeLeft,
  });
  return rings[f.ring] || null;
}
