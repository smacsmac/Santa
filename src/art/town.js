// Christmas Town: the ground, twenty pixels to a tile, and everything that stands on it.
import { Pix, Mask, ramp, mix, bayer, noise, rng, clamp } from '../core/pix.js';
import { INK, FUR, STEEL, LEATHER, BLACK } from './palette.js';
import { CRIMSON, MINT, ROSE, GOLD, HAIR, pen, rocket, star } from './chibi.js';
import { stand } from './walkers.js';

export const T = 20;
const FIR = ramp([0x0c2434, 0x144840, 0x1e6c50, 0x3c945c, 0x74bc74, 0xb4e098], 9), BARK = ramp([0x24140c, 0x54301c, 0x84502c, 0xb47c48, 0xe0b078], 8), ROCK = ramp([0x282c48, 0x4c5478, 0x7880a4, 0xa8b0cc, 0xdce4f4], 8);
const ICE = ramp([0x3c6ca4, 0x6ca4d4, 0xa4d4f0, 0xd4f0fc, 0xffffff], 9), LEAF = ramp([0x0c3028, 0x186040, 0x309850, 0x74cc68, 0xc0f090], 8), WOOD = ramp([0x3c2018, 0x744028, 0xac6c40, 0xd8a064, 0xf8d49c], 8), PLUM = ramp([0x24143c, 0x44246c, 0x7038a0, 0xa868d0, 0xe0b0f4], 8), CANVAS = ramp([0x84786c, 0xc8bca8, 0xf4ecd8, 0xffffff], 7), BERRY = 0xe83040;

