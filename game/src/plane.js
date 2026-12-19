// The courier plane, drawn large in chase view: high wing, glass canopy with
// the pilot inside, spinning prop, medical cargo pod and blinking nav lights.
import { PALETTE as P, clamp } from './config.js';

export function drawPlane(ctx, w, h, f, t) {
  const s = h / 720 * 0.66;
  const cx = w / 2 + Math.sin(t * 9) * f.shake * 7;
  const cy = h * 0.705 - f.pitch * h * 0.05 + Math.sin(t * 2.1) * 2.2 + Math.cos(t * 11) * f.shake * 6;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.roll * 0.82);
  ctx.scale(s, s);
  const propSpin = t * (6 + f.throttle * 46);
  // Wingtip vortices curling back when the wing is working hard, plus a
  // landing-light beam thrown ahead when the gear is down.
  if (f.speed > 58) {
    ctx.strokeStyle = `rgba(255,250,240,${clamp((f.speed - 58) / 130, 0.12, 0.42)})`;
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sx * 246, -36);
      ctx.bezierCurveTo(sx * 262, 26, sx * 232, 84, sx * 252, 152 + Math.sin(t * 6 + sx) * 9);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(sx * 238, -30);
      ctx.bezierCurveTo(sx * 246, 34, sx * 222, 92, sx * 238, 146);
      ctx.stroke(); ctx.lineWidth = 5;
    }
  }
  if (f.gearDown) {
    const beam = ctx.createLinearGradient(0, -120, 0, -330);
    beam.addColorStop(0, 'rgba(255,240,190,0.18)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(-16, -122); ctx.lineTo(16, -122); ctx.lineTo(88, -336); ctx.lineTo(-88, -336);
    ctx.closePath(); ctx.fill();
  }
  // Propeller blur disc at the nose, far end of the fuselage.
  ctx.save(); ctx.translate(0, -128);
  ctx.fillStyle = 'rgba(230,240,255,0.16)';
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = propSpin + i * Math.PI * 2 / 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 90, Math.sin(a) * 29); ctx.stroke();
  }
  ctx.restore();
  // Main wing: teal top, cream tips, sunset rim light on the leading edge.
  const wing = ctx.createLinearGradient(0, -78, 0, -18);
  wing.addColorStop(0, '#14a3ad'); wing.addColorStop(0.6, P.teal); wing.addColorStop(1, '#084f5c');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-252, -34); ctx.quadraticCurveTo(-258, -58, -228, -62);
  ctx.lineTo(-40, -80); ctx.lineTo(40, -80); ctx.lineTo(228, -62);
  ctx.quadraticCurveTo(258, -58, 252, -34); ctx.lineTo(214, -16); ctx.lineTo(-214, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.moveTo(-252, -34); ctx.quadraticCurveTo(-258, -58, -228, -62); ctx.lineTo(-196, -60); ctx.lineTo(-192, -18); ctx.lineTo(-214, -16); ctx.fill();
  ctx.beginPath(); ctx.moveTo(252, -34); ctx.quadraticCurveTo(258, -58, 228, -62); ctx.lineTo(196, -60); ctx.lineTo(192, -18); ctx.lineTo(214, -16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.85)'; ctx.lineWidth = 3.4; // leading-edge rim
  ctx.beginPath(); ctx.moveTo(-240, -56); ctx.lineTo(-40, -78); ctx.lineTo(40, -78); ctx.lineTo(240, -56); ctx.stroke();
  ctx.strokeStyle = 'rgba(8,50,60,0.55)'; ctx.lineWidth = 2; // aileron + flap lines
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 92, -24); ctx.lineTo(sx * 206, -24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 150, -66); ctx.lineTo(sx * 150, -22); ctx.stroke();
  }
  // Struts down to the fuselage.
  ctx.strokeStyle = '#0a4a56'; ctx.lineWidth = 6;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 118, -34); ctx.lineTo(sx * 34, 26); ctx.stroke(); }
  // Fuselage: nose away at top, tail toward the camera at bottom.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#f7e3bb'); body.addColorStop(0.38, P.cream);
  body.addColorStop(0.72, '#e8cfa0'); body.addColorStop(1, '#b98d5f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -146);
  ctx.quadraticCurveTo(30, -138, 38, -96); ctx.quadraticCurveTo(48, -30, 44, 44);
  ctx.quadraticCurveTo(40, 108, 20, 140); ctx.lineTo(-20, 140);
  ctx.quadraticCurveTo(-40, 108, -44, 44); ctx.quadraticCurveTo(-48, -30, -38, -96);
  ctx.quadraticCurveTo(-30, -138, 0, -146); ctx.fill();
  ctx.fillStyle = P.coral; // cheatline
  ctx.beginPath(); ctx.moveTo(-45, 8); ctx.quadraticCurveTo(0, 26, 45, 8); ctx.lineTo(44, 30); ctx.quadraticCurveTo(0, 48, -44, 30); ctx.fill();
  // Engine cowling and spinner.
  ctx.fillStyle = P.teal;
  ctx.beginPath(); ctx.ellipse(0, -128, 27, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(0, -132, 10, 13, 0, 0, 7); ctx.fill();
  // Glass canopy with pilot silhouette and sky reflection.
  const glass = ctx.createLinearGradient(-26, -104, 26, -34);
  glass.addColorStop(0, '#bfefff'); glass.addColorStop(0.45, '#3d7ea6'); glass.addColorStop(1, '#173a5e');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -66, 27, 42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#22304a'; // pilot head + shoulders
  ctx.beginPath(); ctx.arc(0, -58, 11, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -38, 17, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(-11, -84, 7, 20, 0.35, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0a4a56'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -66, 27, 42, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-27, -66); ctx.lineTo(27, -66); ctx.stroke();
  // Medical cargo pod slung on the right flank, red cross on cream.
  ctx.fillStyle = '#f4f0e4';
  roundRect(ctx, 40, 34, 34, 62, 13); ctx.fill();
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d63a34';
  ctx.fillRect(52, 52, 10, 26); ctx.fillRect(44, 60, 26, 10);
  // Tailplane and fin with the sunset stripe and registration.
  ctx.fillStyle = P.teal;
  ctx.beginPath(); ctx.moveTo(-104, 128); ctx.quadraticCurveTo(-108, 108, -84, 106);
  ctx.lineTo(84, 106); ctx.quadraticCurveTo(108, 108, 104, 128); ctx.lineTo(70, 142); ctx.lineTo(-70, 142); ctx.fill();
  ctx.fillStyle = P.cream;
  ctx.beginPath(); ctx.moveTo(-104, 128); ctx.quadraticCurveTo(-108, 108, -84, 106); ctx.lineTo(-66, 107); ctx.lineTo(-64, 140); ctx.lineTo(-70, 142); ctx.fill();
  ctx.beginPath(); ctx.moveTo(104, 128); ctx.quadraticCurveTo(108, 108, 84, 106); ctx.lineTo(66, 107); ctx.lineTo(64, 140); ctx.lineTo(70, 142); ctx.fill();
  const fin = ctx.createLinearGradient(0, 40, 0, 142);
  fin.addColorStop(0, '#14a3ad'); fin.addColorStop(1, '#084f5c');
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(-7, 142); ctx.quadraticCurveTo(-10, 76, 4, 48);
  ctx.quadraticCurveTo(16, 66, 13, 142); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(2, 92, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#173a5e'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SC-12', 0, 128);
  // Landing gear when down.
  if (f.gearDown) {
    ctx.strokeStyle = '#33404f'; ctx.lineWidth = 6;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sx * 30, 52); ctx.lineTo(sx * 56, 104); ctx.stroke();
      ctx.fillStyle = '#1c2430'; ctx.beginPath(); ctx.ellipse(sx * 58, 112, 13, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd8e3'; ctx.beginPath(); ctx.arc(sx * 58, 112, 5.5, 0, 7); ctx.fill();
    }
  }
  // Nav lights: red port, green starboard, white tail strobe.
  const blink = (t * 1.4) % 1 < 0.14;
  glowDot(ctx, -250, -40, '#ff4d4d', blink ? 15 : 8);
  glowDot(ctx, 250, -40, '#3dff7a', blink ? 15 : 8);
  glowDot(ctx, 0, 146, '#ffffff', blink ? 13 : 5);
  ctx.restore();
}
function glowDot(ctx, x, y, color, r) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 7); ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { clamp };
