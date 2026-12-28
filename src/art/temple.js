// The temple on the beach: golden halls, creepers, and everything found inside.
import { ramp, mix, noise, fbm, rng, bayer, clamp } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { room, flagstones, FLOOR, ROOM } from './places.js';
import { INK, BRASS, STEEL } from './palette.js';

const GOLD = ramp([0x2c1c14, 0x5c4028, 0x946c3c, 0xc89c58, 0xecd08c, 0xfff0c0], 10), LEAF = ramp([0x0c3028, 0x145440, 0x2c8848, 0x68b848, 0xb8e058], 9), BARK = ramp([0x24180c, 0x503418, 0x845c30, 0xb88c50], 8);
const AMBIENT = [0.46, 0.4, 0.44], one = (w, h, fn) => { const t = studio(w, h); fn(t); return t.p.canvas(); };

/** Carvings of the old penguin kings: a fish, a star, a flake, a face. */
const GLYPHS = [
  ['..####..#.', '.######.##', '##.#######', '.######.##', '..####..#.'],
  ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '.#.....#.'],
  ['...#...', '#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#', '...#...'],
  ['..#####..', '.#######.', '##.###.##', '##.###.##', '####.####', '.##...##.', '..#####..'],
];
const carve = (p, i, x, y, k = 2) => { const G = GLYPHS[i % 4], w = G[0].length * k, h = G.length * k; G.forEach((row, j) => [...row].forEach((c, n) => { if (c === '#') { const X = Math.round(x - w / 2 + n * k), Y = Math.round(y - h / 2 + j * k); for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) p.set(X + u, Y + v, 0x4c3420); } })); G.forEach((row, j) => [...row].forEach((c, n) => { if (c === '#' && G[j + 1]?.[n] !== '#') p.rect(Math.round(x - w / 2 + n * k), Math.round(y - h / 2 + (j + 1) * k), k, 1, 0xf0d494); })); };

function shell(R) {
  const { p, w, S, M } = R;
  for (let y = 0; y < FLOOR; y++) for (let x = 0; x < w; x++) {
    const row = Math.floor((y + 14) / 36), v = (y + 14) % 36, X = x + (row % 2) * 40, col = Math.floor(X / 80) % 2, u = X % 80;
    let t = 0.5 + (noise(col * 5.1 + 2, row * 7.7, 3) - 0.5) * 0.24 + (fbm(x * 0.05, y * 0.08, 12) - 0.5) * 0.3;
    if (v < 2 || u < 2) t = 0.12; else if (v < 4 || u < 4) t += 0.14; else if (v > 33 || u > 77) t -= 0.12;
    if (y > 206) { t -= (y - 206) * 0.0022; }
    const moss = fbm(x * 0.045, y * 0.05, 9) - 0.6 + (y > 220 ? 0.05 : 0);
    p.set(x, y, moss > 0 && v > 1 ? LEAF[clamp(Math.floor((0.24 + moss * 1.8 + bayer(x, y) * 0.3) * 8), 0, 5)] : GOLD[clamp(Math.floor(t * 9 + bayer(x, y) * 0.8), 0, 9)]);
  }
  // Carved frieze and the beam above it
  S(M().rect(-4, 44, w + 8, 34), GOLD, { R: 4, bias: 0.04, tex: (x, y) => (noise(x * 0.1, y * 0.2, 5) - 0.5) * 0.16 });
  for (let x = 20, i = 0; x < w; x += 40, i++) { carve(p, i, x, 61); p.rect(x + 19, 48, 1, 26, 0x5c4028); }
  S(M().rect(-4, 0, w + 8, 14), GOLD, { R: 5, bias: -0.18 });
}
function column(R, x) {
  const { S, M } = R;
  S(M().rect(x - 17, 78, 34, 180), GOLD, { R: 15, bias: 0.05, tex: (i, y) => ((i - x + 100) % 8 < 1 ? -0.16 : 0) + (noise(i * 0.2, y * 0.05, 7) - 0.5) * 0.14 });
  S(M().poly([[x - 28, 78], [x + 28, 78], [x + 18, 96], [x - 18, 96]]), GOLD, { R: 5, bias: 0.12 });
  S(M().rect(x - 25, 244, 50, 18), GOLD, { R: 5, bias: 0.02 });
  for (const y of [104, 236]) S(M().rect(x - 18, y, 36, 5), BRASS, { R: 3, bias: -0.1 });
}
/** Leafy creepers hanging from the ceiling. */
function creepers(R, list, seed) {
  const { S, M, path } = R, r = rng(seed);
  for (const [x, len] of list) {
    const pts = path([[x, -4], [x + (r() - 0.5) * 14, len * 0.4], [x + (r() - 0.5) * 18, len * 0.75], [x + (r() - 0.5) * 10, len]]);
    S(M().stroke(pts, (t) => 2.2 - t), BARK, { R: 2 });
    pts.forEach(([u, v], i) => { if (i % 3 === 0 && v > 4) S(M().ellipse(u + (i % 2 ? 5 : -5), v + 2, 5, 3, i % 2 ? 0.5 : -0.5), LEAF, { R: 3, bias: (r() - 0.5) * 0.2 }); });
  }
}
function roots(R, x, dir) {
  const { S, M, path } = R;
  for (const [dx, w, b] of [[0, 9, 0], [16, 6, -0.1], [-14, 5, -0.05]]) S(M().stroke(path([[x + dx, -6], [x + dx + dir * 10, 60], [x + dx - dir * 8, 130], [x + dx + dir * 14, 200], [x + dx + dir * (34 + dx), 264]]), (t) => w * (1 - t * 0.5)), BARK, { R: 6, bias: b, tex: (i, j) => Math.sin(i * 0.8 + j * 0.12) * 0.1 });
}
const light = (R, x, y, r = 130, a = 1) => { R.lamp(x, y, r, 0xffb058, a); R.lamp(x, FLOOR + 32, r, 0xffa850, a * 0.9, true); };