// --- The ground ------------------------------------------------------------------------------------------
const pick = (list, v) => list[clamp(Math.floor(v), 0, list.length - 1)];
/** Noise that comes round again after four tiles, so a patch of ground has no seams. */
const P = T * 4, round = (x, y, kx, ky, s) => { const u = x / P, v = y / P, at = (a, b) => noise(a / kx, b / ky, s); return (at(x, y) * (1 - u) + at(x - P, y) * u) * (1 - v) + (at(x, y - P) * (1 - u) + at(x - P, y - P) * u) * v; };
const LAND = {
  snow: (x, y) => pick([0xd0def4, 0xe0eafa, 0xeef4fe, 0xfafcff], 2.05 + (round(x, y, 13, 9, 40) - 0.5) * 3.4 + bayer(x, y) * 0.7),
  earth: (x, y) => pick([0x68845c, 0x789868, 0x88a874, 0x9cb888], 1.6 + (round(x, y, 6, 4, 60) - 0.5) * 3.6 + bayer(x, y) * 0.7),
  soil: (x, y) => pick([0x4c2c24, 0x643c2c, 0x7c4c34, 0x986444], 1.5 + Math.sin((y / 5) * Math.PI * 2 + 0.6) * 1.1 + (round(x, y, 4, 3, 80) - 0.5) * 2 + bayer(x, y) * 0.4),
  sand: (x, y) => pick([0xe0c48c, 0xecd49c, 0xf4e0ac, 0xfdf0c8], 1.7 + (round(x, y, 15, 8, 20) - 0.5) * 2.8 + bayer(x, y) * 0.7),
  ice: (x, y) => { const s = Math.sin(((x + y) / P) * Math.PI * 4 + Math.sin((y / P) * Math.PI * 2)); return pick([0x9cd0ec, 0xb0e0f4, 0xc8ecfa, 0xf0fbff], 1.1 + (s > 0.97 ? 2 : s > 0.86 ? 0.9 : 0) + (round(x, y, 12, 12, 30) - 0.5) * 1.4 + bayer(x, y) * 0.4); },
};
/** Sixteen tiles that belong together: tile (x, y) of the map uses number x % 4 + (y % 4) * 4. */
const patch = (kind) => Array.from({ length: 16 }, (_, i) => { const p = new Pix(T, T), f = LAND[kind], X = (i % 4) * T, Y = (i >> 2) * T; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.set(x, y, f(X + x, Y + y)); return p; });
const tuft = (p, x, y, c, d) => { for (const [a, b] of [[-2, -2], [0, -4], [2, -3], [3, -1], [-3, -1]]) p.line(x, y, x + a, y + b, a % 2 ? d : c); };
/** Small things on the ground, laid over a tile here and there. */
const SPECKS = {
  snow: [(p) => { p.path([[4, 12], [7, 10], [11, 10], [15, 12]], 0xb8ccee); p.path([[5, 13], [11, 11], [14, 13]], 0xffffff); }, (p) => tuft(p, 10, 14, 0x86a878, 0x5c8464), (p, r) => { for (let i = 0; i < 3; i++) { const x = 3 + r() * 14, y = 3 + r() * 14; p.set(x, y, 0xffffff); p.set(x + 1, y, 0xb0c8ec); } }, (p) => { p.path([[3, 7], [6, 6], [9, 7]], 0xb8ccee); p.path([[11, 15], [14, 14], [17, 15]], 0xb8ccee); }],
  earth: [(p) => tuft(p, 8, 12, 0xa8c890, 0x5c7850), (p, r) => { for (let i = 0; i < 5; i++) p.rect(r() * 18 | 0, r() * 18 | 0, 2, 1, i % 2 ? 0xdcecf4 : 0x5c7850); }],
  sand: [(p, r) => { for (let i = 0; i < 4; i++) { const x = r() * 17 | 0, y = r() * 18 | 0; p.set(x, y, 0xc8a870); p.set(x + 1, y, 0xfff8dc); } }, (p) => p.path([[2, 9], [6, 7], [11, 8], [16, 6]], 0xd4b47c), (p) => { p.set(6, 12, 0xffffff); p.rect(12, 6, 2, 1, 0xf0a8b0); p.set(13, 7, 0xd88890); }],
  ice: [(p) => { p.path([[3, 4], [8, 8], [7, 13], [12, 17]], 0x88bce0); p.line(8, 8, 14, 6, 0x88bce0); }],
};
/** Paving: gingerbread stones with snow in the joints. */
function paving(v) {
  const p = patch('snow')[v], r = rng(500 + v), M = () => new Mask(T, T);
  for (const [x, y, rx, ry] of [[5, 4.6, 4.4, 3.6], [14.6, 4, 4.6, 3.2], [4, 13.6, 3.4, 4.4], [12, 12, 4, 3.8], [17.6, 13.6, 2.2, 3.4], [10, 18, 4.4, 1.8]]) {
    const m = M().ellipse(x + r() - 0.5, y + r() - 0.5, rx, ry), c = mix(0xb07c4c, 0xd4a468, r());
    p.fill(m.grow(1), 0xb8b4c8).fill(m, 0x7c5030).fill(m.shift(0, -1).and(m), c).fill(M().ellipse(x - 1, y - 1.4, rx * 0.5, ry * 0.3), mix(c, 0xfff0d0, 0.4));
  }
  return p;
}
function planks(v) { const p = new Pix(T, T); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const k = Math.floor(y / 5), e = y % 5; p.set(x, y, e === 4 ? 0x5c3420 : pick([0x9c643c, 0xb07848, 0xc48c58], 1 + (noise(x / 7, k * 3, 90 + v) - 0.5) * 3 + (e === 0 ? 0.7 : 0))); } for (const k of [0, 1, 2, 3]) p.set((k * 7 + v * 5) % 18, k * 5 + 2, 0x5c3420); return p; }
/** A strip of one kind of ground lapping over its neighbour. side: 0 north, 1 east, 2 south, 3 west; 4 to 7 the corners between them. */
function fringe(kind, side, v) {
  const p = new Pix(T, T), f = LAND[kind], TAU = Math.PI * 2, rim = { snow: 0xaec4e6, earth: 0x4c6448, sand: 0xc8a468, ice: 0x78b0d8 }[kind], drop = { snow: 0x8098c4 }[kind];
  const depth = (u) => (kind === 'snow' ? 4.4 : 3.2) + 1.3 * Math.sin((TAU * u) / T + (v ? Math.PI : 0)) * (v ? 0.7 : 1) + 0.8 * Math.sin((TAU * 3 * u) / T);
  const inside = (x, y) => {
    if (side < 4) { const [u, d] = [[x, y], [y, T - 1 - x], [x, T - 1 - y], [y, x]][side]; return depth(u + 0.5) - d; }
    const [cx, cy] = [[T, 0], [T, T], [0, T], [0, 0]][side - 4]; return 4.8 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
  };
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const d = inside(x, y); if (d > 1) p.set(x, y, f(x, y)); else if (d > 0) p.set(x, y, rim); else if (drop && d > -1.2) p.set(x, y, drop, 110); }
  return p;
}
/** Water: four pictures of 40 by 40 that fit together and breathe. */
function waves(i) {
  const p = new Pix(T * 2, T * 2), TAU = Math.PI * 2, t = (i / 4) * TAU;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const u = (x / 40) * TAU, w = (y / 40) * TAU, v = Math.sin(u + Math.sin(w * 2 + t) * 0.9) * Math.sin(w * 2 + Math.sin(u + t) * 1.1);
    const s = Math.sin(w * 3 + Math.sin(u + t) * 1.2) * Math.sin(u * 2 + w + t * 0.5); p.set(x, y, s > 0.95 ? 0xb8ecfa : s > 0.86 ? 0x64bce4 : pick([0x2874b8, 0x3084c8, 0x3c94d4], 1.4 + v * 1.1 + bayer(x, y) * 0.8));
  }
  return p;
}
/** Foam where the sea meets the land on one side. */
function foam(side, i) {
  const p = new Pix(T, T), push = [0, 1.6, 2.6, 1.2][i];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const [u, d] = [[x, y], [y, T - 1 - x], [x, T - 1 - y], [y, x]][side], e = 4 + push + 1.2 * Math.sin((u / T) * Math.PI * 4);
    if (d < e) p.set(x, y, d > e - 1.6 ? 0xffffff : 0x88d4ec, d > e - 1.6 ? 235 : 150);
  }
  return p;
}
/** Rock faces of the banks that close a place off. */
function cliff(v) {
  const p = new Pix(T, T + 6), r = rng(700 + v);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < T; x++) { const c = Math.sin(x * 0.63 + v * 2 + noise(x / 6, y / 5, v) * 5); p.set(x, y, pick(ROCK, 3.6 - y * 0.09 + c * 0.9 + bayer(x, y) * 0.8)); }
  for (let i = 0; i < 5; i++) { const x = (r() * 20) | 0, y = 4 + ((r() * 14) | 0); p.line(x, y, x + (r() * 3 | 0), y + 4, ROCK[1]); }
  for (let x = 0; x < T; x++) { const d = 3 + 2 * Math.sin((x / T) * Math.PI * 4 + 1) + (x % 5 === 2 ? 3 : 0); for (let y = 0; y < d; y++) p.set(x, y, y > d - 1.4 ? 0xaec4e6 : 0xf4f8ff); }
  p.rect(0, p.h - 1, T, 1, ROCK[0]);
  return p;
}

