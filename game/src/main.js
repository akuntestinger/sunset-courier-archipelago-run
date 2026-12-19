// Sunset Courier — Archipelago Run. Wires input, flight, rendering, HUD and
// sound into one requestAnimationFrame loop; ?shot=1..4 stages a screenshot.
import { newFlight, stepFlight } from './flight.js';
import { renderScene } from './render.js';
import { drawPlane } from './plane.js';
import { drawHud, drawScreen } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
let flight = newFlight();
const audio = makeAudio();
const shot = Number(new URLSearchParams(location.search).get('shot') || 0);
if (shot >= 1 && shot <= 4) stageShot(flight, shot);
let lastCleared = flight.cleared, lastMode = flight.mode;

function start() {
  if (flight.mode === 'title') { flight.mode = 'flying'; audio.start(); }
  else if (flight.mode === 'won' || flight.mode === 'lost') { flight = newFlight(); flight.mode = 'flying'; audio.start(); }
}
const input = makeInput(canvas, {
  click: start,
  key(code) {
    if (code === 'Enter' || code === 'Space') start();
    if (code === 'KeyR' && flight.mode !== 'title') { flight = newFlight(); flight.mode = 'flying'; }
    if (code === 'KeyP') flight.mode = flight.mode === 'paused' ? 'flying' : flight.mode === 'flying' ? 'paused' : flight.mode;
    if (code === 'KeyH') flight.mode = flight.mode === 'help' ? 'flying' : 'help';
    if (code === 'KeyM') audio.toggleMute();
  },
});
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
}
addEventListener('resize', resize); resize();

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  const t = now / 1000;
  if (!shot) stepFlight(flight, input.read(), dt);
  else { flight.warningT = Math.max(0, flight.warningT - dt * 0.1); }
  if (flight.cleared > lastCleared) { audio.ring(flight.lastAccuracy > 0.82); lastCleared = flight.cleared; }
  if (flight.mode !== lastMode) {
    if (flight.mode === 'won') audio.fanfare();
    if (flight.mode === 'lost') audio.thud();
    lastMode = flight.mode;
    status.textContent = flight.mode === 'won' ? `Delivered. Score ${flight.score}.`
      : flight.mode === 'lost' ? flight.endReason : '';
  }
  audio.engine(flight.throttle, flight.mode === 'flying');
  const w = canvas.width, h = canvas.height;
  const cam = renderScene(ctx, w, h, flight, t);
  drawPlane(ctx, w, h, flight, t);
  if (flight.mode !== 'title') drawHud(ctx, w, h, flight, cam, t);
  drawScreen(ctx, w, h, flight, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