function nave() {
  const R = room(ROOM, AMBIENT);
  shell(R);
  flagstones(R, GOLD, false);
  for (const x of [0, 240, ROOM]) column(R, x);
  creepers(R, [[62, 86], [186, 60], [304, 110], [430, 70]], 5);
  light(R, 120, 128); light(R, 360, 128);
  return R.finish();
}
function rootRoom() { // the jungle has found a way in, and so has the sun
  const R = room(ROOM, AMBIENT), { p, M, S, glow, shape } = R;
  shell(R);
  flagstones(R, GOLD, false);
  const crack = shape([[196, 0, 1], [286, 0, 1], [272, 40], [284, 80], [258, 104, 1], [240, 74], [214, 60]]);
  S(crack.grow(4), GOLD, { R: 4, bias: 0.2 });
  glow.fill(crack, (x, y) => mix(0xd8fcff, 0x78d0f0, clamp(y / 110 + bayer(x, y) * 0.2)));
  for (const [x, y, s] of [[206, 26, 13], [272, 30, 14], [250, 92, 10], [284, 66, 9]]) for (let i = 0; i < 5; i++) glow.shade(M().ellipse(x + Math.cos(i * 1.3) * s * 0.7, y + Math.sin(i * 1.3) * s * 0.5, s * 0.5, s * 0.36), LEAF, { R: 4, bias: 0.05, outline: 0x0c2c24 });
  roots(R, 66, 1); roots(R, 408, -1);
  creepers(R, [[24, 130], [150, 94], [330, 120], [460, 100]], 9);
  // Sunbeam across the dust
  for (let y = 60; y < FLOOR; y++) for (let x = 0; x < ROOM; x++) { const k = (y - 60) * 0.34, d = Math.min(x - (206 - k * 1.5), 286 - k * 0.6 - x); if (d > 0 && bayer(x, y) + 0.5 < 0.24 * Math.min(1, d / 14)) p.set(x, y, mix(p.get(x, y), 0xfff4c8, 0.55)); }
  R.lamp(230, 120, 220, 0xfff0c0, 1); R.lamp(200, FLOOR + 40, 190, 0xfff0c0, 1.1, true);
  return R.finish();
}
function shrine() { // a great sun disc, one ray for every colour of the rainbow
  const R = room(640, AMBIENT), { p, M, S } = R, X = 320, Y = 168;
  shell(R);
  flagstones(R, GOLD, false);
  for (const x of [0, 150, 490, 640]) column(R, x);
  S(M().ellipse(X, Y, 100), GOLD, { R: 12, bias: 0.12 });
  const cols = [0xe83040, 0xf88428, 0xf8d838, 0x48d058, 0x30d0c8, 0x3878f0, 0x9048e0, 0xf060b8];
  const ring = M().ellipse(X, Y, 88);
  S(ring, GOLD, { R: 6, bias: -0.16 });
  p.fill(ring.sub(M().ellipse(X, Y, 40)), (x, y) => { const a = (Math.atan2(y - Y, x - X) / 6.2832 + 1.0625) * 8, k = a - Math.floor(a); return k > 0.12 && k < 0.88 ? mix(cols[Math.floor(a) % 8], 0x382018, 0.3 + (Math.hypot(x - X, y - Y) - 40) / 160 + bayer(x, y) * 0.08) : -1; });
  S(M().ellipse(X, Y, 38), BRASS, { R: 16, bias: -0.04 });
  p.fill(M().ellipse(X, Y, 22), 0x7a4214).fill(M().ellipse(X, Y, 19), 0xf0b838);
  carve(p, 1, X, Y, 3);
  creepers(R, [[70, 120], [96, 80], [232, 40], [410, 44], [556, 90], [600, 130]], 12);
  R.lamp(X, Y, 180, 0xffe8b0, 1.2); R.lamp(X, FLOOR + 36, 170, 0xffe0a0, 1.3, true);
  R.lamp(75, 170, 100, 0xffb058, 0.6); R.lamp(565, 170, 100, 0xffb058, 0.6);
  return R.finish();
}
function jail() {
  const R = room(640, AMBIENT), { p, M, S } = R, X = 330;
  shell(R);
  flagstones(R, GOLD, false);
  for (const x of [0, 190, 470, 640]) column(R, x);
  const niche = M().rect(X - 58, 146, 116, FLOOR - 146).ellipse(X, 146, 58, 22);
  S(niche.grow(9), GOLD, { R: 7, bias: 0.14 });
  p.fill(niche, (x, y) => mix(0x1c1220, 0x4c3440, clamp((y - 120) / 160 + noise(x * 0.09, y * 0.09, 4) * 0.25 + bayer(x, y) * 0.08)));
  // Cushion, a barred window high up, days counted on the wall
  S(M().ellipse(X + 34, 256, 20, 7), tone(0xa83858), { R: 6 });
  p.rect(X - 12, 146, 24, 22, 0x88d0f0); for (const x of [-6, 1, 8]) p.rect(X + x, 146, 2, 22, 0x2c2030);
  for (let i = 0; i < 12; i++) if (i % 5 === 4) p.line(X - 48 + (i - 4) * 4, 200, X - 48 + i * 4 - 2, 190, 0xd8c0a0); else p.rect(X - 48 + i * 4, 188, 1, 13, 0xd8c0a0);
  // The door to the beach, still shut
  const door = M().rect(556, 134, 60, FLOOR - 134);
  S(door.grow(8), GOLD, { R: 6, bias: 0.16 });
  S(door, GOLD, { R: 5, bias: -0.18, tex: (x, y) => ((y - 134) % 32 < 2 ? -0.2 : 0) });
  carve(p, 1, 586, 184, 3);
  creepers(R, [[60, 110], [130, 70], [250, 50], [410, 60], [520, 96]], 21);
  R.lamp(X, 200, 150, 0xffd890, 1.1); R.lamp(X, FLOOR + 36, 150, 0xffd890, 1.1, true);
  light(R, 100, 140, 110, 0.7); light(R, 586, 190, 90, 0.7);
  return R.finish();
}

