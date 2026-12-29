// Pirate penguins: in dinghies, on rubber ducks, and their Captain's galleon.
// All seen from the front or from behind, the way they look from the heroes' boat.
import { ramp, mix } from '../core/pix.js';
import { INK, FUR, BRASS, STEEL } from './palette.js';
import { tone } from './kit.js';
import { pen, GOLD, CRIMSON } from './chibi.js';
import { cycle } from './santa.js';

const NAVY = tone(0x303c68, 7), ORANGE = tone(0xf09028), BEAK = tone(0xf8a830), PLANK = ramp([0x20101c, 0x482838, 0x74443c, 0xa06c48, 0xd0a064, 0xf0d090], 9), DARK = ramp([0x181428, 0x30283c, 0x504058, 0x786480, 0xa898b0], 7), SAIL = ramp([0x14101e, 0x2c2440, 0x483c60, 0x6c6088], 7), COAL = ramp([0x08080e, 0x1c1c2a, 0x3c4058, 0x7880a0], 7);
const lit = (o) => ({ line: o?.line ?? 2 });

/** A fish skeleton: the pirates' coat of arms. */
function bones(q, x, y, k, color = 0xf4f0f8) {
  const { p, M } = q, m = M().ellipse(x - 7 * k, y, 5.4 * k, 4.6 * k).capsule(x - 4 * k, y, 1.1 * k, x + 10 * k, y, 0.9 * k).poly([[x + 9 * k, y], [x + 15 * k, y - 5 * k], [x + 13 * k, y], [x + 15 * k, y + 5 * k]]);
  for (const [d, h] of [[0.5, 4.6], [3.6, 3.8], [6.6, 2.8]]) m.capsule(x + d * k, y - h * k, 0.8 * k, x + (d + 1) * k, y, 0.8 * k).capsule(x + d * k, y + h * k, 0.8 * k, x + (d + 1) * k, y, 0.8 * k);
  p.fill(m, color).fill(M().ellipse(x - 8 * k, y - 0.8 * k, 1.5 * k), 0x181024);
}
/**
 * A penguin seen from the front (or from behind). s: size; X, Y between the feet.
 * mode: stand | throw | dizzy | cheer | aim; hat: red | blue | horns | captain
 */
