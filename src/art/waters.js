// Everything that floats, flies or hides on the way: obstacles, sweets, helpers, islands.
// Drawn at the size they have right next to the boat; the view shrinks them with distance.
import { Pix, ramp, mix, noise, rng } from '../core/pix.js';
import { puffClouds } from './places.js';
import { INK, FUR, BRASS, STEEL } from './palette.js';
import { tone } from './kit.js';
import { pen, star, GOLD, CRIMSON, ROSE } from './chibi.js';
import { cycle } from './santa.js';

const ICE = ramp([0x24508c, 0x4c90cc, 0x8cc8ec, 0xc8f0fc, 0xffffff], 9), WOOD = ramp([0x2c1810, 0x5c3820, 0x94602f, 0xc48c4c, 0xe8bc7c, 0xfce4b0], 9), PINE = ramp([0x0c2c30, 0x18503c, 0x307c48, 0x68b058], 7), SAND = ramp([0xa06c3c, 0xd8a45c, 0xf4d088, 0xfff0c0], 7), OCTO = ramp([0x4c1450, 0x982c78, 0xe05890, 0xfc98b0, 0xffd8d8], 9), LIGHTS = [0xf04048, 0xf8d040, 0x48b860, 0x48a0e8];
export const at = (w, h, fn, line = 2) => { const q = pen(w, h, { line }); fn(q); return q.p.canvas(); };
export const facets = (seed) => (x, y) => (noise(x * 0.07 + y * 0.03, y * 0.05, seed) - 0.5) * 0.5;
/** A ring of foam where something meets the water. */
let dry = false;
/** The same things without the ring of foam, for a view from the side. */
export const dried = (fn) => { dry = true; const out = fn(); dry = false; return out; };
const foam = (q, x, y, rx, ry = rx * 0.2) => { if (dry) return; for (const [k, c] of [[1.08, 0xc8f0f8], [0.98, 0xffffff]]) q.p.fill(q.M().ellipse(x, y, rx * k, ry * k), c); };

