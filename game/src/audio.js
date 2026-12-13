// Abyssal Lumen — synthesized sound only (WebAudio, no audio files).
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  cast() { tone(620, 0.35, "sine", 0.05, 180); },
  splash() { tone(220, 0.18, "triangle", 0.06, 90); tone(880, 0.12, "sine", 0.03, 440, 0.05); },
  bite() { tone(1180, 0.12, "square", 0.045); tone(1180, 0.12, "square", 0.045, null, 0.16); },
  strike() { tone(340, 0.2, "sawtooth", 0.05, 720); },
  creak(tension) { tone(90 + tension * 1.6, 0.09, "sawtooth", 0.018); },
  snap() { tone(1500, 0.08, "square", 0.07, 300); tone(160, 0.4, "triangle", 0.08, 60, 0.05); },
  catchFanfare(rare) {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, "triangle", 0.07, null, i * 0.11));
    if (rare) [1319, 1568].forEach((f, i) => tone(f, 0.5, "sine", 0.06, null, 0.48 + i * 0.14));
  },
  coin() { tone(1568, 0.1, "square", 0.035); tone(2093, 0.16, "square", 0.03, null, 0.07); },
  buy() { tone(784, 0.14, "triangle", 0.06); tone(1175, 0.22, "triangle", 0.06, null, 0.1); },
  denied() { tone(196, 0.22, "square", 0.04, 147); },
  dawn(met) { [392, 523, 659].forEach((f, i) => tone(f, 0.6, "sine", 0.05, null, i * 0.18)); if (met) tone(784, 0.9, "sine", 0.06, null, 0.6); },
};
