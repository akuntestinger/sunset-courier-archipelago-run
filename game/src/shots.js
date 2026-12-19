// Staged screenshot states (?shot=1..4): real flight states placed on four
// legs of the route so the maker can photograph the game as it truly renders —
// runway takeoff with the rival ahead, the canyon slalom between spires, the
// lighthouse leg with storm cell and a falling flare crate, and the final
// approach down the sequenced approach lights.
import { rings } from './world.js';
import { rivalAt } from './flight.js';

export function stageShot(f, n) {
  const legs = [
    // 1: rotating off the home runway, ring 1 ahead, rival already climbing.
    { x: -4, y: 25, z: 34, heading: 0.03, pitch: 0.16, roll: -0.18, speed: 66, throttle: 0.85, ring: 0, cleared: 0, timeLeft: 168, wind: 3, vs: 640 },
    // 2: canyon slalom, banked hard between the spires toward ring 6.
    { x: -38, y: 80, z: 2322, heading: 0.24, pitch: 0.01, roll: 0.68, speed: 96, throttle: 0.94, ring: 5, cleared: 5, timeLeft: 112, wind: -6, vs: 120 },
    // 3: lighthouse leg in a crosswind gust, storm cell east, crate falling.
    { x: -98, y: 97, z: 3588, heading: -0.02, pitch: 0.03, roll: -0.42, speed: 88, throttle: 0.9, ring: 8, cleared: 8, timeLeft: 74, warning: 'CROSSWIND GUST', warningT: 2, wind: 13, vs: -180 },
    // 4: short final, gear down, approach lights running in to the runway.
    { x: 80, y: 31, z: 5372, heading: -0.04, pitch: -0.08, roll: -0.10, speed: 62, throttle: 0.42, ring: 12, cleared: 12, timeLeft: 34, message: 'COURSE CLEAR — LINE UP ON THE LIT RUNWAY', messageT: 3, wind: 4, vs: -420 },
  ];
  const leg = legs[n - 1] || legs[0];
  Object.assign(f, leg, {
    mode: 'flying', airborne: true, gearDown: n === 4 || n === 1,
    hull: n === 3 ? 76 : 94, ringScore: leg.cleared * 820 + (n === 4 ? 750 : 0),
    elapsed: 175 - leg.timeLeft, cratesLeft: n >= 3 ? 2 : 3, cratesHit: n === 4 ? 1 : 0,
    crates: n === 3
      ? [{ x: -68, y: 94, z: 3692, age: 2.4, landed: false, hit: false, flareT: 0, vx: -8, vy: -21, vz: 22 }]
      : [],
  });
  f.rival = rivalAt(f.elapsed);
  if (n === 1) { // rival just ahead, climbing toward ring 1 off the right wing
    f.rival = { x: 54, y: 50, z: 296, ring: 0, heading: -0.12, roll: -0.3, finished: false };
  }
  if (n === 3) { // rival neck-and-neck at ring 9, storm cell behind her
    f.rival = { x: -34, y: 104, z: 3812, ring: 8, heading: -0.25, roll: 0.38, finished: false };
  }
  if (n === 2) { // rival visible ahead in the canyon, a ring up on the player
    f.rival = { x: 96, y: 82, z: 2488, ring: 5, heading: 0.3, roll: 0.55, finished: false };
  }
  if (n === 4) { // rival already turning final, off the right wing
    f.rival = { x: 166, y: 46, z: 5524, ring: 11, heading: -0.2, roll: -0.4, finished: false };
  }
  return rings[f.ring] || null;
}