export const ice = (seed) => at(116, 66, (q) => {
  const { p, M, S } = q, r = rng(seed), j = () => (r() - 0.5) * 8;
  foam(q, 58, 56, 54, 8);
  S(M().poly([[8, 54], [14, 34 + j()], [28, 28 + j()], [38, 14 + j()], [58, 20 + j()], [72, 8 + j()], [88, 26 + j()], [102, 32 + j()], [108, 54], [84, 61], [32, 61]]), ICE, { R: 13, tex: facets(seed) });
  S(M().poly([[28, 28], [38, 15], [58, 21], [72, 9], [86, 26], [60, 33]]), FUR, { R: 6, w: 0, bias: 0.05 });
  for (const [x, y] of [[24, 42], [76, 38], [52, 46]]) p.path([[x, y], [x + 7, y + 9]], 0xffffff);
});
const berg = () => at(128, 176, (q) => {
  const { p, M, S } = q;
  foam(q, 64, 164, 60, 10);
  S(M().poly([[6, 162], [14, 116], [28, 98], [32, 58], [48, 44], [58, 10], [76, 24], [84, 62], [100, 80], [104, 118], [120, 136], [122, 162], [92, 171], [36, 171]]), ICE, { R: 26, tex: facets(4) });
  S(M().poly([[28, 100], [32, 58], [48, 44], [58, 10], [76, 24], [82, 58], [70, 74], [58, 60], [48, 92]]), FUR, { R: 9, w: 0, bias: 0.04 });
  for (const [x, y, l] of [[30, 124, 22], [70, 96, 26], [92, 116, 24], [52, 134, 16]]) p.path([[x, y], [x + l * 0.5, y + l]], 0xf0fcff).path([[x + 1, y], [x + l * 0.5 + 1, y + l]], 0x6cb0e0);
  // It looks cross, so nobody tries to jump it
  for (const d of [-1, 1]) { p.fill(M().ellipse(64 + d * 15, 112, 5, 6), INK).fill(M().ellipse(62.6 + d * 15, 109.6, 1.8), 0xffffff); p.fill(M().stroke([[64 + d * 23, 100], [64 + d * 8, 105]], 1.8), INK); }
  p.fill(M().stroke(q.path([[54, 130], [64, 125], [74, 130]]), 1.7), INK);
});
export const stripes = (p, m, c, w = 13) => p.fill(m, (x, y) => (Math.floor((x + y * 0.7 + 900) / w) % 2 ? mix(p.get(x, y), c, 0.9) : -1));
const cane = () => at(120, 50, (q) => {
  const { p, M, S } = q;
  foam(q, 60, 40, 56, 7);
  const m = M().stroke(q.path([[10, 32], [40, 34], [84, 33], [104, 28], [106, 14], [94, 11]]), 8.6);
  S(m, FUR, { R: 9 }); stripes(p, m, 0xe02c40, 15);
  p.fill(M().stroke([[14, 26.6], [82, 27.6]], 1.2), 0xffffff);
});
export const mine = (a) => at(84, 88, (q) => { // a grumpy sea urchin
  const { p, M, S } = q, X = 42, Y = 44, C = ramp([0x1c0c38, 0x482470, 0x8048a8, 0xc088e0], 8);
  foam(q, X, 74, 28, 6);
  for (let i = 0; i < 14; i++) { const b = (i / 14) * 6.283 + 0.1, l = 34 + (i % 2) * 4 + Math.sin(a + i) * 1.4; S(M().poly([[X + Math.cos(b - 0.16) * 22, Y + Math.sin(b - 0.16) * 22], [X + Math.cos(b) * l, Y + Math.sin(b) * l * 0.94], [X + Math.cos(b + 0.16) * 22, Y + Math.sin(b + 0.16) * 22]]), C, { R: 3, bias: 0.1 }); }
  S(M().ellipse(X, Y, 25, 23.5), C, { R: 19 });
  for (const d of [-1, 1]) { p.fill(M().ellipse(X + d * 9, Y - 1, 6, 7), 0xffffff).fill(M().ellipse(X + d * 8, Y + 1, 3, 4), INK).fill(M().ellipse(X + d * 8 - 1, Y - 1, 1.2), 0xffffff); p.fill(M().stroke([[X + d * 17, Y - 12], [X + d * 4, Y - 7]], 2), INK); }
  p.fill(M().stroke(q.path([[X - 7, Y + 13], [X, Y + 10], [X + 7, Y + 13]]), 1.5), INK);
});
const tentacle = (a) => at(120, 178, (q) => {
  const { p, M, S, path } = q, s = Math.sin(a), pts = path([[58, 170], [48 + s * 3, 130], [66 - s * 5, 92], [54 + s * 9, 52], [70 + s * 14, 24], [88 + s * 12, 24], [90 + s * 8, 38]]);
  foam(q, 58, 164, 34, 8);
  S(M().stroke(pts, (t) => 19 * (1 - t) ** 0.72 + 4), OCTO, { R: 15 });
  // Suckers along the inside of the curl
  for (let i = 3; i < pts.length - 6; i += 5) { const [x, y] = pts[i], [x2, y2] = pts[i + 1], d = Math.hypot(x2 - x, y2 - y) || 1, r = 19 * (1 - i / pts.length) ** 0.72 + 4, u = x - ((y2 - y) / d) * r * -0.5, v = y + ((x2 - x) / d) * r * 0.5; S(M().ellipse(u, v, r * 0.26 + 0.8), ROSE, { R: 3, w: 1, bias: 0.12 }); }
  for (let x = 0; x < 9; x++) p.fill(M().ellipse(30 + x * 7, 170 - Math.sin(x * 0.4) * 2, 6, 3.4), x % 2 ? 0xffffff : 0xd8f6fc);
});
/** Pine garland full of icicles, strung between two buoys: sail under it. */
const garland = () => at(140, 142, (q) => {
  const { p, M, S, path } = q, sag = (x) => 36 + 12 * Math.sin((Math.PI * (x - 14)) / 112);
  for (const x of [14, 126]) { foam(q, x, 131, 13, 4); const m = M().rect(x - 4, 22, 8, 106); S(m, FUR, { R: 4 }); stripes(p, m, 0xe02c40, 11); S(M().ellipse(x, 124, 12, 9), CRIMSON, { R: 8 }); S(M().ellipse(x, 18, 7), GOLD, { R: 5 }); }
  for (let x = 20; x <= 120; x += 9) S(M().poly([[x - 5, sag(x) + 3], [x + 5, sag(x) + 3], [x + (x % 2 ? 1 : -1), sag(x) + 22 + ((x * 7) % 5) * 2.4]]), ICE, { R: 4, bias: 0.12 });
  const g = M(); for (let x = 14; x <= 126; x += 3) g.ellipse(x, sag(x) + Math.sin(x) * 1.6, 6 + (x % 2), 6.4); S(g, PINE, { R: 7, tex: (x, y) => ((x * 7 + y * 5) % 9 < 3 ? 0.18 : -0.06) });
  for (let i = 0; i < 9; i++) { const x = 21 + i * 12.4; S(M().ellipse(x, sag(x) + 3 - (i % 2) * 4, 3.4), tone(LIGHTS[i % 4]), { R: 3, w: 1, bias: 0.1 }); }
  for (const d of [-1, 1]) S(M().ellipse(70 + d * 8, 45, 8, 5.6, d * 0.4), CRIMSON, { R: 5 }); S(M().ellipse(70, 46, 4), CRIMSON, { R: 3, bias: 0.12 });
});
const gull = (a) => at(108, 66, (q) => { // a fat seagull coming straight at you
  const { p, M, S, path } = q, f = Math.sin(a) * 15, X = 54, Y = 36;
  for (const d of [-1, 1]) { S(M().stroke(path([[X + d * 8, Y - 2], [X + d * 26, Y - 8 - f], [X + d * 47, Y - 2 - f * 0.7]]), (t) => 7.4 - t * 5), FUR, { R: 6, bias: -0.04 }); S(M().stroke([[X + d * 38, Y - 6.4 - f * 0.9], [X + d * 48, Y - 1.4 - f * 0.7]], 2.6), STEEL, { R: 3, w: 1, bias: -0.2 }); }
  S(M().ellipse(X, Y + 4, 15, 16), FUR, { R: 12 }); S(M().ellipse(X, Y - 9, 11.4, 10.6), FUR, { R: 9, bias: 0.06 });
  for (const d of [-1, 1]) { p.fill(M().ellipse(X + d * 5, Y - 11, 2.4, 3), INK).fill(M().ellipse(X + d * 5 - 0.8, Y - 12.4, 0.9), 0xffffff); S(M().ellipse(X + d * 5, Y + 20, 4, 2), tone(0xf09028), { R: 2, w: 1 }); }
  S(q.shape([[X - 5.4, Y - 6], [X, Y - 9], [X + 5.4, Y - 6], [X, Y + 1]]), tone(0xf8a830), { R: 4, w: 1 });
});
/** A plank slope that throws the boat into the air. */
const ramped = () => at(124, 96, (q) => {
  const { p, M, S } = q, top = [[24, 22], [100, 22], [116, 84], [8, 84]];
  foam(q, 62, 82, 58, 10);
  S(M().poly([[24, 22], [100, 22], [108, 58], [16, 58]]), WOOD, { R: 5, bias: -0.3 });
  const m = M().poly(top); S(m, WOOD, { R: 7, bias: 0.12, tex: (x, y) => ((y + 2) % 12 < 2 ? -0.22 : 0) });
  for (const y of [70, 52, 36]) { const k = 0.62 + (y / 84) * 0.42; p.fill(M().poly([[62, y - 13 * k], [62 + 34 * k, y + 3 * k], [62 + 34 * k, y + 13 * k], [62, y - 1 * k], [62 - 34 * k, y + 13 * k], [62 - 34 * k, y + 3 * k]]).grow(1), 0x7c1c28).fill(M().poly([[62, y - 13 * k], [62 + 34 * k, y + 3 * k], [62 + 34 * k, y + 13 * k], [62, y - 1 * k], [62 - 34 * k, y + 13 * k], [62 - 34 * k, y + 3 * k]]), y > 60 ? 0xff5848 : y > 45 ? 0xffa040 : 0xffe060); }
  for (const [x, x2] of [[24, 8], [100, 116]]) S(M().capsule(x, 21, 3, x2, 84, 4.4), CRIMSON, { R: 4 });
});
/** Hot cocoa on a life ring: full speed ahead. */
export const cocoa = (a) => at(76, 92, (q) => {
  const { p, M, S, path } = q, ring = M().ellipse(38, 74, 33, 12);
  S(ring, FUR, { R: 9 }); p.fill(ring, (x, y) => (Math.sin(Math.atan2((y - 74) * 2.6, x - 38) * 4) > 0.2 ? mix(p.get(x, y), 0xe02c40, 0.85) : -1)); p.fill(M().ellipse(38, 71, 21, 6), 0x2474a0);
  for (const x of [30, 44]) p.fill(M().stroke(path([[x, 20], [x + Math.sin(a) * 5, 12], [x - Math.sin(a) * 5, 3]]), 1.8), 0xf4f4ff);
  S(M().ellipse(61, 48, 9.6, 10.4).sub(M().ellipse(61, 48, 4.6, 5.4)), CRIMSON, { R: 4 });
  S(M().rect(18, 30, 38, 34).ellipse(37, 64, 19, 7), CRIMSON, { R: 14 });
  star(q, 37, 50, 10);
  S(M().ellipse(37, 30, 19, 6), tone(0x6c3820), { R: 4 });
  for (const [x, y] of [[29, 27], [41, 29], [36, 24]]) S(M().ellipse(x, y, 5, 4), FUR, { R: 4, w: 1 });
});
/** A present hanging from a balloon: worth a snowball. */
export const gift = (c, bow) => at(72, 132, (q) => {
  const { p, M, S, path } = q;
  p.fill(M().stroke(path([[36, 54], [34, 66], [37, 80]]), 0.9), INK);
  S(M().ellipse(36, 28, 21, 24), bow, { R: 19 }); S(M().poly([[31, 56], [41, 56], [36, 50]]), bow, { R: 3 }); p.fill(M().ellipse(28, 18, 4, 6, 0.5), 0xffffff);
  S(M().rect(12, 86, 48, 38), c, { R: 9 }); S(M().rect(9, 80, 54, 12), c, { R: 5, bias: 0.12 });
  S(M().rect(31, 80, 10, 44), bow, { R: 4 });
  for (const d of [-1, 1]) S(M().ellipse(36 + d * 9, 75, 9.4, 5.6, d * -0.4), bow, { R: 5 }); S(M().ellipse(36, 77, 4.4), bow, { R: 4, bias: 0.12 });
});
export const heart = () => at(48, 46, ({ p, M, S }) => { S(M().ellipse(15.6, 16, 11.4).ellipse(32.4, 16, 11.4).poly([[5.4, 20], [42.6, 20], [24, 42]]), tone(0xf03050, 8), { R: 13 }); p.fill(M().ellipse(13, 11, 4, 3, -0.5), 0xffffff); });
/** Peppermints turn like coins; the others are worth more. */
const mint = (a) => at(38, 38, ({ p, M, S }) => {
  const k = Math.abs(Math.cos(a)) * 0.82 + 0.18, m = M().ellipse(19, 19, 14 * k, 14);
  S(m, FUR, { R: 10 });
  p.fill(m, (x, y) => (Math.floor((Math.atan2(y - 18.5, (x - 18.5) / k) / 6.283) * 10 + Math.hypot((x - 18.5) / k, y - 18.5) * 0.07 + 20) % 2 ? mix(0xf03048, 0x8c1030, y > 23 ? 0.35 : 0) : -1));
  p.fill(M().ellipse(19 - 5 * k, 12, 2.6 * k + 0.6, 2.4), 0xffffff);
});
const treats = () => [
  at(52, 56, (q) => { // gingerbread man
    const { p, M, S } = q, C = ramp([0x4c2410, 0x8c4c20, 0xc87c38, 0xe8a858, 0xfcd090], 8);
    S(M().capsule(26, 30, 9, 26, 36, 9).capsule(20, 40, 6, 14, 48, 6).capsule(32, 40, 6, 38, 48, 6).capsule(18, 28, 5, 8, 24, 5.4).capsule(34, 28, 5, 44, 24, 5.4).ellipse(26, 16, 12), C, { R: 7 });
    for (const d of [-1, 1]) p.fill(M().ellipse(26 + d * 4.6, 14, 1.8, 2.4), INK); p.fill(M().stroke(q.path([[20.4, 19], [26, 22.4], [31.6, 19]]), 1), 0xffffff);
    for (const y of [30, 37]) p.fill(M().ellipse(26, y, 2.2), y > 32 ? 0x58c070 : 0xf04858);
    for (const [x, y] of [[12, 26], [40, 26], [15, 46], [37, 46]]) p.fill(M().ellipse(x, y, 3, 1.2), 0xffffff);
  }),
  at(56, 50, (q) => { // ring cake with sprinkles
    const { p, M, S } = q, hole = M().ellipse(28, 22, 7, 5), r = rng(5);
    S(M().ellipse(28, 27, 23, 18).sub(hole), tone(0xd89850, 8), { R: 10 }); S(q.shape([[6, 24], [12, 10], [28, 6], [44, 10], [50, 24], [44, 32], [38, 29], [30, 35], [22, 30], [13, 33]]).sub(hole), ROSE, { R: 9, bias: 0.02 });
    for (let i = 0; i < 16; i++) { const b = r() * 6.3, d = 0.55 + r() * 0.3, x = 28 + Math.cos(b) * 21 * d, y = 20 + Math.sin(b) * 13 * d; p.fill(M().stroke([[x, y], [x + 2.4, y + 1.4]], 1), [0xffffff, 0xf8e050, 0x58c8f0, 0x68d070][i % 4]); }
  }),
  at(64, 40, (q) => { // wrapped sweet
    const { p, M, S } = q, C = tone(0x38b0a0, 8);
    for (const d of [-1, 1]) S(M().poly([[32 + d * 14, 20], [32 + d * 28, 7], [32 + d * 25, 20], [32 + d * 28, 33]]), C, { R: 6, bias: 0.05 });
    const m = M().ellipse(32, 20, 17, 13.6); S(m, C, { R: 11 }); p.fill(m, (x, y) => (Math.floor((x + y * 0.6) / 7) % 2 ? mix(p.get(x, y), 0xffffff, 0.75) : -1)); p.fill(M().ellipse(26, 12, 4.4, 2.4, -0.3), 0xffffff);
  }),
];
const buoy = (c) => at(26, 26, ({ p, M, S }) => { p.fill(M().ellipse(13, 19.6, 10.4, 3.6), 0xe8fcff); const m = M().ellipse(13, 13, 7.6); S(m, c, { R: 6, w: 1 }); p.fill(m.clone().and(M().rect(0, 12, 26, 3)), 0xffffff); }, 1);
/** Two striped masts and a line of flags: a place to come back to. */
const gate = (on) => at(420, 210, (q) => {
  const { p, M, S, path } = q, sag = (x) => 44 + 22 * Math.sin((Math.PI * (x - 24)) / 372);
  for (const x of [24, 396]) { foam(q, x, 198, 20, 5); const m = M().rect(x - 6, 40, 12, 152); S(m, FUR, { R: 6 }); stripes(p, m, on ? 0x38a868 : 0xe02c40, 15); S(M().ellipse(x, 188, 18, 13), on ? tone(0x38a868) : CRIMSON, { R: 11 }); star(q, x, 26, 19, 0); if (!on) p.fill(M().ellipse(x, 26, 21), (i, j) => (p.get(i, j) >= 0 ? mix(p.get(i, j), 0x404868, 0.6) : -1)); }
  p.fill(M().stroke(path([24, 86, 148, 210, 272, 334, 396].map((x) => [x, sag(x)])), 1.4), INK);
  for (let i = 0; i < 13; i++) { const x = 40 + i * 28.4; S(M().poly([[x - 11, sag(x) + 1], [x + 11, sag(x) + 1], [x, sag(x) + 26]]), tone(LIGHTS[i % 4], 7), { R: 7, w: 1, bias: 0.05 }); }
});
// --- Along the way ------------------------------------------------------------------------------
export const palmy = () => at(230, 210, (q) => {
  const { M, S, path } = q;
  foam(q, 115, 188, 106, 14); S(M().ellipse(115, 182, 96, 19), SAND, { R: 16 });
  for (const [x, y, l, c] of [[92, 70, 1, 0], [140, 100, -1, 1]]) {
    S(M().stroke(path([[x + l * 22, 180], [x + l * 14, 140], [x, y]]), (t) => 7 - t * 2.4), WOOD, { R: 6, tex: (i, j) => (j % 9 < 2 ? -0.24 : 0) });
    for (const b of [-0.4, -2.75, -1.2, -1.95, 0.2, 2.95, 0.7, 2.45]) { const ex = x + Math.cos(b) * 54, ey = y + Math.sin(b) * 30 + 16; S(M().stroke(path([[x, y], [x + Math.cos(b) * 30, y + Math.sin(b) * 28 - 8], [ex, ey]]), (t) => 8.4 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)) + 0.8), ramp([0x14402c, 0x2c7c3c, 0x68b848, 0xc0e868], 8), { R: 6, bias: b > 0 ? 0.06 : -0.08 }); }
    for (const d of [-5, 5]) S(M().ellipse(x + d, y + 7, 6), tone(LIGHTS[c * 2 + (d > 0 ? 1 : 0)]), { R: 4 });
  }
});
export const piny = () => at(230, 220, (q) => {
  const { M, S } = q;
  foam(q, 115, 200, 106, 14); S(M().poly([[12, 200], [30, 172], [70, 160], [120, 152], [176, 164], [208, 178], [218, 200], [170, 208], [60, 208]]), FUR, { R: 20, bias: -0.04 });
  for (const [x, y, k] of [[62, 178, 0.72], [170, 182, 0.8], [112, 178, 1.2]]) {
    S(M().rect(Math.round(x - 5 * k), y - 14, Math.round(10 * k), 18), WOOD, { R: 4 });
    for (let i = 0; i < 4; i++) { const w = (44 - i * 9) * k, b = y - 12 - i * 25 * k; S(M().poly([[x - w, b], [x, b - 42 * k], [x + w, b], [x + w * 0.4, b + 6 * k], [x - w * 0.4, b + 6 * k]]), PINE, { R: 10 }); S(M().stroke([[x - w * 0.7, b - 6 * k], [x - w * 0.2, b - 27 * k]], 3 * k), FUR, { R: 3, w: 0 }); for (let j = -1; j <= 1; j++) S(M().ellipse(x + j * w * 0.52, b - 4 * k + Math.abs(j) * 2, 3.4 * k), tone(LIGHTS[(i + j + 4) % 4]), { R: 3, w: 1, bias: 0.1 }); }
    star(q, x, y - 132 * k + 2, 10 * k);
  }
});
export const shelf = () => at(270, 190, (q) => {
  foam(q, 135, 178, 126, 14); const { p, M, S } = q;
  S(M().poly([[8, 176], [22, 118], [58, 96], [74, 48], [104, 62], [130, 16], [164, 40], [182, 92], [226, 106], [258, 150], [262, 176], [200, 185], [70, 185]]), ICE, { R: 34, tex: facets(9) });
  S(M().poly([[58, 98], [74, 48], [104, 62], [130, 16], [164, 40], [176, 84], [146, 74], [120, 96], [96, 84]]), FUR, { R: 12, w: 0, bias: 0.04 });
  for (const [x, y, l] of [[50, 130, 30], [110, 120, 40], [190, 126, 34], [226, 140, 22]]) p.path([[x, y], [x + l * 0.4, y + l]], 0xf0fcff);
});
export const tower = () => at(130, 250, (q) => { // a lighthouse, striped like everything sweet
  const { p, M, S } = q;
  foam(q, 65, 236, 58, 11); S(M().poly([[10, 234], [24, 208], [60, 200], [104, 210], [120, 234], [84, 243], [40, 243]]), STEEL, { R: 14, bias: -0.1 });
  const m = M().poly([[42, 212], [50, 76], [80, 76], [88, 212]]); S(m, FUR, { R: 18 }); p.fill(m, (x, y) => (Math.floor((y + x * 0.35) / 24) % 2 ? mix(p.get(x, y), 0xd82c40, 0.86) : -1));
  S(M().rect(40, 66, 50, 11), STEEL, { R: 4 }); S(M().rect(50, 36, 30, 31), tone(0xffe880, 6), { R: 10, bias: 0.3 }); for (const x of [57, 65, 73]) p.rect(x, 37, 1, 30, 0x5c4020);
  S(M().poly([[42, 37], [65, 10], [88, 37]]), CRIMSON, { R: 10 }); S(M().ellipse(65, 9, 5), GOLD, { R: 4 });
});
export const whale = () => at(230, 150, (q) => {
  const { p, M, S, path } = q, C = ramp([0x142c58, 0x28549c, 0x5090d0, 0xa0d8f4], 8);
  foam(q, 112, 134, 108, 12);
  S(M().stroke(path([[206, 128], [200, 104], [206, 84]]), (t) => 11 - t * 4), C, { R: 8 }); for (const d of [-1, 1]) S(M().stroke(path([[206, 84], [206 + d * 10, 72], [206 + d * 20, 76]]), (t) => 7 - t * 4), C, { R: 5 });
  S(q.shape([[8, 134, 1], [10, 96], [40, 66], [92, 58], [140, 78], [172, 116], [180, 134, 1]]), C, { R: 30 });
  S(q.shape([[10, 134, 1], [10, 116], [40, 120], [84, 126], [96, 134, 1]]), FUR, { R: 12, bias: -0.06 }); p.fill(M().stroke(path([[12, 112], [40, 116], [66, 108]]), 1.6), INK);
  p.fill(M().ellipse(62, 94, 5, 6.4), INK).fill(M().ellipse(60, 91, 2), 0xffffff).fill(M().ellipse(74, 106, 6, 3.4), 0xf098b0);
  for (const [x, l] of [[84, -1], [92, 1], [88, 0]]) p.fill(M().stroke(path([[88, 58], [x + l * 4, 34], [x + l * 20, 22 + Math.abs(l) * 12]]), (t) => 3.4 - t), 0xe8fcff);
  // Even whales dress up in December
  S(q.shape([[96, 60, 1], [104, 34], [124, 24], [138, 34], [130, 40], [126, 68, 1]]), CRIMSON, { R: 10 }); S(M().ellipse(139, 38, 7), FUR, { R: 5 }); S(M().stroke([[94, 59], [128, 70]], 5), FUR, { R: 5 });
});
const dolphin = () => at(108, 62, (q) => {
  const { p, M, S, path } = q, C = ramp([0x1c3c6c, 0x3c78b8, 0x78b8e8, 0xd0f0fc], 8);
  S(M().poly([[14, 40], [0, 26], [16, 30], [22, 14], [28, 36]]), C, { R: 5 }); S(M().poly([[48, 18], [44, 2], [64, 16]]), C, { R: 5 });
  S(M().stroke(path([[18, 36], [46, 24], [72, 26], [90, 36]]), (t) => 5 + 10 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))).capsule(88, 36, 6, 102, 42, 3), C, { R: 11 });
  p.fill(M().stroke(path([[40, 38], [64, 40], [86, 44]]), 4), 0xf0fcff); S(M().poly([[58, 38], [50, 56], [70, 42]]), C, { R: 4 }); p.fill(M().ellipse(83, 33, 2.4, 3), INK).fill(M().ellipse(82.4, 32, 0.9), 0xffffff);
});

