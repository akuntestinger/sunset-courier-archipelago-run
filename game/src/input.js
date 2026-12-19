// Keyboard and mouse: the mouse is the stick, W/S work the throttle lever.
import { clamp } from './config.js';

export function makeInput(canvas, hooks) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, seen: false };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    keys.add(e.code); hooks.key(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointermove', e => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
    mouse.seen = true;
  });
  canvas.addEventListener('pointerdown', () => hooks.click());
  return {
    read() {
      let pitch = 0, roll = 0;
      if (mouse.seen) { roll = clamp(mouse.x * 1.25, -1, 1); pitch = clamp(-mouse.y * 1.15, -1, 1); }
      if (keys.has('ArrowLeft') || keys.has('KeyA')) roll = -1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) roll = 1;
      if (keys.has('ArrowUp')) pitch = 1;
      if (keys.has('ArrowDown')) pitch = -1;
      return {
        pitch, roll,
        throttleUp: keys.has('KeyW'),
        throttleDown: keys.has('KeyS') || keys.has('Space'),
        boost: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        drop: keys.has('KeyF'),
      };
    },
  };
}