function buccaneer(q, X, Y, s, { mode = 'stand', a = 0, hat = 'red', back = false } = {}) {
  const { p, M, S, shape, path } = q, sway = mode === 'dizzy' ? Math.sin(a) * 1.4 : Math.sin(a) * 0.5, at = (u, v) => [X + (u + sway * (v / 20)) * s, Y - v * s];
  const E = (u, v, rx, ry, c, o) => S(M().ellipse(...at(u, v), rx * s, ry * s), c, { R: Math.min(rx, ry) * s, ...o }), flip = (u0, v0, u1, v1, o) => S(M().capsule(...at(u0, v0), 2.1 * s, ...at(u1, v1), 1.4 * s), NAVY, { R: 2 * s, ...o });
  for (const d of [-3.6, 3.6]) E(d, 0.8, 3.4, 1.7, ORANGE);
  const wide = Math.sin(a * 2) * 1.2;
  if (mode === 'cheer' || mode === 'dizzy') for (const d of [-1, 1]) flip(d * 6, 13, d * 12, 19 + wide * d); else if (mode === 'throw') { flip(-6, 13, -11, 20.6); flip(6, 12, 11, 8); } else if (mode === 'aim') { flip(-6, 13, -12, 14); flip(6, 13, 12, 14); } else for (const d of [-1, 1]) flip(d * 6.4, 12.6, d * 10.4, 6 + wide * d);
  E(0, 9, 8, 9, NAVY);
  if (!back) {
    const belly = M().ellipse(...at(0, 8), 6 * s, 7.4 * s);
    S(belly, FUR, { R: 6 * s, w: 0, bias: 0.04 });
    if (hat !== 'captain') p.fill(belly, (x, y) => (Math.floor((y - Y) / (2.1 * s) + 40) % 2 && y < Y - 2.6 * s ? mix(p.get(x, y), hat === 'blue' ? 0x3868c8 : 0xd83048, 0.86) : -1)); // striped jersey
  } else S(M().ellipse(...at(0, 2.6), 3 * s, 1.6 * s), NAVY, { R: 2 });
  if (hat === 'captain') { // long red coat, gold buttons
    for (const d of [-1, 1]) S(shape([[...at(d * 2.4, 15.6), 1], at(d * 8, 14), at(d * 10, 6), [...at(d * 10.6, 0.6), 1], [...at(d * 4.4, 0.8), 1], at(d * 3.4, 8)]), CRIMSON, { R: 5 * s, bias: -0.06 });
    for (const d of [-1, 1]) { S(M().stroke([at(d * 3, 15), at(d * 4, 8), at(d * 5, 1.4)], 0.9 * s), BRASS, { R: 2, w: 0 }); S(M().ellipse(...at(d * 9, 14.4), 3 * s, 1.5 * s), GOLD, { R: 3 }); }
    S(M().stroke([at(-7, 6), at(0, 5), at(7, 6)], 1.1 * s), DARK, { R: 2, w: 0 }); E(0, 5.2, 1.7, 1.5, GOLD);
  }
  // Head
  E(0, 19.4, 7.4, 6.6, NAVY);
  if (!back) {
    S(M().ellipse(...at(-2.7, 19), 3.7 * s, 4.3 * s).ellipse(...at(2.7, 19), 3.7 * s, 4.3 * s).ellipse(...at(0, 17), 5 * s, 3.2 * s), FUR, { R: 5 * s, w: 0, bias: 0.06 });
    for (const d of [-1, 1]) p.fill(M().ellipse(...at(d * 4.8, 16.6), 1.3 * s, 0.8 * s), 0xf8a0b0);
    const eye = (d) => {
      const [x, y] = at(d * 2.8, 19.8);
      if (mode === 'dizzy') { for (const k of [-1, 1]) for (const w of [0, 1]) p.path([[x - 1.5 * s, y - 1.5 * s * k + w], [x + 1.5 * s, y + 1.5 * s * k + w]], INK); return; }
      p.fill(M().ellipse(x, y, 1.5 * s, 2 * s), INK).fill(M().ellipse(x - 0.4 * s, y - 0.8 * s, 0.6 * s), 0xffffff);
    };
    eye(-1);
    if (hat === 'horns') eye(1); else { p.fill(M().stroke([at(-7, 22.6), at(0, 21.4), at(7.4, 19)], 0.5 * s), INK); p.fill(M().ellipse(...at(2.8, 19.6), 2.3 * s, 2.2 * s), INK).fill(M().ellipse(...at(2.3, 20.4), 0.7 * s), 0x504870); } // eye patch
    if (mode !== 'dizzy') p.fill(M().stroke([at(-5, 23), at(-1.4, 21.8)], 0.5 * s), INK);
    const open = mode === 'throw' || mode === 'cheer';
    if (open) p.fill(M().ellipse(...at(0, 15.4), 2.1 * s, 1.5 * s), INK).fill(M().ellipse(...at(0, 15), 1.3 * s, 0.7 * s), 0xe85868);
    S(shape([at(-2.4, 17.6), at(0, 19), at(2.4, 17.6), at(0, open ? 16.2 : 15.4)]), BEAK, { R: 2 * s });
  }
  // Hats
  if (hat === 'red' || hat === 'blue') {
    const c = hat === 'red' ? CRIMSON : tone(0x3868c8, 8);
    for (const [u, v] of [[10.6, 18], [9, 15.4]]) S(M().capsule(...at(6.4, 21.6), 1.3 * s, ...at(u + wide * 0.5, v), 1.9 * s), c, { R: 2 * s }); // knot at the side
    const cap = shape([[...at(-7.6, 21), 1], at(-7, 25.4), at(0, 28.4), at(7, 25.4), [...at(7.6, 21), 1], at(0, 22.6)]);
    S(cap, c, { R: 6 * s });
    for (const [u, v] of [[-4, 24], [0, 26], [4, 24], [0.4, 23.6]]) p.fill(M().ellipse(...at(u, v), 0.75 * s), 0xffffff);
  } else if (hat === 'horns') { // a tin helmet for the wild ones
    for (const d of [-1, 1]) S(M().stroke(path([at(d * 6, 24), at(d * 10, 25.4), at(d * 11, 30)]), (t) => (1.9 - t * 1.4) * s), FUR, { R: 2 * s });
    S(shape([[...at(-7.8, 21.4), 1], at(-6.6, 26), at(0, 28.6), at(6.6, 26), [...at(7.8, 21.4), 1], at(0, 22.4)]), STEEL, { R: 6 * s });
    S(M().stroke(path([at(-7.8, 21.8), at(0, 22.6), at(7.8, 21.8)]), 1 * s), BRASS, { R: 2 * s });
  } else {
    S(shape([[...at(-12, 23.6), 1], at(-9, 28.4), at(-3.4, 28), at(0, 32.6), at(3.4, 28), at(9, 28.4), [...at(12, 23.6), 1], at(5, 22.4), at(0, 21.8), at(-5, 22.4)]), DARK, { R: 7 * s, bias: -0.1 });
    p.fill(M().stroke(path([at(-11.4, 24), at(-8.6, 27.6), at(-3.4, 27.2), at(0, 31.4), at(3.4, 27.2), at(8.6, 27.6), at(11.4, 24)]), 0.55 * s), GOLD[4]);
    if (!back) bones(q, ...at(0.2, 25.6), 0.3 * s);
  }
  if (mode === 'throw') lump(q, ...at(-11.6, 24), 3.6 * s);
}
/** Naughty children get coal, and so does anyone who sails past these penguins. */
function lump(q, x, y, r) {
  q.S(q.M().poly([[-0.9, -0.3], [-0.3, -1], [0.6, -0.85], [1, -0.1], [0.7, 0.8], [-0.2, 1], [-0.95, 0.5]].map(([u, v]) => [x + u * r, y + v * r])), COAL, { R: r * 0.8, tex: (i, j) => ((i * 3 + j * 5) % 11 < 2 ? 0.16 : 0) });
}
export const RAFT = { w: 132, h: 150, cx: 66, foot: 138 };
/** A dinghy with a dark sail. */
function dinghy(o) {
  const q = pen(RAFT.w, RAFT.h, lit()), { p, M, S, shape } = q, X = RAFT.cx, Y = RAFT.foot, sink = o.sink ?? 0;
  S(M().rect(X - 3, 14, 6, 100), PLANK, { R: 4 });
  const w = o.a ? Math.sin(o.a) * 2 : 0, sail = shape([[X - 36, 20, 1], [X, 16], [X + 36, 20, 1], [X + 41 + w, 48], [X + 34, 74, 1], [X, 68 + w], [X - 34, 74, 1], [X - 41 - w, 48]]);
  S(sail, SAIL, { R: 26, bias: 0.06 });
  p.fill(sail, (x, y) => (Math.floor((x - X + 80) / 13) % 2 ? mix(p.get(x, y), o.hat === 'blue' ? 0x2c58a8 : 0x9c2038, 0.55) : -1));
  if (!o.torn) bones(q, X - 1, 42 + w * 0.5, 1.55); else for (const [x, y, r] of [[-14, 36, 8], [12, 52, 10], [20, 30, 6]]) for (const [i, j] of [[0, 0]]) p.fill(M().ellipse(X + x + i, y + j, r, r * 0.8), 0x8ca8c8);
  S(M().capsule(X - 38, 19, 2.6, X + 38, 19, 2.6), PLANK, { R: 3 });
  // Far rim, penguin, near side
  S(M().ellipse(X, Y - 26, 44, 9), PLANK, { R: 5, bias: -0.26 });
  buccaneer(q, X, Y - 20 + sink, 2, o);
  S(shape([[X - 46, Y - 27, 1], [X - 20, Y - 19], [X + 20, Y - 19], [X + 46, Y - 27, 1], [X + 40, Y - 8], [X + 24, Y + 4, 1], [X - 24, Y + 4, 1], [X - 40, Y - 8]]), PLANK, { R: 14, bias: 0.06, tex: (x, y) => ((y - Y + 40) % 9 === 0 ? -0.24 : 0) });
  S(M().stroke(q.path([[X - 46, Y - 27], [X - 20, Y - 19.4], [X + 20, Y - 19.4], [X + 46, Y - 27]]), 2.6), o.hat === 'blue' ? tone(0x3868c8) : CRIMSON, { R: 3 });
  S(M().ellipse(X, Y - 7, 9), BRASS, { R: 4 }); p.fill(M().ellipse(X, Y - 7, 6), 0x1c1428); if (!o.back) bones(q, X, Y - 7, 0.42);
  return p.canvas();
}
/** A pirate who found an inflatable duck. `f` bobs. */
function duck(o) {
  const q = pen(RAFT.w, RAFT.h, lit()), { p, M, S, shape } = q, X = RAFT.cx, Y = RAFT.foot, Y2 = ramp([0xa86010, 0xe8a018, 0xffd838, 0xfff088, 0xfffce0], 9), b = Math.sin(o.a ?? 0) * 1.6;
  const ring = M().ellipse(X, Y - 20, 46, 22), neck = [X, Y - 40 + b];
  if (o.back) S(M().poly([[X - 9, Y - 34], [X, Y - 50], [X + 9, Y - 34]]), Y2, { R: 6 });
  S(ring, Y2, { R: 17, bias: -0.04 });
  p.fill(M().ellipse(X, Y - 27, 27, 10), 0x6c3c10);
  buccaneer(q, X, Y - 27, 2, { ...o, hat: 'horns' });
  S(M().ellipse(X, Y - 20, 46, 22).sub(M().ellipse(X, Y - 31, 29, 12)).and(M().rect(0, Math.round(Y - 26), RAFT.w, 60)), Y2, { R: 13, bias: 0.02 });
  if (!o.back) { // the duck itself wears an eye patch too
    S(M().ellipse(neck[0], neck[1] + 12, 17, 15.6), Y2, { R: 14 });
    S(shape([[X - 11, Y - 24 + b], [X, Y - 29 + b], [X + 11, Y - 24 + b], [X, Y - 17 + b]]), tone(0xf07020), { R: 5 }); p.path(q.path([[X - 8, Y - 23 + b], [X, Y - 21.6 + b], [X + 8, Y - 23 + b]]), 0x8c3010);
    p.fill(M().ellipse(X - 7, Y - 33 + b, 2.6, 3.6), INK).fill(M().ellipse(X - 7.8, Y - 34.4 + b, 1.1), 0xffffff).fill(M().stroke([[X - 15, Y - 39 + b], [X + 15, Y - 32 + b]], 0.9), INK).fill(M().ellipse(X + 7, Y - 33 + b, 4.2), INK);
  } else for (const s of [-1, 1]) S(M().ellipse(X + s * 34, Y - 24, 9, 12, s * 0.4), Y2, { R: 6, bias: -0.08 });
  return p.canvas();
}

