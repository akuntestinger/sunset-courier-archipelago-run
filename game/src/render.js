// Chase-view renderer: a small software 3D projector paints sky, sea, islands,
// canyon cliffs and spires, the lighthouse, the storm cell, the rival courier,
// falling flare crates, runways and rings in painter's order.
import { COURSE, PALETTE as P, clamp, seeded } from './config.js';
import { rings, islands, cliffs, spires, lighthouse, boats, clouds, storm, clinic, terrainHeight } from './world.js';

export function makeCamera(f, w, h) {
  const yaw = f.heading, pitch = f.pitch * 0.45;
  const fwd = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = [fwd[1] * right[2] - fwd[2] * right[1], fwd[2] * right[0] - fwd[0] * right[2], fwd[0] * right[1] - fwd[1] * right[0]];
  const cam = [f.x - fwd[0] * 34, f.y + 10 - fwd[1] * 34, f.z - fwd[2] * 34];
  const focal = h * 1.08;
  return {
    project(x, y, z) {
      const dx = x - cam[0], dy = y - cam[1], dz = z - cam[2];
      const cz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];
      if (cz < 3) return null;
      const cx = dx * right[0] + dy * right[1] + dz * right[2];
      const cy = dx * up[0] + dy * up[1] + dz * up[2];
      return { x: w / 2 + (cx / cz) * focal, y: h * 0.54 - (cy / cz) * focal, depth: cz, s: focal / cz };
    },
  };
}

