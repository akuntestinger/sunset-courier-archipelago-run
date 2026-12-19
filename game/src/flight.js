// Flight model and mission rules: throttle discipline, stall, crosswind gusts,
// hull damage, ring scoring and the graded final landing.
import { COURSE, clamp } from './config.js';
import { rings, terrainHeight, onRunway } from './world.js';

export function newFlight() {
  return {
    mode: 'title', // title | flying | paused | help | won | lost
    x: 0, y: 9, z: -120, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, airborne: false, gearDown: true,
    ring: 0, cleared: 0, missed: 0, ringScore: 0, lastAccuracy: 0,
    hull: 100, timeLeft: COURSE.sunsetSeconds, elapsed: 0,
    warning: '', warningT: 0, gust: 0, shake: 0, score: 0,
    landingGrade: '', endReason: '', particles: [], message: '', messageT: 0,
  };
}
export function objective(f) {
  if (f.ring < rings.length) return `DELIVER THE MEDICAL CARGO — RING ${f.ring + 1}/${rings.length}`;
  return 'ALL RINGS CLEAR — LAND ON THE LIT RUNWAY';
}
function say(f, text) { f.message = text; f.messageT = 2.6; }
function burst(f, n, color) {
  for (let i = 0; i < n; i++) f.particles.push({
    x: f.x, y: f.y, z: f.z, vx: (Math.random() - 0.5) * 26, vy: Math.random() * 18,
    vz: (Math.random() - 0.5) * 26, life: 0.9, color,
  });
}

