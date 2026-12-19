// HUD and screens: speed/altitude tapes, compass ribbon, objective banner,
// a lit instrument cluster, and the title / help / win / loss panels.
import { COURSE, PALETTE as P, clamp } from './config.js';
import { rings } from './world.js';
import { objective, headingDeg } from './flight.js';
import { roundRect } from './plane.js';

export function drawHud(ctx, w, h, f, cam, t) {
  const u = h / 720;
  ctx.save(); ctx.scale(u, u);
  const W = w / u, H = 720;
  guideArrow(ctx, W, H, f, cam, u);
  compassRibbon(ctx, W, f);
  tape(ctx, 34, H * 0.30, 'SPEED', 'kt', f.speed, 20, COURSE.stallSpeed);
  tape(ctx, W - 118, H * 0.30, 'ALTITUDE', 'ft', f.y * 9, 200, 0);
  objectiveBanner(ctx, W, f);
  instrumentCluster(ctx, 26, H - 158, f, t);
  statusPanel(ctx, W - 252, H - 208, f);
  if (f.warningT > 0 && f.warning) banner(ctx, W / 2, 142, f.warning, '#ff6b5e');
  else if (f.messageT > 0 && f.message) banner(ctx, W / 2, 142, f.message, P.gold);
  ctx.restore();
}
function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(18,12,40,${alpha})`; roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function compassRibbon(ctx, W, f) {
  const cx = W / 2, y = 16, half = 230;
  panel(ctx, cx - half, y, half * 2, 44);
  const deg = headingDeg(f);
  ctx.fillStyle = P.cream; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const val = ((Math.round((deg + d) / 15) * 15) % 360 + 360) % 360;
    const x = cx + (val - deg + (val - deg > 180 ? -360 : val - deg < -180 ? 360 : 0)) * 3.4;
    if (x < cx - half + 18 || x > cx + half - 18) continue;
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[val] || String(val);
    ctx.font = `700 ${label.length > 2 ? 15 : 19}px system-ui, sans-serif`;
    ctx.fillText(label, x, y + 30);
  }
  ctx.fillStyle = P.coral;
  ctx.beginPath(); ctx.moveTo(cx - 9, y + 2); ctx.lineTo(cx + 9, y + 2); ctx.lineTo(cx, y + 15); ctx.fill();
  panel(ctx, cx - 42, y + 46, 84, 27, 0.72); // heading pill stays readable over cloud
  ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = P.gold;
  ctx.fillText(`${String(Math.round(deg)).padStart(3, '0')}°`, cx, y + 67);
}
function tape(ctx, x, y, label, unit, value, step, dangerBelow) {
  const w = 84, h = 252;
  panel(ctx, x, y, w, h);
  ctx.save(); roundRect(ctx, x, y, w, h, 14); ctx.clip();
  ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let i = -4; i <= 4; i++) {
    const v = base + i * step; if (v < 0) continue; const yy = y + h / 2 - (v - value) * (h / (step * 7));
    ctx.fillStyle = dangerBelow && v < dangerBelow ? '#ff8a7a' : 'rgba(255,243,214,0.85)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(String(Math.max(0, v)), x + w / 2, yy + 5);
    ctx.fillRect(x + 8, yy, 14, 2); ctx.fillRect(x + w - 22, yy, 14, 2);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,107,94,0.92)'; roundRect(ctx, x + 6, y + h / 2 - 19, w - 12, 38, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '800 24px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + w / 2, y + h / 2 + 8);
  ctx.font = '700 14px system-ui, sans-serif'; ctx.fillStyle = P.gold;
  ctx.fillText(`${label} ${unit}`, x + w / 2, y - 10);
}
function objectiveBanner(ctx, W, f) {
  panel(ctx, W / 2 - 330, 90, 660, 42, 0.55);
  ctx.fillStyle = P.cream; ctx.font = '800 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(objective(f), W / 2, 118);
  for (let i = 0; i < rings.length; i++) { // ring progress pips
    ctx.fillStyle = i < f.cleared ? P.gold : i === f.ring ? P.cyan : 'rgba(255,243,214,0.3)';
    ctx.beginPath(); ctx.arc(W / 2 - 132 + i * 24, 148, 6, 0, 7); ctx.fill();
  }
}
function banner(ctx, cx, y, text, color) {
  ctx.font = '800 24px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  panel(ctx, cx - w / 2, y + 22, w, 42, 0.72);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.fillText(text, cx, y + 50);
}
function guideArrow(ctx, W, H, f, cam, u) {
  const target = rings[f.ring] || { x: COURSE.endRunway.x, y: 40, z: COURSE.endRunway.z0 };
  const p = cam.project(target.x, target.y, target.z);
  if (p && p.x > 60 && p.x < W * u - 60 && p.y > 60 && p.y < H * u - 60) return;
  const bearing = Math.atan2(target.x - f.x, target.z - f.z) - f.heading;
  const a = Math.atan2(Math.sin(bearing), Math.cos(bearing));
  const cx = W / 2, cy = 210;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(clamp(a, -1.4, 1.4));
  ctx.fillStyle = P.gold; ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(20, 16); ctx.lineTo(0, 4); ctx.lineTo(-20, 16); ctx.fill();
  ctx.restore();
  ctx.fillStyle = P.cream; ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(Math.hypot(target.x - f.x, target.z - f.z) / 10)} m`, cx, cy + 52);
}
function dial(ctx, cx, cy, r, label, frac, text, color) {
  ctx.fillStyle = '#1d1638'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = 'rgba(255,243,214,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
  ctx.fillStyle = P.cream; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r * 0.62);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.fillText(text, cx, cy + r * 0.95);
}
function instrumentCluster(ctx, x, y, f, t) {
  panel(ctx, x, y, 330, 132, 0.78);
  ctx.fillStyle = 'rgba(255,179,71,0.16)'; roundRect(ctx, x + 6, y + 6, 318, 120, 11); ctx.fill();
  // Attitude ball: sky/ground split rolls and pitches with the plane.
  const cx = x + 66, cy = y + 66, r = 46;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-f.roll); ctx.translate(0, f.pitch * 52);
  ctx.fillStyle = '#3d7ea6'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.fillStyle = '#fff3d6'; ctx.fillRect(-r * 1.6, -1.5, r * 3.2, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx, cy + 7); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 30, cy); ctx.stroke();
  ctx.fillStyle = P.cream; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', cx, cy + r + 15);
  dial(ctx, x + 168, cy, 46, 'AIRSPEED kt', f.speed / 120, String(Math.round(f.speed)), P.cyan);
  dial(ctx, x + 268, cy, 46, 'ALTIMETER ft', (f.y * 9 % 1000) / 1000, String(Math.round(f.y * 9)), P.gold);
}
function statusPanel(ctx, x, y, f) {
  panel(ctx, x, y, 226, 182, 0.78);
  ctx.textAlign = 'left'; ctx.font = '700 14px system-ui, sans-serif';
  const mins = Math.max(0, Math.floor(f.timeLeft / 60)), secs = Math.max(0, Math.floor(f.timeLeft % 60));
  ctx.fillStyle = P.cream;
  ctx.fillText(`SUNSET IN  ${mins}:${String(secs).padStart(2, '0')}`, x + 16, y + 26);
  bar(ctx, x + 16, y + 42, 194, 'THROTTLE', f.throttle, P.amber);
  bar(ctx, x + 16, y + 66, 194, 'HULL', f.hull / 100, f.hull > 45 ? '#57b96e' : '#ff6b5e');
  // Rival race: her ring against yours, who is ahead, in plain words.
  const rivalRing = f.rival ? Math.min(12, f.rival.ring + 1) : 1;
  const gap = f.cleared - (f.rival ? f.rival.ring : 0);
  ctx.fillStyle = '#ffb347'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(`RIVAL RING ${rivalRing}/12`, x + 16, y + 94);
  ctx.fillStyle = gap > 0 ? '#3dff7a' : gap < 0 ? '#ff8a7a' : P.cream;
  ctx.fillText(gap > 0 ? `YOU +${gap}` : gap < 0 ? `RIVAL +${-gap}` : 'NECK & NECK', x + 138, y + 94);
  bar(ctx, x + 16, y + 108, 194, 'RACE', clamp((f.rival ? f.rival.ring : 0) / 12, 0, 1), '#ff8a5c');
  ctx.fillStyle = '#ffffff'; // white tick = your ring progress on the same bar
  ctx.fillRect(x + 90 + clamp(f.cleared / 12, 0, 1) * 118, y + 99, 3, 15);
  ctx.fillStyle = P.cream; ctx.font = '700 13px system-ui, sans-serif';
  const wind = Math.round(Math.abs(f.wind || 0));
  ctx.fillText(`WIND ${wind} kt ${f.wind > 1 ? '→' : f.wind < -1 ? '←' : '·'}`, x + 16, y + 132);
  ctx.fillText(`VS ${f.vs >= 0 ? '+' : ''}${Math.round((f.vs || 0) / 10) * 10}`, x + 118, y + 132);
  ctx.fillText(`SCORE  ${f.ringScore}`, x + 16, y + 154);
  ctx.fillStyle = f.gearDown ? '#3dff7a' : 'rgba(255,243,214,0.4)';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(f.gearDown ? '● GEAR' : '○ GEAR', x + 118, y + 154);
  ctx.fillStyle = P.gold;
  ctx.fillText(`FLARE CRATES ${'●'.repeat(f.cratesLeft ?? 3)}${'○'.repeat(3 - (f.cratesLeft ?? 3))}  [F] DROP`, x + 16, y + 174);
}
function bar(ctx, x, y, w, label, frac, color) {
  ctx.fillStyle = P.cream; ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,243,214,0.18)'; roundRect(ctx, x + 74, y - 7, w - 74, 13, 6); ctx.fill();
  ctx.fillStyle = color; roundRect(ctx, x + 74, y - 7, Math.max(8, (w - 74) * clamp(frac, 0, 1)), 13, 6); ctx.fill();
}