// --- The candy islands --------------------------------------------------------------------------
export const swirl = (q, x, y, r, c, turn) => { const { p, M, S } = q, m = M().ellipse(x, y, r); S(m, FUR, { R: r * 0.7 }); p.fill(m, (i, j) => { const d = Math.hypot(i - x, j - y), a = Math.atan2(j - y, i - x); return Math.sin(a * 3 + d * (6 / r) + turn) > 0.1 ? c[Math.max(2, Math.min(c.length - 2, Math.round(c.length * (0.62 - ((i - x) + (j - y) * 1.3) / (r * 6)))))] : -1; }); p.fill(M().ellipse(x - r * 0.4, y - r * 0.48, r * 0.22, r * 0.13, -0.6), 0xffffff); };
export const lolly = () => at(240, 250, (q) => { // lollipops grow here, and the beach is brown sugar
  const { p, M, S } = q;
  foam(q, 120, 230, 110, 14); S(M().ellipse(120, 224, 100, 20), SAND, { R: 16 });
  for (const [x, y, r, c, l] of [[62, 104, 36, tone(0xf08030, 9), -4], [178, 122, 32, tone(0x38a8d8, 9), 5], [120, 62, 46, tone(0xe8385c, 9), 0]]) { const m = M().capsule(x + l, 222, 6, x, y, 5); S(m, FUR, { R: 5 }); stripes(p, m, 0xe02c40, 14); swirl(q, x, y, r, c, r); }
  for (const [x, c] of [[34, 0], [92, 1], [150, 2], [206, 3]]) S(M().ellipse(x, 218, 13, 11), tone(LIGHTS[c], 7), { R: 9, bias: 0.06 }); // gumdrops
});
export const cake = () => at(230, 220, (q) => { // a cupcake the size of a hill
  const { p, M, S, shape } = q, CUP = tone(0x9868d0, 8), CREAM = ramp([0xa05878, 0xf0a0b8, 0xffd8dc, 0xffffff], 8);
  foam(q, 115, 206, 98, 13);
  const cup = M().poly([[34, 128], [196, 128], [176, 206], [54, 206]]); S(cup, CUP, { R: 26 }); p.fill(cup, (x, y) => (Math.floor(((x - 115) / (0.75 + (206 - y) * 0.0028) + 400) / 13) % 2 ? mix(p.get(x, y), 0xffffff, 0.55) : -1));
  for (const [y, w, h] of [[128, 98, 26], [96, 74, 26], [66, 48, 24]]) S(shape([[115 - w, y], [115 - w * 0.6, y - h], [115, y - h * 1.15], [115 + w * 0.6, y - h], [115 + w, y], [115 + w * 0.6, y + 11], [115, y + 14], [115 - w * 0.6, y + 11]]), CREAM, { R: 18, bias: 0.02 });
  S(M().ellipse(115, 34, 17, 16), CRIMSON, { R: 13 }); p.fill(M().ellipse(109, 28, 4, 3), 0xffffff); S(M().stroke(q.path([[116, 20], [122, 8], [134, 4]]), 2.4), PINE, { R: 3 });
  const r = rng(8); for (let i = 0; i < 26; i++) { const x = 40 + r() * 150, y = 58 + r() * 74; if (cup.get(x | 0, y | 0)) continue; if (p.get(Math.round(x), Math.round(y)) >= 0) S(M().capsule(x, y, 2, x + 7 * (r() - 0.5), y + 5, 2), tone(LIGHTS[i % 4], 5), { R: 2, w: 0 }); }
});
// --- The ice pass ----------------------------------------------------------------------------------
const cliff = (seed, h) => at(260, 330, (q) => { // one stretch of a frozen wall
  const { p, M, S } = q, r = rng(seed), j = (n) => (r() - 0.5) * n, top = 330 - h;
  foam(q, 130, 316, 122, 12);
  S(M().poly([[6, 316], [14, top + 90 + j(20)], [40, top + 46 + j(20)], [78, top + 14 + j(14)], [122, top + 26 + j(20)], [164, top + 6], [206, top + 34 + j(20)], [240, top + 84 + j(20)], [254, 316], [200, 323], [60, 323]]), ICE, { R: 46, bias: -0.06, tex: facets(seed) });
  S(M().poly([[40, top + 50], [78, top + 16], [122, top + 28], [164, top + 8], [204, top + 36], [176, top + 52], [150, top + 40], [118, top + 60], [84, top + 44], [58, top + 66]]), FUR, { R: 12, w: 0, bias: 0.04 });
  for (let i = 0; i < 9; i++) { const x = 34 + i * 23 + j(10), y = top + 96 + r() * (h - 170), l = 26 + r() * 46; p.path([[x, y], [x + l * 0.3, y + l]], 0xf4fdff).path([[x + 1, y], [x + l * 0.3 + 1, y + l]], 0x68a8dc); }
  for (let i = 0; i < 7; i++) { const x = 30 + i * 32 + j(8), y = top + 62 + j(12); S(M().poly([[x - 6, y], [x + 6, y], [x + j(3), y + 26 + r() * 20]]), ICE, { R: 4, bias: 0.16, w: 1 }); }
  const cave = 130 + j(90); p.fill(M().ellipse(cave, 268, 17, 24), 0x3c78b4).fill(M().ellipse(cave + 2, 272, 13, 19), 0x1c3c74); // somebody could live in there
});
const arch = () => at(560, 330, (q) => { // the sea has eaten a gate through the ice
  const { p, M, S } = q, hole = M().poly(q.path([[92, 330, 1], [96, 210], [150, 128], [280, 96], [410, 128], [464, 210], [468, 330, 1]]));
  for (const x of [52, 508]) foam(q, x, 318, 52, 9);
  const m = M().poly([[4, 318], [10, 170], [38, 92], [96, 44], [176, 28], [262, 6], [350, 26], [452, 34], [520, 88], [550, 172], [556, 318], [508, 326], [52, 326]]).sub(hole);
  S(m, ICE, { R: 40, bias: -0.05, tex: facets(14) });
  S(M().poly([[38, 94], [96, 46], [176, 30], [262, 8], [350, 28], [452, 36], [520, 90], [470, 74], [400, 60], [330, 66], [262, 44], [190, 66], [120, 74], [70, 104]]), FUR, { R: 12, w: 0, bias: 0.04 });
  for (let i = 0; i < 15; i++) { const x = 130 + i * 21.4, y = 96 + 34 * ((x - 280) / 150) ** 2; S(M().poly([[x - 7, y - 3], [x + 7, y - 3], [x + (i % 3) - 1, y + 20 + ((i * 7) % 5) * 7]]), ICE, { R: 4, bias: 0.16, w: 1 }); }
});
// --- Pirate waters ----------------------------------------------------------------------------------
const DARK = ramp([0x181420, 0x342838, 0x5c4850, 0x8c7068, 0xc0a080], 8), RAG = ramp([0x14101e, 0x2c2440, 0x483c60, 0x7c7098], 7);
export const wreck = () => at(270, 250, (q) => {
  const { p, M, S, shape } = q;
  for (const [x0, y0, x1, y1] of [[116, 200, 92, 20], [186, 206, 178, 74]]) S(M().capsule(x0, y0, 5, x1, y1, 3), DARK, { R: 4 });
  S(shape([[62, 42, 1], [96, 34], [134, 46, 1], [140, 78], [128, 104, 1], [118, 90], [108, 112, 1], [98, 94], [84, 116, 1], [70, 84]]), RAG, { R: 16 }); S(shape([[152, 90, 1], [180, 84], [208, 94, 1], [204, 124, 1], [190, 116], [178, 134, 1], [160, 120]]), RAG, { R: 12 });
  foam(q, 135, 232, 124, 13);
  const hullM = shape([[20, 146, 1], [70, 168], [140, 176], [210, 164], [250, 132, 1], [244, 190], [224, 232, 1], [40, 232, 1], [22, 196]]); S(hullM, DARK, { R: 26, tex: (x, y) => ((y + x * 0.12) % 14 < 1.6 ? -0.26 : 0) });
  for (const [x, y, rx, ry] of [[88, 200, 20, 13], [168, 206, 13, 10]]) p.fill(M().ellipse(x, y, rx, ry), 0x0c0814); for (const x of [120, 206]) S(M().rect(x, 186, 15, 13), BRASS, { R: 3 }), p.rect(x + 3, 189, 9, 7, 0xffd060);
  S(M().stroke(q.path([[20, 146], [70, 168], [140, 176], [210, 164], [250, 132]]), 4), CRIMSON, { R: 3, bias: -0.14 });
});
export const reef = () => at(220, 230, (q) => { // the pirates' corner of the sea
  const { p, M, S, shape } = q;
  S(M().rect(106, 12, 6, 110), DARK, { R: 3 }); const flag = shape([[112, 16, 1], [140, 22], [172, 14, 1], [168, 44], [172, 62, 1], [140, 58], [112, 62, 1]]); S(flag, RAG, { R: 12 });
  p.fill(M().ellipse(134, 38, 8, 7).capsule(138, 38, 2, 160, 38, 1.6).poly([[156, 38], [166, 30], [163, 38], [166, 46]]), 0xf4f0f8).fill(M().ellipse(132, 36, 2.2), 0x181024); for (const x of [144, 150]) p.fill(M().capsule(x, 32, 1.3, x + 2, 44, 1.3), 0xf4f0f8);
  foam(q, 110, 212, 102, 13);
  S(M().poly([[8, 212], [24, 160], [52, 150], [70, 112], [100, 104], [130, 116], [150, 146], [184, 158], [210, 212], [160, 220], [56, 220]]), tone(0x584c68, 8), { R: 28, tex: facets(17) });
  S(M().rect(150, 128, 5, 26), DARK, { R: 2 }); S(M().rect(144, 108, 17, 20), BRASS, { R: 4 }); p.rect(148, 112, 9, 12, 0xffe080);
});
/** A long hill of water that lifts whoever meets it. */
const swell = () => at(470, 84, (q) => {
  const { p, M, S, path } = q, pts = path([[10, 70], [90, 30], [170, 40], [240, 20], [320, 38], [390, 26], [460, 70]]), m = M().poly([...pts, [440, 80], [30, 80]]);
  S(m, ramp([0x18305c, 0x24588c, 0x3c88b8, 0x7cc4dc, 0xd8f4f8], 9), { R: 26, line: 0 });
  p.fill(M().stroke(pts, (t) => 3 + 5 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(t * 26))), 0xffffff); for (let i = 0; i < 16; i++) { const [x, y] = pts[Math.floor(((i + 0.5) / 16) * pts.length)]; p.fill(M().stroke([[x, y + 8], [x - 6 + (i % 3) * 5, y + 20 + (i % 4) * 6]], 1.4), 0xe4f8fc); }
});
/** Banks of cloud and far coasts, once by day and once at sundown; the sea fades from one to the other. */
const clouds = (colors) => puffClouds(960, 62, 21, ramp(colors, 7), 9);
const coast = (a, b) => { const w = 960, p = new Pix(w, 34), line = (x, s) => { const X = (x / w) * Math.PI * 2; return 26 * Math.max(0, Math.sin(X * 2 + s) * 0.6 + Math.sin(X * 3 + s * 2) * 0.5 + Math.sin(X * 9 + s) * 0.14 - 0.2); }; for (const [s, c] of [[1, a], [3.4, b]]) for (let x = 0; x < w; x++) for (let y = 0; y < line(x, s); y++) p.set(x, 33 - y, c); return p.canvas(); };

