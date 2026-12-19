// Flight model and mission rules: throttle discipline, stall, crosswind gusts,
// storm-cell turbulence, a rival courier racing the same rings, flare-crate
// drops to the clinic village, hull damage and the graded final landing.
import { COURSE, clamp, lerp } from './config.js';
import { rings, terrainHeight, onRunway, storm, clinic } from './world.js';

// The rival flies the ring route offset east, one ring every ~5.2 s (home in
// about 62 s), so a clean run beats her and a sloppy one watches her pull away.
const RIVAL_WAYPOINTS = [
  { x: 48, y: 38, z: 40 },
  ...rings.map(r => ({ x: r.x + 62, y: r.y + 10, z: r.z })),
  { x: 98, y: 28, z: 5580 },
];
export const RIVAL_RING_SECONDS = 5.2;
export function rivalAt(elapsed) {
  const t = clamp(elapsed / RIVAL_RING_SECONDS, 0, RIVAL_WAYPOINTS.length - 1.001);
  const i = Math.floor(t), frac = t - i;
  const a = RIVAL_WAYPOINTS[i], b = RIVAL_WAYPOINTS[i + 1];
  const weave = Math.sin(elapsed * 0.8) * 14;
  return {
    x: lerp(a.x, b.x, frac) + weave, y: lerp(a.y, b.y, frac) + Math.sin(elapsed * 1.3) * 3,
    z: lerp(a.z, b.z, frac), ring: Math.min(rings.length, i),
    heading: Math.atan2(b.x - a.x, b.z - a.z), roll: clamp((b.x - a.x) / 220, -0.7, 0.7),
    finished: elapsed >= RIVAL_RING_SECONDS * rings.length,
  };
}

export function newFlight() {
  return {
    mode: 'title', // title | flying | paused | help | won | lost
    x: 0, y: 9, z: -120, heading: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, airborne: false, gearDown: true,
    ring: 0, cleared: 0, missed: 0, ringScore: 0, lastAccuracy: 0,
    hull: 100, timeLeft: COURSE.sunsetSeconds, elapsed: 0,
    warning: '', warningT: 0, gust: 0, shake: 0, score: 0,
    landingGrade: '', endReason: '', particles: [], message: '', messageT: 0,
    rival: rivalAt(0), crates: [], cratesLeft: 3, cratesHit: 0,
    wind: 0, vs: 0, dropCooldown: 0, beatRival: false,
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
  // Crosswind leg: gusts shove the plane sideways near the lighthouse, and
  // the storm cell east of it adds hard turbulence if you stray into it.
  f.gust = (f.z > 3450 && f.z < 4450) ? Math.sin(f.elapsed * 0.9) * 13 : 0;
  const stormDist = Math.hypot(f.x - storm.x, f.z - storm.z);
  const inStorm = stormDist < storm.r;
  if (inStorm) {
    f.gust += Math.sin(f.elapsed * 2.7) * 17;
    f.shake = Math.max(f.shake, 0.45);
    if (f.warningT <= 0) { f.warning = 'STORM CELL — TURBULENCE, SKIRT WEST'; f.warningT = 1.2; }
  } else if (Math.abs(f.gust) > 9 && f.warningT <= 0) { f.warning = 'CROSSWIND GUST'; f.warningT = 1.4; }
  f.wind = f.gust;
  f.rival = rivalAt(f.elapsed);
  f.dropCooldown = Math.max(0, f.dropCooldown - dt);
  if (input.drop && f.airborne && f.cratesLeft > 0 && f.dropCooldown <= 0) {
    f.cratesLeft--; f.dropCooldown = 1.4;
    f.crates.push({
      x: f.x, y: f.y - 7, z: f.z, age: 0, landed: false, hit: false, flareT: 0,
      vx: Math.sin(f.heading) * f.speed * 0.5, vy: -5, vz: Math.cos(f.heading) * f.speed * 0.5,
    });
    say(f, `FLARE CRATE AWAY — ${f.cratesLeft} LEFT`);
  }
  for (const c of f.crates) {
    c.age += dt;
    if (!c.landed) {
      c.vy = Math.max(c.vy - dt * 26, c.age > 0.7 ? -21 : -60); // parachute opens
      c.vx += (f.gust * 0.7 - c.vx) * dt * 0.9; c.vz *= 1 - dt * 1.05; // parachute kills the carry
      c.x += c.vx * dt * 1.4; c.y += c.vy * dt; c.z += c.vz * dt * 1.4;
      const ground = Math.max(terrainHeight(c.x, c.z), 0);
      if (c.y <= ground + 2) {
        c.y = ground + 2; c.landed = true; c.flareT = 7;
        c.hit = Math.hypot(c.x - clinic.x, c.z - clinic.z) < clinic.r;
        if (c.hit) { f.cratesHit++; f.ringScore += 750; say(f, 'CRATE ON THE CLINIC GREEN — +750'); }
        else say(f, 'CRATE DOWN — OFF THE CLINIC GREEN');
      }
    } else c.flareT -= dt;
  }
  f.crates = f.crates.filter(c => !c.landed || c.flareT > 0);
  const vx = Math.sin(f.heading) * Math.cos(f.pitch) * f.speed + f.gust;
  const vz = Math.cos(f.heading) * Math.cos(f.pitch) * f.speed;
  let vy = Math.sin(f.pitch) * f.speed * 0.82;
  const stalled = f.airborne && f.speed < COURSE.stallSpeed;
  if (stalled) { vy -= (COURSE.stallSpeed - f.speed) * 0.9; f.warning = 'STALL — NOSE DOWN, THROTTLE UP'; f.warningT = 0.4; }
  if (f.speed > 104) { f.warning = 'OVERSPEED — EASE THE THROTTLE'; f.warningT = 0.4; }
  f.vs = vy * 54; // feet per minute on the HUD, roughly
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
  f.beatRival = f.elapsed < RIVAL_RING_SECONDS * rings.length;
  f.score = f.ringScore + Math.round(f.timeLeft) * 12 + Math.round(f.hull) * 8
    + Math.round(gentle * 900) + (f.beatRival ? 600 : 0);
}
function lose(f, reason) { f.mode = 'lost'; f.endReason = reason; f.score = f.ringScore; }
export const headingDeg = f => ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