export function drawScreen(ctx, w, h, f, t) {
  if (f.mode === 'flying') return;
  const u = h / 720, W = w / u;
  ctx.save(); ctx.scale(u, u);
  if (f.mode === 'title') {
    ctx.fillStyle = 'rgba(16,8,38,0.34)'; ctx.fillRect(0, 0, W, 720);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(255,140,60,0.9)'; ctx.shadowBlur = 34;
    ctx.fillStyle = '#ffe9b0'; ctx.font = '900 92px system-ui, sans-serif';
    ctx.fillText('SUNSET COURIER', W / 2, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = P.cyan; ctx.font = '800 30px system-ui, sans-serif';
    ctx.fillText('— ARCHIPELAGO RUN —', W / 2, 212);
    panel(ctx, W / 2 - 390, 240, 780, 118, 0.72);
    ctx.fillStyle = P.cream; ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText('Race the rival courier home: thread 12 gold rings over the archipelago,', W / 2, 278);
    ctx.fillText('skirt the storm cell, drop flare crates on the clinic green,', W / 2, 308);
    ctx.fillText('and land on the lit runway before the sun sets.', W / 2, 338);
    const pulse = 1 + Math.sin(t * 3.4) * 0.03;
    ctx.save(); ctx.translate(W / 2, 428); ctx.scale(pulse, pulse);
    ctx.fillStyle = P.coral; roundRect(ctx, -190, -34, 380, 68, 34); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('▶  START ENGINE', 0, 11); ctx.restore();
    ctx.fillStyle = 'rgba(255,243,214,0.92)'; ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('Mouse steers · W/S throttle · Shift boost · F drops a flare crate · P pause · H help · M sound', W / 2, 500);
  } else if (f.mode === 'help' || f.mode === 'paused') {
    panel(ctx, W / 2 - 380, 105, 760, 475, 0.9);
    ctx.textAlign = 'center'; ctx.fillStyle = P.gold; ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(f.mode === 'help' ? 'HOW TO FLY' : 'PAUSED', W / 2, 172);
    ctx.fillStyle = P.cream; ctx.font = '600 21px system-ui, sans-serif'; ctx.textAlign = 'left';
    const lines = [
      'Mouse — steer: move to bank and climb/dive (or arrow keys / A,D)',
      'W / S — throttle up and down.  Shift — boost.  Space — air brake',
      'Take off past 52 kt with a gentle climb. Below 42 kt you stall.',
      'Fly through the centre of each gold ring for accuracy points.',
      'The coral rival races the same rings — beat her home for +600.',
      'F drops a flare crate: land it on the clinic green for +750.',
      'Mind the canyon spires, lighthouse gusts and the storm cell.',
      'After ring 12, slow below 74 kt, line up, and touch down gently.',
      'Hull and sunset timer are bottom-right. P resumes, R restarts.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2 - 340, 228 + i * 38));
  } else { // won / lost
    ctx.fillStyle = 'rgba(16,8,38,0.42)'; ctx.fillRect(0, 0, W, 720);
    panel(ctx, W / 2 - 360, 150, 720, 400, 0.9);
    ctx.textAlign = 'center';
    ctx.fillStyle = f.mode === 'won' ? P.gold : P.coral; ctx.font = '900 56px system-ui, sans-serif';
    ctx.fillText(f.mode === 'won' ? 'DELIVERED!' : 'DOWN IN THE DUSK', W / 2, 232);
    ctx.fillStyle = P.cream; ctx.font = '600 22px system-ui, sans-serif';
    wrap(ctx, f.mode === 'won' ? `The medicine is on the clinic island. ${f.landingGrade}.` : f.endReason, W / 2, 282, 620);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(`Rings ${f.cleared}/${rings.length}   ·   Crates ${f.cratesHit || 0}   ·   Hull ${Math.max(0, Math.round(f.hull))}%   ·   ${f.beatRival ? 'Beat the rival!' : 'Rival got home first'}`, W / 2, 372);
    ctx.fillStyle = P.gold; ctx.font = '900 46px system-ui, sans-serif';
    ctx.fillText(`SCORE ${f.score}`, W / 2, 438);
    ctx.fillStyle = P.cream; ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('Press R or click to fly again', W / 2, 500);
  }
  ctx.restore();
}
function wrap(ctx, text, cx, y, maxW) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW) { ctx.fillText(line, cx, yy); yy += 30; line = ''; }
    line += word + ' ';
  }
  ctx.fillText(line, cx, yy);
}