export const SHIP = { w: 330, h: 300, cx: 165, foot: 276, ports: [[-96, -52], [0, -52], [96, -52]], deck: [0, -112] };
/** The Captain's galleon, seen from its proud and ugly stern. */
function galleon(torn = false) {
  const q = pen(SHIP.w, SHIP.h, { line: 2 }), { p, M, S, shape, path } = q, X = SHIP.cx, Y = SHIP.foot;
  // Masts and black sails
  for (const [x, top, w, h] of [[-88, 52, 40, 78], [88, 52, 40, 78], [0, 8, 62, 112]]) {
    S(M().rect(X + x - 4, top, 8, Y - 130 - top), PLANK, { R: 4 });
    const y = top + 14, s = shape([[X + x - w, y, 1], [X + x, y - 4], [X + x + w, y, 1], [X + x + w + 6, y + h * 0.5], [X + x + w - 4, y + h, 1], [X + x, y + h - 7], [X + x - w + 4, y + h, 1], [X + x - w - 6, y + h * 0.5]]);
    S(s, SAIL, { R: 30, bias: 0.04 });
    p.fill(s, (i, j) => (Math.floor((i - X - x + 200) / 15) % 2 ? mix(p.get(i, j), 0x7c1c44, 0.5) : -1));
    if (torn) for (const [u, v, r] of [[-0.4, 0.3, 11], [0.35, 0.55, 14], [0.1, 0.16, 8]]) p.fill(M().ellipse(X + x + u * w, y + v * h, r, r * 0.8).and(s), 0x9c5878);
    S(M().capsule(X + x - w - 4, y - 1, 3, X + x + w + 4, y - 1, 3), PLANK, { R: 3 });
    if (!x) bones(q, X - 3, y + 44, 3); else bones(q, X + x - 1, y + 34, 1.7);
    const fl = M().poly([[X + x + 3, top - 4], [X + x + 26, top + 1], [X + x + 3, top + 8]]); S(fl, CRIMSON, { R: 4 });
  }
  // Hull: a wide stern that narrows towards the water
  const body = shape([[X - 142, Y - 116, 1], [X - 70, Y - 106], [X, Y - 102], [X + 70, Y - 106], [X + 142, Y - 116, 1], [X + 150, Y - 70], [X + 134, Y - 24], [X + 112, Y + 6, 1], [X - 112, Y + 6, 1], [X - 134, Y - 24], [X - 150, Y - 70]]);
  S(body, PLANK, { R: 40, bias: 0.02, tex: (x, y) => ((y + 4) % 13 < 1 ? -0.24 : ((x + (Math.floor((y + 4) / 13) % 2) * 23) % 46 < 1 ? -0.16 : 0)) });
  for (const [y, w] of [[-86, 145], [-30, 134]]) S(M().stroke(path([[X - w, Y + y - 5], [X, Y + y + 3], [X + w, Y + y - 5]]), 3.4), BRASS, { R: 3 });
  S(M().stroke(path([[X - 144, Y - 118], [X - 70, Y - 107], [X, Y - 103], [X + 70, Y - 107], [X + 144, Y - 118]]), 5), CRIMSON, { R: 5 });
  // Lamps and a carved sea monster between the gun ports
  for (const s of [-1, 1]) { S(M().rect(X + s * 140 - 6, Y - 142, 12, 17), BRASS, { R: 4 }); p.rect(X + s * 140 - 3, Y - 138, 6, 9, 0xfff0a0); S(M().poly([[X + s * 140 - 9, Y - 141], [X + s * 140, Y - 152], [X + s * 140 + 9, Y - 141]]), BRASS, { R: 4 }); }
  for (const s of [-1, 1]) { bones(q, X + s * 48, Y - 52, 1.3, 0xe0b050); }
  for (let i = -3; i <= 3; i++) if (i) S(M().ellipse(X + i * 34, Y - 12, 5), BRASS, { R: 3 });
  for (const [x, y] of SHIP.ports) p.fill(M().rect(X + x - 24, Y + y - 20, 48, 38).grow(3), INK).rect(X + x - 24, Y + y - 20, 48, 38, 0x140c1c);
  return p.canvas();
}
/** What is behind a gun port: shut, opening, or a loaded cannon. */
function port(i) {
  const q = pen(60, 50, { line: 2 }), { p, M, S } = q;
  if (i < 2) { const h = i ? 15 : 36; S(M().rect(7, 7, 46, h), CRIMSON, { R: 5, bias: i ? 0.14 : 0 }); if (!i) { for (const x of [12, 42]) S(M().rect(x, 7, 6, 36), STEEL, { R: 3 }); S(M().ellipse(30, 26, 5), BRASS, { R: 3 }); } return p.canvas(); }
  p.fill(M().ellipse(30, 26, 21, 17), i > 2 ? 0x8c2010 : 0x401020);
  S(M().ellipse(30, 26, 17), DARK, { R: 10 }); S(M().ellipse(30, 26, 17).sub(M().ellipse(30, 26, 11.6)), BRASS, { R: 4 });
  p.fill(M().ellipse(30, 26, 11), 0x08060c); lump(q, 30, 26, 8.4); if (i > 2) p.fill(M().ellipse(30, 26, 11).sub(M().ellipse(30, 26, 8)), 0xff7030);
  return p.canvas();
}
export const CHIEF = { w: 96, h: 116, cx: 48, foot: 110 };
const chief = (o) => { const q = pen(CHIEF.w, CHIEF.h, lit()); buccaneer(q, CHIEF.cx, CHIEF.foot, 2.9, { hat: 'captain', ...o }); return q.p.canvas(); };