// --- Things that stand on it ---------------------------------------------------------------------------------
/** A fir with snow on its shoulders. o: { h, w, lights } */
function fir({ h = 1, w = 1, lights = false, seed = 1, needles = FIR } = {}) {
  const H = Math.round(64 * h) + 6, d = stand(Math.round(46 * w) + 4, H, Math.round(23 * w) + 2, H - 4), r = rng(seed);
  d.limb([0, -2], [0, -12 * h], 3.4, BARK, { r1: 3 }); d.limb([-3, -1.6], [-5, -0.6], 1.4, BARK); d.limb([3, -1.6], [5, -0.6], 1.4, BARK);
  const tiers = [[-7, 20, -36], [-22, 16.4, -48], [-37, 11.6, -62]];
  for (const [i, [y0, hw, y1]] of tiers.entries()) {
    const Y = y0 * h, Y1 = y1 * h, W = hw * w, n = 5 - i, hem = [];
    for (let k = 0; k <= n * 2; k++) { const u = 1 - k / n; hem.push([u * W, Y + (k % 2 ? 2.4 : -0.8) - Math.abs(u) * 2.2, k % 2 ? 1 : 0]); }
    d.form([[0, Y1, 1], [W * 0.42, Y1 + (Y - Y1) * 0.5], ...hem, [-W * 0.42, Y1 + (Y - Y1) * 0.5]], needles, { R: 9, bias: -0.02 + i * 0.03, tex: (x, y) => Math.sin(x * 0.9 + y * 0.5) * Math.sin(y * 0.7) * 0.09 });
    // Snow: a cap that hangs down in lobes
    const S = (k) => Y1 + (Y - Y1) * k, cap = i === 2 ? 0.52 : 0.66;
    d.form([[0, Y1 - 0.4, 1], [W * 0.3, S(0.42)], [W * 0.56, S(cap)], [W * 0.38, S(cap - 0.02)], [W * 0.26, S(cap + 0.12)], [W * 0.08, S(cap - 0.1)], [-W * 0.1, S(cap + 0.1)], [-W * 0.3, S(cap - 0.04)], [-W * 0.46, S(cap + 0.14)], [-W * 0.62, S(cap + 0.02)], [-W * 0.34, S(0.42)]], FUR, { R: 6, w: 0, bias: 0.04 });
  }
  if (lights) {
    const at = [[-12, -12], [-3, -9], [7, -11], [14, -14], [-9, -27], [2, -24], [10, -28], [-5, -41], [5, -40]];
    at.forEach(([x, y], i) => { const c = [0xff4850, 0xffd040, 0x50b8ff, 0xf080d0][i % 4]; d.q.p.fill(d.q.M().ellipse(d.cx + x * w, d.foot + y * h, 2.4), INK).fill(d.q.M().ellipse(d.cx + x * w, d.foot + y * h, 1.7), c); d.dot(x * w - 0.6, y * h - 0.8, 1, 1, 0xffffff); });
    star(d.q, d.cx, d.foot - 62 * h, 5);
  } else for (let i = 0; i < 3; i++) d.dot((r() - 0.5) * 22 * w, -10 - r() * 24, 2, 2, 0x8c5030);
  return d;
}
const spot = (d, x, y, r, c) => { d.q.p.fill(d.q.M().ellipse(d.cx + x, d.foot + y, r + 0.9), INK).fill(d.q.M().ellipse(d.cx + x, d.foot + y, r), c); d.dot(x - 0.5, y - 0.7, 1, 1, 0xffffff); };
/** Wrap a mask in slanting stripes. */
const stripes = (d, m, c = 0xe03048, period = 7, s = 1) => d.q.p.fill(m, (x, y) => (((x * s + y * 1.2) % period + period) % period < period * 0.46 ? c : -1));
function cane(d, x, y, h, r = 2.2, face = 1) {
  const top = d.q.path([[x, y], [x, y - h * 0.66], [x + face * h * 0.06, y - h * 0.94], [x + face * h * 0.3, y - h], [x + face * h * 0.46, y - h * 0.82], [x + face * h * 0.44, y - h * 0.66]].map(d.at)), m = d.q.M().stroke(top, r);
  d.q.S(m, FUR, { R: r + 1 }); stripes(d, m, 0xe03048, Math.max(4, r * 2.8), face);
}
const things = {
  fir0: () => fir({ seed: 1 }), fir1: () => fir({ h: 0.86, w: 1.04, seed: 2 }), fir2: () => fir({ h: 1.1, w: 0.9, seed: 3 }), fir3: () => fir({ h: 0.98, lights: true }),
  stone0: () => { const d = stand(26, 24, 13, 21); d.form([[-10, -1], [-10.6, -8], [-5, -14], [3, -15], [9, -10], [10.4, -3], [7, 0], [-6, 0.6]], ROCK, { R: 7 }); d.form([[-9, -9], [-4.6, -14.4], [3, -15.4], [8.4, -10.6], [4, -10], [1, -7.6], [-3, -9.6]], FUR, { R: 4, w: 0 }); return d; },
  stone1: () => { const d = stand(26, 22, 13, 19); d.form([[1, -1], [1, -7], [5, -10], [10, -7], [10.6, -1]], ROCK, { R: 5, bias: -0.06 }); d.form([[-10.6, 0], [-9.6, -8], [-3, -12], [3.4, -8], [4, 0]], ROCK, { R: 6 }); d.form([[-9, -7.6], [-3, -12.4], [2.6, -8.6], [-1, -7], [-5, -6]], FUR, { R: 3, w: 0 }); return d; },
  bush: () => { const d = stand(28, 24, 14, 21); for (const [x, y, r] of [[-6, -6, 6], [6, -6, 6], [0, -10, 7.4], [0, -5, 6]]) d.blob(x, y, r, r * 0.86, LEAF, { tex: (a, b) => Math.sin(a * 1.4) * Math.sin(b * 1.2) * 0.14 }); d.form([[-8, -11], [0, -17.6], [8, -11], [4, -11.6], [0, -9.4], [-4, -12]], FUR, { R: 4, w: 0 }); for (const [x, y] of [[-7, -5], [-2, -3], [4, -5], [8, -8], [1, -7]]) spot(d, x, y, 1.5, BERRY); return d; },
  log: () => { const d = stand(34, 20, 17, 17); d.limb([-11, -5], [10, -5], 5.2, BARK, { tex: (x, y) => Math.sin(y * 1.8 + x * 0.2) * 0.1 }); d.blob(11.4, -5, 3.4, 5.2, WOOD, { bias: 0.12 }); d.q.p.outline(d.q.M().ellipse(d.cx + 11.4, d.foot - 5, 1, 2), 0x9c6038); d.form([[-13, -8], [-8, -11], [4, -11.4], [7, -9], [2, -7.6], [-4, -8.6], [-9, -7]], FUR, { R: 3, w: 0 }); return d; },
  drift: () => { const d = stand(36, 20, 18, 17); d.band([[-14, -2], [-6, -5], [5, -4], [14, -8]], 2.8, CANVAS); d.band([[-2, -5], [-5, -10], [-9, -12]], 1.8, CANVAS); d.band([[5, -5], [9, -2], [13, -1.6]], 1.7, CANVAS); return d; },
  shell: () => { const d = stand(14, 14, 7, 12); d.form([[0, -0.4, 1], [-4.6, -5], [-3, -9], [0, -10], [3, -9], [4.6, -5]], ROSE, { R: 4, bias: 0.1 }); for (const x of [-2, 0, 2]) d.q.p.line(d.cx, d.foot - 2, d.cx + x * 1.4, d.foot - 8, 0xc86898); return d; },
  urchin: () => { const d = stand(20, 18, 10, 15); for (let i = 0; i < 13; i++) { const a = -Math.PI - 0.3 + (i / 12) * (Math.PI + 0.6); d.q.p.line(d.cx + Math.cos(a) * 4, d.foot - 5 + Math.sin(a) * 4, d.cx + Math.cos(a) * 8.6, d.foot - 5 + Math.sin(a) * 8.6, INK); } d.blob(0, -5, 5.8, 5, PLUM); for (const s of [-2, 2]) { d.dot(s, -5, 2, 2, 0xffffff); d.dot(s + 0.4, -4.6, 1, 1, INK); } return d; },
  palm: () => { const d = stand(64, 70, 30, 66); d.q.S(d.q.M().stroke(d.q.path([[0, -1], [2, -18], [7, -36], [10, -48]].map(d.at)), (t) => 4 - t * 1.6), BARK, { R: 4, tex: (x, y) => (y % 5 < 1 ? -0.2 : 0) });
    const leaf = (x, y, k, b) => { d.form([[10, -48, 1], [10 + x * 0.5, -52 + y * 0.2 - k], [10 + x, -48 + y, 1], [10 + x * 0.5, -46 + y * 0.45]], LEAF, { R: 5, bias: b }); d.form([[10 + x * 0.12, -49.4 - k * 0.4], [10 + x * 0.5, -52 + y * 0.2 - k], [10 + x * 0.8, -49 + y * 0.6 - k * 0.2], [10 + x * 0.5, -50 + y * 0.3]], FUR, { R: 3, w: 0 }); };
    leaf(-20, 18, 3, -0.12); leaf(19, 18, 3, -0.14); leaf(-27, 4, 5, 0); leaf(24, 3, 5, -0.04); leaf(-14, -13, 4, 0.06); leaf(14, -13, 4, 0.02); for (const [x, y, c] of [[8, -44, 0xff4850], [13, -43, 0xffd040], [3.6, -26, 0x50b8ff], [8, -31, 0xff4850], [1, -14, 0xffd040]]) spot(d, x, y, 1.6, c); return d; },
  lamp: () => { const d = stand(36, 52, 9, 49); d.blob(0, -2, 5, 3, FUR); cane(d, 0, -2, 40, 2.4); d.form([[8, -28, 1], [16, -28, 1], [15, -17, 1], [9, -17, 1]].map(([x, y, z]) => [x + 1, y, z]), GOLD, { R: 4, bias: 0.12 }); d.dot(13, -22, 4, 6, 0xfffce0); d.form([[7, -28, 1], [13, -32], [19, -28, 1]], CRIMSON, { R: 2 }); return d; },
  sign: () => { const d = stand(30, 34, 15, 31); d.limb([0, -1], [0, -16], 2, BARK); d.form([[-11, -25, 1], [7, -25, 1], [13, -19, 1], [7, -13, 1], [-11, -13, 1]], WOOD, { R: 4 }); d.q.p.line(d.cx - 7, d.foot - 20, d.cx + 5, d.foot - 20, 0x744028).line(d.cx - 7, d.foot - 17, d.cx + 2, d.foot - 17, 0x744028); d.form([[-11.6, -24], [-6, -27], [4, -27], [8, -24.4], [0, -23.4]], FUR, { R: 2, w: 0 }); return d; },
  barrier: () => { const d = stand(48, 30, 24, 27); for (const x of [-16, 16]) { d.limb([x, -1], [x, -20], 2.2, BARK); d.blob(x, -22, 3.4, 2, FUR); } for (const y of [-16, -8]) { const m = d.q.M().rect(d.cx - 21, d.foot + y - 3, 42, 6); d.q.S(m, FUR, { R: 3 }); stripes(d, m, 0xe03048, 12); } return d; },
  crate: () => { const d = stand(26, 26, 13, 23); d.q.S(d.q.M().rect(3, 6, 20, 17), WOOD, { R: 3 }); for (const y of [8, 19]) d.q.p.rect(4, y, 18, 2, 0x744028); d.q.p.line(5, 18, 20, 10, 0x744028).line(5, 17, 20, 9, 0x9c6038); d.form([[-10.6, -16], [-6, -19.6], [5, -19.6], [10.6, -16], [4, -14.6], [0, -16], [-5, -14]], FUR, { R: 3, w: 0 }); return d; },
  tent: () => { const d = stand(64, 52, 32, 48), m = d.q.shape([[-27, 0, 1], [0, -40, 1], [27, 0, 1]].map(d.at)); d.q.S(m, FUR, { R: 12 }); d.q.p.fill(m, (x, y) => { const u = (x - d.cx) / (y - d.foot + 41); return Math.floor(u * 8 + 40) % 2 ? CRIMSON[clamp(Math.floor(5.6 - (x - d.cx) * 0.06 + bayer(x, y)), 1, 8)] : -1; }); d.form([[-8, 0, 1], [0, -26, 1], [8, 0, 1]], BLACK, { R: 4, bias: -0.2 }); d.form([[8, 0, 1], [0, -26, 1], [13, 0, 1]], CANVAS, { R: 3 }); d.limb([0, -39], [0, -45], 1, WOOD); d.form([[0, -46, 1], [10, -43, 1], [0, -40, 1]], GOLD, { R: 2 }); return d; },
  sack: () => { const d = stand(38, 42, 19, 38); d.form([[-13, -4], [-15, -14], [-9, -24], [9, -24], [15, -14], [13, -4], [0, 0]], CRIMSON, { R: 12 }); d.band([[-11, -25], [0, -22.6], [11, -25]], 3.4, FUR); d.form([[-9, -27], [0, -30], [9, -27], [0, -25]], BLACK, { R: 3 }); d.q.S(d.q.M().rect(d.cx - 5, d.foot - 34, 8, 9), MINT, { R: 3 }); d.dot(-1, -30, 2, 8, 0xe03048); d.blob(6, -29, 3.4, 3.4, GOLD); star(d.q, d.cx, d.foot - 12, 6); return d; },
  boat: () => {
    const d = stand(172, 104, 84, 92);
    rocket(d.q, d.at([-78, -27]), d.at([-46, -27]), 10); d.limb([-52, -20], [-44, -20], 3, STEEL);
    d.form([[-60, -40, 1], [-58, -16], [-42, -2], [28, 0], [56, -14], [72, -50, 1], [48, -38], [0, -32]], CRIMSON, { R: 18, tex: (x, y) => ((y - d.foot + Math.abs(x - d.cx) * 0.02) % 8 > -1 ? -0.09 : 0) });
    d.form([[-57, -14], [-42, -2.4], [28, -0.4], [55, -13], [30, -7], [-38, -9]], FUR, { R: 5 });
    d.band([[-62, -40], [-30, -35], [0, -32.4], [46, -38], [73, -52]], 3, FUR); d.blob(74, -54, 4.4, 4.4, GOLD); star(d.q, d.cx + 40, d.foot - 22, 6);
    // The hole, and splinters around it
    d.form([[-24, -10, 1], [-21, -17, 1], [-26, -21, 1], [-17, -23, 1], [-12, -29, 1], [-8, -22, 1], [1, -23, 1], [-3, -17, 1], [1, -10, 1], [-7, -12, 1], [-14, -7, 1]], BLACK, { R: 4, bias: -0.24 }); d.limb([-24, -26], [-10, -14], 1.8, WOOD);
    for (const [i, x] of [-52, -38, -26, 6, 20, 32, 52].entries()) spot(d, x, -31 - Math.abs(x) * 0.08, 1.9, [0xffd040, 0x50b8ff, 0x58d868, 0xff80c8][i % 4]);
    // Lantern on the bow, a broken mast with a scrap of sail
    d.limb([-8, -34], [-5, -60], 2.4, WOOD); d.form([[-5, -61, 1], [-1, -66, 1], [-3, -57, 1]], WOOD, { R: 2 }); d.form([[-4, -57, 1], [16, -50], [13, -43, 1], [9, -47, 1], [5, -40, 1], [-7, -42, 1]], CANVAS, { R: 6 });
    d.limb([58, -43], [58, -60], 1.6, BARK); d.form([[54, -61, 1], [62, -61, 1], [61, -52, 1], [55, -52, 1]], GOLD, { R: 4, bias: 0.12 }); d.form([[53, -61, 1], [58, -66], [63, -61, 1]], CRIMSON, { R: 2 });
    return d;
  },
  chest: () => { const d = stand(28, 26, 14, 23); d.q.S(d.q.M().rect(4, 11, 20, 12), WOOD, { R: 3 }); d.form([[-11, -12, 1], [-10, -18], [0, -19.6], [10, -18], [11, -12, 1]], CRIMSON, { R: 5 }); d.dot(0, -12, 20, 2, 0xffc838); for (const x of [-7, 7]) d.dot(x, -9, 2, 15, 0xe09828); d.dot(0, -10, 4, 5, 0xfff088); d.dot(0, -9.6, 2, 2, 0x4c2810); return d; },
  chestOpen: () => { const d = stand(28, 34, 14, 31); d.form([[-11, -14, 1], [-10, -26], [0, -28], [10, -26], [11, -14, 1]], CRIMSON, { R: 5, bias: -0.1 }); d.dot(0, -19, 18, 8, 0x3c1420); d.q.S(d.q.M().rect(4, 19, 20, 12), WOOD, { R: 3 }); d.dot(0, -13, 18, 3, 0xfff0a0); for (const x of [-7, 7]) d.dot(x, -6, 2, 12, 0xe09828); d.dot(0, -9, 4, 4, 0xfff088); return d; },
  bed: () => { const d = stand(44, 58, 22, 55); d.form([[-19, -36, 1], [-19, -48], [0, -52], [19, -48], [19, -36, 1]], WOOD, { R: 5 }); d.q.S(d.q.M().rect(4, 18, 36, 34), CANVAS, { R: 4 }); d.blob(0, -32, 14, 5, FUR); return d; },
  quilt: () => { const d = stand(44, 58, 22, 55), m = d.q.M().rect(3, 30, 38, 22); d.q.S(m, CRIMSON, { R: 6 }); d.q.p.fill(m, (x, y) => ((x + y) % 10 < 2 || (x - y + 400) % 10 < 2 ? mix(CRIMSON[5], 0xffffff, 0.35) : -1)); d.band([[-18, -25], [0, -24], [18, -25]], 2.6, FUR); d.q.S(d.q.M().rect(3, 50, 38, 4), WOOD, { R: 2 }); return d; },
  stove: () => { const d = stand(32, 66, 16, 62); d.limb([0, -24], [0, -60], 3, BLACK); for (const x of [-7, 7]) d.limb([x, -4], [x, 0], 1.6, BLACK); d.form([[-11, -4], [-12, -14], [-9, -24], [9, -24], [12, -14], [11, -4]], BLACK, { R: 7, bias: 0.08 }); d.form([[-6, -8, 1], [-6, -15], [0, -18], [6, -15], [6, -8, 1]], GOLD, { R: 3, bias: 0.05 }); d.form([[-3, -8.4], [-3, -12], [0, -16, 1], [3, -12], [3, -8.4]], CRIMSON, { R: 3, w: 0, bias: 0.2 }); return d; },
  igloo: () => {
    const d = stand(74, 72, 37, 67), dome = d.q.M().ellipse(d.cx, d.foot - 22, 31, 34).and(d.q.M().rect(0, 0, 74, d.foot)), arc = (k) => { const pts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; pts.push([d.cx + Math.cos(a) * 31 * Math.sqrt(1 - k * k) * 0.985, d.foot - 22 - 34 * k - Math.sin(a) * -5 * (1 - k)]); } return pts; };
    d.q.S(dome, ICE, { R: 22, bias: 0.1 });
    // Courses of blocks
    const rows = [-0.42, -0.12, 0.18, 0.46, 0.72]; for (const k of rows) d.q.p.path(arc(k).map((v) => v.map(Math.round)), 0x88bce0); rows.forEach((k, i) => { const up = rows[i + 1] ?? 0.94; for (let j = -3; j <= 3; j++) { const u = (j + (i % 2) * 0.5) / 3.4; if (Math.abs(u) > 0.96) continue; const X = (q) => d.cx + u * 31 * Math.sqrt(1 - q * q), Y = (q) => d.foot - 22 - 34 * q - 5 * Math.sqrt(Math.max(0, 1 - u * u)) * -(1 - q) * -1; d.q.p.line(X(k), Y(k), X(up), Y(up), 0x88bce0); } });
    d.q.p.fill(d.q.M().ellipse(d.cx - 11, d.foot - 42, 8, 4, -0.6).and(dome), 0xffffff);
    // The way in, and a wreath over it
    d.form([[-15, 1, 1], [-15, -13], [-10, -23], [0, -27], [10, -23], [15, -13], [15, 1, 1]], ICE, { R: 7, bias: 0.16 }); d.form([[-9, 1, 1], [-9, -11], [-5, -17], [0, -19], [5, -17], [9, -11], [9, 1, 1]], BLACK, { R: 5, bias: -0.18 }); d.q.p.fill(d.q.M().ellipse(d.cx, d.foot - 4, 6, 7).and(d.q.M().rect(0, 0, 74, d.foot)), 0x7c3c28); d.q.p.fill(d.q.M().ellipse(d.cx, d.foot - 2, 4, 5).and(d.q.M().rect(0, 0, 74, d.foot)), 0xe08838);
    const ring = d.q.M().ellipse(d.cx, d.foot - 32, 7).sub(d.q.M().ellipse(d.cx, d.foot - 32, 3)); d.q.S(ring, LEAF, { R: 3 }); for (const [x, y] of [[-5, -33], [5, -30], [0, -37.6]]) spot(d, x, y, 1.1, BERRY); d.form([[0, -27, 1], [-5, -29, 1], [-5, -24, 1]], CRIMSON, { R: 2 }); d.form([[0, -27, 1], [5, -29, 1], [5, -24, 1]], CRIMSON, { R: 2 });
    for (const s of [-1, 1]) cane(d, s * 21, 1, 22, 1.9, -s);
    return d;
  },
};
/** The flag on top says whose home it is. */
const flag = (col) => { const d = stand(20, 22, 4, 20); d.limb([0, 0], [0, -16], 1, WOOD); d.form([[1, -17, 1], [14, -14], [12, -10], [14, -6], [1, -7, 1]], col, { R: 4 }); d.dot(6, -11.6, 3, 3, 0xffffff); return d; };
function fire(i) { const d = stand(30, 36, 15, 31), w = [0, 1.6, -1.4][i]; for (const [a, b] of [[-9, 9], [9, -9]]) d.limb([a, -1], [b, -5], 2.2, BARK); d.form([[-7, -4], [-8, -11], [-4 + w, -18, 1], [-2, -14], [w, -26, 1], [4, -15], [7 - w, -18, 1], [8, -9], [6, -4]], ramp([0x9c2020, 0xe85028, 0xf87c30, 0xffa440], 6), { R: 5, bias: 0.16 }); d.form([[-4, -4], [-4, -9], [w * 0.6, -17, 1], [4, -9], [4, -4]], GOLD, { R: 3, w: 0, bias: 0.2 }); return d; }
/** Candy cane plant, from a seed to something worth picking. */
function crop(i) {
  const d = stand(36, 38, 18, 34), leaf = (x, y, k) => d.form([[0, y, 1], [x * 0.5, y - k], [x, y - k * 0.7, 1], [x * 0.5, y + 1]], LEAF, { R: 3 });
  if (i === 0) { for (const [x, y] of [[-5, -4], [0, -7], [5, -3], [-1, -2]]) { d.dot(x, y, 3, 2, 0x3c2018); d.dot(x, y - 0.6, 2, 1, 0xf8f0f0); } return d; }
  if (i === 1) { leaf(-6, -2, 4); leaf(6, -2, 4); spot(d, 0, -6, 1.8, 0xe03048); return d; }
  leaf(-8, -2, 5); leaf(8, -2, 5);
  if (i === 2) { cane(d, 0, -1, 13, 1.7); return d; }
  if (i === 3) { cane(d, 0, -1, 20, 2); return d; }
  cane(d, 3, -1, 23, 2, 1); cane(d, -3, 0, 27, 2.2, -1); d.form([[0, -6, 1], [-6, -9, 1], [-6, -3, 1]], GOLD, { R: 2 }); d.form([[0, -6, 1], [6, -9, 1], [6, -3, 1]], GOLD, { R: 2 }); d.blob(0, -6, 1.6, 1.6, GOLD);
  return d;
}

