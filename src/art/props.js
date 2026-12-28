// Things you can pick up, break, stand on or dodge.
import { Pix, Mask, curve, ramp, mix, noise, rng, bayer, clamp } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { INK, RED, FUR, STEEL, BRASS, LEATHER, BLACK, SKIN } from './palette.js';

const WOOD = ramp([0x2c1810, 0x5c3820, 0x94602f, 0xc48c4c, 0xe8bc7c], 8);
const ICE = ramp([0x3c6cac, 0x6cb0e0, 0xa8e0f8, 0xe8fcff, 0xffffff], 7);
const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));
const one = (w, h, fn) => { const t = studio(w, h); fn(t); return t.p.canvas(); };

export function buildProps() {
  const A = {};
  // --- Pick-ups ---------------------------------------------------------------------
  // Peppermints spin like coins
  A.candy = cycle(6, (a) => one(18, 18, ({ p, M, S }) => {
    const k = Math.abs(Math.cos(a)) * 0.82 + 0.18, m = M().ellipse(9, 9, 6.4 * k, 6.4);
    S(m, FUR, { R: 5 });
    p.fill(m, (x, y) => (Math.floor((Math.atan2(y - 8.5, (x - 8.5) / k) / 6.283) * 10 + Math.hypot((x - 8.5) / k, y - 8.5) * 0.16 + 20) % 2 ? mix(0xe03040, 0x7c1028, y > 11 ? 0.35 : 0) : -1));
    p.rect(Math.round(9 - 3 * k), 5, 2, 2, 0xffffff);
  }));
  A.heart = one(20, 20, ({ p, M, S }) => { S(M().ellipse(6.6, 7.4, 4.6).ellipse(13.4, 7.4, 4.6).poly([[2.4, 9], [17.6, 9], [10, 18]]), tone(0xe82840, 8), { R: 6 }); p.rect(5, 5, 3, 2, 0xffd0d0); });
  A.heartEmpty = one(20, 20, ({ M, S }) => S(M().ellipse(6.6, 7.4, 4.6).ellipse(13.4, 7.4, 4.6).poly([[2.4, 9], [17.6, 9], [10, 18]]), ramp([0x14102c, 0x2c2850, 0x484478], 5), { R: 5 }));
  A.cocoa = cycle(4, (a) => one(26, 30, ({ p, M, S, path }) => {
    for (const x of [9, 14]) p.path(path([[x, 11], [x + Math.sin(a) * 2, 7], [x - Math.sin(a) * 2, 3]]), 0xe8e8f8, 190);
    S(M().ellipse(20, 19, 4.4, 4.4).sub(M().ellipse(20, 19, 2)), tone(0xe04048), { R: 2 });
    S(M().rect(4, 13, 15, 13).ellipse(11.5, 26, 7.5, 2.4), tone(0xe04048), { R: 6 });
    p.rect(5, 18, 13, 2, 0xfff4e8).rect(8, 21, 2, 2, 0xfff4e8).rect(13, 21, 2, 2, 0xfff4e8);
    S(M().ellipse(11.5, 13, 7.5, 2.6), tone(0x6c3820), { R: 2 });
    S(M().ellipse(9, 12, 2.4, 1.8).ellipse(14, 12.6, 2.2, 1.6), FUR, { R: 2, outline: undefined });
  }));
  A.fruit = [
    one(24, 24, ({ p, M, S }) => { S(M().ellipse(9, 14, 6.4, 7).ellipse(15, 14, 6.4, 7), tone(0xe03838), { R: 7 }); p.line(12, 8, 13, 3, 0x5c3420); S(M().ellipse(17, 5, 3.6, 1.8, -0.4), tone(0x58b848), { R: 2 }); p.rect(6, 11, 2, 3, 0xffd8c8); }),
    one(24, 24, ({ p, M, S }) => { S(M().ellipse(12, 13.5, 8, 7.6), tone(0xf89028), { R: 8, tex: (x, y) => ((x * 5 + y * 3) % 7 === 0 ? -0.08 : 0) }); S(M().ellipse(13, 5.6, 3.4, 1.6), tone(0x58b848), { R: 2 }); p.rect(8, 9, 2, 2, 0xffe8c0); }),
    one(24, 24, ({ p, M, S, path }) => { S(M().stroke(path([[5, 6], [8, 15], [18, 18]]), (t) => 2 + 3.4 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))), tone(0xf8d838), { R: 4 }); p.rect(4, 3, 3, 3, 0x6c4820); }),
    one(24, 24, ({ p, M, S }) => { const m = M().ellipse(12, 5, 10, 14).and(M().rect(0, 5, 24, 19)); S(m, tone(0x3c9c48), { R: 3 }); p.fill(M().ellipse(12, 5, 8, 11.6).and(M().rect(0, 5, 24, 19)), 0xf4f8d8).fill(M().ellipse(12, 5, 7, 10.4).and(M().rect(0, 5, 24, 19)), (x, y) => (y < 7 ? 0xff8078 : 0xf04850)); for (const [x, y] of [[9, 8], [14, 8], [11, 12], [15, 11]]) p.rect(x, y, 1, 2, INK); }),
  ];
  // --- Crate of fruit --------------------------------------------------------------------
  const crate = (squash = 0) => one(48, 54, ({ p, M, S }) => {
    const t = 8 + squash;
    S(M().rect(5, t, 38, 18), WOOD, { R: 3, bias: 0.14, tex: (x) => (x % 10 === 5 ? -0.3 : noise(x * 0.2, 1, 4) * 0.1) });
    for (const [x, c] of [[13, 0xe03838], [22, 0xf89028], [31, 0x68b848], [36, 0xe03838]]) S(M().ellipse(x, t + 8, 4.4, 4), tone(c), { R: 4 });
    p.rect(6, t + 11, 36, 4, WOOD[6]).rect(6, t + 15, 36, 1, INK);
    S(M().rect(5, t + 16, 38, 28 - squash), WOOD, { R: 3, tex: (x, y) => ((y - t - 16) % 9 === 8 ? -0.4 : (noise(x * 0.12, y * 0.7, 3) - 0.5) * 0.3) });
    for (const x of [6, 37]) S(M().rect(x, t + 17, 5, 26 - squash), WOOD, { R: 2, bias: 0.12 });
    p.fill(M().ellipse(24, t + 30 - squash / 2, 7), 0xf8ecd0);
    p.fill(M().ellipse(22, t + 29 - squash / 2, 2.8).ellipse(26, t + 29 - squash / 2, 2.8).poly([[19.4, t + 30], [28.6, t + 30], [24, t + 35]]), 0xe03838);
  });
  A.crate = [crate(), crate(5)];
  A.plank = [0, 1, 2].map((i) => one(18, 18, ({ M, S }) => S(M().stroke([[9 - 6 * Math.cos(i), 9 - 6 * Math.sin(i)], [9 + 6 * Math.cos(i), 9 + 6 * Math.sin(i)]], 1.9), WOOD, { R: 2 })));
  // --- Snow and falling things ------------------------------------------------------------
  A.snowball = one(14, 14, ({ M, S }) => S(M().ellipse(7, 7, 5), FUR, { R: 5 }));
  A.boulder = cycle(10, (a) => one(150, 150, ({ p, M, S }) => {
    const m = M().ellipse(75, 75, 68), r = rng(5);
    S(m, ramp([0x445890, 0x7c98cc, 0xb8d0ec, 0xe8f4ff, 0xffffff], 9), { R: 66, dither: 0.8, tex: (x, y) => { const c = Math.cos(-a), s = Math.sin(-a), u = (x - 75) * c - (y - 75) * s, v = (x - 75) * s + (y - 75) * c; return (noise(u * 0.09 + 40, v * 0.09 + 40, 6) - 0.5) * 0.34; } });
    // Things it has rolled over: a sock, a sign, a flipper
    const at = (d, q) => [75 + Math.cos(a + q) * d, 75 + Math.sin(a + q) * d];
    for (const [d, q, c] of [[44, 0.4, 0xe03848], [38, 2.6, 0x38a868], [50, 4.4, 0xf0c040]]) { const [x, y] = at(d, q), [x2, y2] = at(d + 14, q + 0.1); S(M().capsule(x, y, 5, x2, y2, 4), tone(c), { R: 4 }); }
    for (let i = 0; i < 7; i++) { const [x, y] = at(20 + r() * 40, r() * 6.3); p.fill(M().ellipse(x, y, 5, 3), 0x98b4dc); }
  }));
  A.icicle = one(18, 44, ({ p, M, S }) => { S(M().poly([[2, 2], [16, 2], [12, 20], [9, 42], [6, 20]]), ICE, { R: 5 }); p.line(6, 5, 8, 26, 0xffffff); });
  A.coconut = one(20, 20, ({ p, M, S }) => { S(M().ellipse(10, 10, 7.6), tone(0x7c4c2c), { R: 7, tex: (x, y) => (noise(x * 0.8, y * 0.3, 2) - 0.5) * 0.3 }); p.rect(8, 7, 2, 2, INK).rect(12, 7, 2, 2, INK).rect(10, 11, 2, 2, INK); });
  // --- Prison furniture -------------------------------------------------------------------------
  A.lantern = [0, 1].map((on) => one(30, 52, ({ p, M, S }) => { // checkpoint
    S(M().rect(12, 18, 5, 30), STEEL, { R: 2, bias: -0.15 }); S(M().ellipse(14.5, 48, 9, 3), STEEL, { R: 3, bias: -0.1 });
    const st = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571, q = i % 2 ? 5 : 11.6; st.push([14.5 + Math.cos(a) * q, 13.5 + Math.sin(a) * q]); }
    S(M().poly(st), on ? ramp([0xf0a020, 0xffd848, 0xfff8c0], 6) : ramp([0x2c2c48, 0x54587c, 0x8088ac], 6), { R: 5 });
    if (on) p.rect(12, 10, 2, 3, INK).rect(16, 10, 2, 3, INK).rect(13, 15, 4, 1, INK);
  }));
  A.cage = one(64, 82, ({ p, M, S }) => {
    S(M().rect(4, 10, 56, 6).ellipse(32, 10, 28, 7), STEEL, { R: 5, bias: -0.1 });
    S(M().ellipse(32, 3.4, 3.4).sub(M().ellipse(32, 3.4, 1.4)), BRASS, { R: 2 });
    for (let x = 7; x < 60; x += 10) S(M().rect(x, 16, 3, 56), STEEL, { R: 2, bias: -0.05 });
    S(M().rect(4, 70, 56, 8), STEEL, { R: 4, bias: -0.1 });
  });
  A.button = [0, 4].map((dn) => one(30, 16, ({ M, S }) => { S(M().ellipse(15, 6 + dn, 9, 4).rect(6, 6 + dn, 18, 6 - dn), tone(0xe83848), { R: 4 }); S(M().ellipse(15, 12, 13, 3), STEEL, { R: 3, bias: -0.1 }); }));
  A.key = one(20, 12, ({ p, M, S }) => { S(M().ellipse(5, 6, 4).sub(M().ellipse(5, 6, 1.6)).rect(8, 5, 10, 2).rect(14, 7, 2, 3).rect(17, 7, 1, 2), BRASS, { R: 2 }); });
  A.pack = one(48, 58, ({ p, M, S }) => { // the jetpack itself
    for (const [x, b] of [[31, -0.12], [16, 0]]) {
      S(M().poly([[x - 6, 44], [x + 6, 44], [x + 8, 54], [x - 8, 54]]), BLACK, { bias: b + 0.05 });
      S(M().rect(x - 8, 17, 16, 28).ellipse(x, 17, 8, 5).ellipse(x, 45, 8, 3), STEEL, { R: 8, bias: b });
      S(M().poly([[x - 8, 16], [x, 2], [x + 8, 16]]), RED, { R: 5, bias: b });
      for (const y of [22, 38]) S(M().rect(x - 8, y, 16, 3), BRASS, { R: 3, bias: b }); p.rect(x - 5, 27, 2, 9, 0xffffff);
    }
    S(M().rect(13, 27, 21, 8), LEATHER, { R: 3 }); S(M().ellipse(23.5, 31, 5), BRASS, { R: 3 }); p.fill(M().ellipse(23.5, 31, 3), 0xfff8e0).line(23, 31, 25, 28, 0xd02030); // straps and fuel dial
    S(M().poly([[8, 30], [1, 40], [6, 44], [10, 38]]), RED, { R: 3 }); S(M().poly([[39, 30], [46, 40], [41, 44], [37, 38]]), RED, { R: 3, bias: -0.1 });
  });
  A.stamper = one(76, 220, ({ p, M, S }) => { // great candy press hanging from the ceiling
    S(M().rect(30, 0, 16, 180), STEEL, { R: 7, bias: -0.1 });
    for (let y = 6; y < 170; y += 16) p.rect(30, y, 16, 3, 0xe03848);
    S(M().rect(6, 172, 64, 36), tone(0xd03848), { R: 6 });
    S(M().rect(3, 204, 70, 12), STEEL, { R: 4 });
    for (let x = 0; x < 64; x++) for (let y = 184; y < 194; y++) if ((x + y) % 16 < 8) p.set(6 + x, y, 0xfff4ec);
  });
  A.parasol = [0, 6].map((sq) => one(96, 92, ({ p, M, S }) => { // bouncy beach umbrella
    S(M().rect(46, 24 + sq, 4, 64 - sq), tone(0xe8e0d0), { R: 2 });
    const m = M().ellipse(48, 34 + sq, 44, 28 - sq).and(M().rect(0, 0, 96, 34 + sq));
    for (let i = 0; i < 6; i++) m.ellipse(11 + i * 14.8, 34 + sq, 7.4, 4);
    S(m, tone(0xf4f0e8, 8), { R: 16 });
    p.fill(m, (x, y) => { const u = (x - 48) / Math.max(4, 44 * Math.sqrt(Math.max(0.02, 1 - ((34 + sq - Math.min(y, 33 + sq)) / (28 - sq)) ** 2))); return Math.floor((Math.asin(clamp(u, -1, 1)) / 1.571 + 1) * 3) % 2 ? mix(p.get(x, y), 0xf03858, 0.78) : -1; });
    S(M().ellipse(48, 6 + sq, 3), BRASS, { R: 2 });
  }));
  // --- The boat --------------------------------------------------------------------------------------
  A.boat = one(230, 190, ({ p, M, S, shape, path }) => {
    S(M().rect(108, 14, 6, 126), WOOD, { R: 3 });
    const sail = shape([[116, 20, 1], [160, 50], [176, 108, 1], [116, 112, 1]]);
    S(sail, FUR, { R: 20, bias: -0.02 });
    p.fill(sail, (x, y) => (Math.floor((y - 20) / 15) % 2 ? mix(p.get(x, y), 0xd83040, 0.8) : -1));
    S(shape([[106, 30, 1], [78, 70], [62, 112, 1], [106, 112, 1]]), FUR, { R: 16, bias: -0.08 });
    S(M().poly([[112, 6], [136, 12], [112, 20]]), tone(0x38a858), { R: 3 });
    const hull = shape([[8, 126, 1], [222, 122, 1], [212, 150], [186, 176], [120, 182], [52, 178], [24, 156]]);
    S(hull, WOOD, { R: 26, tex: (x, y) => ((y - 122) % 11 === 0 ? -0.3 : (noise(x * 0.05, y * 0.8, 3) - 0.5) * 0.2) });
    S(M().stroke([[8, 127], [222, 123]], 4), tone(0xd83040), { R: 4 });
    p.path(path([[20, 134], [70, 142], [116, 138], [166, 142], [212, 132]]), 0x183020);
    [...Array(12)].forEach((_, i) => { const x = 24 + i * 16.6; S(M().ellipse(x, 137 + Math.abs(Math.sin(i * 0.9)) * 5, 2.4), tone([0xf04048, 0xf8d040, 0x48b860, 0x48a0e8][i % 4]), { R: 2 }); });
    for (const x of [66, 116, 166]) { S(M().ellipse(x, 158, 7), BRASS, { R: 3 }); p.fill(M().ellipse(x, 158, 4.6), 0x68c8f0).rect(x - 2, 155, 2, 2, 0xffffff); }
  });
  A.periscope = one(40, 70, ({ p, M, S }) => { S(M().rect(14, 14, 11, 56), STEEL, { R: 5, bias: -0.1 }); S(M().rect(10, 6, 24, 13).ellipse(14, 12, 6, 7), STEEL, { R: 6, bias: -0.1 }); S(M().ellipse(33, 12.5, 4, 6), tone(0xf03828), { R: 4 }); p.rect(32, 9, 2, 3, 0xffd0a0).rect(14, 30, 11, 5, 0xd83848); });
  // --- Set dressing for the front layer --------------------------------------------------------------
  A.balloon = one(40, 74, ({ p, M, S }) => { p.line(20, 44, 20, 72, 0x403848); S(M().ellipse(20, 22, 16, 20), tone(0xf05870), { R: 14 }); S(M().poly([[17, 41], [23, 41], [20, 45]]), tone(0xf05870), { R: 2 }); p.fill(M().ellipse(13, 13, 3, 5, 0.4), 0xffd8d8); });
  return A;
}

