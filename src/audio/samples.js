// Short instrument samples, synthesised once at start-up and then replayed at
// different speeds: the same trick the 16-bit consoles used, at their 32 kHz.

export const RATE = 32000;
const TAU = Math.PI * 2;

let seed = 1;
export const white = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed / 2147483648; };

/** Two-pole resonant filter, run in place. */
export function filter(d, type, freq, q = 0.7) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const f = typeof freq === 'function' ? freq : () => freq;
  let b0, b1, b2, a1, a2;
  for (let i = 0; i < d.length; i++) {
    if (i % 32 === 0) {
      const w = (TAU * Math.min(f(i / RATE), RATE * 0.45)) / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
      if (type === 'low') { b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; } else if (type === 'high') { b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; } else { b0 = al / a0; b1 = 0; b2 = -al / a0; }
      a1 = (-2 * c) / a0;
      a2 = (1 - al) / a0;
    }
    const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    d[i] = y;
  }
  return d;
}
export const make = (dur, fn) => { const d = new Float32Array(Math.round(dur * RATE)); for (let i = 0; i < d.length; i++) d[i] = fn(i / RATE, i); return d; };
export const normalise = (d, peak = 0.9) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };

/** Sum of harmonics; amp(h, t) shapes the tone over time. Whole-number pitches loop cleanly every second. */
function additive(dur, voices, amp, top = 9000) {
  const d = new Float32Array(Math.round(dur * RATE)), STEP = 64;
  voices.forEach(([f, gain, phase = 0]) => {
    for (let h = 1; h * f < top; h++) {
      // Each harmonic is a rotating vector: far cheaper than calling sin() per sample
      const w = (TAU * f * h) / RATE, cw = Math.cos(w), sw = Math.sin(w);
      let s = Math.sin(phase * h * 2.4), c = Math.cos(phase * h * 2.4), a = gain * amp(h, 0);
      for (let i = 0; i < d.length; i += STEP) {
        const next = gain * amp(h, (i + STEP) / RATE), da = (next - a) / STEP, end = Math.min(i + STEP, d.length);
        for (let j = i; j < end; j++) {
          d[j] += a * s;
          a += da;
          const t = s * cw + c * sw;
          c = c * cw - s * sw;
          s = t;
        }
        a = next;
      }
    }
  });
  return d;
}

const sweep = (dur, f0, f1, shape) => { let ph = 0; return make(dur, (t) => { ph += (f0 * (f1 / f0) ** (t / dur)) / RATE; return shape(ph % 1) * Math.min(1, (dur - t) / 0.02); }); };
const square = (p) => (p < 0.5 ? 0.6 : -0.6);

/** Vowel-shaped burst, for the big man's laugh. */
function ho(pitch, dur) {
  let ph = 0;
  const src = make(dur, (t) => {
    const p = pitch * (1.16 - 0.4 * (t / dur)) * (1 + 0.012 * Math.sin(TAU * 5.5 * t));
    ph += p / RATE;
    const pulse = (1 - (ph % 1)) ** 3 - 0.25;
    const voice = Math.min(1, Math.max(0, (t - 0.05) / 0.035)) * Math.min(1, Math.max(0, (dur - t) / 0.12));
    const breath = Math.max(0, 1 - Math.abs(t - 0.045) / 0.05);
    return pulse * voice + white() * (0.1 * breath + 0.018 * voice);
  });
  const out = new Float32Array(src.length);
  for (const [f, q, g] of [[430, 5, 1], [760, 7, 0.62], [2350, 9, 0.1], [130, 1.4, 0.5]]) {
    const b = filter(src.slice(), 'band', f, q);
    for (let i = 0; i < b.length; i++) out[i] += b[i] * g;
  }
  return normalise(out.map((v) => Math.tanh(v * 2)));
}

