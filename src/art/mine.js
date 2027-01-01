// The entrance of the old mine, from the inside: timber, rails, a cart full of
// copper, and a gate to the deep that stays shut for now.
import { mix, bayer, noise, fbm, clamp, rng, ramp } from '../core/pix.js';
import { INK, FUR, STEEL } from './palette.js';
import { GOLD, CRIMSON, pen } from './chibi.js';
import { stand } from './walkers.js';
import { T, BARK, WOOD, CANVAS, ROCK, pick, still } from './town.js';

const DARK = 0x1c1018, WALL = [0x140c1c, 0x24182c, 0x38263c, 0x50384a, 0x6c4c56, 0x8c6862, 0xac8878], FLOOR = [0x50404c, 0x604e54, 0x705c5c, 0x806a64, 0x907a70, 0xa48c7e, 0xb8a292];
const COPPER = ramp([0x54200c, 0x9c4418, 0xdc7430, 0xf8a860, 0xffdcac, 0xfff4e0], 8), SILVER = ramp([0x3c4464, 0x7c88a8, 0xb4c4d8, 0xe4f0f8, 0xffffff], 8), RUST = ramp([0x2c1c28, 0x58343c, 0x885048, 0xb87858, 0xe0b088, 0xfce4c0], 8), GEM = ramp([0x1c2c90, 0x3868d0, 0x64b0f4, 0xb4e8ff, 0xffffff], 7);
export const MINE = { w: 28, h: 18 };
/** A box with round corners, and the way out at the bottom. Less than nothing: rock. In tiles. */
const box = (x, y, a, b, r) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r; return r - Math.min(Math.max(u, v), 0) - Math.hypot(Math.max(u, 0), Math.max(v, 0)); };
export const within = (x, y) => Math.max(box(x - 14, y - 10.7, 11.8, 4.5, 3), box(x - 14, y - 16, 1.9, 4, 0.5));
/** Where the rails run: out from under the gate, along the room, round a bend and down to the door. In dots. */
export const GATE = { x: 110, y: 130 }, RIFT = { x: 448, y: 130 }, TURN = 24, TRACK = { y: 218, x: 280, from: 136, out: 372 };
const LINE = (() => { const pts = [[GATE.x, GATE.y - 2], [GATE.x, TRACK.y - TURN]]; for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([GATE.x + TURN - Math.cos(a) * TURN, TRACK.y - TURN + Math.sin(a) * TURN]); } pts.push([TRACK.x - TURN, TRACK.y]); for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); pts.push([TRACK.x - TURN + Math.sin(a) * TURN, TRACK.y + TURN - Math.cos(a) * TURN]); } pts.push([TRACK.x, 362]); return pts; })();