// --- Platforms: a top face you can stand on and a front edge ------------------------------
const block = (w, d, t, top, front, trim) => one(w + 4, d + t + 6, (k) => { trim?.back?.(k, w, d, t); k.S(k.M().rect(2, 2, w, d), top, { R: 3, bias: 0.12, ...trim?.topOpt }); k.S(k.M().rect(2, 2 + d, w, t), front, { R: 3, ...trim?.frontOpt }); trim?.after?.(k, w, d, t); });
const planks = { topOpt: { tex: (x, y) => ((y - 2) % 7 === 6 ? -0.35 : (noise(x * 0.06, y, 8) - 0.5) * 0.24) }, frontOpt: { tex: (x) => (x % 24 === 2 ? -0.4 : 0) } };
const snowTop = { after: ({ p, M, S }, w, d) => { const m = M(); for (let x = 2; x < w + 2; x++) for (let y = 2; y < d + 4 + noise(x * 0.16, 3, w) * 7; y++) m.a[y * p.w + x] = 1; S(m, FUR, { R: 4, bias: 0.02 }); } };
const STONE = ramp([0x1c2440, 0x34406c, 0x54649a, 0x7c90c0, 0xa8bcdc], 8), IRON = ramp([0x1c1c2c, 0x3c4054, 0x646c84, 0x98a0b4, 0xd0d8e4], 8);
const SAND = ramp([0x2c1c14, 0x5c4028, 0x946c3c, 0xc89c58, 0xecd08c, 0xfff0c0], 8);
const SLABS = {
  stone: (w) => block(w, 26, 16, SAND, SAND, { topOpt: { tex: (x, y) => (noise(x * 0.1, y * 0.2, 4) - 0.5) * 0.24 }, after: ({ p, M, S }, W0, d) => { for (let x = 12; x < W0 - 6; x += 18) p.rect(x, d + 7, 8, 2, SAND[1]).rect(x + 3, d + 5, 2, 6, SAND[1]); const r = rng(w); for (let x = 6; x < W0; x += 15) S(M().ellipse(x + r() * 6, d + 3 + r() * 5, 5, 3, r() - 0.5), tone(0x58a848), { R: 3 }); } }),
  float: (w) => block(w, 26, 12, SAND, SAND, { topOpt: { tex: (x, y) => ((x + y * 2) % 23 === 0 ? -0.18 : 0) }, after: ({ p }, W0, d) => { for (let x = 8; x < W0 - 6; x += 12) p.rect(x, d + 7, 6, 3, 0x40e8d0).rect(x, d + 7, 6, 1, 0xd0fff8); } }),
  ledge: (w) => block(w, 26, 14, STONE, STONE, snowTop),
  girder: (w) => block(w, 26, 13, IRON, IRON, {
    topOpt: { tex: (x, y) => ((x + y) % 6 === 0 ? 0.14 : (x - y + 600) % 6 === 0 ? -0.12 : 0) },
    after: ({ p }, W0, d, t) => { for (let x = 2; x < W0 + 2; x++) for (let y = 0; y < 5; y++) if ((x + y) % 14 < 7) p.set(x, d + 3 + y, 0xf0b830); else p.set(x, d + 3 + y, 0x28242c); for (let x = 7; x < W0; x += 14) p.rect(x, d + t - 3, 2, 2, IRON[7]); },
  }),
  dock: (w) => block(w, 26, 10, WOOD, WOOD, { ...planks, after: ({ p }, W0, d) => { for (let x = 5; x < W0; x += 24) p.rect(x, d, 2, 1, INK); } }),
  leafy: (w) => block(w, 26, 9, WOOD, WOOD, { ...planks, after: ({ p, M, S }, W0, d) => { const r = rng(w); for (let x = 4; x < W0; x += 9) S(M().ellipse(x + r() * 4, d + 9 + r() * 4, 6, 3, r() - 0.5), tone(0x48a048), { R: 3 }); for (let x = 12; x < W0; x += 26) { S(M().ellipse(x, d + 8, 3), tone([0xf05870, 0xf8c840, 0xf0f0f8][x % 3]), { R: 2 }); p.rect(x - 1, d + 7, 2, 2, 0xffe070); } } }),
};
const made = new Map(), keep = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
/** Platform of any width, drawn the first time it is needed. */
export const slab = (kind, w) => keep(kind + w, () => SLABS[kind](w));
export const shadow = (w) => keep(w, () => one(w, Math.max(4, Math.round(w * 0.3)), ({ p, M }) => p.fill(M().ellipse(w / 2, p.h / 2, w / 2, p.h / 2), 0x04040c)));