/** { data, base: pitch in Hz it was made at, loop: [start, end] in seconds } */
export function buildSamples() {
  const s = {};
  s.strings = { base: 220, loop: [0.5, 1.5], data: normalise(additive(1.5, [[220, 1], [221, 0.8, 1], [218, 0.8, 2]], (h) => 1 / h ** 1.15, 7000)) };
  s.choir = { base: 220, loop: [0.5, 1.5], data: normalise(additive(1.5, [[220, 1], [222, 0.7, 1], [219, 0.7, 2]], (h) => {
    const f = h * 220;
    return (Math.exp(-(((f - 640) / 230) ** 2)) + 0.6 * Math.exp(-(((f - 1080) / 260) ** 2)) + 0.16 * Math.exp(-(((f - 2700) / 420) ** 2)) + 0.1 / h);
  }, 4200)) };
  s.brass = { base: 220, loop: [0.5, 1.5], data: normalise(additive(1.5, [[220, 1], [221, 0.55, 1]], (h, t) => {
    const open = 2.2 + 7 * Math.min(1, t / 0.06) - 2 * Math.min(1, Math.max(0, (t - 0.06) / 0.25));
    return Math.exp(-h / open) * (h === 1 ? 0.8 : 1);
  }, 8000)) };
  // Overdriven lead: root and fifth pushed through a soft clipper
  const lead = additive(1.5, [[220, 1], [221, 0.6, 1]], (h) => 1 / h, 5000).map((v) => Math.tanh(v * 2.6));
  s.lead = { base: 220, loop: [0.5, 1.5], data: normalise(filter(lead, 'low', 4200, 0.9)) };
  s.chug = { base: 110, data: normalise(filter(additive(0.5, [[110, 1], [165, 0.8, 1], [220, 0.4]], (h, t) => Math.exp(-t * 7) / h, 5000).map((v) => Math.tanh(v * 5) ), 'low', (t) => 900 + 2600 * Math.exp(-t * 16), 1)) };
  s.bass = { base: 55, data: normalise(additive(1.1, [[55, 1]], (h, t) => (Math.exp(-t * (1.6 + h * 0.9)) / h ** 0.85) * (h % 5 ? 1 : 0.3), 3800).map((v, i) => Math.tanh(v * 1.6) + 0.18 * white() * Math.exp(-i / 220))) };
  s.bell = { base: 880, data: normalise(make(2.2, (t) => {
    const a = 1 - Math.exp(-t * 2500);
    return a * (Math.sin(TAU * 880 * t) * Math.exp(-t * 3) + 0.55 * Math.sin(TAU * 1760 * t) * Math.exp(-t * 4.5) + 0.32 * Math.sin(TAU * 2640 * t) * Math.exp(-t * 8) + 0.26 * Math.sin(TAU * 4752 * t) * Math.exp(-t * 13) + 0.1 * Math.sin(TAU * 7480 * t) * Math.exp(-t * 22));
  })) };
  // Orchestra hit in bare fifths, so it fits major and minor chords alike
  s.hit = { base: 220, data: normalise(additive(0.9, [[110, 0.7], [165, 0.5, 1], [220, 1, 2], [330, 0.8, 0.4], [440, 0.6, 2]], (h, t) => Math.exp(-t * (3 + h * 0.7)) / h, 7000).map((v, i) => v + white() * 1.6 * Math.exp(-i / 500))) };
  s.timpani = { base: 110, data: normalise(make(1.4, (t) => Math.sin(TAU * 110 * t + 1.2 * Math.exp(-t * 40)) * Math.exp(-t * 3.2) + 0.5 * Math.sin(TAU * 165 * t) * Math.exp(-t * 5) + 0.3 * Math.sin(TAU * 219 * t) * Math.exp(-t * 7) + 0.4 * white() * Math.exp(-t * 90))) };
  // Drum kit
  s.kick = { data: normalise(make(0.32, (t) => Math.tanh(2.2 * Math.sin(TAU * (48 * t + 3.4 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 11)) + 0.35 * white() * Math.exp(-t * 260))) };
  s.snare = { data: normalise(make(0.3, (t) => 0.75 * Math.sin(TAU * (185 * t + 1.1 * (1 - Math.exp(-t * 50)))) * Math.exp(-t * 20) + 0.9 * white() * Math.exp(-t * 15)).map((v) => Math.tanh(v * 1.8))) };
  s.tom = { base: 110, data: normalise(make(0.5, (t) => Math.sin(TAU * (110 * t + 2 * (1 - Math.exp(-t * 22)))) * Math.exp(-t * 7.5) + 0.2 * white() * Math.exp(-t * 60))) };
  s.hat = { data: normalise(filter(make(0.07, (t) => white() * Math.exp(-t * 75)), 'high', 7500)) };
  s.open = { data: normalise(filter(make(0.34, (t) => white() * Math.exp(-t * 11)), 'high', 6800)) };
  s.crash = { data: normalise(filter(make(1.7, (t) => white() * (Math.exp(-t * 2.6) + 0.6 * Math.exp(-t * 20))), 'high', 3600)) };
  // Sleigh bells: a handful of tiny jingles struck almost together
  s.sleigh = { data: normalise(make(0.26, (t) => {
    let v = 0;
    for (const [f, d] of [[4310, 0], [5230, 0.006], [6170, 0.013], [7090, 0.004], [8420, 0.019], [5710, 0.028]]) if (t > d) v += Math.sin(TAU * f * t) * Math.exp(-(t - d) * 20);
    return v + 0.5 * white() * Math.exp(-t * 60);
  })) };
  // Sound effects
  s.move = { data: normalise(sweep(0.055, 700, 1150, square), 0.6) };
  s.deny = { data: normalise(make(0.26, (t) => (t % 0.13 < 0.09 ? square((t * 98) % 1) + 0.5 * square((t * 104) % 1) : 0))) };
  s.confirm = { data: normalise(make(0.42, (t) => { const n = [659, 988, 1319, 1976][Math.min(3, Math.floor(t / 0.05))]; return (square((t * n) % 1) + 0.5 * Math.sin(TAU * n * 2 * t)) * Math.exp(-Math.max(0, t - 0.15) * 11); })) };
  s.jet = { data: normalise(filter(make(1.5, (t) => white() * Math.min(1, t / 0.05) * Math.exp(-t * 1.9) + 0.5 * Math.sin(TAU * 52 * t + white() * 0.5) * Math.exp(-t * 2.4)), 'low', (t) => 500 + 3800 * Math.exp(-t * 2.4) * Math.min(1, t / 0.08), 1.3)) };
  s.slam = { data: normalise(make(0.9, (t) => Math.tanh(3 * Math.sin(TAU * (38 * t + 4 * (1 - Math.exp(-t * 18)))) * Math.exp(-t * 4.5) + white() * 1.2 * Math.exp(-t * 14)))) };
  const laugh = new Float32Array(RATE * 1.75);
  [[0, 158, 0.34], [0.4, 146, 0.34], [0.8, 136, 0.74]].forEach(([at, p, dur]) => laugh.set(ho(p, dur), Math.round(at * RATE)));
  s.laugh = { data: laugh };
  return s;
}

/** The end runs into the beginning, so that a loop has no seam. */
export const seam = (d) => { const m = Math.round(0.15 * RATE), out = d.slice(0, d.length - m); for (let i = 0; i < m; i++) out[i] = d[i] * (i / m) + d[d.length - m + i] * (1 - i / m); return normalise(out); };
/** Extra instruments and effects for the levels. */
export function buildLevelSamples() {
  const s = {}, sin = (f, t) => Math.sin(TAU * f * t), wave = (p) => Math.sin(TAU * p), fade = (t, dur) => Math.min(1, t / 0.004, (dur - t) / 0.02);
  // --- Instruments ---
  s.pizz = { base: 220, data: normalise(additive(0.55, [[220, 1], [221, 0.4, 1]], (h, t) => Math.exp(-t * (7 + h * 3)) / h ** 1.1, 6000)) };
  s.flute = { base: 440, loop: [0.5, 1.5], data: normalise(filter(make(1.5, (t) => sin(440, t) + 0.22 * sin(880, t) + 0.1 * sin(1320, t) + white() * (0.05 + 0.3 * Math.exp(-t * 40))), 'low', 5200)) };
  s.steel = { base: 440, data: normalise(make(1.3, (t) => (1 - Math.exp(-t * 900)) * (sin(440, t + 0.0004 * Math.sin(TAU * 6 * t)) * Math.exp(-t * 3.4) + 0.6 * Math.sin(TAU * 880 * t + 0.8 * Math.exp(-t * 18)) * Math.exp(-t * 5) + 0.28 * sin(1326, t) * Math.exp(-t * 8) + 0.16 * sin(2210, t) * Math.exp(-t * 15)))) };
  s.shake = { data: normalise(filter(make(0.09, (t) => white() * Math.min(1, t / 0.02) * Math.exp(-t * 42)), 'band', 6200, 0.9)) };
  s.clave = { data: normalise(make(0.09, (t) => sin(2480, t) * Math.exp(-t * 60))) };
  // --- Effects ---
  s.jump = { data: normalise(make(0.2, (t) => { const q = t / 0.2; return (wave(300 * t + 900 * t * t) * 0.8 + 0.25 * square((300 * t + 900 * t * t) % 1)) * (1 - q) ** 1.4; })) };
  s.land = { data: normalise(filter(make(0.14, (t) => white() * Math.exp(-t * 40) + sin(70, t) * Math.exp(-t * 30)), 'low', 900)) };
  s.stomp = { data: normalise(make(0.24, (t) => { const f = 520 * Math.exp(-t * 9) + 120; return Math.tanh(2 * wave(f * t * 0.7) * Math.exp(-t * 12)) + 0.5 * white() * Math.exp(-t * 60); })) };
  s.honk = { data: normalise(filter(make(0.3, (t) => { const g = t < 0.12 ? 1 : t < 0.15 ? 0 : 1, f = t < 0.12 ? 330 : 270; return g * (((t * f) % 1) - 0.5) * fade(t % 0.15, 0.15) + white() * 0.05; }), 'band', 1150, 2.4)) };
  s.crack = { data: normalise(make(0.4, (t) => { let v = 0; for (const [d, f] of [[0, 210], [0.035, 320], [0.07, 170], [0.13, 260]]) if (t > d) v += (sin(f, t - d) + white()) * Math.exp(-(t - d) * 38); return Math.tanh(v * 1.4); })) };
  s.candy = { data: normalise(make(0.3, (t) => { const f = t < 0.055 ? 1319 : 1760; return (sin(f, t) + 0.3 * sin(f * 2, t)) * Math.exp(-Math.max(0, t - 0.055) * 12) * fade(t, 0.3); })) };
  s.heal = { data: normalise(make(0.6, (t) => { const f = [523, 659, 784, 1047, 1319][Math.min(4, Math.floor(t / 0.07))]; return (sin(f, t) + 0.35 * square((t * f) % 1)) * Math.exp(-Math.max(0, t - 0.28) * 9); })) };
  s.fuel = { data: normalise(make(0.55, (t) => { const b = (t * 11) % 1, f = 180 + 520 * t; return wave(f * t * (1 + 0.25 * b)) * Math.exp(-b * 2.5) * fade(t, 0.55); })) };
  s.ouch = { data: normalise(ho(196, 0.3).map((v, i) => v + 0.3 * white() * Math.exp(-i / 700))) };
  s.splash = { data: normalise(filter(make(0.8, (t) => white() * Math.min(1, t / 0.01) * Math.exp(-t * 5.5) * (1 + 0.6 * sin(17, t))), 'low', (t) => 700 + 5200 * Math.exp(-t * 6), 0.9)) };
  s.glass = { data: normalise(make(1.3, (t) => { let v = white() * Math.exp(-t * 26) * 1.6; for (let i = 0; i < 14; i++) { const d = i * 0.037 + (i % 3) * 0.011, f = 2300 + ((i * 977) % 4100); if (t > d) v += sin(f, t - d) * Math.exp(-(t - d) * (13 + (i % 4) * 5)) * 0.5; } return Math.tanh(v); })) };
  s.boing = { data: normalise(make(0.4, (t) => wave(190 * t + 26 * Math.sin(TAU * 13 * t) * Math.exp(-t * 5) * 0.12 + 220 * t * t) * Math.exp(-t * 7))) };
  s.door = { data: normalise(make(1.1, (t) => { const c = (t * 15) % 1; return t < 0.9 ? (sin(150, c / 15) + white() * 0.6) * Math.exp(-c * 9) * 0.7 : Math.tanh(3 * sin(62, t - 0.9)) * Math.exp(-(t - 0.9) * 16) * 1.4; })) };
  s.squeak = { data: normalise(make(0.26, (t) => { const u = t % 0.13; return wave(2300 * u + 5200 * u * u * (t < 0.13 ? 1 : -1)) * Math.sin(Math.min(1, u / 0.11) * Math.PI); }), 0.7) };
  s.star = { data: normalise(make(0.9, (t) => { let v = 0; [784, 988, 1175, 1568].forEach((f, i) => { const d = i * 0.09; if (t > d) v += (sin(f, t - d) + 0.3 * sin(f * 2.01, t - d)) * Math.exp(-(t - d) * 6); }); return v; })) };
  s.throw = { data: normalise(filter(make(0.22, (t) => white() * Math.sin((Math.PI * t) / 0.22) ** 2), 'band', (t) => 900 + 5200 * t, 1.6)) };
  s.tumble = { data: normalise(filter(make(0.42, (t) => white() * Math.sin((Math.PI * t) / 0.42) ** 1.4 * (0.55 + 0.45 * Math.sin(TAU * 9.5 * t)) + 0.35 * sin(120, t) * Math.exp(-t * 9)), 'band', (t) => 500 + 1700 * Math.sin((Math.PI * t) / 0.42), 1.2)) };
  s.alert = { data: normalise(make(0.2, (t) => square((t * (t < 0.08 ? 880 : 1320)) % 1) * fade(t % 0.1, 0.1))) };
  s.pop = { data: normalise(sweep(0.09, 900, 240, (p) => wave(p)), 0.8) };
  // Loops: the jetpack's burn and the rolling boulder
  s.burn = { loop: [0, 1], data: seam(filter(make(1.15, (t) => white() * (0.8 + 0.2 * sin(31, t)) + 0.5 * sin(58, t)), 'low', 1500, 0.9)) };
  // The light sabre: a low electric hum, a swoosh of it, a crackle, and the blade sliding out
  const buzz = (t, f) => { let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(TAU * f * h * t + h) / h ** 0.8; return v * (0.75 + 0.25 * sin(12, t)) + sin(f / 2, t); };
  s.hum = { loop: [0, 1], data: seam(filter(make(1.15, (t) => buzz(t, 92)), 'low', 900, 0.8)) };
  s.swing = { data: normalise(filter(make(0.3, (t) => { const u = Math.sin((Math.PI * t) / 0.3); return buzz(t * (1 + 0.5 * u), 96) * u + white() * 0.35 * u * u; }), 'band', (t) => 380 + 1500 * Math.sin((Math.PI * t) / 0.3), 0.9)) };
  s.puff = { data: normalise(filter(make(0.24, (t) => white() * Math.exp(-t * 13) * Math.min(1, t / 0.006) + Math.sin(6.283 * t * (150 - 260 * t)) * 0.7 * Math.exp(-t * 16)), 'low', (t) => 320 + 3000 * Math.exp(-t * 18))) };
  s.zap = { data: normalise(make(0.26, (t) => Math.tanh(2 * (white() * (Math.floor(t * 90) % 3 ? 0.35 : 1) + square((t * 130) % 1)) * Math.exp(-t * 15)))) };
  s.ignite = { data: normalise(filter(make(0.75, (t) => buzz(t, 60 + 40 * Math.min(1, t / 0.2)) * Math.min(1, t / 0.03) * Math.min(1, (0.75 - t) / 0.3) + white() * 0.9 * Math.exp(-t * 11)), 'low', (t) => 500 + 5200 * Math.exp(-(((t - 0.14) / 0.12) ** 2)), 1.2)) };
  // At sea: water along the hull, a lane change, the snow launcher, pirates and their ducks
  s.surf = { loop: [0, 1], data: seam(filter(make(1.15, (t) => white() * (0.7 + 0.3 * sin(2, t) * sin(3, t))), 'low', 1250, 0.7)) };
  s.swish = { data: normalise(filter(make(0.3, (t) => white() * Math.sin((Math.PI * t) / 0.3) ** 1.6), 'band', (t) => 2600 - 5200 * t, 0.9)) };
  // A push without hands: the air rings, and then it gives way. And stone on stone
  s.force = { data: normalise(filter(make(1, (t) => { const q = Math.min(1, t / 0.07), d = Math.exp(-Math.max(0, t - 0.07) * 5); return (Math.tanh(2 * wave(54 * t + 1.6 * Math.exp(-t * 9))) * 0.9 + 0.3 * sin(432, t + 0.0006 * sin(7, t)) + 0.22 * sin(649, t) + white() * 0.4 * Math.exp(-t * 12)) * q * d; }), 'low', (t) => 420 + 5200 * Math.exp(-(((t - 0.09) / 0.1) ** 2)), 1.1)) };
  s.grind = { data: normalise(filter(make(0.7, (t) => white() * (0.4 + 0.6 * Math.abs(sin(11, t) * sin(7.3, t))) * fade(t, 0.7) * Math.sin(Math.PI * Math.min(1, t / 0.7)) ** 0.5 + 0.4 * sin(47, t) * Math.exp(-t * 3)), 'low', 640, 0.9)) };
  // Weather, and a boat that thinks it is a submarine
  s.thunder = { data: normalise(filter(make(2.2, (t) => white() * (Math.exp(-t * 2) * (0.55 + 0.45 * sin(3.1, t) * sin(5.3, t)) + 0.8 * Math.exp(-t * 24))), 'low', (t) => 160 + 900 * Math.exp(-t * 7))) };
  s.surge = { data: normalise(filter(make(0.9, (t) => white() * Math.sin((Math.PI * t) / 0.9) ** 1.5), 'low', (t) => 500 + 2400 * Math.sin((Math.PI * t) / 0.9), 0.8)) };
  s.dive = { data: normalise(filter(make(0.8, (t) => { const b = (t * 13) % 1, f = 620 - 440 * t; return wave(f * t * (1 + 0.2 * b)) * Math.exp(-b * 2.2) * fade(t, 0.8) + white() * 0.5 * Math.exp(-t * 9); }), 'low', 1900)) };
  s.parry = { data: normalise(make(0.5, (t) => (sin(1568, t) + 0.6 * sin(2349, t) + 0.4 * sin(3951, t)) * Math.exp(-t * 11) + white() * 0.7 * Math.exp(-t * 60))) };
  s.launch = { data: normalise(filter(make(0.34, (t) => Math.tanh(2.6 * wave(190 * t - 210 * t * t) * Math.exp(-t * 13)) + white() * 0.8 * Math.exp(-t * 26)), 'low', (t) => 500 + 3600 * Math.exp(-t * 22))) };
  s.quack = { data: normalise(filter(make(0.42, (t) => { const u = t % 0.21, f = 430 - 620 * u; return u > 0.17 ? 0 : (((u * f) % 1) - 0.5 + 0.4 * square((u * f * 2.02) % 1)) * Math.min(1, u / 0.012) * Math.exp(-u * 5); }), 'band', (t) => 1500 - 1800 * (t % 0.21), 3)) };
  s.horn = { data: normalise(filter(make(1.1, (t) => { let v = 0; for (let h = 1; h < 8; h++) v += Math.sin(TAU * 116.5 * h * t * (1 + 0.004 * Math.min(1, t * 5))) / h + 0.7 * Math.sin(TAU * 174.6 * h * t) / h; return v * Math.min(1, t / 0.09, (1.1 - t) / 0.3); }), 'low', 900)) };
  // Life on a farm
  s.dig = { data: normalise(filter(make(0.22, (t) => white() * Math.min(1, t / 0.03) * Math.exp(-t * 19) * (0.6 + 0.4 * Math.sin(t * 190))), 'band', 1500, 0.8)) };
  s.chop = { data: normalise(make(0.2, (t) => (sin(210, t) + 0.6 * sin(388, t)) * Math.exp(-t * 34) + white() * 0.5 * Math.exp(-t * 120))) };
  s.clink = { data: normalise(make(0.26, (t) => (sin(1870, t) + 0.7 * sin(2790, t) + 0.4 * sin(4410, t)) * Math.exp(-t * 26) + white() * 0.6 * Math.exp(-t * 130))) };
  s.coin = { data: normalise(make(0.34, (t) => (t < 0.07 ? sin(1568, t) : sin(2093, t) * Math.exp(-(t - 0.07) * 11)) * fade(t, 0.34))) };
  s.plant = { data: normalise(make(0.2, (t) => wave(420 * t + 900 * t * t) * Math.exp(-t * 14) + white() * 0.16 * Math.exp(-t * 50))) };
  s.creak = { data: normalise(filter(make(0.6, (t) => { const f = 90 + 60 * t; return (((t * f) % 1) - 0.5) * (0.4 + 0.6 * Math.sin(TAU * 11 * t) ** 2) * fade(t, 0.6); }), 'band', 760, 1.6)) };
  s.knock = { data: normalise(make(0.14, (t) => (sin(520, t) + 0.5 * sin(1230, t)) * Math.exp(-t * 46) + white() * 0.3 * Math.exp(-t * 160))) };
  s.talk = { data: normalise(make(0.06, (t) => (sin(392, t) + 0.4 * sin(784, t)) * Math.sin((Math.PI * t) / 0.06))) };
  s.hum2 = { data: normalise(filter(make(0.42, (t) => { const f = t < 0.2 ? 165 : 208, u = t % 0.21; return (((t * f) % 1) - 0.5) * Math.sin(Math.min(1, u / 0.21) * Math.PI); }), 'low', 900)) };
  s.clunk = { data: normalise(make(0.22, (t) => (sin(410, t) + 0.7 * sin(667, t) + 0.5 * sin(1130, t)) * Math.exp(-t * 26) + white() * 0.3 * Math.exp(-t * 90))) };
  s.laugh2 = { data: normalise(filter(make(0.9, (t) => { const u = t % 0.15, f = 300 + 70 * Math.sin(t * 9) - 260 * u; return u > 0.1 ? 0 : (((u * f) % 1) - 0.5) * Math.sin((Math.PI * u) / 0.1) * (1 - t * 0.5); }), 'band', 1250, 2)) };
  // Fishing: the float, the fish, the reel, and the river itself
  s.plop = { data: normalise(make(0.24, (t) => wave(260 * t + 1500 * t * t) * Math.exp(-t * 17) + white() * 0.3 * Math.exp(-t * 60))) };
  s.drop = { data: normalise(make(0.1, (t) => wave(520 * t + 2600 * t * t) * Math.exp(-t * 34))) };
  s.bite = { data: normalise(make(0.42, (t) => (t < 0.12 ? sin(988, t) : sin(1480, t)) * Math.exp(-(t % 0.12) * 9) * fade(t, 0.42) * 0.8 + white() * 0.5 * Math.exp(-t * 22))) };
  s.reel = { data: normalise(filter(make(0.09, (t) => white() * (Math.exp(-t * 190) + 0.7 * Math.exp(-Math.max(0, t - 0.04) * 190) * (t > 0.04))), 'band', 3100, 1.6)) };
  s.brook = { loop: [0, 1], data: seam(filter(make(1.15, (t) => { const b = t % 1; let v = white() * 0.42; for (const [a, f] of [[0.05, 620], [0.19, 840], [0.31, 560], [0.46, 940], [0.58, 700], [0.72, 520], [0.83, 780]]) { const u = (b - a + 1) % 1; if (u < 0.12) v += Math.sin(TAU * (f * u + 1700 * u * u)) * Math.sin((Math.PI * u) / 0.12) * 0.55; } return v; }), 'low', 1900, 0.7)) };
  // Reindeer: hooves in the snow, bells on a collar, a snort, and two fingers in the mouth
  s.hoof = { data: normalise(make(0.1, (t) => (sin(176, t) + 0.5 * sin(402, t)) * Math.exp(-t * 52) + white() * 0.35 * Math.exp(-t * 130))) };
  s.bells = { data: normalise(make(0.5, (t) => { let v = 0; for (const [d, k] of [[0, 1], [0.1, 0.7], [0.2, 0.85], [0.3, 0.4]]) if (t > d) { const u = t - d; for (const [f, a] of [[3520, 1], [4286, 0.8], [5180, 0.7], [6230, 0.5]]) v += a * k * sin(f + d * 90, u) * Math.exp(-u * 20); } return v * fade(t, 0.5); })) };
  s.snort = { data: normalise(filter(make(0.42, (t) => { const u = t < 0.2 ? t : t - 0.2, k = t < 0.2 ? 0.7 : 1; return ((((u * (128 - 60 * u)) % 1) - 0.5) * 0.9 + white() * 0.5) * k * Math.sin(Math.min(1, u / 0.2) * Math.PI) * (0.6 + 0.4 * sin(31, u)); }), 'band', 540, 0.9)) };
  s.whistle = { data: normalise(make(0.62, (t) => { const a = t < 0.24, u = a ? t : t - 0.24, f = a ? 1180 * u + 1500 * u * u : 1980 * u - 700 * u * u; return (wave(f) + 0.12 * wave(f * 2) + white() * 0.05) * Math.min(1, u / 0.02) * (a ? Math.min(1, (0.24 - u) / 0.03) : Math.min(1, (0.38 - u) / 0.1)); })) };
  // The forest and the dairy: milk into a bucket, a kettle that bubbles, a robin
  s.squirt = { data: normalise(filter(make(0.26, (t) => white() * Math.min(1, t / 0.02) * Math.exp(-t * 11) + 0.34 * sin(1240, t) * Math.exp(-t * 30)), 'band', (t) => 2300 + 3200 * t, 1.3)) };
  s.bubble = { data: normalise(make(0.4, (t) => { let v = 0; for (const [d, f] of [[0, 300], [0.11, 420], [0.2, 350], [0.29, 520]]) if (t > d) { const u = t - d; v += wave(f * u + f * 5 * u * u) * Math.exp(-u * 34); } return v; })) };
  s.chirp = { data: normalise(make(0.5, (t) => { let v = 0; for (const [d, f, k] of [[0, 3200, 9000], [0.1, 4100, -7000], [0.19, 3600, 8000], [0.32, 4400, -9000]]) if (t > d && t < d + 0.08) { const u = t - d; v += wave(f * u + k * u * u) * Math.sin((Math.PI * u) / 0.08); } return v; })) };
  s.roll = { loop: [0, 1], data: seam(filter(make(1.15, (t) => white() * (0.55 + 0.45 * sin(9, t)) * 2 + 0.6 * sin(41, t)), 'low', 260, 1.1)) };
  return s;
}