export function stepFlight(f, input, dt) {
  if (f.mode !== 'flying') return;
  f.elapsed += dt; f.timeLeft -= dt;
  f.warningT = Math.max(0, f.warningT - dt); f.messageT = Math.max(0, f.messageT - dt);
  f.shake = Math.max(0, f.shake - dt * 2.2);
  // Throttle: W/S work the lever, Shift is a short boost that heats the engine.
  if (input.throttleUp) f.throttle = clamp(f.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) f.throttle = clamp(f.throttle - dt * 0.7, 0, 1);
  const boost = input.boost && f.throttle > 0.7 ? 14 : 0;
  const target = f.throttle * COURSE.maxSpeed + boost - Math.max(0, f.pitch) * 46;
  f.speed += clamp(target - f.speed, -26 * dt, 17 * dt);
  // Stick: mouse position or arrows ask for pitch and bank; the plane eases there.
  const wantPitch = clamp(input.pitch, -1, 1) * 0.52;
  const wantRoll = clamp(input.roll, -1, 1) * 1.05;
  f.pitch += clamp(wantPitch - f.pitch, -dt * 1.5, dt * 1.5);
  f.roll += clamp(wantRoll - f.roll, -dt * 2.6, dt * 2.6);
  const authority = clamp(f.speed / 70, 0.25, 1.15);
  f.heading += Math.sin(f.roll) * 0.88 * authority * dt;
  // Crosswind leg: gusts shove the plane sideways near the lighthouse.
  f.gust = (f.z > 3450 && f.z < 4450) ? Math.sin(f.elapsed * 0.9) * 13 : 0;
  if (Math.abs(f.gust) > 9 && f.warningT <= 0) { f.warning = 'CROSSWIND GUST'; f.warningT = 1.4; }
  const vx = Math.sin(f.heading) * Math.cos(f.pitch) * f.speed + f.gust;
  const vz = Math.cos(f.heading) * Math.cos(f.pitch) * f.speed;
  let vy = Math.sin(f.pitch) * f.speed * 0.82;
  const stalled = f.airborne && f.speed < COURSE.stallSpeed;
  if (stalled) { vy -= (COURSE.stallSpeed - f.speed) * 0.9; f.warning = 'STALL — NOSE DOWN, THROTTLE UP'; f.warningT = 0.4; }
  if (f.speed > 104) { f.warning = 'OVERSPEED — EASE THE THROTTLE'; f.warningT = 0.4; }
  f.x += vx * dt * 1.55; f.z += vz * dt * 1.55; f.y += vy * dt * 1.35;
  f.y = Math.min(f.y, COURSE.ceiling);
  f.gearDown = f.y < 90 || f.ring >= rings.length;
  if (!f.airborne && f.speed > COURSE.liftSpeed && f.pitch > 0.06) {
    f.airborne = true; say(f, 'AIRBORNE — FOLLOW THE GOLD RINGS');
  }
  for (const p of f.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.life -= dt; }
  f.particles = f.particles.filter(p => p.life > 0);
  checkRing(f); checkGround(f);
  if (f.timeLeft <= 0 && f.mode === 'flying') lose(f, 'The sun set over the archipelago with the cargo still aboard.');
  if (f.hull <= 0 && f.mode === 'flying') lose(f, 'The hull gave out. The clinic boat picks you up at dawn.');
}
function checkRing(f) {
  const ring = rings[f.ring];
  if (!ring) return;
  const d = Math.hypot(f.x - ring.x, f.y - ring.y, f.z - ring.z);
  if (d < ring.r) {
    f.lastAccuracy = clamp(1 - Math.hypot(f.x - ring.x, f.y - ring.y) / ring.r, 0, 1);
    f.ringScore += Math.round(400 + 600 * f.lastAccuracy);
    f.cleared++; f.ring++;
    burst(f, 26, '#ffd166');
    say(f, f.lastAccuracy > 0.82 ? 'PERFECT RING!' : `RING ${f.cleared}/${rings.length} CLEAR`);
    if (f.ring >= rings.length) say(f, 'COURSE CLEAR — LINE UP ON THE LIT RUNWAY');
  } else if ((f.z > ring.z + 130 && Math.cos(f.heading) > 0) || (f.z > ring.z && d > 460)) {
    f.missed++; f.ring++;
    say(f, `RING MISSED (${f.missed}) — KEEP FLYING`);
    if (f.missed >= 4) lose(f, 'Four rings missed: the courier route is lost in the dusk.');
  }
}
function checkGround(f) {
  const ground = terrainHeight(f.x, f.z);
  const floorY = Math.max(ground, 0) + 6;
  if (f.y > floorY) return;
  const onEnd = onRunway(f.x, f.z, 'end'), onStart = onRunway(f.x, f.z, 'start');
  const aligned = Math.abs(Math.sin(f.heading)) < 0.42;
  if (f.airborne && onEnd && f.ring >= rings.length) {
    if (f.speed <= 74 && aligned && f.pitch > -0.34) return win(f);
    f.hull -= 34; f.shake = 1; f.y = floorY + 16; f.speed *= 0.82;
    say(f, 'HARD TOUCHDOWN — GO AROUND AND SLOW DOWN');
    return;
  }
  if (!f.airborne && (onStart || onEnd)) { f.y = floorY; return; } // rolling
  if (f.airborne && f.speed < 70 && aligned && ground > 2 && f.pitch > -0.2) {
    f.hull -= 18; f.shake = 0.8; f.y = floorY + 10; f.speed *= 0.85;
    say(f, 'ROUGH FIELD TOUCHDOWN — HULL DAMAGED');
    return;
  }
  if (f.airborne) lose(f, ground <= 1 ? 'You ditched in the sea short of the clinic island.'
    : 'You clipped the terrain. The cargo pod floats — you do too, barely.');
  else f.y = floorY;
}
function win(f) {
  f.mode = 'won';
  const gentle = clamp(1 - Math.abs(f.speed - 58) / 40, 0, 1);
  f.landingGrade = gentle > 0.8 ? 'GREASED LANDING' : gentle > 0.5 ? 'FIRM BUT SAFE' : 'YOU ARE DOWN — THAT COUNTS';
  f.score = f.ringScore + Math.round(f.timeLeft) * 12 + Math.round(f.hull) * 8 + Math.round(gentle * 900);
}
function lose(f, reason) { f.mode = 'lost'; f.endReason = reason; f.score = f.ringScore; }
export const headingDeg = f => ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