export function renderScene(ctx, w, h, f, t) {
  const cam = makeCamera(f, w, h);
  const horizon = h * 0.54 + f.pitch * h * 0.42;
  paintSky(ctx, w, h, horizon, f, t);
  paintSea(ctx, w, h, horizon, f, t);
  const draw = [];
  const add = (x, y, z, fn) => { const p = cam.project(x, y, z); if (p && p.depth < 5200) draw.push({ d: p.depth, fn: () => fn(p) }); };
  for (const c of clouds) add(c.x, c.y, c.z, p => { if (p.y < horizon - 14) paintCloud(ctx, p, c, t); });
  for (const isl of islands) add(isl.x, 0, isl.z, p => paintIsland(ctx, cam, isl, p));
  for (const c of cliffs) add(c.x, 0, c.z, p => paintCliff(ctx, cam, c, p));
  for (const c of spires) add(c.x, 0, c.z, p => paintCliff(ctx, cam, c, p));
  for (const b of boats) add(b.x, 0, b.z, p => paintBoat(ctx, p, b, t));
  draw.sort((a, b) => b.d - a.d).forEach(o => o.fn());
  paintStorm(ctx, cam, f, t);
  paintClinicTarget(ctx, cam, t);
  const lamp = cam.project(lighthouse.x, 0, lighthouse.z);
  if (lamp && lamp.depth < 3200) paintLighthouse(ctx, lamp, t);
  paintRunway(ctx, cam, COURSE.startRunway, t, f);
  paintRunway(ctx, cam, COURSE.endRunway, t, f);
  paintBirds(ctx, cam, f, t);
  paintShadow(ctx, cam, f);
  paintRival(ctx, cam, f, t);
  for (const c of f.crates || []) paintCrate(ctx, cam, c, t);
  for (let i = rings.length - 1; i >= f.ring; i--) paintRing(ctx, cam, rings[i], i === f.ring, t);
  for (const p of f.particles) {
    const q = cam.project(p.x, p.y, p.z);
    if (q) { ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(2, 3.4 * q.s), 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  return cam;
}

function paintSky(ctx, w, h, horizon, f, t) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, '#241448'); g.addColorStop(0.42, '#6d2a63');
  g.addColorStop(0.74, '#d95d5e'); g.addColorStop(1, '#ffb347');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, horizon + 2);
  const rand = seeded(77); // early stars up high
  ctx.fillStyle = 'rgba(255,243,214,0.8)';
  for (let i = 0; i < 90; i++) { const x = rand() * w, y = rand() * horizon * 0.42; ctx.globalAlpha = 0.25 + rand() * 0.6; ctx.fillRect(x, y, 2, 2); }
  ctx.globalAlpha = 1;
  // The setting sun, fixed west-northwest of the route.
  let rel = (-0.62 - f.heading) % (Math.PI * 2);
  if (rel > Math.PI) rel -= Math.PI * 2; if (rel < -Math.PI) rel += Math.PI * 2;
  const sunX = w / 2 + Math.tan(clamp(rel, -1.2, 1.2)) * h * 1.08;
  const sunY = horizon - h * (0.05 + 0.16 * clamp(f.timeLeft / COURSE.sunsetSeconds, 0, 1));
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, h * 0.42);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)'); glow.addColorStop(0.25, 'rgba(255,150,90,0.45)'); glow.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, w, horizon + 2);
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(sunX, sunY, h * 0.045, 0, 7); ctx.fill();
  // Far island silhouettes on the horizon, parallax with heading.
  ctx.fillStyle = 'rgba(52,26,74,0.75)';
  for (let i = 0; i < 7; i++) {
    const bx = ((i * 0.23 - f.heading * 0.16) % 1.4 + 1.4) % 1.4 * w - w * 0.2;
    const bw = w * (0.16 + (i % 3) * 0.07), bh = h * (0.035 + (i % 4) * 0.016);
    ctx.beginPath(); ctx.moveTo(bx - bw / 2, horizon); ctx.quadraticCurveTo(bx, horizon - bh * 2, bx + bw / 2, horizon); ctx.fill();
  }
}
function paintSea(ctx, w, h, horizon, f, t) {
  const g = ctx.createLinearGradient(0, horizon, 0, h);
  g.addColorStop(0, '#c96f74'); g.addColorStop(0.16, '#6a558e'); g.addColorStop(0.45, P.sea); g.addColorStop(1, P.seaDeep);
  ctx.fillStyle = g; ctx.fillRect(0, horizon, w, h - horizon);
  const rand = seeded(99); // sun glitter and wave flecks rushing past
  for (let i = 0; i < 150; i++) {
    const depth = ((rand() + f.z * 0.00035 + t * 0.004) % 1);
    const y = horizon + depth * depth * (h - horizon);
    const x = ((rand() * 1.6 - 0.3 - f.x * 0.0002) % 1.3) * w;
    const len = 6 + depth * 90;
    ctx.strokeStyle = `rgba(255,${190 + (rand() * 50 | 0)},130,${0.10 + depth * 0.4})`;
    ctx.lineWidth = 1 + depth * 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
}
function paintCloud(ctx, p, c, t) {
  const r = Math.min(c.s * p.s, 165); if (r < 6) return;
  ctx.fillStyle = 'rgba(255,224,205,0.92)';
  for (const [dx, dy, s] of [[-0.7, 0.12, 0.62], [0, 0, 1], [0.75, 0.14, 0.66], [0.25, -0.24, 0.6]]) {
    ctx.beginPath(); ctx.ellipse(p.x + dx * r, p.y + dy * r * 0.4, r * s, r * s * 0.34, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(109,42,99,0.35)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.16, r * 0.95, r * 0.2, 0, 0, 7); ctx.fill();
}
function paintIsland(ctx, cam, isl, p) {
  const rx = isl.r * p.s, peakY = p.y - isl.h * p.s;
  if (rx < 4) return;
  ctx.strokeStyle = 'rgba(255,250,235,0.55)'; // surf foam ring
  ctx.lineWidth = Math.max(1.2, rx * 0.016);
  ctx.beginPath(); ctx.ellipse(p.x, p.y + rx * 0.012, rx * 1.05, rx * 0.145, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = P.sand; // beach rim
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, rx * 0.13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#2f8f57'; // grassy island top inside the beach
  ctx.beginPath(); ctx.ellipse(p.x, p.y - isl.h * p.s * 0.30, rx * 0.88, rx * 0.105, 0, 0, 7); ctx.fill();
  const lit = ctx.createLinearGradient(p.x - rx, peakY, p.x + rx, p.y);
  lit.addColorStop(0, '#57b96e'); lit.addColorStop(0.55, P.leaf); lit.addColorStop(1, P.leafDark);
  ctx.fillStyle = lit;
  ctx.beginPath(); ctx.moveTo(p.x - rx * 0.94, p.y);
  ctx.quadraticCurveTo(p.x - rx * 0.4, peakY + isl.h * p.s * 0.25, p.x, peakY);
  ctx.quadraticCurveTo(p.x + rx * 0.45, peakY + isl.h * p.s * 0.3, p.x + rx * 0.94, p.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,179,71,0.20)'; // sunset rim on the west slope
  ctx.beginPath(); ctx.moveTo(p.x - rx * 0.94, p.y);
  ctx.quadraticCurveTo(p.x - rx * 0.4, peakY + isl.h * p.s * 0.25, p.x, peakY);
  ctx.quadraticCurveTo(p.x - rx * 0.25, p.y - isl.h * p.s * 0.3, p.x - rx * 0.55, p.y); ctx.fill();
  if (p.s > 0.16) for (const tree of isl.trees) {
    const q = cam.project(tree.x, terrainHeight(tree.x, tree.z), tree.z);
    if (q) paintPalm(ctx, q.x, q.y, tree.s * q.s * 15, tree.lean);
  }
  if (p.s > 0.2) for (const house of isl.houses) {
    const q = cam.project(house.x, terrainHeight(house.x, house.z), house.z);
    if (q) paintHouse(ctx, q.x, q.y, house.s * q.s * 13, house.hue);
  }
}
function paintPalm(ctx, x, y, s, lean) {
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = Math.max(1.4, s * 0.09);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * s * 0.4, y - s * 0.7, x + lean * s, y - s); ctx.stroke();
  ctx.strokeStyle = '#1f7a45'; ctx.lineWidth = Math.max(1.2, s * 0.07);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.08 + i * 0.17);
    ctx.beginPath(); ctx.moveTo(x + lean * s, y - s);
    ctx.quadraticCurveTo(x + lean * s + Math.cos(a) * s * 0.55, y - s + Math.sin(a) * s * 0.5 - s * 0.16,
      x + lean * s + Math.cos(a) * s * 0.85, y - s + Math.sin(a) * s * 0.55 + s * 0.22); ctx.stroke();
  }
}
function paintHouse(ctx, x, y, s, hue) {
  ctx.fillStyle = ['#fff3d6', '#ffd9c0', '#cfe8ff'][Math.floor(hue * 3) % 3];
  ctx.fillRect(x - s * 0.5, y - s * 0.62, s, s * 0.62);
  ctx.fillStyle = '#a63d40';
  ctx.beginPath(); ctx.moveTo(x - s * 0.62, y - s * 0.62); ctx.lineTo(x, y - s * 1.05); ctx.lineTo(x + s * 0.62, y - s * 0.62); ctx.fill();
  ctx.fillStyle = '#ffca6a'; ctx.fillRect(x - s * 0.14, y - s * 0.42, s * 0.28, s * 0.28); // lit window
}
function paintCliff(ctx, cam, c, p) {
  const w2 = c.w / 2, d2 = c.d / 2;
  const corners = [[c.x - w2, c.h, c.z - d2], [c.x + w2, c.h, c.z - d2], [c.x + w2, 0, c.z - d2], [c.x - w2, 0, c.z - d2]]
    .map(([x, y, z]) => cam.project(x, y, z));
  if (corners.some(q => !q)) return;
  const g = ctx.createLinearGradient(corners[0].x, corners[0].y, corners[2].x, corners[2].y);
  g.addColorStop(0, '#cf7a52'); g.addColorStop(0.5, P.rock); g.addColorStop(1, P.rockDark);
  ctx.fillStyle = g;
  ctx.beginPath(); corners.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.4)'; ctx.lineWidth = Math.max(1, p.s * 2);
  for (let i = 1; i < 6; i++) { // strata lines
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(corners[0].x + (corners[3].x - corners[0].x) * t, corners[0].y + (corners[3].y - corners[0].y) * t);
    ctx.lineTo(corners[1].x + (corners[2].x - corners[1].x) * t, corners[1].y + (corners[2].y - corners[1].y) * t);
    ctx.stroke();
  }
  ctx.fillStyle = P.leafDark; // scrub on the rim
  ctx.beginPath(); ctx.ellipse((corners[0].x + corners[1].x) / 2, corners[0].y, Math.abs(corners[1].x - corners[0].x) / 2, Math.max(3, p.s * 9), 0, 0, 7); ctx.fill();
}
function paintBoat(ctx, p, b, t) {
  const s = b.s * p.s * 16; if (s < 3) return;
  const bob = Math.sin(t * 1.6 + b.z) * s * 0.05;
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.moveTo(p.x, p.y + bob - s * 1.5); ctx.lineTo(p.x, p.y + bob); ctx.lineTo(p.x + s * 0.8, p.y + bob); ctx.fill();
  ctx.fillStyle = '#a63d40';
  ctx.beginPath(); ctx.moveTo(p.x - s * 0.8, p.y + bob); ctx.lineTo(p.x + s * 0.9, p.y + bob); ctx.lineTo(p.x + s * 0.6, p.y + bob + s * 0.34); ctx.lineTo(p.x - s * 0.5, p.y + bob + s * 0.34); ctx.fill();
}
function paintLighthouse(ctx, p, t) {
  const s = p.s; if (s < 0.05) return;
  const hgt = lighthouse.h * s, wBase = 15 * s, wTop = 9 * s;
  ctx.fillStyle = '#5b4a68'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 52 * s, 10 * s, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const y0 = p.y - hgt * i / 5, y1 = p.y - hgt * (i + 1) / 5;
    const wa = wBase + (wTop - wBase) * i / 5, wb = wBase + (wTop - wBase) * (i + 1) / 5;
    ctx.fillStyle = i % 2 ? '#ff6b5e' : '#fff3d6';
    ctx.beginPath(); ctx.moveTo(p.x - wa, y0); ctx.lineTo(p.x + wa, y0); ctx.lineTo(p.x + wb, y1); ctx.lineTo(p.x - wb, y1); ctx.fill();
  }
  const lampY = p.y - hgt - 8 * s;
  ctx.fillStyle = '#2b2140'; ctx.fillRect(p.x - 11 * s, lampY - 8 * s, 22 * s, 16 * s);
  const beam = Math.sin(t * 0.7) * 0.9;
  const grad = ctx.createLinearGradient(p.x, lampY, p.x + Math.cos(beam) * 420 * s, lampY + Math.sin(beam) * 90 * s);
  grad.addColorStop(0, 'rgba(255,230,160,0.75)'); grad.addColorStop(1, 'rgba(255,230,160,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(p.x, lampY);
  ctx.lineTo(p.x + Math.cos(beam) * 430 * s, lampY + Math.sin(beam) * 90 * s - 26 * s);
  ctx.lineTo(p.x + Math.cos(beam) * 430 * s, lampY + Math.sin(beam) * 90 * s + 26 * s); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x, lampY, Math.max(2, 6 * s), 0, 7); ctx.fill();
}
function paintRunway(ctx, cam, r, t, f) {
  // Painted in segments so the strip still shows when its near end is
  // behind the chase camera on takeoff or short final.
  ctx.fillStyle = '#33304a';
  for (let z = r.z0; z < r.z1; z += 38) {
    const quad = [[r.x - r.halfWidth, 7, z], [r.x + r.halfWidth, 7, z],
      [r.x + r.halfWidth, 7, z + 38], [r.x - r.halfWidth, 7, z + 38]]
      .map(([x, y, zz]) => cam.project(x, y, zz));
    if (quad.some(q => !q)) continue;
    ctx.beginPath(); quad.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(quad[0].x, quad[0].y); ctx.lineTo(quad[3].x, quad[3].y);
    ctx.moveTo(quad[1].x, quad[1].y); ctx.lineTo(quad[2].x, quad[2].y); ctx.stroke();
  }
  for (let z = r.z0 + 26; z < r.z1 - 10; z += 46) { // centreline dashes
    const a = cam.project(r.x, 7.4, z), b = cam.project(r.x, 7.4, z + 22);
    if (a && b) { ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = Math.max(1.5, a.s * 2.2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  for (let z = r.z0; z <= r.z1; z += 42) for (const side of [-1, 1]) { // edge lights
    const q = cam.project(r.x + side * (r.halfWidth + 3), 8.5, z);
    if (q) { ctx.fillStyle = Math.sin(t * 4 + z) > 0 ? '#ffd166' : '#ff9d5c'; ctx.beginPath(); ctx.arc(q.x, q.y, clamp(q.s * 2.6, 1.6, 8), 0, 7); ctx.fill(); }
  }
  for (let i = -2; i <= 2; i++) { // threshold piano keys
    const a = cam.project(r.x + i * 6, 7.4, r.z0 + 6), b = cam.project(r.x + i * 6, 7.4, r.z0 + 34);
    if (a && b) { ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, a.s * 3); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  }
  // Sequenced approach lights ("the rabbit") running in to the threshold,
  // plus a PAPI row: two white, two red when you are on the glidepath.
  for (let i = 1; i <= 7; i++) {
    const q = cam.project(r.x, 6, r.z0 - i * 44);
    if (!q) continue;
    const lit = Math.floor(t * 3.2) % 7 === 7 - i;
    ctx.fillStyle = lit ? '#ffffff' : 'rgba(255,209,102,0.75)';
    ctx.shadowColor = '#ffd166'; ctx.shadowBlur = lit ? 18 : 5;
    ctx.beginPath(); ctx.arc(q.x, q.y, clamp(q.s * (lit ? 4.4 : 2.8), 1.6, 10), 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }
  const distToThreshold = Math.max(0, r.z0 - (f ? f.z : r.z0));
  const glideY = 10 + distToThreshold * 0.085;
  const whites = clamp(Math.round(2 + ((f ? f.y : glideY) - glideY) / 16), 0, 4);
  for (let i = 0; i < 4; i++) {
    const q = cam.project(r.x - r.halfWidth - 16 - i * 9, 9, r.z0 + 52);
    if (!q) continue;
    ctx.fillStyle = i < whites ? '#ffffff' : '#ff4d4d';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(q.x, q.y, clamp(q.s * 3.4, 1.8, 9), 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }
}
function paintShadow(ctx, cam, f) {
  const q = cam.project(f.x + 14, terrainHeight(f.x, f.z) + 1, f.z);
  if (!q) return;
  const r = clamp(90 * q.s * clamp(1 - f.y / 340, 0.25, 1), 4, 130);
  ctx.fillStyle = 'rgba(20,10,40,0.35)';
  ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.26, 0, 0, 7); ctx.fill();
}
function paintStorm(ctx, cam, f, t) {
  const base = cam.project(storm.x, 0, storm.z);
  const top = cam.project(storm.x, storm.h, storm.z);
  if (!base || !top || base.depth > 2100) return;
  const w2 = Math.min(storm.r * base.s * 0.40, 252);
  if (w2 < 26) return;
  const topY = top.y, baseY = base.y;
  // Rain shaft under the cell, streaking down-left in the crosswind.
  ctx.strokeStyle = 'rgba(190,215,245,0.55)'; ctx.lineWidth = Math.max(1.4, base.s * 2.2);
  const rand = seeded(4242);
  for (let i = 0; i < 90; i++) {
    const rx = base.x + (rand() - 0.5) * w2 * 1.5;
    const ry = baseY - rand() * (baseY - topY) * 0.62 - ((t * 190 + i * 37) % 60);
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 9 * base.s - 3, ry + 26 * base.s + 8); ctx.stroke();
  }
  // Towering dark cumulonimbus with a sunset-lit western edge.
  const layers = [[0, 0.30, 1.0], [-0.34, 0.44, 0.78], [0.36, 0.42, 0.8], [-0.14, 0.62, 0.62], [0.18, 0.66, 0.58], [0, 0.86, 0.46]];
  for (const [dx, dy, s] of layers) {
    const cy = baseY - (baseY - topY) * dy, r = w2 * s;
    const g = ctx.createRadialGradient(base.x + dx * w2 - r * 0.4, cy - r * 0.3, r * 0.1, base.x + dx * w2, cy, r);
    g.addColorStop(0, 'rgba(122,84,110,0.96)'); g.addColorStop(0.55, 'rgba(64,44,84,0.97)'); g.addColorStop(1, 'rgba(38,28,62,0.97)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(base.x + dx * w2, cy, r, r * 0.42, 0, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,170,110,0.55)'; ctx.lineWidth = Math.max(1.5, base.s * 3);
  ctx.beginPath(); ctx.ellipse(base.x - w2 * 0.52, baseY - (baseY - topY) * 0.52, w2 * 0.42, w2 * 0.30, 0.5, 2.4, 4.4); ctx.stroke();
  // Lightning flicker inside the cell every few seconds.
  if ((t * 0.45) % 1 < 0.07) {
    ctx.strokeStyle = 'rgba(255,246,190,0.95)'; ctx.lineWidth = Math.max(2, base.s * 4);
    ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = 22;
    let lx = base.x + w2 * 0.1, ly = baseY - (baseY - topY) * 0.66;
    ctx.beginPath(); ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (i % 2 ? -1 : 1) * w2 * 0.07; ly += (baseY - topY) * 0.11; ctx.lineTo(lx, ly); }
    ctx.stroke(); ctx.shadowBlur = 0;
  }
}
function paintClinicTarget(ctx, cam, t) {
  const p = cam.project(clinic.x, terrainHeight(clinic.x, clinic.z) + 3, clinic.z);
  if (!p || p.depth > 2300) return;
  const r = Math.min(clinic.r * p.s, 96); if (r < 5) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = clamp(r * 0.05, 1.5, 7);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.30, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#d63a34';
  ctx.beginPath(); ctx.moveTo(p.x - r * 0.4, p.y); ctx.lineTo(p.x + r * 0.4, p.y);
  ctx.moveTo(p.x, p.y - r * 0.16); ctx.lineTo(p.x, p.y + r * 0.16); ctx.stroke();
  const pulse = 1 + Math.sin(t * 3) * 0.06;
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.30 * pulse, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
function paintRival(ctx, cam, f, t) {
  const rv = f.rival; if (!rv) return;
  const p = cam.project(rv.x, rv.y, rv.z);
  if (!p || p.depth > 3000) return;
  const s = clamp(p.s * 7.5, 3, 92); if (s < 4) return;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((rv.roll || 0) * 0.8);
  ctx.fillStyle = 'rgba(20,10,40,0.30)';
  ctx.beginPath(); ctx.ellipse(s * 0.3, s * 1.15, s * 1.5, s * 0.32, 0, 0, 7); ctx.fill();
  const wing = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.2);
  wing.addColorStop(0, '#ff8a5c'); wing.addColorStop(1, '#c7432e');
  ctx.fillStyle = wing; // coral rival wings, cream tips
  ctx.beginPath();
  ctx.moveTo(-s * 2.5, -s * 0.1); ctx.lineTo(-s * 0.4, -s * 0.55); ctx.lineTo(s * 0.4, -s * 0.55);
  ctx.lineTo(s * 2.5, -s * 0.1); ctx.lineTo(s * 2.1, s * 0.22); ctx.lineTo(-s * 2.1, s * 0.22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.fillRect(-s * 2.5, -s * 0.1, s * 0.5, s * 0.3); ctx.fillRect(s * 2.0, -s * 0.1, s * 0.5, s * 0.3);
  const body = ctx.createLinearGradient(-s * 0.4, 0, s * 0.4, 0);
  body.addColorStop(0, '#ffe3c2'); body.addColorStop(1, '#c98d5f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.42, s * 1.25, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#173a5e';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.45, s * 0.26, s * 0.42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c7432e';
  ctx.beginPath(); ctx.moveTo(-s * 0.95, s * 1.05); ctx.lineTo(s * 0.95, s * 1.05); ctx.lineTo(s * 0.65, s * 1.3); ctx.lineTo(-s * 0.65, s * 1.3); ctx.fill();
  const blink = (t * 1.6) % 1 < 0.16;
  ctx.fillStyle = blink ? '#ffffff' : 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(0, s * 1.28, Math.max(1.6, s * 0.09), 0, 7); ctx.fill();
  ctx.restore();
  if (s > 16) {
    ctx.fillStyle = 'rgba(255,179,71,0.95)'; ctx.font = `800 ${clamp(s * 0.34, 11, 20)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText('RIVAL', p.x, p.y - s * 1.55);
  }
}
function paintCrate(ctx, cam, c, t) {
  const p = cam.project(c.x, c.y, c.z);
  if (!p || p.depth > 3200) return;
  const s = clamp(p.s * 3.4, 2.5, 46); if (s < 3) return;
  ctx.save(); ctx.translate(p.x, p.y);
  if (!c.landed) { // striped parachute canopy + shroud lines
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath(); ctx.arc(0, -s * 1.15, s * 1.15, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.cream;
    ctx.beginPath(); ctx.arc(0, -s * 1.15, s * 0.62, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = Math.max(1, s * 0.05);
    for (const dx of [-1.05, -0.4, 0.4, 1.05]) {
      ctx.beginPath(); ctx.moveTo(dx * s, -s * 1.15); ctx.lineTo(0, -s * 0.25); ctx.stroke();
    }
  }
  ctx.fillStyle = '#f4f0e4'; ctx.fillRect(-s * 0.42, -s * 0.25, s * 0.84, s * 0.72);
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.strokeRect(-s * 0.42, -s * 0.25, s * 0.84, s * 0.72);
  ctx.fillStyle = '#d63a34';
  ctx.fillRect(-s * 0.09, -s * 0.14, s * 0.18, s * 0.5); ctx.fillRect(-s * 0.27, s * 0.02, s * 0.54, s * 0.18);
  const flare = c.landed ? 1 : 0.55 + Math.sin(t * 9) * 0.2; // burning flare
  const g = ctx.createRadialGradient(0, s * 0.6, 1, 0, s * 0.6, s * 1.5 * flare);
  g.addColorStop(0, 'rgba(255,120,60,0.9)'); g.addColorStop(1, 'rgba(255,80,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, s * 0.6, s * 1.5 * flare, 0, 7); ctx.fill();
  ctx.restore();
}
function paintBirds(ctx, cam, f, t) {
  ctx.strokeStyle = 'rgba(30,18,54,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let flock = 0; flock < 3; flock++) {
    const bx = f.x + Math.sin(flock * 2.4 + t * 0.05) * 420 - 180 + flock * 190;
    const bz = f.z + 520 + flock * 640 + Math.sin(t * 0.11 + flock) * 90;
    const by = 150 + flock * 42;
    for (let i = 0; i < 7; i++) {
      const p = cam.project(bx + (i % 4) * 26 - 40, by + Math.floor(i / 4) * 13, bz + i * 17);
      if (!p || p.depth > 2600) continue;
      const s = clamp(p.s * 8, 2, 9), flap = Math.sin(t * 7 + i * 1.3) * s * 0.42;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - flap); ctx.quadraticCurveTo(p.x - s * 0.3, p.y + s * 0.24, p.x, p.y);
      ctx.quadraticCurveTo(p.x + s * 0.3, p.y + s * 0.24, p.x + s, p.y - flap); ctx.stroke();
    }
  }
}
function paintRing(ctx, cam, ring, active, t) {
  const p = cam.project(ring.x, ring.y, ring.z);
  if (!p) return;
  const r = ring.r * p.s;
  if (r < 3) return;
  const pulse = active ? 1 + Math.sin(t * 4) * 0.035 : 1;
  ctx.save();
  ctx.globalAlpha = active ? 1 : 0.5;
  ctx.shadowColor = active ? '#ffb347' : '#5ee7df'; ctx.shadowBlur = active ? 26 : 8;
  ctx.strokeStyle = active ? P.gold : P.cyan;
  ctx.lineWidth = clamp(r * 0.085, 2, 15);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * pulse, r * 0.94 * pulse, 0, 0, 7); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = active ? '#fff3d6' : 'rgba(255,243,214,0.7)';
  ctx.lineWidth = clamp(r * 0.03, 1, 5);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.9 * pulse, r * 0.85 * pulse, 0, 0, 7); ctx.stroke();
  if (active) { // chevrons marching around the active ring
    ctx.fillStyle = P.coral;
    for (let i = 0; i < 4; i++) {
      const a = t * 1.7 + i * Math.PI / 2;
      const cx = p.x + Math.cos(a) * r * 1.14, cy = p.y + Math.sin(a) * r * 1.07;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + Math.PI / 2);
      const s = clamp(r * 0.13, 4, 20);
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.6); ctx.lineTo(-s * 0.7, s * 0.6); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#fff3d6'; ctx.font = `700 ${clamp(r * 0.34, 12, 44)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillText(String(ring.index + 1), p.x, p.y - r * 1.22);
  }
  ctx.restore();
}