/** Seen from the beach: steps, columns, and a stone penguin keeping watch. */
function facade() {
  const w = 380, h = 252, k = studio(w, h, [0.5, -0.7, 0.5]), { p, M, S, shape, path } = k, X = w / 2, B = h, tex = (x, y) => (noise(x * 0.07, y * 0.1, 3) - 0.5) * 0.22 + (y % 24 < 2 || (x + (Math.floor(y / 24) % 2) * 24) % 48 < 2 ? -0.16 : 0);
  const door = { x: X - 32, y: h - 118, w: 64, h: 110 };
  // Stepped pyramid behind
  for (const [hw, y0, y1, b] of [[70, 30, 70, -0.04], [106, 66, 104, 0], [146, 100, B, 0.03]]) S(M().poly([[X - hw + 6, y0], [X + hw - 6, y0], [X + hw, y1], [X - hw, y1]]), GOLD, { R: 10, tex, bias: b });
  // A stone penguin with a crown looks out over the sea
  S(M().ellipse(X, 34, 25, 32).and(M().rect(0, 0, w, 48)), GOLD, { R: 14, bias: 0.06 });
  p.shade(M().ellipse(X, 40, 17, 19).and(M().rect(0, 0, w, 47)), GOLD, { R: 9, bias: 0.24 });
  for (const s of [-1, 1]) p.rect(X + s * 8 - 3, 27, 6, 6, 0x2c1c14).rect(X + s * 8 - 1, 28, 2, 2, 0x50f0e0);
  S(M().poly([[X - 7, 35], [X + 7, 35], [X, 44]]), BRASS, { R: 3 });
  S(M().poly([[X - 18, 10], [X - 18, 0], [X - 9, 6], [X, -4], [X + 9, 6], [X + 18, 0], [X + 18, 10]]), BRASS, { R: 3 });
  // Frieze over the entrance
  S(M().rect(X - 130, 108, 260, 26), GOLD, { R: 5, bias: 0.14 });
  for (let i = 0; i < 6; i++) carve(p, i, X - 108 + i * 43.2, 121);
  for (const s of [-1, 1]) for (const d of [58, 112]) {
    const x = X + s * d;
    S(M().rect(x - 13, 134, 26, 112), GOLD, { R: 11, bias: 0.08, tex: (i) => ((i - x + 60) % 7 < 1 ? -0.18 : 0) });
    S(M().rect(x - 17, 134, 34, 9).rect(x - 17, 236, 34, 12), GOLD, { R: 4, bias: 0.12 });
  }
  const frame = M().rect(door.x - 9, door.y - 9, door.w + 18, door.h + 17);
  S(frame, BRASS, { R: 5, bias: -0.06 });
  p.fill(M().rect(door.x, door.y, door.w, door.h), 0x140c0c);
  // Steps, creepers and a few fallen stones
  for (const [hw, y] of [[92, B - 9], [80, B - 16]]) S(M().rect(X - hw, y, hw * 2, 9), GOLD, { R: 3, bias: 0.16 });
  const r = rng(31);
  for (const [x, y, len] of [[X - 128, 104, 90], [X - 90, 70, 50], [X + 74, 68, 64], [X + 132, 104, 112], [X + 98, 104, 40], [X - 142, 160, 70]]) {
    const pts = path([[x, y], [x + 4, y + len * 0.5], [x - 3, y + len]]);
    S(M().stroke(pts, 1.6), BARK, { R: 2 });
    pts.forEach(([u, v], i) => { if (i % 2 === 0) S(M().ellipse(u + (i % 4 ? 5 : -5), v, 5.4, 3.4, i % 4 ? 0.5 : -0.5), LEAF, { R: 3, bias: (r() - 0.4) * 0.2 }); });
  }
  for (const [x, q] of [[22, 15], [46, 10], [w - 26, 14]]) S(shape([[x - q, B], [x - q * 0.8, B - q * 0.9], [x + q * 0.3, B - q * 1.2], [x + q, B - q * 0.4], [x + q, B]]), GOLD, { R: 7 });
  for (let i = 0; i < 9; i++) { const x = 8 + i * 45 + r() * 14, m = M(); if (Math.abs(x - X) < 96) continue; for (let j = -3; j <= 3; j++) m.poly([[x + j * 2 - 1.6, B], [x + j * 2 + 1.6, B], [x + j * 5, B - 10 - r() * 12]]); S(m, LEAF, { R: 2, bias: 0.06 }); }
  const slab = one(door.w, door.h, (t) => { t.S(t.M().rect(0, 0, door.w, door.h), GOLD, { R: 5, bias: -0.04, tex: (x, y) => (noise(x * 0.1, y * 0.1, 8) - 0.5) * 0.24 - (y % 36 < 2 ? 0.2 : 0) }); carve(t.p, 1, 32, 52, 4); carve(t.p, 0, 32, 92, 2); });
  return { canvas: p.canvas(), slab, door, ax: X };
}

