// What the boat meets between the stars and the sea floor, seen from the side.
import { ramp, mix, rng, noise, bayer } from '../core/pix.js';
import { INK, FUR, BRASS } from './palette.js';
import { tone } from './kit.js';
import { star, GOLD, CRIMSON } from './chibi.js';
import { cycle } from './santa.js';
import { at, dried, facets, stripes, swirl, ice, mine, cocoa, gift, palmy, piny, shelf, tower, whale, lolly, cake, reef, wreck } from './waters.js';

const ICE = ramp([0x24508c, 0x4c90cc, 0x8cc8ec, 0xc8f0fc, 0xffffff], 9), SAND = ramp([0x7c5038, 0xb88850, 0xe4bc78, 0xfce8b0], 8), KELP = ramp([0x0c3040, 0x14584c, 0x2c8c5c, 0x78c868], 8);
/** Where the water comes up to on each picture, counted from its top. */
export const LINES = { berg: 168, floe: 46, mine: 58, pole: 150, whale: 118 };

/** A tall iceberg that only just dips into the water: go under it. */
const berg = (seed, face) => at(150, 214, (q) => {
  const { p, M, S } = q, r = rng(seed), j = (n) => (r() - 0.5) * n;
  S(M().poly([[8, 158], [4 + j(4), 172], [22, 186], [40, 184], [58, 200 + j(8)], [80, 190], [98, 198 + j(6)], [118, 186], [140, 182], [146, 164], [142, 158]]), ICE, { R: 20, bias: -0.16, tex: facets(seed + 1) });
  S(M().poly([[8, 160], [16, 112 + j(12)], [32, 92 + j(12)], [38, 54 + j(10)], [54, 38 + j(10)], [66, 8], [86, 20 + j(8)], [96, 58 + j(12)], [114, 78 + j(10)], [120, 116 + j(10)], [138, 132], [142, 160], [120, 166], [30, 166]]), ICE, { R: 30, bias: 0.02, tex: facets(seed) });
  S(M().poly([[34, 90], [38, 56], [54, 40], [66, 10], [86, 22], [92, 52], [80, 70], [66, 58], [54, 88]]), FUR, { R: 9, w: 0, bias: 0.04 });
  for (let i = 0; i < 6; i++) { const x = 28 + r() * 80, y = 92 + r() * 40, l = 14 + r() * 14; p.path([[x, y], [x + l * 0.5, y + l]], 0xf0fcff).path([[x + 1, y], [x + l * 0.5 + 1, y + l]], 0x6cb0e0); }
  if (!face) return; // asleep, and snoring
  for (const d of [-1, 1]) p.fill(M().stroke(q.path([[73 + d * 24, 106], [73 + d * 17, 110], [73 + d * 10, 106]]), 1.6), INK);
  p.fill(M().ellipse(73, 124, 5, 4), INK).fill(M().ellipse(73, 125, 3, 2), 0xc8687c); for (const d of [-1, 1]) p.fill(M().ellipse(73 + d * 27, 117, 5, 3), 0xf0a8c0);
});
/** Candy coral growing up from the bottom: stay above it. */
const coral = (seed) => at(176, 190, (q) => {
  const { p, M, S, path } = q, r = rng(seed), hues = [0xf05890, 0xf89030, 0xa060d8, 0x40b8c0];
  const branch = (x, y, a, l, w, c, n) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; if (n) for (const d of [-1, 1]) branch(x2, y2, a + d * (0.4 + r() * 0.3), l * (0.62 + r() * 0.14), w * 0.72, c, n - 1); S(M().capsule(x, y, w, x2, y2, w * 0.8), c, { R: w }); if (!n) S(M().ellipse(x2, y2, w * 1.15), c, { R: w, bias: 0.12 }); };
  for (const [x, h, i] of [[46, 48, 0], [128, 52, 1], [88, 74, 2]]) branch(x, 186, -Math.PI / 2 + (r() - 0.5) * 0.2, h, 9, tone(hues[(i + seed) % 4], 8), 2);
  for (const [x, y, R, c] of [[34, 172, 18, 3], [144, 170, 20, 0], [70, 180, 14, 1], [108, 178, 15, 3]]) { const m = M().ellipse(x, y, R, R * 0.8), t = tone(hues[(c + seed) % 4], 8); S(m, t, { R: R * 0.8 }); p.fill(m, (i, j) => (Math.sin(i * 0.9 + Math.sin(j * 0.5) * 2) > 0.6 ? t[2] : -1)); }
  const m = M().stroke(path([[12, 188], [44, 184], [88, 186], [164, 186]]), 7); S(m, SAND, { R: 6 });
});
/** A jellyfish with a lamp inside. */
const jelly = (color) => (a) => at(60, 86, (q) => {
  const { p, M, S, path } = q, C = ramp([mix(color, 0x100830, 0.55), color, mix(color, 0xffffff, 0.55), 0xffffff], 8), k = Math.sin(a), w = 24 + k * 2.4;
  for (let i = 0; i < 4; i++) { const x = 14 + i * 10.6; S(M().stroke(path([[x, 32], [x + Math.sin(a + i) * 4, 48], [x - Math.sin(a + i * 1.4) * 5, 64], [x + Math.sin(a + i * 0.7) * 5, 78 - (i % 2) * 8]]), (t) => 2.8 - t * 1.6), C, { R: 3, w: 1, bias: 0.05 }); }
  S(q.shape([[30 - w, 34, 1], [30 - w * 0.86, 18 - k * 2], [30, 6 - k * 2], [30 + w * 0.86, 18 - k * 2], [30 + w, 34, 1], [30 + w * 0.5, 38], [30, 34], [30 - w * 0.5, 38]]), C, { R: 18, bias: 0.08 });
  for (const d of [-1, 1]) { p.fill(M().ellipse(30 + d * 8, 25, 3, 4), INK).fill(M().ellipse(29 + d * 8, 23.4, 1.2), 0xffffff); }
  p.fill(M().stroke(path([[26, 31], [30, 29.6], [34, 31]]), 0.8), INK);
});
/** A fat seagull in a red hat, flying to the left. */
const gull = (a) => at(92, 66, (q) => {
  const { p, M, S, shape } = q, f = Math.sin(a) * 0.7 - 0.1, GREY = tone(0x98a8c4, 8);
  S(shape([[52, 34], [62, 30 - f * 20], [84, 22 - f * 24, 1], [70, 38]]), GREY, { R: 7, bias: -0.14 });
  S(M().poly([[66, 36], [88, 34], [86, 44], [64, 46]]), GREY, { R: 5 });
  S(M().ellipse(46, 40, 25, 15.6), FUR, { R: 14 });
  S(M().ellipse(26, 30, 13.6, 13), FUR, { R: 11 });
  S(shape([[16, 28], [2, 31], [5, 36], [17, 36]]), tone(0xf8a830), { R: 4 });
  p.fill(M().ellipse(23, 27, 2.6, 3.4), INK).fill(M().ellipse(22.2, 25.6, 1), 0xffffff).fill(M().stroke([[17, 20], [27, 23]], 1.2), INK).fill(M().ellipse(29, 34, 3, 2), 0xf8b0b8);
  S(shape([[42, 34], [48, 30 - f * 22], [74, 16 - f * 26, 1], [66, 40], [54, 44]]), GREY, { R: 8, bias: 0.06 });
  S(M().poly([[16, 20], [27, 4], [37, 19]]), CRIMSON, { R: 6 }); S(M().stroke([[15, 20], [38, 19]], 2.4), FUR, { R: 3 }); S(M().ellipse(27, 4, 3.4), FUR, { R: 3 });
});
/** A present chest on the sea floor. */
const chest = (open) => at(76, 74, (q) => {
  const { p, M, S } = q, WOOD = ramp([0x2c1810, 0x5c3820, 0x94602f, 0xc48c4c, 0xe8bc7c], 8);
  if (open) { S(M().poly([[8, 38], [12, 12], [64, 12], [68, 38]]), WOOD, { R: 8, bias: -0.2 }); for (const [x, y, c] of [[22, 38, 0xf04060], [36, 34, 0xf8d040], [50, 38, 0x48b8f0], [29, 41, 0x58c868], [44, 42, 0xf080c0]]) S(M().ellipse(x, y, 7), tone(c, 7), { R: 5 }); } else S(M().poly([[8, 40], [10, 26], [22, 18], [54, 18], [66, 26], [68, 40]]), WOOD, { R: 10 });
  S(M().rect(8, 40, 60, 28), WOOD, { R: 8, tex: (x, y) => ((y - 40) % 9 === 0 ? -0.25 : 0) });
  for (const x of [14, 56]) S(M().rect(x, open ? 40 : 22, 6, open ? 28 : 46), BRASS, { R: 3 });
  S(M().rect(8, 38, 60, 5), BRASS, { R: 3 }); if (!open) { S(M().rect(32, 38, 12, 13), GOLD, { R: 4 }); p.fill(M().ellipse(38, 44, 2.2), INK); }
});
/** A striped pole with a lantern: a safe point on the way. */
const pole = (on) => at(70, 190, (q) => {
  const { p, M, S } = q, m = M().rect(32, 26, 8, 132);
  S(M().ellipse(36, 152, 22, 13), CRIMSON, { R: 10 }); p.fill(M().rect(10, 148, 52, 5).and(M().ellipse(36, 152, 22, 13)), 0xfff4e8);
  S(m, FUR, { R: 5 }); stripes(p, m, 0xe02c40, 13);
  S(M().poly([[24, 30], [36, 14], [48, 30]]), BRASS, { R: 5 }); S(M().rect(27, 30, 18, 22), BRASS, { R: 4 }); p.rect(30, 33, 12, 16, on ? 0x90ff90 : 0x503828).rect(35, 33, 1, 16, 0x7c4818);
  S(M().ellipse(36, 11, 4), GOLD, { R: 3 });
  if (on) { p.rect(32, 36, 7, 10, 0xe8ffd8); star({ ...q, k: 1 }, 36, 70, 9); }
});
/** A star that fell, still warm. */
const comet = (a) => at(48, 48, (q) => star({ ...q, k: 1 }, 24, 25, 17 + Math.sin(a) * 1.4, Math.sin(a) * 0.24 - 0.1));
const weed = (seed) => (a) => at(56, 120, (q) => {
  const { M, S, path } = q, r = rng(seed);
  for (let i = 0; i < 4; i++) { const x = 10 + i * 12, h = 50 + r() * 60, w = (t) => Math.sin(a + t * 3 + i) * 7 * t; S(M().stroke(path([0, 0.33, 0.66, 1].map((t) => [x + w(t), 118 - h * t])), (t) => 4.4 * (1 - t) + 1.2), KELP, { R: 4, w: 1 }); for (let k = 1; k < 5; k++) { const t = k / 5.4, d = k % 2 ? 1 : -1; S(M().ellipse(x + w(t) + d * 5, 118 - h * t, 5, 2.4, d * -0.5), KELP, { R: 2, w: 1, bias: 0.1 }); } }
}, 1);
const fish = (c, k = 1) => (a) => at(Math.round(34 * k), Math.round(24 * k), (q) => {
  const { p, M, S } = q, C = tone(c, 7), f = Math.sin(a) * 2.4;
  S(M().poly([[24 * k, 12 * k], [32 * k, (5 + f) * k], [30 * k, 12 * k], [32 * k, (19 - f) * k]]), C, { R: 3, w: 1, bias: -0.1 });
  S(M().ellipse(14 * k, 12 * k, 12 * k, 7.6 * k), C, { R: 7 * k, w: 1 });
  for (const x of [13, 19]) p.fill(M().rect(Math.round(x * k), 0, Math.round(3 * k), Math.round(24 * k)).and(M().ellipse(14 * k, 12 * k, 11.4 * k, 7 * k)), (i, j) => mix(p.get(i, j), 0xffffff, 0.7));
  p.fill(M().ellipse(7.4 * k, 10 * k, 1.9 * k, 2.4 * k), INK).fill(M().ellipse(6.8 * k, 9.2 * k, 0.8 * k), 0xffffff);
});
/** One long tile of sea floor. */
const floor = () => at(640, 76, (q) => {
  const { p, M, S } = q, r = rng(5), T = (Math.PI * 2) / 640, top = (x) => 16 + Math.sin(x * T * 3) * 6 + Math.sin(x * T * 7 + 1) * 3;
  const m = M(); for (let x = 0; x < 640; x++) for (let y = Math.round(top(x)); y < 76; y++) m.a[y * 640 + x] = 1;
  p.fill(m, (x, y) => { const d = y - top(x), v = 5.4 - d * 0.1 + (noise(x * 0.05, y * 0.24, 2) - 0.5) * 2 + bayer(x, y); return d < 1.4 ? SAND[7] : SAND[Math.max(0, Math.min(7, Math.round(v)))]; });
  for (let i = 0; i < 20; i++) { const x = 16 + r() * 600, y = top(x) + 10 + r() * 26; if (i % 5 === 0) star({ ...q, k: 1 }, x, y, 6, r()); else if (i % 5 === 1) swirl(q, x, y, 6, tone(LIGHTS[i % 4], 9), i); else S(M().ellipse(x, y, 4 + r() * 5, 3), tone([0x8898b8, 0xb0a0a0, 0x7888a8][i % 3], 7), { R: 3, w: 1 }); }
}, 1);
const LIGHTS = [0xf04048, 0xf8d040, 0x48b860, 0x48a0e8];
/** The moon keeps an eye on things. */
const moon = () => at(110, 110, (q) => {
  const { p, M, S } = q, C = ramp([0x9898c8, 0xc8ccec, 0xf0f0f8, 0xfffff4], 9), m = M().ellipse(55, 55, 44);
  S(m, C, { R: 60, bias: 0.16, w: 0 });
  for (const [x, y, r] of [[34, 40, 8], [72, 30, 6], [80, 62, 10], [40, 76, 7], [60, 88, 4], [22, 58, 4]]) { p.fill(M().ellipse(x, y, r, r * 0.9).and(m), 0xc4c8e8).fill(M().ellipse(x + 1.2, y + 1.4, r - 1.6, r * 0.9 - 1.4).and(m), 0xd8dcf0); }
  for (const d of [-1, 1]) p.fill(M().stroke(q.path([[55 + d * 17, 54], [55 + d * 12, 57], [55 + d * 7, 54]]), 1.3), 0x6c70a8);
  p.fill(M().stroke(q.path([[47, 66], [55, 70], [63, 66]]), 1.3), 0x6c70a8); for (const d of [-1, 1]) p.fill(M().ellipse(55 + d * 21, 63, 5, 3), 0xecc0d0);
});