// --- Tools, lying at any angle, and what fits in a pocket ----------------------------------------------------------
/** The edge of an axe or a hoe is on the side of a turn to the right; side = -1 puts it on the other one, side = 0 turns it towards whoever is looking. */
function tool(q, kind, x, y, a, len, side = 1) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v0, z, v = v0 * (EDGED.includes(kind) && side ? -side : 1)) => (z ? [x + c * u - s * v, y + s * u + c * v, 1] : [x + c * u - s * v, y + s * u + c * v]), form = (pts, col, o) => q.S(q.shape(pts.map((p) => at(...p)), 5), col, { R: 3, ...o });
  if (kind === 'sword') { form([[3, -1.6, 1], [len, -1.6, 1], [len + 4, 0, 1], [len, 1.6, 1], [3, 1.6, 1]], STEEL, { bias: 0.12 }); q.S(q.M().capsule(...at(2.6, -4), 1.2, ...at(2.6, 4), 1.2), GOLD, { R: 2 }); q.S(q.M().capsule(...at(-3, 0), 1.3, ...at(1.6, 0), 1.3), LEATHER, { R: 2 }); return; }
  q.S(q.M().capsule(...at(-2, 0), 1.2, ...at(len - 1, 0), 1.2), WOOD, { R: 2, bias: 0.05 });
  // Straight at us, or straight away: the edge is seen from the front
  if (!side && kind === 'axe') { form([[len - 5, -3, 1], [len - 5, 3, 1], [len + 2, 5], [len + 4.6, 5.4, 1], [len + 5.6, 0], [len + 4.6, -5.4, 1], [len + 2, -5]], CRIMSON, { R: 3.4 }); q.p.path([at(len + 4.2, -5), at(len + 5, 0), at(len + 4.2, 5)].map((v) => v.map(Math.round)), 0xf4f8ff); return; }
  if (!side && kind === 'hoe') { form([[len - 2, -6, 1], [len - 2, 6, 1], [len + 4.4, 5, 1], [len + 4.4, -5, 1]], MINT, { R: 2.4 }); q.p.path([at(len + 3.8, -4), at(len + 3.8, 4)].map((v) => v.map(Math.round)), 0xf4f8ff); return; }
  if (kind === 'shovel') { form([[len - 3, -4, 1], [len + 3, -4.4], [len + 8, 0], [len + 3, 4.4], [len - 3, 4, 1]], STEEL, { R: 4 }); q.S(q.M().capsule(...at(-2.6, -2.6), 1.1, ...at(-2.6, 2.6), 1.1), CRIMSON, { R: 2 }); }
  if (kind === 'axe') { form([[len - 4, 1.6, 1], [len - 4.6, -4], [len - 7, -9, 1], [len, -10.4], [len + 5, -8.4, 1], [len + 2.4, -4], [len + 1.6, 1.6, 1]], CRIMSON, { R: 3 }); q.p.path([at(len - 6.6, -9), at(len - 1, -10.4), at(len + 4.6, -8.6)].map((v) => v.map(Math.round)), 0xf4f8ff); }
  if (kind === 'pick') form([[len - 7, -9, 1], [len, -6], [len + 2.6, 0], [len, 6], [len - 7, 9, 1], [len - 2, 5], [len - 0.6, 0], [len - 2, -5]], STEEL, { R: 2.4 });
  if (kind === 'hoe') form([[len - 1, -1.8, 1], [len + 2.4, -1.8, 1], [len + 2, -9, 1], [len - 5, -9.6, 1], [len - 4.4, -7, 1], [len - 1, -6, 1]], MINT, { R: 2.4 });
}
export const TOOLS = ['shovel', 'axe', 'pick', 'hoe', 'sword'];
const EDGED = ['axe', 'hoe'];
export const HELD = { w: 38, h: 26, x: 6, y: 13 }, ICON = 20;
/** A drawing table for one square of the bag, with its middle for an origin. */
const icon = (fn) => { const d = stand(ICON, ICON, 10, 10); fn(d, d.q); return d.p; };
const ICONS = {
  ...Object.fromEntries(TOOLS.map((k) => [k, () => icon((d, q) => tool(q, k, ...(EDGED.includes(k) ? [2.6, 14.6] : [4.4, 15.6]), -Math.PI / 4, k === 'sword' ? 13 : 12))])),
  hilt: () => icon((d, q) => { q.p.line(3, 16, 7, 12, INK).line(4, 17, 8, 13, INK).line(2, 15, 6, 11, INK).line(3, 17, 7, 13, 0xb8c8dc).line(3, 16, 7, 12, 0x606c90); }),
  snow: () => icon((d) => { d.blob(-3.6, 3, 4.6, 4.2, FUR); d.blob(3.8, 3.2, 4.4, 4, FUR); d.blob(0, -2.4, 5, 4.6, FUR, { bias: 0.06 }); }),
  wood: () => icon((d, q) => { for (const [y, b] of [[3.6, -0.06], [-2.4, 0.04]]) { q.S(q.M().capsule(4.6, 10 + y + 1.4, 3, 13.6, 10 + y - 1.4, 3), BARK, { R: 3, bias: b }); d.blob(4.4, y - 1.6, 2, 2.8, WOOD, { bias: 0.14 }); } }),
  stone: () => icon((d) => { d.form([[-7, 5], [-7, -2], [-2, -6], [5, -4], [7.4, 2], [5, 6]], ROCK, { R: 6 }); }),
  holly: () => icon((d) => { d.blob(-4, -2, 5, 2.8, LEAF, { rot: 0.6 }); d.blob(4, -2, 5, 2.8, LEAF, { rot: -0.6 }); for (const [x, y] of [[-2, 2.4], [2.4, 2.4], [0, 5.4]]) { d.blob(x, y, 2.4, 2.4, CRIMSON); d.dot(x - 0.6, y - 0.8, 1, 1, 0xffffff); } }),
  shell: () => icon((d, q) => { d.form([[0, 7, 1], [-7, 0], [-4.6, -5], [0, -7], [4.6, -5], [7, 0]], ROSE, { R: 5, bias: 0.1 }); for (const x of [-4, 0, 4]) q.p.line(10, 15, 10 + x, 6, 0xc86898); }),
  cane: () => icon((d) => cane(d, -2, 7.6, 15, 2)),
  seeds: () => icon((d, q) => { q.S(q.M().rect(4, 3, 12, 14), CANVAS, { R: 3 }); q.p.rect(4, 3, 12, 3, 0xe03048).rect(4, 5, 12, 1, 0xa01c38); d.foot = 10; cane(d, -1, 6, 8, 1.2); }),
  coin: () => icon((d) => { d.blob(0, 0, 6.4, 6.4, GOLD, { R: 4 }); d.dot(0, 0, 2, 6, 0xc07818); d.dot(-0.6, 0, 1, 6, 0xfffce0); }),
};
const held = (k, side) => { const q = pen(HELD.w, HELD.h); tool(q, k, HELD.x, HELD.y, 0, k === 'sword' ? 19 : 17, side); return q.p; };