/** Loose pieces, kept with the other props. */
function relics(A) {
  A.torch = one(26, 50, ({ M, S, p }) => { S(M().poly([[8, 10], [18, 10], [14, 46], [12, 46]]), BARK, { R: 3 }); S(M().poly([[4, 4], [22, 4], [18, 14], [8, 14]]), BRASS, { R: 3 }); S(M().rect(6, 30, 14, 5), STEEL, { R: 2, bias: -0.1 }); p.rect(8, 3, 10, 2, 0xffd060); });
  A.slab = one(48, 326, ({ M, S, p }) => { S(M().rect(2, 0, 44, 324), GOLD, { R: 7, bias: -0.02, tex: (x, y) => (y % 54 < 2 ? -0.24 : 0) + (noise(x * 0.1, y * 0.1, 8) - 0.5) * 0.2 }); for (const y of [30, 84, 138]) S(M().rect(2, y, 44, 6), BRASS, { R: 3, bias: -0.06 }); carve(p, 3, 24, 252, 3); carve(p, 2, 24, 292, 2); S(M().rect(0, 314, 48, 12), GOLD, { R: 4, bias: 0.1 }); });
  A.leaf = [0, 1].map((i) => one(16, 12, ({ M, S, p }) => { S(M().ellipse(8, 6, 6, 3.4, i ? 0.4 : -0.4), LEAF, { R: 3, bias: i * 0.1 }); p.line(4, 6, 12, 6, LEAF[2]); }));
  A.vines = one(64, 322, ({ M, S, path }) => {
    const r = rng(44);
    for (let i = 0; i < 6; i++) { const x = 12 + i * 8, pts = path([[x, -6], [x + (r() - 0.5) * 22, 80], [x + (r() - 0.5) * 22, 170], [x + (r() - 0.5) * 18, 250], [x + (r() - 0.5) * 12, 306 + r() * 10]]); S(M().stroke(pts, 2.6), BARK, { R: 2, bias: (i % 3) * 0.06 - 0.06 }); }
    for (let i = 0; i < 74; i++) { const y = 6 + i * 4.2, x = 12 + r() * 40; S(M().ellipse(x, y, 6.6, 4, (r() - 0.5) * 1.6), LEAF, { R: 3, bias: (r() - 0.5) * 0.24 }); }
    for (let i = 0; i < 6; i++) S(M().ellipse(16 + r() * 32, 40 + i * 44, 3), tone([0xf070a8, 0xf8d050][i % 2]), { R: 2 });
  });
  A.crystal = [0, 1].map((on) => one(34, 46, ({ M, S, p }) => { const C = on ? ramp([0x10a098, 0x40e8d8, 0xc0fff8, 0xffffff], 8) : ramp([0x203850, 0x3c6890, 0x70a0c0, 0xb0d8e8], 8); S(M().poly([[17, 1], [28, 15], [24, 38], [17, 44], [10, 38], [6, 15]]), C, { R: 7 }); p.path([[17, 2], [14, 16], [17, 43]], C[on ? 6 : 6]).path([[6, 15], [14, 16], [28, 15]], C[6]); p.rect(11, 14, 2, 9, 0xffffff); }));
  A.altar = one(130, 58, ({ M, S, p }) => { S(M().rect(6, 46, 118, 11), GOLD, { R: 4, bias: 0.02 }); S(M().rect(16, 36, 98, 11), GOLD, { R: 4, bias: 0.1 }); S(M().rect(32, 10, 66, 27), GOLD, { R: 7, bias: 0.06 }); S(M().ellipse(65, 9, 38, 6.4), GOLD, { R: 5, bias: 0.16 }); S(M().ellipse(65, 8, 26, 4), tone(0x8c2048), { R: 4 }); for (let i = 0; i < 7; i++) p.rect(39 + i * 8, 19, 4, 10, [0xe83040, 0xf88428, 0xf8d838, 0x48d058, 0x3878f0, 0x9048e0, 0xf060b8][i]); });
  A.jail = one(130, 166, ({ M, S }) => { for (let x = 5; x < 126; x += 23) S(M().rect(x, 4, 5, 154), BRASS, { R: 3, bias: -0.14 }); for (const y of [2, 62, 154]) S(M().rect(3, y, 124, 8), BRASS, { R: 4, bias: -0.08 }); });
  A.lock = one(28, 40, ({ M, S, p }) => { S(M().rect(2, 14, 24, 24), STEEL, { R: 6 }); S(M().ellipse(14, 11, 8, 9).sub(M().ellipse(14, 11, 4.6, 6)).and(M().rect(0, 0, 28, 15)), STEEL, { R: 3 }); p.fill(M().ellipse(14, 24, 3), INK).rect(13, 24, 3, 8, INK); });
  A.hilt = one(12, 30, ({ M, S, p }) => { S(M().rect(3, 4, 6, 23), STEEL, { R: 3 }); S(M().rect(2, 2, 8, 5), BRASS, { R: 2 }); for (const y of [13, 16, 19, 22]) p.rect(3, y, 6, 1, INK); p.rect(5, 9, 2, 2, 0xf03040); });
  A.idol = [0, 1].map((hot) => one(60, 92, ({ M, S, p }) => { // faces left
    const st = { R: 9, tex: (x, y) => (noise(x * 0.14, y * 0.14, 6) - 0.5) * 0.24 };
    S(M().rect(6, 76, 48, 14), GOLD, { R: 5, bias: 0.02 });
    S(M().ellipse(31, 50, 21, 30), GOLD, st);
    S(M().ellipse(27, 54, 14, 21), GOLD, { ...st, bias: 0.18 });
    S(M().ellipse(29, 24, 18, 17), GOLD, st);
    S(M().poly([[12, 12], [10, 0], [20, 7], [28, -3], [36, 7], [46, 0], [44, 12]]), BRASS, { R: 3 });
    p.fill(M().ellipse(14, 38, 7, 6), 0x1c1010); // open beak: where the snowballs come from
    S(M().poly([[20, 30], [2, 33], [18, 37]]), BRASS, { R: 3 }); S(M().poly([[18, 41], [4, 44], [20, 47]]), BRASS, { R: 3 });
    p.rect(15, 20, 7, 6, 0x1c1010).rect(17, 21, 4, 4, hot ? 0xff5030 : 0x50788c); if (hot) p.rect(18, 22, 2, 2, 0xfff0a0).fill(M().ellipse(13, 38, 4, 3), 0x90d8ff);
    p.path([[13, 17], [23, 20]], INK).path([[13, 16], [23, 19]], INK);
    S(M().capsule(47, 42, 5, 50, 66, 4), GOLD, { R: 4, bias: -0.08 });
  }));
  A.rubble = [0, 1, 2].map((i) => one(18, 16, ({ M, S }) => S(M().poly([[2, 13], [4 + i, 4], [11, 2 + i], [16, 8 - i], [14, 14]]), GOLD, { R: 4 })));
}
export const templeSteps = [
  (a) => { a.rooms.nave = nave(); a.rooms.roots = rootRoom(); },
  (a) => { a.rooms.shrine = shrine(); a.rooms.jail = jail(); },
  (a) => { a.temple = facade(); relics(a.props); },
];
