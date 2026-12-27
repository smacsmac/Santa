// Short instrument samples, synthesised once at start-up and then replayed at
// different speeds: the same trick the 16-bit consoles used, at their 32 kHz.

export const RATE = 32000;
const TAU = Math.PI * 2;

let seed = 1;
const white = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed / 2147483648; };

/** Two-pole resonant filter, run in place. */
function filter(d, type, freq, q = 0.7) {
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
const make = (dur, fn) => { const d = new Float32Array(Math.round(dur * RATE)); for (let i = 0; i < d.length; i++) d[i] = fn(i / RATE, i); return d; };
const normalise = (d, peak = 0.9) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };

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
  return normalise(out.map((v) => Math.tanh(v * 5)));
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
  const sweep = (dur, f0, f1, shape) => { let ph = 0; return make(dur, (t) => { ph += (f0 * (f1 / f0) ** (t / dur)) / RATE; return shape(ph % 1) * Math.min(1, (dur - t) / 0.02); }); };
  const square = (p) => (p < 0.5 ? 0.6 : -0.6);
  s.move = { data: normalise(sweep(0.055, 700, 1150, square), 0.6) };
  s.deny = { data: normalise(make(0.26, (t) => (t % 0.13 < 0.09 ? square((t * 98) % 1) + 0.5 * square((t * 104) % 1) : 0))) };
  s.confirm = { data: normalise(make(0.42, (t) => { const n = [659, 988, 1319, 1976][Math.min(3, Math.floor(t / 0.05))]; return (square((t * n) % 1) + 0.5 * Math.sin(TAU * n * 2 * t)) * Math.exp(-Math.max(0, t - 0.15) * 11); })) };
  s.jet = { data: normalise(filter(make(1.5, (t) => white() * Math.min(1, t / 0.05) * Math.exp(-t * 1.9) + 0.5 * Math.sin(TAU * 52 * t + white() * 0.5) * Math.exp(-t * 2.4)), 'low', (t) => 500 + 3800 * Math.exp(-t * 2.4) * Math.min(1, t / 0.08), 1.3)) };
  s.slam = { data: normalise(make(0.9, (t) => Math.tanh(3 * Math.sin(TAU * (38 * t + 4 * (1 - Math.exp(-t * 18)))) * Math.exp(-t * 4.5) + white() * 1.2 * Math.exp(-t * 14)))) };
  const laugh = new Float32Array(RATE * 1.75);
  [[0, 132, 0.36], [0.42, 122, 0.36], [0.84, 112, 0.72]].forEach(([at, p, dur]) => laugh.set(ho(p, dur), Math.round(at * RATE)));
  s.laugh = { data: laugh };
  return s;
}