export const waterSteps = [
  (a) => { a.banks = [clouds([0xa8d0e8, 0xe0f0f8, 0xffffff]), clouds([0x9c4c80, 0xf07c70, 0xffd898])]; a.stormy = clouds([0x1c1c34, 0x3c3c5c, 0x686c8c]); a.coast = [coast(0x88b8d4, 0x60a0b4), coast(0x9c4c80, 0x643468)]; },
  (a) => { a.ice = [ice(3), ice(8), ice(12)]; a.berg = [berg()]; a.cane = [cane()]; a.mine = cycle(2, mine); a.tentacle = cycle(6, tentacle); a.garland = [garland()]; a.gull = cycle(6, gull); },
  (a) => { a.ramp = [ramped()]; a.cocoa = cycle(4, cocoa); a.gift = [gift(CRIMSON, GOLD), gift(tone(0x3890e0, 8), FUR), gift(tone(0x48b060, 8), CRIMSON)]; a.heart = [heart()]; a.mint = cycle(6, (r) => mint(r / 2)); a.treat = treats(); a.buoy = [buoy(CRIMSON), buoy(tone(0x38a868, 8))]; a.gate = [gate(false), gate(true)]; },
  (a) => { a.shore = { palm: palmy(), pine: piny(), shelf: shelf(), tower: tower(), whale: whale() }; a.dolphin = [dolphin()]; },
  (a) => { Object.assign(a.shore, { lolly: lolly(), cake: cake(), cliff: cliff(21, 316), crag: cliff(33, 260), wreck: wreck(), reef: reef() }); a.arch = arch(); a.swell = [swell()]; },
];