export function pirateSteps(a) {
  const boats = {};
  for (const hat of ['red', 'blue']) boats[hat] = { idle: cycle(4, (r) => dinghy({ hat, a: r })), aim: cycle(2, (r) => dinghy({ hat, a: r, mode: 'throw' })), back: cycle(2, (r) => dinghy({ hat, a: r, back: true })), out: cycle(2, (r, i) => dinghy({ hat, a: r + 1, mode: 'dizzy', torn: true, sink: i * 2 })) };
  boats.duck = { idle: cycle(4, (r) => duck({ a: r })), aim: null, back: cycle(2, (r) => duck({ a: r, back: true })), out: cycle(2, (r) => duck({ a: r + 1, mode: 'dizzy' })) };
  a.pirates = boats;
}
export function shipSteps(a) {
  a.galleon = [galleon(), galleon(true)];
  a.ports = [0, 1, 2, 3].map(port);
  a.chief = { idle: cycle(4, (r) => chief({ a: r })), aim: cycle(2, (r) => chief({ a: r, mode: 'throw' })), cheer: cycle(2, (r) => chief({ a: r, mode: 'cheer' })), out: cycle(2, (r) => chief({ a: r + 1, mode: 'dizzy' })) };
  const q = pen(40, 40, lit()); lump(q, 20, 20, 15); a.coal = q.p.canvas();
}