export const deepSteps = [
  (a) => { a.deep = { berg: [berg(4, true), berg(9, false)], coral: [coral(1), coral(2), coral(3)], jelly: [cycle(6, jelly(0xe868b0)), cycle(6, jelly(0x50a8f0))], gull: cycle(6, gull), chest: [chest(false), chest(true)], pole: [pole(false), pole(true)], star: cycle(4, comet) }; },
  (a) => { Object.assign(a.deep, { weed: [cycle(6, weed(3)), cycle(6, weed(8))], fish: [cycle(4, fish(0xf88030)), cycle(4, fish(0x48b8e8)), cycle(4, fish(0xf060a0, 1.4)), cycle(4, fish(0xf0d040, 0.8))], floor: floor(), moon: moon() }); },
  (a) => { Object.assign(a.deep, dried(() => ({ floe: [ice(3), ice(8), ice(12)], mine: cycle(2, mine), cocoa: cycle(4, cocoa), gift: [gift(CRIMSON, GOLD), gift(tone(0x3890e0, 8), FUR), gift(tone(0x48b060, 8), CRIMSON)], whale: whale(), isles: { palm: palmy(), pine: piny(), shelf: shelf(), tower: tower(), lolly: lolly(), cake: cake(), reef: reef(), wreck: wreck() } }))); },
];
