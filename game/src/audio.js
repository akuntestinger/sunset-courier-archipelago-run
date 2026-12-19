// Synthesised sound: engine hum tied to throttle, ring chime, touchdown thud.
export function makeAudio() {
  let ctx = null, engine = null, gain = null, muted = false;
  function ensure() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 55;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      gain = ctx.createGain(); gain.gain.value = 0;
      engine.connect(filter).connect(gain).connect(ctx.destination);
      engine.start();
    } catch { ctx = null; }
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    start: ensure,
    toggleMute() { muted = !muted; if (gain) gain.gain.value = 0; return muted; },
    engine(throttle, flying) {
      if (!ctx || !gain) return;
      gain.gain.value = muted || !flying ? 0 : 0.015 + throttle * 0.05;
      engine.frequency.value = 48 + throttle * 74;
    },
    ring(perfect) { tone(perfect ? 1180 : 880, 0.34); tone(perfect ? 1760 : 1320, 0.4, 'sine', 0.1); },
    thud() { tone(90, 0.32, 'triangle', 0.3, 42); },
    fanfare() { [660, 880, 1100, 1320].forEach((n, i) => setTimeout(() => tone(n, 0.5, 'triangle', 0.16), i * 130)); },
  };
}
