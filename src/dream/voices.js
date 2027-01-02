// What the dream sounds like: made once, by the helper in the background.
import { RATE, filter, make, normalise, white, seam } from '../audio/samples.js';

const TAU = Math.PI * 2, { sin, exp, min, max, PI } = Math, tone = (f, t) => sin(TAU * f * t), bump = (t, d) => sin((PI * min(1, max(0, t / d))));
/** A soft piano: strings in pairs, a little too stiff to be quite in tune with themselves. */
function piano(f, dur, soft) {
  const d = new Float32Array(Math.round(dur * RATE));
  for (const [off, g] of [[1, 1], [1.0011, 0.66]]) for (let h = 1; h <= 18; h++) {
    const F = f * off * h * Math.sqrt(1 + 0.00032 * h * h); if (F > 9500) break; const w = (TAU * F) / RATE, cw = Math.cos(w), sw = Math.sin(w), a0 = (g / h ** soft) * (h % 8 ? 1 : 0.25) * (1 - exp(-h * 1.4)), fast = exp(-(3.2 + h * 0.9 + f / 260) / RATE), slow = exp(-(0.55 + h * 0.24 + f / 900) / RATE); let c = 1, s = 0, a = a0 * 0.62, b = a0 * 0.38;
    for (let i = 0; i < d.length; i++) { d[i] += s * (a + b) * min(1, i / 90); a *= fast; b *= slow; const q = s * cw + c * sw; c = c * cw - s * sw; s = q; }
  }
  const knock = filter(make(0.12, (t) => white() * exp(-t * 60)), 'low', 900); for (let i = 0; i < knock.length; i++) d[i] += knock[i] * 0.16; const end = Math.round(0.25 * RATE); for (let i = 0; i < end; i++) d[d.length - 1 - i] *= i / end; return { base: f, data: normalise(d) };
}
export function voices() {
  const s = {}; s.pianoL = piano(110, 3.4, 1.5); s.piano = piano(261.63, 3, 1.75); s.pianoH = piano(587.33, 2.4, 2);
  // The world itself
  s.air = { loop: [0, 1], data: seam(filter(make(5.15, (t) => white() * (0.55 + 0.25 * sin(t * 1.22) + 0.2 * sin(t * 2.44 + 1))), 'band', (t) => 420 + 180 * sin(t * 1.22 + 0.6), 0.5)) };
  s.gust = { data: normalise(filter(make(2.6, (t) => white() * bump(t, 2.6) ** 2), 'band', (t) => 380 + 620 * bump(t, 2.6), 0.8)) };
  s.crackle = { loop: [0, 1], data: (() => { const d = filter(make(3.15, () => white() * 0.05), 'low', 420); let q = 9; const r = () => { q = (Math.imul(q, 1103515245) + 12345) & 0x7fffffff; return q / 0x7fffffff; }; for (let k = 0; k < 46; k++) { const at = Math.floor(r() * (d.length - 2000)), a = 0.15 + 0.85 * r() ** 3, f = 1400 + 3600 * r(); for (let i = 0; i < 900; i++) d[at + i] += a * exp(-i / 90) * (white() * 0.7 + sin((TAU * f * i) / RATE) * 0.5); } return seam(d); })() };
  s.cricket = { loop: [0, 1], data: seam(make(2.15, (t) => { let v = 0; for (const [f, r, o] of [[4150, 1.5, 0], [4480, 1, 0.37], [3920, 2, 0.6]]) { const u = (t * r + o) % 1; if (u < 0.34) v += tone(f, t) * max(0, sin(u * TAU * 11)) * bump(u, 0.34); } return v; })) };
  s.warble = { data: normalise(make(0.9, (t) => { let v = 0; for (const [a, d, f, g] of [[0, 0.16, 2600, 2900], [0.2, 0.1, 3300, 3000], [0.34, 0.1, 3300, 3000], [0.48, 0.34, 2950, 2350]]) if (t > a && t < a + d) { const u = (t - a) / d; v += sin(TAU * (f * (t - a) + ((g - f) * (t - a) * u) / 2) + 2.2 * sin(TAU * 26 * t)) * bump(t - a, d); } return v; })) };
  s.owl = { data: normalise(make(1.5, (t) => { let v = 0; for (const [a, d, f] of [[0, 0.26, 372], [0.42, 0.14, 362], [0.6, 0.62, 350]]) if (t > a && t < a + d) { const u = t - a; v += (sin(TAU * f * u + 0.5 * sin(TAU * 7 * u)) + 0.16 * tone(f * 2, u)) * bump(u, d) ** 0.7; } return v + white() * 0.02; })) };
  for (const [k, f, q] of [['grassA', 2100, 30], ['grassB', 1700, 26], ['grassC', 2500, 34]]) s[k] = { data: normalise(filter(make(0.15, (t) => white() * (min(1, t / 0.012) * exp(-t * q) + 0.5 * exp(-(((t - 0.055) / 0.014) ** 2)))), 'band', f, 0.55)) };
  s.wadeA = { data: normalise(filter(make(0.4, (t) => white() * min(1, t / 0.03) * exp(-t * 11) + 0.5 * sin(TAU * (380 * t + 700 * t * t)) * exp(-t * 20)), 'low', (t) => 900 + 2600 * exp(-t * 9), 0.8)) };
  // Blades
  const buzz = (t, f) => { let v = 0; for (let h = 1; h < 10; h++) v += sin(TAU * f * h * t + h) / h ** 0.75; return v; };
  s.clash = { data: normalise(make(0.7, (t) => (buzz(t, 118) * 0.5 * exp(-t * 7) * (0.6 + 0.4 * sin(TAU * 31 * t)) + (tone(1320, t) + 0.7 * tone(2110, t) + 0.4 * tone(3370, t)) * 0.7 * exp(-t * 13) + white() * 0.9 * exp(-t * 24)))) };
  s.heavy = { data: normalise(filter(make(0.55, (t) => { const u = bump(t, 0.55); return buzz(t * (1 + 0.35 * u), 62) * u * 0.6 + white() * 0.8 * u * u; }), 'band', (t) => 240 + 1100 * bump(t, 0.55), 0.8)) };
  s.cut = { data: normalise(make(0.3, (t) => white() * exp(-t * 34) + buzz(t, 150) * 0.35 * exp(-t * 15) + tone(190 - 220 * t, t) * exp(-t * 20))) };
  s.power = { data: normalise(filter(make(0.95, (t) => buzz(t * (1 + t * 0.55), 74) * min(1, t / 0.5) * min(1, (0.95 - t) / 0.12) + white() * 0.12 * t), 'low', (t) => 400 + 2900 * t * t, 1.1)) };
  s.slow = { data: normalise(filter(make(0.8, (t) => white() * exp(-t * 3) + tone(420 * exp(-t * 2.2), t) * 0.9 * exp(-t * 3)), 'low', (t) => 300 + 3800 * exp(-t * 4), 1)) };
  s.boom = { data: normalise(make(1.1, (t) => Math.tanh(2.6 * sin(TAU * (34 * t + 3.2 * (1 - exp(-t * 20)))) * exp(-t * 3.8)) + 0.5 * white() * exp(-t * 15))) };
  // Old wood and clockwork
  s.clack = { data: normalise(make(0.3, (t) => { let v = 0; for (const [a, g] of [[0, 1], [0.1, 0.8]]) if (t > a) { const u = t - a; v += g * ((tone(620, u) + 0.7 * tone(1180, u) + 0.4 * tone(1730, u)) * exp(-u * 46) + white() * 0.5 * exp(-u * 150)); } return v; })) };
  s.gear = { data: normalise(make(0.95, (t) => { const r = 9 + 26 * t, u = ((t * r) % 1) / r; return (tone(1450, u) + 0.6 * tone(2310, u) + white() * 0.6) * exp(-u * 210) * (0.5 + 0.5 * t); })) };
  s.wood = { data: normalise(make(0.28, (t) => (tone(96, t) + 0.5 * tone(212, t)) * exp(-t * 17) + white() * 0.35 * exp(-t * 60))) };
  // A bell as tall as a house
  s.bong = { data: normalise(make(3.6, (t) => { let v = 0; for (const [f, a, d] of [[0.5, 0.5, 0.7], [1, 1, 0.95], [1.19, 0.6, 1.5], [1.5, 0.45, 1.9], [2, 0.6, 1.6], [2.74, 0.32, 2.9], [3.76, 0.2, 4.2], [4.07, 0.16, 5]]) v += a * tone(392 * f, t) * exp(-t * d); return v * min(1, t / 0.003) * min(1, (3.6 - t) / 0.5) + white() * 0.2 * exp(-t * 130); })) };
  s.twinkle = { data: normalise(make(1.5, (t) => { let v = 0; [1175, 1480, 1760, 2349, 2960].forEach((f, i) => { const d = i * 0.075; if (t > d) v += (tone(f, t - d) + 0.25 * tone(f * 2.76, t - d) * exp(-(t - d) * 9)) * exp(-(t - d) * 4.2); }); return v * min(1, (1.5 - t) / 0.3); })) };
  s.ember = { data: normalise(make(0.34, (t) => { const u = t < 0.13 ? t : t - 0.13, f = t < 0.13 ? 1180 : 1560; return sin(TAU * f * u + 1.4 * sin(TAU * 3.01 * f * u) * exp(-u * 20)) * exp(-u * 15); })) };
  // Reindeer: little bells, a snort, a call, and the whistle they come to
  s.jingle = { data: normalise(make(0.7, (t) => { let v = 0; for (const [a, g] of [[0, 1], [0.07, 0.55], [0.15, 0.75]]) if (t > a) { const u = t - a; for (const [f, w] of [[3180, 1], [4210, 0.8], [5230, 0.5], [6890, 0.3]]) v += g * w * tone(f * (1 + a * 0.03), u) * exp(-u * 15); } return v; })) };
  s.snort = { data: normalise(filter(make(0.42, (t) => white() * bump(t, 0.3) ** 1.5 * (0.6 + 0.4 * sin(TAU * 34 * t)) + 0.25 * tone(150, t) * bump(t, 0.3)), 'band', (t) => 950 - 900 * t, 0.9)) };
  s.neigh = { data: normalise(filter(make(0.8, (t) => { const f = 330 + 210 * bump(t, 0.5) + 18 * sin(TAU * 13 * t); let v = 0; for (let h = 1; h < 7; h++) v += sin((TAU * h * (f * t)) % TAU) / h; return v * bump(t, 0.8) * (0.7 + 0.3 * sin(TAU * 13 * t)); }), 'band', 1300, 0.6)) };
  s.whistle = { data: normalise(make(0.62, (t) => (t < 0.22 ? sin(TAU * (1500 * t + 1300 * t * t)) * bump(t, 0.22) : t > 0.27 ? sin(TAU * (2250 * (t - 0.27) - 700 * (t - 0.27) ** 2)) * bump(t - 0.27, 0.35) : 0) * (1 + 0.05 * white()))) };
  s.purr = { data: normalise(filter(make(2.5, (t) => { const u = (t * 25) % 1; return (white() * 0.5 + tone(74, t)) * exp(-u * 3.4) * (0.62 + 0.38 * sin(t * 5.4 - 1.4)) * bump(t, 2.5) ** 0.4; }), 'low', 620, 0.7)) };
  s.munch = { data: normalise(filter(make(0.36, (t) => { const u = t % 0.17; return white() * exp(-u * 32) * (t < 0.34 ? 1 : 0); }), 'band', 1900, 0.7)) };
  return s;
}