// --- Inside an igloo ------------------------------------------------------------------------------------------------
export const ROOM = { w: 13, h: 10 };
function room(rug) {
  const w = ROOM.w * T, h = ROOM.h * T, q = pen(w, h), { p, M } = q, floor = M().poly([[25, 58], [w - 25, 58], [w - 15, 80], [w - 12, 110], [w - 12, 168], [w - 26, 182], [26, 182], [12, 168], [12, 110], [15, 80]]), shell = M().ellipse(w / 2, 118, 126, 116).or(M().rect(6, 100, w - 12, 86)).and(M().rect(0, 0, w, 187));
  q.S(shell, ICE, { R: 20, w: 2 });
  // Courses of ice bricks on the wall
  for (let r = 0; r < 5; r++) { const y = 10 + r * 11; for (let x = 2; x < w - 2; x++) if (shell.get(x, y) && y < 58) p.set(x, y, 0x88bce0); for (let x = (r % 2) * 14 + 6; x < w; x += 28) for (let k = 1; k < 11; k++) if (shell.get(x, y + k) && y + k < 58) p.set(x, y + k, 0x88bce0); }
  p.fill(floor, (x, y) => { const k = Math.floor((y - 58) / 8), e = (y - 58) % 8; return e === 7 ? 0x7c4c30 : (x + k * 37) % 52 === 0 ? 0x7c4c30 : pick([0xb07848, 0xc08858, 0xd09c68], 1.4 + (noise(x / 16, k * 5, 5) - 0.5) * 3 + bayer(x, y) * 0.5); });
  for (let x = 25; x < w - 25; x++) { p.rect(x, 58, 1, 3, 0x5c3420); p.set(x, 61, 0x8c5c38); }
  q.S(M().ellipse(w / 2, 122, 48, 26), rug, { R: 10 }); q.S(M().ellipse(w / 2, 122, 40, 20), FUR, { R: 8, w: 0 }); q.S(M().ellipse(w / 2, 122, 36, 17), rug, { R: 8, w: 0 }); star(q, w / 2, 122, 12, 0);
  // Two round windows: the sky is painted behind them later
  for (const x of [88, w - 88]) { q.S(M().ellipse(x, 34, 13), WOOD, { R: 4 }); p.fill(M().ellipse(x, 34, 9.4), 0x000000); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (Math.hypot(i + 0.5 - x, y + 0.5 - 34) < 9.4) p.d[(y * w + i) * 4 + 3] = 0; p.rect(x - 1, 25, 2, 19, 0xac6c40).rect(x - 9, 33, 19, 2, 0xac6c40); }
  // Garland
  const rope = []; for (let x = 40; x <= w - 40; x += 2) rope.push([x, 9 + Math.abs(Math.sin(((x - 40) / (w - 80)) * Math.PI * 3)) * 9 + (Math.abs(x - w / 2) / 9) ** 2 * 0.24]);
  q.S(M().stroke(rope, 1.9), LEAF, { R: 2 }); rope.forEach(([x, y], i) => { if (i % 8 === 4) { p.fill(M().ellipse(x, y + 1.6, 2.4), INK).fill(M().ellipse(x, y + 1.6, 1.6), [0xff4850, 0xffd040, 0x50b8ff, 0xff90d0][(i >> 3) % 4]); } });
  // The way out
  p.fill(M().rect(w / 2 - 11, 176, 22, 24), 0x243054); q.S(M().rect(w / 2 - 14, 176, 4, 24), ICE, { R: 2 }); q.S(M().rect(w / 2 + 10, 176, 4, 24), ICE, { R: 2 }); p.rect(w / 2 - 9, 172, 18, 12, 0xc04050).rect(w / 2 - 8, 173, 16, 10, 0xe06070); p.rect(w / 2 - 10, 184, 20, 16, 0xb8d8f4);
  return p;
}
const ROYAL = ramp([0x101c50, 0x24409c, 0x3c70d8, 0x6ca4f4, 0xacd4fc, 0xe8f8ff], 9);