function chamber() {
  const w = MINE.w * T, h = MINE.h * T, q = pen(w, h), { p, M } = q, r = rng(41), ground = (x, y) => within(x / T, y / T) + (noise(x / 13, y / 11, 3) - 0.5) * 0.4 > 0, inside = M(), face = M(), high = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ground(x, y)) inside.a[y * w + x] = 1;
  for (let x = 0; x < w; x++) { let top = -1; const tall = 68 + 8 * noise(x / 19, 2, 8) + 4 * Math.sin(x * 0.05); for (let y = h - 1; y >= 0; y--) { if (inside.a[y * w + x]) top = y; else if (top >= 0 && top - y < tall) face.a[y * w + x] = 1; } high[x] = tall; }
  p.fill(M().rect(0, 0, w, h), (x, y) => pick(WALL, 0.4 + (fbm(x / 26, y / 20, 5) - 0.5) * 2 + bayer(x, y) * 0.5));
  p.fill(inside, (x, y) => { const d = within(x / T, y / T), c = Math.abs(noise(x / 11 + 3 * noise(x / 24, y / 20, 2), y / 8, 21) - 0.5); return pick(FLOOR, 1.3 + clamp(d * 0.6, 0, 1.8) + (fbm(x / 18, y / 12, 9) - 0.5) * 3 - (c < 0.016 ? 1.2 : 0) + bayer(x, y) * 0.7); });
  p.fill(face, (x, y) => { let n = 0; while (n < 90 && !inside.a[(y + n) * w + x]) n++; const k = n / high[x], rib = noise(x / 9, y / 26, 14) * 0.9 + noise(x / 21, y / 9, 15) * 0.8, lump = fbm(x / 13, y / 11, 31); return pick(WALL, 1.6 + rib * 1.4 + lump * 2.1 - k * 1.5 - (n < 4 ? 1.2 : 0) + bayer(x, y) * 0.55); });
  for (let x = 1; x < w - 1; x++) for (let y = 1; y < h - 1; y++) { const a = y * w + x; if (face.a[a] && !face.a[a - w] && !inside.a[a - w]) { p.set(x, y, WALL[5]); p.set(x, y + 1, WALL[4]); p.set(x, y - 1, 0x0c0610); } if (inside.a[a] && face.a[a - w]) for (let k = 0; k < 7; k++) p.set(x, y + k, DARK, 110 - k * 15); if (inside.a[a] && !inside.a[a + w]) { p.set(x, y, 0x0c0610); for (let k = 1; k < 4; k++) p.set(x, y + k, WALL[5 - k]); } if (inside.a[a] && !face.a[a - w] && (!inside.a[a - 1] || !inside.a[a + 1])) { const s = inside.a[a - 1] ? 1 : -1; p.set(x, y, 0x0c0610); for (let k = 1; k < 3; k++) p.set(x + s * k, y, WALL[4 - k]); } }
  // Veins of copper and silver, and blue crystals where nobody has been digging
  for (const [x, y, c, s] of [[196, 84, COPPER, 1], [206, 92, COPPER, 0.7], [330, 78, SILVER, 1], [340, 88, SILVER, 0.7], [372, 96, COPPER, 0.8], [510, 104, SILVER, 0.9], [56, 108, COPPER, 0.9], [250, 104, COPPER, 0.7]]) q.S(q.shape([[x - 5 * s, y + 1, 1], [x - 2 * s, y - 5 * s, 1], [x + 4 * s, y - 3 * s, 1], [x + 5 * s, y + 2 * s, 1], [x, y + 5 * s, 1]]), c, { R: 3 });
  // Timber holds the roof up
  const beam = (x0, y0, x1, y1, r1) => q.S(M().stroke([[x0, y0], [x1, y1]], r1), BARK, { R: r1, tex: (x, y) => (noise(x / 9, y / 3, 6) - 0.5) * 0.3 }), post = (x) => { let y = 0; while (y < h && !inside.a[y * w + x]) y++; beam(x, y - 64, x, y + 2, 4.6); p.rect(x - 7, y + 1, 15, 3, 0x0c0610, 110); return y; };
  for (const x of [66, 166, 228, 332, 394, 500]) { const y = post(x); beam(x - (x % 4 ? 15 : 13), y - 58, x + 15, y - 60, 4.4); for (const s of [-1, 1]) q.S(M().stroke([[x, y - 44], [x + s * 11, y - 56]], 2.4), BARK, { R: 2 }); p.rect(x - 1, y - 60, 2, 2, 0xd8b088); }
  // Pebbles, and a worn path
  for (let i = 0; i < 80; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); if (within(x / T, y / T) < 0.35) continue; p.rect(x, y, 2 + (i % 3 === 0), 1, FLOOR[5]).rect(x, y + 1, 3, 1, FLOOR[0]); if (i % 6 === 0) q.S(M().ellipse(x, y, 4, 2.5), ROCK, { R: 3, ink: FLOOR[0] }); }
  rails(q);
  // Daylight on snow, as soon as somebody opens the door
  p.fill(M().rect(TRACK.x - 30, h - 16, 60, 16).and(inside), (x, y) => pick([0x8c98d8, 0xb4c4f0, 0xdce8ff, 0xffffff], (y - h + 16) * 0.2 + bayer(x, y) * 0.8));
  for (const s of [-1, 1]) beam(TRACK.x + s * 36, h - 66, TRACK.x + s * 35, h + 4, 5); 
  return p;
}
/** Two bands of iron on old sleepers. */
function rails(q) {
  const { p, M } = q, ends = (u, v) => { const n = Math.hypot(u, v) || 1; return [-v / n, u / n]; }; let rest = 4;
  for (let i = 1; i < LINE.length; i++) { const [a, b] = LINE[i - 1], [c, d] = LINE[i], n = Math.hypot(c - a, d - b), [s, t] = ends(c - a, d - b); for (; rest < n; rest += 11) { const x = a + ((c - a) * rest) / n, y = b + ((d - b) * rest) / n, k = 11 - Math.abs(t) * 3.4; q.S(M().stroke([[x - s * k, y - t * k], [x + s * k, y + t * k]], 2.1), WOOD, { R: 2, ink: FLOOR[0], bias: -0.16 }); } rest -= n; }
  for (const side of [-1, 1]) for (const [o, c] of [[1.4, 0x241c34], [0, 0x8894b0], [-0.8, 0xd4dcec]]) { let last = null; for (let i = 0; i < LINE.length; i++) { const [a, b] = LINE[Math.max(0, i - 1)], [e, f] = LINE[Math.min(LINE.length - 1, i + 1)], [s, t] = ends(e - a, f - b), k = side * (7.6 - Math.abs(t) * 2.2), at = [Math.round(LINE[i][0] + s * k), Math.round(LINE[i][1] + t * k + o)]; if (last) p.line(...last, ...at, c); last = at; } }
}
// --- What stands in it ----------------------------------------------------------------------------------------------------
/** A heap of ore in an iron box on wheels. way: s from the side, d from the front. */
function cart(way) {
  const d = stand(58, 56, 29, 50), { q } = d, side = way === 's', W = side ? 20 : 15, lump = (x, y, r, c) => d.form([[x - r, y + r * 0.3, 1], [x - r * 0.4, y - r, 1], [x + r * 0.6, y - r * 0.8, 1], [x + r, y + r * 0.2, 1], [x + r * 0.2, y + r * 0.8, 1]], c, { R: 3, bias: 0.06 });
  if (side) for (const x of [-12, 12]) { d.blob(x, -4, 5, 5, STEEL); d.blob(x, -4, 1.7, 1.7, RUST); } else for (const s of [-1, 1]) { d.form([[s * 9 - 2.4, 0], [s * 9 - 2.4, -9], [s * 9 + 2.4, -9], [s * 9 + 2.4, 0]], STEEL, { R: 2 }); }
  for (const [x, y, r, c] of [[-11, -28, 6, COPPER], [10, -28, 6.4, SILVER], [-3, -31, 7, ROCK], [4, -33, 5.4, COPPER], [-8, -33, 4, GEM], [12, -33, 3.4, GEM]]) lump(side ? x : x * 0.72, y, r, c);
  d.form([[-W - 2, -27, 1], [W + 2, -27, 1], [W - 3, -7], [0, -6], [-W + 3, -7]], RUST, { R: 9, tex: (x, y) => (noise(x / 4, y / 4, 12) - 0.5) * 0.35 });
  d.band([[-W - 2, -26.4], [W + 2, -26.4]], 2.1, STEEL); d.band([[-W + 2, -8.4], [W - 2, -8.4]], 1.6, STEEL); for (const x of side ? [-13, 0, 13] : [-9, 9]) { d.band([[x * 1.05, -25], [x * 0.94, -9]], 1.3, STEEL); d.dot(x * 1.05, -25.6, 2, 2, 0xffffff); }
  return d;
}
const things = {
  /** Boards across the door, with daylight behind them. */
  boards() {
    const d = stand(84, 78, 42, 70), { p, M } = d.q; p.fill(M().rect(d.cx - 31, d.foot - 50, 62, 50), (x, y) => pick([0x8c98d8, 0xc4d4f8, 0xf4f8ff], (y - d.foot + 50) * 0.05 + bayer(x, y)));
    for (let i = 0; i < 6; i++) d.form([[-31 + i * 10.6, 1, 1], [-31.4 + i * 10.6, -49 - ((i * 5) % 4), 1], [-22.6 + i * 10.6, -50 + ((i * 3) % 4), 1], [-22.8 + i * 10.6, 1, 1]], i % 2 ? WOOD : CANVAS, { R: 5, bias: -0.08, tex: (x, y) => (noise(x / 2.4, y / 9, 20 + i) - 0.5) * 0.4 });
    for (const [a, b] of [[[-35, -14], [35, -38]], [[-35, -40], [35, -12]]]) { d.limb(a, b, 3.2, BARK); for (const [x, y] of [a, b]) d.dot(x * 0.9, y + (y > -20 ? -1 : 1), 2, 2, 0xe0e8f8); } return d;
  },
  /** To the deep: iron bands, and a lock as big as a head. */
  deep() {
    const d = stand(100, 92, 50, 84), { p, M } = d.q; for (const s of [-1, 1]) d.limb([s * 37, 1], [s * 35, -66], 5, BARK); d.limb([-45, -68], [45, -69], 5.4, BARK);
    p.fill(M().rect(d.cx - 31, d.foot - 64, 62, 64), DARK); for (let i = 0; i < 6; i++) d.form([[-31 + i * 10.4, 0, 1], [-31 + i * 10.4, -62, 1], [-21 + i * 10.4, -62, 1], [-21 + i * 10.4, 0, 1]], BARK, { R: 5, bias: 0.05, tex: (x, y) => (noise(x / 2.4, y / 9, 30 + i) - 0.5) * 0.4 });
    for (const y of [-12, -48]) { d.band([[-31, y], [31, y]], 3.2, STEEL); for (const x of [-26, -13, 13, 26]) d.dot(x, y - 0.6, 2, 2, 0xffffff); } p.rect(d.cx - 1, d.foot - 62, 2, 62, INK); p.rect(d.cx - 11, d.foot - 1, 4, 2, 0xd4dcec).rect(d.cx + 7, d.foot - 1, 4, 2, 0xd4dcec);
    d.form([[-9, -24], [-9, -36], [9, -36], [9, -24], [0, -20]], GOLD, { R: 6 }); d.q.S(M().stroke(d.q.path([[-6, -36], [-5, -44], [5, -44], [6, -36]].map(d.at)), 1.7), STEEL, { R: 2 }); d.dot(0, -31, 4, 4, 0x3c1c10); d.dot(0, -27.6, 2, 5, 0x3c1c10); return d;
  },
  /** A lamp on a hook. */
  pitlamp() { const d = stand(24, 44, 12, 40); d.limb([0, -36], [0, -28], 0.9, STEEL); d.form([[-5.4, -27, 1], [0, -31], [5.4, -27, 1]], STEEL, { R: 3 }); d.form([[-5, -26, 1], [5, -26, 1], [4.4, -15, 1], [-4.4, -15, 1]], GOLD, { R: 4, bias: 0.2 }); d.dot(0, -20, 4, 7, 0xfffae0); d.form([[-5.6, -15, 1], [5.6, -15, 1], [4.6, -12, 1], [-4.6, -12, 1]], STEEL, { R: 2 }); return d; },
  picks() { const d = stand(44, 46, 22, 41); for (const s of [-1, 1]) { d.limb([s * 11, 0], [s * -5, -28], 1.5, WOOD); d.form([[s * -14, -21, 1], [s * -8, -31], [s * 1, -34], [s * 9, -31, 1], [s * 0, -28], [s * -7, -25]], STEEL, { R: 3 }); } d.form([[-9, -3], [-8, -11], [0, -15], [8, -11], [9, -3], [0, -1]], GOLD, { R: 6 }); d.band([[-11, -3], [0, -1], [11, -3]], 1.8, GOLD); d.blob(0, -11, 3, 2.6, FUR); d.dot(0, -11, 3, 3, 0xfff8c0); return d; },
};

export const mineSteps = [
  (a) => { a.halls.mine = chamber().canvas(); for (const [k, f] of Object.entries(things)) a.town[k] = still(f()); a.town.pushcart = { s: still(cart('s')), d: still(cart('d')) }; },
];