/** A picture and the point in it that touches the ground. */
export const still = (d) => ({ img: d.p.canvas(), x: d.cx, y: d.foot });

export const townSteps = [
  (a) => {
    a.land = Object.fromEntries(Object.keys(LAND).map((k) => [k, patch(k).map((p) => p.canvas())]));
    a.specks = Object.fromEntries(Object.entries(SPECKS).map(([k, l]) => [k, l.map((f, i) => { const p = new Pix(T, T); f(p, rng(i * 77 + k.length)); return p.canvas(); })]));
    a.land.path = [0, 1, 2].map((v) => paving(v).canvas()); a.land.wood = [0, 1].map((v) => planks(v).canvas()); a.land.cliff = [0, 1, 2].map((v) => cliff(v).canvas());
    a.fringe = Object.fromEntries(['snow', 'earth', 'sand', 'ice'].map((k) => [k, Array.from({ length: 16 }, (_, i) => fringe(k, i & 7, i >> 3).canvas())]));
    a.waves = [0, 1, 2, 3].map((i) => waves(i).canvas()); a.foam = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((i) => foam(s, i).canvas()));
  },
  (a) => { a.town = Object.fromEntries(Object.entries(things).map(([k, f]) => [k, still(f())])); a.town.flag = [still(flag(CRIMSON)), still(flag(ROYAL))]; a.town.fire = [0, 1, 2].map((i) => still(fire(i))); a.town.crop = [0, 1, 2, 3, 4].map((i) => still(crop(i))); },
  (a) => { a.icons = Object.fromEntries(Object.entries(ICONS).map(([k, f]) => [k, f().canvas()])); a.held = Object.fromEntries([...TOOLS.map((k) => [k, held(k).canvas()]), ...EDGED.map((k) => [`${k}0`, held(k, 0).canvas()])]); a.room = [room(CRIMSON).canvas(), room(ROYAL).canvas()]; },
];
export { things as yard, room, fir, FIR, BARK, ROCK, ICE, LEAF, WOOD, PLUM, CANVAS, BERRY, ROYAL, pick, spot, stripes, cane, icon };
