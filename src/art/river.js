// North of the farm: a stream, a fishing shop, a gingerbread restaurant, the people
// who run them, and everything with fins.
import { Pix, Mask, ramp, mix, bayer, noise, rng, clamp } from '../core/pix.js';
import { INK, FUR, STEEL, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, pen, star } from './chibi.js';
import { stand, BIG, FACE } from './walkers.js';
import { T, FIR, BARK, ROCK, ICE, LEAF, WOOD, PLUM, CANVAS, BERRY, ROYAL, pick, spot, stripes, cane, icon, still } from './town.js';

const GINGER = ramp([0x3c1810, 0x74381c, 0xa85c2c, 0xd08444, 0xecb070, 0xfcd8a0], 9), TEAL = ramp([0x10303c, 0x1c5460, 0x348088, 0x60acac, 0xa0d8d0, 0xe0f8f0], 9), YELLOW = ramp([0x7c4408, 0xc87c10, 0xf4b41c, 0xffd850, 0xfff0a0, 0xfffce0], 9);
const ORANGE = ramp([0x7c2c08, 0xd05c10, 0xf48828, 0xffb860], 7), WALRUS = ramp([0x382028, 0x684040, 0x986860, 0xc09488, 0xe0beb0, 0xf8e4d8], 9), BRICK = ramp([0x4c1820, 0x8c3430, 0xb85448, 0xd88070], 7), DARK = 0x1c1020, GLOW = 0xffd878;

// --- Water that goes somewhere ------------------------------------------------------------------------------
/** One seamless square of forty pixels, streaked the way it runs. */
function stream() {
  const p = new Pix(T * 2, T * 2), TAU = Math.PI * 2;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const u = (x / 40) * TAU, w = (y / 40) * TAU, v = Math.sin(u * 2 + Math.sin(w) * 1.1), s = Math.sin(u * 5 + Math.sin(w + 1) * 1.6) * Math.sin(w + Math.sin(u * 3) * 1.4);
    p.set(x, y, s > 0.93 ? 0xc8f4fc : s > 0.8 ? 0x78c8ec : pick([0x2c78bc, 0x3888cc, 0x4898d8, 0x58a8e0], 1.5 + v * 1.1 + bayer(x, y) * 0.9));
  }
  return p;
}
function fall() {
  const p = new Pix(T * 2, T * 2), TAU = Math.PI * 2;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const u = (x / 40) * TAU, w = (y / 40) * TAU, s = Math.sin(u * 7 + Math.sin(w) * 0.7) + 0.6 * Math.sin(u * 3 + w); p.set(x, y, pick([0x4890d0, 0x78b8e8, 0xb0e0f8, 0xf0fcff], 1.6 + s * 1.3 + bayer(x, y) * 0.8)); }
  return p;
}

// --- Houses -----------------------------------------------------------------------------------------------------
/** Snow lying along an edge and hanging over it in lobes. pts: the upper line. */
function snowcap(d, x0, x1, y, deep = 7, thick = 6) {
  const hem = [], n = Math.round((x1 - x0) / 9);
  for (let i = n; i >= 0; i--) hem.push([x0 + ((x1 - x0) * i) / n, y + (i % 2 ? deep : deep * 0.35) + Math.sin(i * 2.3) * 1.4]);
  d.form([[x0 - 1, y - thick * 0.4], [x0 + 4, y - thick], [x1 - 4, y - thick], [x1 + 1, y - thick * 0.4], ...hem], FUR, { R: 5, w: 1 });
}
const pane = (d, x, y, w, h, lit = GLOW) => { d.dot(x, y, w, h, lit); d.dot(x - w * 0.18, y - h * 0.2, Math.max(2, Math.round(w * 0.3)), Math.max(2, Math.round(h * 0.3)), 0xfff8d8); };
function chimney(d, x, y, h) { const m = d.q.M().rect(Math.round(d.cx + x - 8), Math.round(d.foot + y - h), 16, h); d.q.S(m, BRICK, { R: 5 }); for (let j = 4; j < h; j += 6) { d.q.p.rect(Math.round(d.cx + x - 8), Math.round(d.foot + y - j), 16, 1, 0x7c2c30); d.q.p.rect(Math.round(d.cx + x - 8 + ((j / 6) % 2 | 0) * 5 + 3), Math.round(d.foot + y - j), 1, 5, 0x7c2c30); } snowcap(d, x - 10, x + 10, y - h, 4, 5); }

/** Moustache's shop: planks painted sea green, portholes, and a trout as long as a table over the door. */
function shop() {
  const d = stand(180, 160, 90, 150), { q } = d, { p } = q, M = q.M, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y);
  chimney(d, 50, -88, 40);
  const wall = M().rect(X(-68), Y(-54), 136, 53);
  q.S(wall, TEAL, { R: 8, tex: (x, y) => ((y - Y(0)) % 8 === 0 ? -0.24 : (y - Y(0)) % 8 === -7 ? 0.08 : 0) + (noise(x / 9, Math.floor((y - Y(0)) / 8) * 3, 4) - 0.5) * 0.16 });
  for (const x of [-66, 63]) q.S(M().rect(X(x), Y(-54), 5, 53), WOOD, { R: 2 });
  for (let i = 0; i < 17; i++) d.blob(-64 + i * 8, -2, 4.6, 3.4, ROCK, { bias: (i % 3) * 0.05 - 0.05 });
  // Portholes, a net with floats, a lifebelt
  for (const x of [-40, 40]) { q.S(M().ellipse(X(x), Y(-28), 12), GOLD, { R: 4 }); p.fill(M().ellipse(X(x), Y(-28), 8.6), INK).fill(M().ellipse(X(x), Y(-28), 7.8), (a, b) => ((a - X(x)) * 0.5 + b - Y(-28) < -1 ? 0xffecac : GLOW)); p.rect(X(x) - 8, Y(-29), 16, 1, 0xa86820).rect(X(x) - 1, Y(-36), 1, 16, 0xa86820); snowcap(d, x - 12, x + 12, -39, 2, 3); }
  p.path([[X(-60), Y(-15)], [X(-52), Y(-11)], [X(-42), Y(-10)], [X(-32), Y(-11)], [X(-24), Y(-15)]], 0xf0e4c0); for (const [x, y, c] of [[-54, -11, CRIMSON], [-42, -9, GOLD], [-30, -11, CRIMSON]]) { d.blob(x, y, 3.2, 3.2, c); d.dot(x, y, 5, 1, 0xffffff); }
  { const ring = M().ellipse(X(22), Y(-15), 8).sub(M().ellipse(X(22), Y(-15), 3.6)); q.S(ring, FUR, { R: 3 }); p.fill(ring, (a, b) => { const k = Math.atan2(b - Y(-15), a - X(22)) + Math.PI; return Math.floor((k / Math.PI) * 4 + 0.5) % 2 ? CRIMSON[5] : -1; }); }
  // The door, and its awning
  q.S(q.shape([[-12, 0, 1], [-12, -30], [0, -37], [12, -30], [12, 0, 1]].map(d.at)), WOOD, { R: 4 }); q.S(q.shape([[-9, 0, 1], [-9, -28], [0, -33.6], [9, -28], [9, 0, 1]].map(d.at)), CRIMSON, { R: 6 }); p.fill(M().ellipse(X(0), Y(-23), 5), INK).fill(M().ellipse(X(0), Y(-23), 4), GLOW); d.blob(5.6, -12, 1.8, 1.8, GOLD); d.dot(0, -1, 22, 2, 0xb88050);
  { const aw = q.shape([[-19, -39, 1], [19, -39, 1], [24, -31, 1], [20, -28], [16, -31, 1], [12, -28], [8, -31, 1], [4, -28], [0, -31, 1], [-4, -28], [-8, -31, 1], [-12, -28], [-16, -31, 1], [-20, -28], [-24, -31, 1]].map(d.at)); q.S(aw, FUR, { R: 4 }); p.fill(aw, (a) => (Math.floor((a - X(0) + 44) / 8) % 2 ? CRIMSON[a % 8 < 2 ? 6 : 5] : -1)); }
  // Roof: dark shingles under a thick quilt of snow
  const roof = q.shape([[-80, -46, 1], [-62, -104, 1], [62, -104, 1], [80, -46, 1]].map(d.at));
  q.S(roof, ROYAL, { R: 10, bias: -0.1, tex: (a, b) => ((b - Y(0)) % 9 === 0 ? -0.2 : (a + Math.floor((b - Y(0)) / 9) * 6 + 600) % 12 === 0 ? -0.16 : 0) });
  d.form([[-70, -78], [-64, -106], [-30, -110], [30, -110], [64, -106], [70, -78], [58, -72], [48, -80], [36, -70], [22, -78], [6, -72], [-8, -80], [-22, -71], [-38, -79], [-52, -70], [-62, -76]], FUR, { R: 12 });
  snowcap(d, -81, 81, -47, 6, 5);
  // The trout
  const fish = q.shape([[-30, -66], [-18, -78], [4, -80], [22, -70], [34, -80, 1], [31, -66], [35, -54, 1], [22, -62], [4, -54], [-18, -55]].map(d.at)); q.S(fish, FUR, { R: 9, w: 2 }); p.fill(fish, (a, b) => { const x = a - d.cx, y = b - d.foot; return x > -16 && x < 24 && ((x + y * 0.5 + 400) % 14 < 6.4) ? CRIMSON[clamp(Math.round(5 - (y + 66) * 0.12), 2, 7)] : -1; }); p.fill(M().ellipse(X(-22), Y(-69), 3.4), INK); d.dot(-23, -70, 2, 2, 0xffffff); p.path([[X(-29), Y(-62)], [X(-25), Y(-60)], [X(-21), Y(-61)]], 0x9c2038); d.form([[-4, -79], [2, -87], [10, -78]], CRIMSON, { R: 3 });
  for (const s of [-1, 1]) { d.limb([s * 60, -44], [s * 60, -36], 0.8, BLACK); d.form([[s * 60 - 4, -36, 1], [s * 60 + 4, -36, 1], [s * 60 + 3.4, -27, 1], [s * 60 - 3.4, -27, 1]], GOLD, { R: 3, bias: 0.14 }); }
  return d;
}
/** The Golden Pudding: gingerbread, icing, and a pudding on the roof that can be seen from the bridge. */
function inn() {
  const d = stand(222, 206, 111, 196), { q } = d, { p } = q, M = q.M, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y), ice = 0xfffaf4;
  chimney(d, 62, -112, 42);
  const wall = M().rect(X(-88), Y(-64), 176, 63);
  q.S(wall, GINGER, { R: 9, bias: 0.02, tex: (x, y) => (noise(x / 5, y / 4, 8) - 0.5) * 0.2 });
  for (let i = 0; i < 26; i++) p.set(X(-84 + ((i * 37) % 170)), Y(-58 + ((i * 23) % 54)), 0x74381c);
  for (let x = -88; x < 88; x++) { const y = Math.round(Math.abs(Math.sin(x * 0.2)) * 4); p.rect(X(x), Y(-7) - y, 1, 2, ice); p.set(X(x), Y(-5) - y, 0xd8b898); }
  // Windows with sugar shutters
  for (const x of [-71, -43, 43, 71]) {
    q.S(q.shape([[x - 10, -20, 1], [x - 10, -42], [x, -49], [x + 10, -42], [x + 10, -20, 1]].map(d.at)), FUR, { R: 3 }); const g = q.shape([[x - 7, -23, 1], [x - 7, -41], [x, -45.4], [x + 7, -41], [x + 7, -23, 1]].map(d.at)); p.fill(g, (a, b) => ((a - X(x)) * 0.6 + b - Y(-36) < -2 ? 0xfff0b8 : GLOW)); p.rect(X(x), Y(-45), 1, 22, 0xc87830).rect(X(x - 7), Y(-34), 15, 1, 0xc87830);
    snowcap(d, x - 12, x + 12, -18, 2, 3); for (const [k, c] of [[-7, BERRY], [0, 0x50c060], [7, 0xffd040]]) spot(d, x + k, -21, 1.7, c);
  }
  // Door between two candy canes
  q.S(q.shape([[-17, 0, 1], [-17, -36], [0, -47], [17, -36], [17, 0, 1]].map(d.at)), FUR, { R: 4 }); q.S(q.shape([[-13, 0, 1], [-13, -34], [0, -42.6], [13, -34], [13, 0, 1]].map(d.at)), CRIMSON, { R: 7 }); p.rect(X(0), Y(-42), 1, 42, 0x7c1838); for (const s of [-1, 1]) { p.fill(M().ellipse(X(s * 6.4), Y(-28), 4.4, 6), INK).fill(M().ellipse(X(s * 6.4), Y(-28), 3.4, 5), GLOW); d.blob(s * 2.8, -14, 1.7, 1.7, GOLD); } d.dot(0, -1, 26, 2, 0xb88050);
  for (const s of [-1, 1]) { const post = M().capsule(X(s * 24), Y(-3), 3.8, X(s * 24), Y(-48), 3.8); q.S(post, FUR, { R: 4 }); stripes(d, post); }
  // Roof tiles of biscuit, sweets for studs, icing for snow
  const roof = q.shape([[-102, -54, 1], [-80, -126, 1], [80, -126, 1], [102, -54, 1]].map(d.at));
  q.S(roof, CRIMSON, { R: 12, bias: -0.06, tex: (a, b) => { const r = Math.floor((b - Y(0)) / 11), u = (a + (r % 2) * 7 + 700) % 14, v = (((b - Y(0)) % 11) + 11) % 11; return v > 8 && Math.abs(u - 7) > 10 - v ? -0.22 : u === 0 ? -0.14 : 0; } });
  d.form([[-90, -92], [-82, -128], [-40, -133], [40, -133], [82, -128], [90, -92], [78, -84], [66, -95], [52, -82], [36, -92], [20, -83], [2, -94], [-16, -83], [-32, -93], [-48, -82], [-64, -94], [-78, -85]], FUR, { R: 14 });
  for (const [i, x] of [-84, -66, -48, -30, 30, 48, 66, 84].entries()) d.blob(x, -68, 4.4, 4, [ramp([0x186040, 0x50c868, 0xc0f8b0], 6), GOLD, ROSE, ROYAL][i % 4]);
  snowcap(d, -103, 103, -55, 8, 6);
  { const ring = M().ellipse(X(0), Y(-54), 10).sub(M().ellipse(X(0), Y(-54), 4.4)); q.S(ring, LEAF, { R: 3 }); for (const [x, y] of [[-7, -53], [7, -56], [4, -62], [-4, -60]]) spot(d, x, y, 1.7, BERRY); d.form([[0, -46], [-6, -42, 1], [-5, -49], [0, -47], [5, -49], [6, -42, 1]], CRIMSON, { R: 2 }); }
  // The pudding itself, golden, on a plate, with holly on top
  d.blob(0, -101, 31, 6, FUR); d.form([[-25, -103], [-24, -122], [-12, -136], [12, -136], [24, -122], [25, -103], [0, -99]], YELLOW, { R: 14 }); for (const [x, y] of [[-14, -112], [-4, -106], [9, -110], [16, -118], [-17, -121], [4, -118]]) d.blob(x, y, 1.8, 1.6, PLUM, { w: 0 });
  d.form([[-22, -124], [-13, -138], [0, -141], [13, -138], [22, -124], [17, -117], [12, -124], [5, -115], [-2, -124], [-9, -116], [-15, -124], [-19, -119]], FUR, { R: 6 }); d.blob(-6, -143, 6, 3, LEAF, { rot: 0.4 }); d.blob(6, -143, 6, 3, LEAF, { rot: -0.4 }); for (const [x, y] of [[-2.6, -145], [2.6, -145], [0, -149]]) d.blob(x, y, 2.6, 2.6, CRIMSON);
  return d;
}

/** Across the stream: planks, and a rail on either side hung with lights. n: length in tiles. */
const BRIDGE = 9;
function rail(d, y) {
  const W = BRIDGE * T, x0 = d.cx - W / 2, { p } = d.q;
  for (const k of [-11, -4]) d.limb([-W / 2 + 2, y + k], [W / 2 - 2, y + k], 1.5, WOOD);
  for (let i = 0; i <= 6; i++) { const x = -W / 2 + 4 + (i * (W - 8)) / 6; d.limb([x, y], [x, y - 14], 2.4, BARK); d.blob(x, y - 16, 3.6, 2.2, FUR); }
  for (let x = 6; x < W - 6; x++) { const u = ((x - 4) % ((W - 8) / 6)) / ((W - 8) / 6), v = Math.round(d.foot + y - 12 + Math.sin(u * Math.PI) * 5); p.set(x0 + x, v, 0x186040); if (x % 7 === 3) p.rect(x0 + x, v + 1, 2, 2, [0xff4850, 0xffd040, 0x50b8ff, 0xf080d0][(x / 7 | 0) % 4]); }
}
function bridge() {
  const W = BRIDGE * T, d = stand(W + 4, 84, W / 2 + 2, 82), { p } = d.q;
  for (let x = 0; x < W; x++) for (let y = 0; y < 60; y++) { const k = Math.floor(x / 8), e = x % 8, c = e === 7 ? 0x5c3420 : pick([0x9c643c, 0xb07848, 0xc48c58, 0xd8a470], 1.3 + (noise(k * 3, y / 9, 33) - 0.5) * 3 + (e === 0 ? 0.7 : 0)); p.set(2 + x, 22 + y, y > 56 ? 0x4c2c1c : c); }
  for (let k = 0; k < W / 8; k++) for (const y of [27, 74]) p.set(2 + k * 8 + 3, y, 0x4c2c1c);
  for (let x = 0; x < W; x++) { const a = 2 + Math.round(1.4 * Math.sin(x * 0.17) + 1.2 * Math.sin(x * 0.41)); for (let y = 0; y < a; y++) p.set(2 + x, 22 + y, y > a - 2 ? 0xc0d4f0 : 0xf6faff); }
  rail(d, -58); return d;
}
/** Moustache's landing stage: boards on posts, going out over the water. */
function pier() {
  const W = 4 * T, d = stand(W + 8, 56, W / 2 + 4, 50), { p } = d.q;
  for (const x of [34, 56, 78]) d.limb([x - W / 2, -3], [x - W / 2, 3], 2.6, BARK);
  for (let x = 0; x < W; x++) for (let y = 0; y < 38; y++) { const k = Math.floor(x / 7), e = x % 7; if (x > W - 4 && (y < 2 || y > 35)) continue; p.set(4 + x, 10 + y, y > 34 ? 0x4c2c1c : e === 6 ? 0x5c3420 : pick([0x8c5838, 0xa06c44, 0xb48050, 0xc89860], 1.3 + (noise(k * 3, y / 8, 12) - 0.5) * 3 + (e === 0 ? 0.7 : 0))); }
  for (const x of [34, 56, 78]) for (const y of [-40, -2]) { d.limb([x - W / 2, y], [x - W / 2, y - 7], 2.6, BARK); d.blob(x - W / 2, y - 9, 3.8, 2.4, FUR); }
  { const m = d.q.M().ellipse(d.cx + 6, d.foot - 20, 7, 5).sub(d.q.M().ellipse(d.cx + 6, d.foot - 20, 3, 2)); d.q.S(m, CANVAS, { R: 2 }); }
  return d;
}
const railing = () => { const W = BRIDGE * T, d = stand(W + 4, 24, W / 2 + 2, 22); rail(d, 0); return d; };

export const things = {
  shop, inn, bridge, railing, pier,
  post: () => { const d = stand(12, 26, 6, 22); d.limb([0, 2], [0, -13], 2.8, BARK); d.blob(0, -15.4, 4, 2.6, FUR); d.dot(0, -8, 6, 2, 0xe8dcb8); return d; },
  barrel: () => { const d = stand(26, 34, 13, 30); d.form([[-8, 0, 1], [-10, -10], [-8, -21, 1], [8, -21, 1], [10, -10], [8, 0, 1]], WOOD, { R: 7, tex: (x) => ((x - 13) % 4 === 0 ? -0.14 : 0) }); for (const y of [-5, -16]) d.band([[-9, y], [0, y + 1.6], [9, y]], 1.1, STEEL); d.blob(0, -21, 8, 3, BLACK); for (const [x, y, a] of [[-4, -22, 0.4], [2, -24, 0], [6, -22, -0.3]]) d.blob(x, y, 2.6, 4, MINT, { rot: a }); return d; },
  bench: () => { const d = stand(44, 30, 22, 26); for (const x of [-15, 15]) d.limb([x, 0], [x, -8], 1.8, BARK); d.q.S(d.q.M().rect(3, 6, 38, 5), WOOD, { R: 2 }); d.q.S(d.q.M().rect(3, 14, 38, 5), WOOD, { R: 2, bias: 0.06 }); for (const x of [-15, 15]) d.limb([x, -8], [x, -21], 1.6, BARK); d.form([[-19, -20], [-10, -23], [8, -22.4], [19, -20], [6, -18.4], [-8, -18.6]], FUR, { R: 3, w: 0 }); return d; },
  board: () => { const d = stand(32, 44, 16, 40); for (const s of [-1, 1]) d.limb([s * 9, 0], [s * 5, -32], 1.8, WOOD); d.q.S(d.q.M().rect(5, 8, 22, 23), WOOD, { R: 2 }); d.q.S(d.q.M().rect(7, 10, 18, 19), BLACK, { R: 3, w: 0, bias: -0.05 }); for (const [x, y, w] of [[10, 13, 12], [9, 24, 8], [19, 24, 4]]) d.q.p.rect(x, y, w, 1, 0xf0f0f8); d.form([[-10, -32], [-4, -35.4], [6, -35], [11, -32], [0, -30.6]], FUR, { R: 2, w: 0 }); return d; },
  snowman: () => { const d = stand(36, 50, 18, 46); d.blob(0, -9, 12, 10, FUR, { R: 9 }); d.blob(0, -24, 9, 8, FUR, { R: 8 }); for (const y of [-12, -7]) d.dot(0, y, 2, 2, INK); for (const x of [-3.4, 3.4]) { d.dot(x, -26, 2, 3, INK); } d.form([[0, -25, 1], [9, -22.6, 1], [0, -21.4, 1]], ORANGE, { R: 2 }); d.band([[-8, -17], [0, -15], [8, -17]], 2.2, CRIMSON); d.form([[4, -16, 1], [8, -16, 1], [9, -7, 1], [5, -7, 1]], CRIMSON, { R: 2 }); d.q.S(d.q.M().rect(d.cx - 6, d.foot - 42, 12, 10), BLACK, { R: 4 }); d.dot(0, -34, 12, 2, 0xe03048); d.band([[-9, -32], [9, -32]], 1.2, BLACK); for (const s of [-1, 1]) { d.limb([s * 9, -12], [s * 15, -18], 1, BARK); } return d; },
  table: () => {
    const d = stand(50, 46, 25, 40), { q } = d, check = (m) => q.p.fill(m, (x, y) => ((Math.floor((x - 5) / 5) + Math.floor((y + 1) / 4)) % 2 ? CRIMSON[6] : -1));
    d.limb([0, -2], [0, -12], 2.6, WOOD); d.blob(0, -1.4, 9, 3, WOOD);
    const skirt = q.shape([[-21, -18, 1], [21, -18, 1], [20, -9], [15, -6.6], [10, -7.6], [5, -5], [0, -6.4], [-5, -5], [-10, -7.6], [-15, -6.6], [-20, -9]].map(d.at)); q.S(skirt, FUR, { R: 6, bias: -0.12 }); q.p.fill(skirt, (x, y) => ((Math.floor((x - 5) / 5) + Math.floor((y + 1) / 4)) % 2 ? CRIMSON[4] : -1));
    const top = q.M().ellipse(25, 22, 21, 7.4); q.S(top, FUR, { R: 5 }); check(top);
    d.limb([0, -20], [0, -27], 1.6, CANVAS); d.blob(0, -30, 1.8, 3, GOLD, { bias: 0.2 }); d.blob(-11, -18.4, 5, 2.4, FUR); d.dot(-11, -19.4, 5, 2, 0xd08444); d.blob(11, -20, 2.8, 3, CRIMSON); d.dot(11, -22, 3, 1, 0x5c3018); return d;
  },
  /** The bars people are served over. */
  desk: () => { const d = stand(124, 44, 62, 40); d.q.S(d.q.M().rect(2, 16, 120, 23), TEAL, { R: 5, tex: (x) => ((x - 2) % 15 === 0 ? -0.2 : 0) }); d.q.S(d.q.M().rect(0, 9, 124, 8), WOOD, { R: 3, bias: 0.06 }); star(d.q, 62, 28, 6); for (const x of [18, 40, 84, 106]) d.q.S(d.q.M().ellipse(x, 28, 4.4, 4.4), CANVAS, { R: 3 }); d.q.S(d.q.M().rect(96, 1, 20, 9), CANVAS, { R: 3 }); for (const [x, c] of [[99, 0xff8c94], [105, 0x8cc8f0], [111, 0xffd060]]) { d.q.p.fill(d.q.M().ellipse(x, 3, 4, 2.2), INK).fill(d.q.M().ellipse(x, 3, 3, 1.4), c); } return d; },
  counter: () => { const d = stand(144, 58, 72, 54); d.q.S(d.q.M().rect(2, 28, 140, 25), GINGER, { R: 5 }); for (let x = 4; x < 140; x++) d.q.p.rect(x, 46 - Math.round(Math.abs(Math.sin(x * 0.18)) * 5), 1, 2, 0xfffaf4); for (let i = 0; i < 7; i++) spot(d, -60 + i * 20, -21, 2.4, [BERRY, 0xffd040, 0x50c060, 0x50b8ff][i % 4]); d.q.S(d.q.M().rect(0, 21, 144, 8), FUR, { R: 3 }); d.blob(-48, -36, 9, 3, STEEL); d.form([[-55, -37], [-54, -43], [-48, -46], [-42, -43], [-41, -37]], YELLOW, { R: 4 }); d.blob(52, -36, 9, 3, STEEL); for (const x of [47, 52, 57]) d.blob(x, -39, 3, 2.6, GINGER); return d; },
  duck: () => duck(0),
};
function duck(i) { const d = stand(26, 26, 13, 21); d.blob(-2, -5, 8, 5, FUR, { R: 5 }); d.form([[-9, -6], [-13, -11, 1], [-6, -9]], FUR, { R: 3 }); d.blob(-2, -6 - i, 5, 3, CANVAS, { bias: 0.05 }); d.blob(5, -11, 4.6, 4.4, FUR, { R: 4 }); d.form([[8, -12, 1], [13, -10, 1], [8, -9, 1]], YELLOW, { R: 2, bias: -0.06 }); d.dot(6.4, -12, 2, 2, INK); d.form([[1, -14], [3, -20], [8, -19], [9, -14.4]], CRIMSON, { R: 3 }); d.band([[0.6, -14], [9.4, -14]], 1.2, FUR); d.blob(2, -20.4, 1.7, 1.7, FUR); return d; }

// --- The keepers ----------------------------------------------------------------------------------------------------
const eyes2 = (d, spots, face) => { for (const [x, y] of spots) { if (face === 'blink') { d.dot(x, y + 1, 4, 1, DARK); continue; } d.dot(x, y, 3, 5, DARK); d.dot(x - 0.6, y - 1, 1, 2, 0xffffff); } };
/** Moustache, a walrus in a yellow raincoat. */
function walrus({ face = 'open' } = {}) {
  const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot, 0.86), y = -32;
  for (const s of [-1, 1]) d.blob(s * 6, -2.4, 6, 3, BLACK);
  d.form([[-9, -24], [9, -24], [14.6, -11], [13, -4], [0, -2.4], [-13, -4], [-14.6, -11]], YELLOW, { R: 10 }); d.dot(0, -12, 1, 18, 0xa86008); for (const v of [-17, -11, -5]) d.dot(3, v, 2, 2, 0x7c4408);
  for (const s of [-1, 1]) { d.limb([s * 10, -21], [s * 14, -11], 3.6, YELLOW, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 14.4, -8.6, 3.4, 3.4, WALRUS); }
  d.band([[-9, -22], [0, -19.6], [9, -22]], 2.6, ROYAL); for (const x of [-6, 0, 6]) d.dot(x, -20.6 - (x ? 0.6 : -0.6), 3, 4, 0xf4f8ff);
  d.blob(0, y, 14, 11.6, WALRUS, { R: 10 });
  eyes2(d, [[-6.6, y + 0.6], [6.6, y + 0.6]], face); d.dot(-10.8, y + 4, 3, 2, 0xf49890); d.dot(10.8, y + 4, 3, 2, 0xf49890);
  for (const s of [-1, 1]) d.form([[s * 2.4, y + 7, 1], [s * 5.4, y + 7, 1], [s * 4.4, y + 15, 1]], FUR, { R: 2 });
  if (face === 'talk') { d.dot(0, y + 10, 4, 3, DARK); d.dot(0, y + 10.6, 2, 1, 0xf47c80); }
  for (const s of [-1, 1]) d.form([[0, y + 3], [s * 5, y + 4], [s * 11, y + 7], [s * 14, y + 11.6, 1], [s * 9, y + 11], [s * 4, y + 9.8], [0, y + 7.8]], CANVAS, { R: 4, bias: 0.08 });
  d.blob(0, y + 2.6, 3, 2, BLACK); d.dot(-1, y + 2, 1, 1, 0xd0d8f8);
  // A sou'wester
  d.form([[-10, y - 6], [-9, y - 13], [0, y - 17], [9, y - 13], [10, y - 6], [0, y - 5]], YELLOW, { R: 7 }); d.form([[-16, y - 4], [-11, y - 8.6], [0, y - 10], [11, y - 8.6], [16, y - 4], [10, y - 5.4], [0, y - 6], [-10, y - 5.4]], YELLOW, { R: 3, bias: 0.05 }); d.dot(0, y - 12, 4, 4, 0xd83048); d.dot(0, y - 12, 2, 2, 0xfff4f0);
  return d.p;
}
/** Cannelle, who is made of the same thing as her restaurant. */
function cook({ face = 'open' } = {}) {
  const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot, 0.86), y = -31, W = 0xfffaf4;
  for (const s of [-1, 1]) { d.limb([s * 5, -10], [s * 6, -4], 4, GINGER); d.blob(s * 6, -3, 5, 3.4, GINGER); d.dot(s * 6, -5.6, 7, 1, W); }
  d.form([[-8, -24], [8, -24], [11.6, -13], [9, -5], [0, -4], [-9, -5], [-11.6, -13]], GINGER, { R: 9 });
  d.form([[-6, -22, 1], [6, -22, 1], [9.4, -12], [8.4, -5.4, 1], [0, -4], [-8.4, -5.4, 1], [-9.4, -12]], FUR, { R: 6 }); d.dot(0, -13, 17, 2, 0xe03048); d.form([[-3, -10, 1], [3, -10, 1], [2.6, -6], [-2.6, -6]], CRIMSON, { R: 2 });
  for (const s of [-1, 1]) { d.limb([s * 9, -21], [s * 14, -12], 3.6, GINGER, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 14.4, -9.6, 3.8, 3.8, GINGER); d.dot(s * 13, -13.6, 5, 1, W); }
  // A spoon
  d.limb([15, -10], [17, -24], 1.1, WOOD); d.blob(17.4, -27, 2.8, 3.6, WOOD, { bias: 0.08 });
  d.blob(0, y, 13.4, 11.6, GINGER, { R: 10, bias: 0.04 });
  eyes2(d, [[-5.8, y + 0.4], [5.8, y + 0.4]], face); d.dot(-9.6, y + 4.6, 3, 2, 0xf88c80); d.dot(9.6, y + 4.6, 3, 2, 0xf88c80); spot(d, 0, y + 3, 1.5, BERRY);
  if (face === 'talk') { d.dot(0, y + 7.4, 5, 3, DARK); d.dot(0, y + 8, 3, 1, 0xf47c80); } else d.q.p.path([[-4, y + 6], [-2, y + 7.6], [2, y + 7.6], [4, y + 6]].map((v) => d.at(v).map(Math.round)), W);
  d.q.p.path([[-11, y - 4], [-8, y - 6.4], [-5, y - 4.4], [-2, y - 7], [2, y - 4.6], [5, y - 7], [8, y - 4.4], [11, y - 5]].map((v) => d.at(v).map(Math.round)), W);
  for (const [x, v, r] of [[-7, y - 13.6, 5], [7, y - 13.6, 5], [0, y - 15.6, 6]]) d.blob(x, v, r, r * 0.92, FUR, { R: 5 }); d.q.S(d.q.M().rect(d.cx - 8, Math.round(d.foot + (y - 13) * d.k), 16, 6), FUR, { R: 3 }); d.dot(0, y - 8, 18, 1, 0xe03048);
  d.blob(-3, y - 10.6, 3, 1.7, LEAF, { rot: 0.4, w: 0 }); d.blob(3, y - 10.6, 3, 1.7, LEAF, { rot: -0.4, w: 0 }); d.dot(0, y - 10.6, 2, 2, BERRY);
  return d.p;
}
/** An elf at a table: only what shows above the cloth matters. */
function elf(col, hair, { face = 'open' } = {}) {
  const d = stand(), y = -22;
  for (const s of [-1, 1]) d.blob(s * 3.4, -2, 3, 2.2, BARK);
  d.form([[-4.6, -15], [4.6, -15], [7, -5], [0, -3], [-7, -5]], col, { R: 6 }); d.dot(0, -9, 12, 2, 0x3c2018); d.dot(0, -9, 3, 3, 0xffd040); for (const s of [-1, 1]) { d.limb([s * 5, -13], [s * 7.4, -8], 2, col); d.blob(s * 7, -6.6, 2, 2, PEACH); }
  for (const s of [-1, 1]) d.form([[s * 7, y - 2], [s * 13, y - 5, 1], [s * 8, y + 3]], PEACH, { R: 2 });
  d.blob(0, y, 8.8, 7.8, PEACH, { R: 7, bias: 0.12 }); eyes2(d, [[-3.6, y + 1], [3.6, y + 1]], face); d.dot(-6, y + 4, 2, 1, 0xf88c94); d.dot(6, y + 4, 2, 1, 0xf88c94); if (face === 'talk') d.dot(0, y + 5, 3, 2, DARK); else d.dot(0, y + 5, 3, 1, 0xb04050);
  d.form([[-8.6, y + 2, 1], [-9, y - 4], [0, y - 7], [9, y - 4], [8.6, y + 2, 1], [5, y - 3], [0, y - 2], [-5, y - 3]], hair, { R: 3 });
  d.form([[-9, y - 4], [-6, y - 11], [2, y - 17], [9, y - 14], [6, y - 11], [9, y - 4]], col, { R: 6 }); d.band([[-9, y - 4], [0, y - 5.6], [9, y - 4]], 1.8, FUR); d.blob(10, y - 13, 2.2, 2.2, GOLD);
  return d.p;
}
const at2 = (q, X, Y) => (l) => l.map(([x, y, z]) => (z ? [X + x * q.k, Y + y * q.k, 1] : [X + x * q.k, Y + y * q.k]));
function portrait(who, face) {
  const q = pen(FACE, FACE, { k: 1.06 }), k = q.k, X = 29, Y = 32, B = (x, y, rx, ry, col, o = {}) => q.S(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k, o.rot ?? 0), col, { R: Math.min(rx, ry), ...o }), dark = (x, y, rx, ry, c = DARK, r = 0) => q.p.fill(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k, r), c), at = at2(q, X, Y), F = (pts, col, o) => q.S(q.shape(at(pts)), col, { R: 5, ...o }), L = (pts, r, col, o) => q.S(q.M().stroke(q.path(at(pts)), r * k), col, { R: r, ...o }), line = (pts, c) => q.p.path(at(pts).map((v) => v.map(Math.round)), c);
  const see = (x, y, rx = 3.6, ry = 4.8) => { for (const s of [-1, 1]) { if (face === 'blink') dark(s * x, y + 1, rx, 1); else { dark(s * x, y, rx, ry); dark(s * x - 1.1, y - 2, 1.5, 1.7, 0xffffff); dark(s * x + 1.2, y + 2.4, 0.9, 0.9, 0xe8f0ff); } } };
  if (who === 'walrus') {
    L([[-18, 22], [0, 27], [18, 22]], 6, YELLOW); B(0, 2, 23, 19, WALRUS, { R: 17 }); see(10.4, -2); for (const s of [-1, 1]) dark(s * 17.4, 5, 3.4, 2.2, 0xf49890);
    for (const s of [-1, 1]) F([[s * 4, 12, 1], [s * 9, 12, 1], [s * 7.4, 26, 1]], FUR, { R: 3 }); if (face === 'talk') { dark(0, 17, 4, 3.4); dark(0, 18.4, 2.4, 1.6, 0xf47c80); }
    for (const s of [-1, 1]) F([[0, 5], [s * 10, 3], [s * 19, 9], [s * 25, 17, 1], [s * 16, 17], [s * 7, 15], [0, 12]], CANVAS, { R: 7, bias: 0.08 }); for (const s of [-1, 1]) for (const v of [0, 1]) line([[s * 5, 9 + v * 3], [s * 13, 9 + v * 3.4]], 0xc8bca8);
    B(0, 5, 5, 3.4, BLACK); dark(-1.6, 4, 1.2, 0.9, 0xd0d8f8);
    F([[-16, -11], [-14, -23], [0, -29], [14, -23], [16, -11], [0, -9]], YELLOW, { R: 11 }); F([[-26, -5], [-17, -13], [0, -16], [17, -13], [26, -5], [16, -8], [0, -10], [-16, -8]], YELLOW, { R: 4, bias: 0.06 }); B(0, -20, 4, 4, CRIMSON); dark(0, -20, 1.6, 1.6, 0xfff4f0);
  } else if (who === 'cook') {
    F([[-15, 21], [0, 18], [15, 21], [18, 30, 1], [-18, 30, 1]], FUR); B(0, 3, 22, 19, GINGER, { R: 17, bias: 0.05 }); see(9.4, 2); for (const s of [-1, 1]) dark(s * 15.6, 10, 3.6, 2.4, 0xf88c80); B(0, 8, 2.8, 2.6, CRIMSON); dark(-0.9, 7.2, 0.8, 0.8, 0xffffff);
    if (face === 'talk') { dark(0, 15, 4.6, 3.4); dark(0, 16.6, 2.8, 1.6, 0xf47c80); } else for (const v of [0, 1]) line([[-7, 12 + v], [-4, 15 + v], [0, 16 + v], [4, 15 + v], [7, 12 + v]], 0xfffaf4);
    for (const v of [0, 1]) line([[-19, -4 + v], [-14, -9 + v], [-9, -5 + v], [-4, -10 + v], [1, -5 + v], [6, -10 + v], [11, -5 + v], [16, -9 + v], [20, -5 + v]], 0xfffaf4);
    for (const [x, y, r] of [[-12, -21, 8], [12, -21, 8], [0, -24, 9.6]]) B(x, y, r, r * 0.86, FUR, { R: 7 }); F([[-15, -20, 1], [15, -20, 1], [16, -9], [0, -11.4], [-16, -9]], FUR, { R: 4 }); line([[-15, -11], [0, -13], [15, -11]], 0xe03048); B(-5, -16, 5, 2.6, LEAF, { rot: 0.4 }); B(5, -16, 5, 2.6, LEAF, { rot: -0.4 }); B(0, -16, 2.4, 2.4, CRIMSON);
  } else {
    const [col, hair] = who === 'pip' ? [LEAF, BRICK] : [ROSE, YELLOW]; F([[-13, 20], [0, 17], [13, 20], [17, 30, 1], [-17, 30, 1]], col); for (const s of [-1, 1]) F([[s * 15, 0], [s * 27, -7, 1], [s * 17, 11]], PEACH, { R: 3 });
    B(0, 5, 18, 15.6, PEACH, { R: 14, bias: 0.12 }); see(7.4, 5, 3.4, 4.8); for (const s of [-1, 1]) dark(s * 12.4, 12, 3, 2, 0xffa8a8); if (face === 'talk') { dark(0, 15, 3.6, 3); dark(0, 16.2, 2.2, 1.4, 0xf47c80); } else line([[-3.6, 14], [0, 15.6], [3.6, 14]], DARK);
    F([[-18, 9, 1], [-19, -5], [0, -12], [19, -5], [18, 9, 1], [13, -2], [6, 1, 1], [1, -4], [-6, 1, 1], [-13, -2]], hair, { R: 6 }); F([[-18, -5], [-13, -18], [2, -30], [18, -25], [12, -19], [18, -5], [0, -9]], col, { R: 10 }); L([[-18, -5], [0, -9], [18, -5]], 3.2, FUR); B(19, -24, 4, 4, GOLD);
  }
  return q.p;
}

// --- Everything with fins --------------------------------------------------------------------------------------------
/** A fish swimming to the left, in a square of twenty. */
function swimmer(d, col, { long = 8, high = 4.6, fin = col, eye = -4.6 } = {}) {
  d.form([[long - 2.4, 0], [long + 1.4, -4.4, 1], [long + 0.4, 0], [long + 1.4, 4.4, 1]], fin, { R: 2 }); d.form([[-1.4, -high + 0.4], [1.8, -high - 3, 1], [3.6, -high + 1.4]], fin, { R: 2 });
  const m = d.q.shape([[-long, 0.4], [-long * 0.5, -high * 0.9], [long * 0.1, -high], [long - 1.6, -1], [long - 1.6, 1.2], [long * 0.1, high], [-long * 0.5, high * 0.86]].map(d.at)); d.q.S(m, col, { R: 4 }); return { m, eye: () => { d.dot(eye, -0.8, 3, 3, 0xffffff); d.dot(eye, -0.8, 2, 2, INK); } };
}
const FISH = {
  trout: (d) => { const s = swimmer(d, FUR, { fin: CRIMSON }); d.q.p.fill(s.m, (x, y) => (x > 8 && (x + (y >> 1)) % 4 < 2 ? 0xe03048 : -1)); s.eye(); },
  ginger: (d) => { const s = swimmer(d, GINGER, { high: 5.4 }); d.q.p.path([[9, 6], [11, 8], [9, 10], [11, 12], [9, 14]], 0xfffaf4); d.q.p.path([[13, 7], [15, 9], [13, 11], [15, 12]], 0xfffaf4); s.eye(); },
  bauble: (d) => { d.dot(0.6, -8, 4, 3, INK); d.dot(0.6, -7.4, 2, 2, 0xffc838); d.form([[6, 0], [9.4, -3.4, 1], [8.6, 0], [9.4, 3.4, 1]], GOLD, { R: 2 }); d.blob(0, 0.8, 7, 6.6, CRIMSON, { R: 6 }); d.dot(0.4, 2.4, 13, 2, 0xffd848); for (const x of [-4, 0, 4]) d.dot(x, 2.4, 2, 2, 0xffffff); d.dot(-3.4, -1.4, 3, 3, 0xffffff); d.dot(-3.8, -1.2, 2, 2, INK); d.dot(2.6, -3, 2, 1, 0xffd0c8); },
  star: (d, q) => { const s = swimmer(d, ROYAL, { long: 8, high: 4.4, fin: GOLD }); for (const [x, y] of [[9, 8], [13, 11], [12, 7], [8, 12]]) { q.p.set(x, y - 1, 0xfff4b0); q.p.rect(x - 1, y, 3, 1, 0xfff4b0); q.p.set(x, y + 1, 0xfff4b0); } s.eye(); },
  lantern: (d, q) => { const s = swimmer(d, PLUM, { high: 5.6, long: 7.4 }); q.p.path([[7, 5], [5, 2], [2, 3]], INK); q.p.fill(q.M().ellipse(2.6, 5, 2.6), INK).fill(q.M().ellipse(2.6, 5, 1.8), 0xffe878); q.p.set(2, 4, 0xffffff); s.eye(); q.p.rect(4, 13, 4, 1, 0xffffff); },
  gold: (d) => { const s = swimmer(d, GOLD, { long: 8, high: 4.2 }); d.form([[-5, -4.4, 1], [-6.4, -8.6, 1], [-3.4, -6.6, 1], [-1.6, -9.4, 1], [0, -6.6, 1], [2.4, -8.4, 1], [1.6, -4.4, 1]], CRIMSON, { R: 2 }); s.eye(); },
  herring: (d) => { const s = swimmer(d, STEEL, { long: 8, high: 3.8 }); s.eye(); d.form([[-7.4, -3], [-5, -8], [0.6, -7.4], [-1.4, -3.4]], CRIMSON, { R: 2 }); d.band([[-7.8, -3], [-1, -3.6]], 1.1, FUR); d.blob(1.6, -7, 1.7, 1.7, FUR); },
  flake: (d, q) => { d.form([[2, 1], [9, 4, 1], [6.6, 6], [5, 9, 1], [1, 3]], ICE, { R: 2 }); d.form([[-8.4, 0], [-1, -8], [8, -3.4], [5, 5], [-2, 7.6]], ICE, { R: 6 }); for (const [a, b] of [[4, 0], [0, 4], [3, 3], [-3, 3]]) q.p.line(9.5 - a, 9.5 - b, 9.5 + a, 9.5 + b, 0x4890d8); d.dot(-5, -1.6, 2, 2, INK); d.dot(-2.6, -4.2, 2, 2, INK); },
  nut: (d) => { for (const s of [-1, 1]) { d.limb([s * 4, 3], [s * 8, 7], 1, CRIMSON); d.limb([s * 5, 2], [s * 9, 3], 1, CRIMSON); d.limb([s * 5, 0], [s * 7.6, -4], 1.2, CRIMSON); d.blob(s * 7.4, -5.6, 2.4, 2.4, CRIMSON); } d.blob(0, 2, 6.4, 4.8, CRIMSON, { R: 4 }); d.dot(0, 3.6, 8, 3, 0xffffff); for (const x of [-2.4, 0, 2.4]) d.dot(x, 3.6, 1, 3, INK); d.dot(-2, -0.4, 2, 2, INK); d.dot(2.6, -0.4, 2, 2, INK); d.q.S(d.q.M().rect(6, 1, 8, 7), ROYAL, { R: 3 }); d.dot(0, -3, 8, 2, 0xffd040); },
  horse: (d) => { d.band([[1, -3], [3, 2], [1.6, 6], [-1.4, 7.4], [-2.4, 5.4]], 2.2, GOLD); d.blob(-0.4, -3.6, 3.6, 3.2, GOLD); d.limb([-3, -2.6], [-6.6, -1.6], 1.4, GOLD); d.form([[4.4, -1], [8, 0, 1], [4.6, 3]], ROSE, { R: 2 }); for (const [a, b] of [[-1, -6], [2, -6]]) { d.q.p.path([[10 + a, 10 + b], [10 + a * 1.4, 7 + b], [9 + a * 2, 6 + b]], 0x74381c); d.q.p.set(11 + a * 1.4, 7 + b, 0x74381c); } d.dot(-6.6, -1.6, 2, 2, 0xe83040); d.dot(-1.4, -4, 2, 2, INK); },
};
const ICONS = {
  ...Object.fromEntries(Object.entries(FISH).map(([k, f]) => [k, () => icon(f)])),
  mystery: () => icon((d) => { swimmer(d, ramp([0x1c1840, 0x383068, 0x544c90], 5), { high: 5.4 }); for (const [x, y, w, h] of [[-2, -4, 4, 1], [-3, -3, 1, 2], [1, -3, 1, 2], [0, -1, 1, 1], [-1, 0, 1, 2], [-1, 3, 1, 1]]) d.q.p.rect(10 + x, 10 + y, w, h, 0xffffff); }),
  sock: () => icon((d) => { d.form([[-4, -7, 1], [3, -7, 1], [3, 1], [7.4, 3.4], [6.6, 7.4], [-1, 7], [-4.4, 3]], CRIMSON, { R: 4 }); d.form([[-5, -8, 1], [4, -8, 1], [4, -4.4, 1], [-5, -4.4, 1]], FUR, { R: 2 }); d.dot(4.6, 5, 3, 3, 0xfff4f0); d.dot(-1, 0, 2, 2, 0xffd040); }),
  rod: () => rodIcon(WOOD, 0xe03048), rod2: () => rodIcon(GOLD, 0x3c70d8),
  bait: () => icon((d) => { d.form([[-6, 7], [-7, 0], [-4, -4], [4, -4], [7, 0], [6, 7]], CANVAS, { R: 6 }); d.band([[-4.4, -4], [4.4, -4]], 1.2, CRIMSON); for (const [x, y] of [[-3, 1], [2, 3], [0, -1], [4, 0], [-2, 5]]) d.blob(x, y, 1.6, 1.4, GINGER, { w: 0 }); d.form([[-5, -5], [-3, -8.4], [3, -8.4], [5, -5]], CANVAS, { R: 3 }); }),
  cocoa: () => icon((d) => { d.q.S(d.q.M().ellipse(16, 11, 3.4, 3.8).sub(d.q.M().ellipse(16, 11, 1.6, 2)), CRIMSON, { R: 2 }); d.form([[-7, -3, 1], [5, -3, 1], [4, 7], [-6, 7]], CRIMSON, { R: 5 }); d.dot(-1, 2, 10, 2, 0xfff4f0); d.blob(-1, -3, 6, 2.2, GINGER, { bias: -0.2 }); for (const [x, y] of [[-3, -4], [1, -4.6], [-1, -2.6]]) d.blob(x, y, 1.8, 1.5, FUR); }),
  pudding: () => icon((d) => { d.blob(0, 6.4, 8.4, 2.2, FUR); d.form([[-6.6, 5.4], [-6, -1], [0, -5.4], [6, -1], [6.6, 5.4]], YELLOW, { R: 5 }); d.form([[-5.6, -0.6], [0, -6], [5.6, -0.6], [3.4, 1.4], [1, -0.6], [-1.4, 2], [-3.6, -0.4]], FUR, { R: 3 }); d.blob(-2.4, -6, 2.6, 1.4, LEAF); d.blob(2.4, -6, 2.6, 1.4, LEAF); d.blob(0, -6.6, 1.7, 1.7, CRIMSON); }),
};
const rodIcon = (col, float) => icon((d, q) => { q.S(q.M().capsule(3.4, 16.6, 1.6, 15.6, 3.4, 0.7), col, { R: 2 }); q.p.path([[15, 3], [17, 7], [16, 12]], 0xf4f8ff); q.p.fill(q.M().ellipse(16, 13.6, 2.2), INK).fill(q.M().ellipse(16, 13.6, 1.4), float); q.p.set(16, 13, 0xffffff); q.S(q.M().ellipse(7.4, 14.4, 2.2), STEEL, { R: 2 }); });
export const FISHES = Object.keys(FISH);
export { GINGER, YELLOW, BRICK, snowcap, chimney, rodIcon, mat, hall, porthole, garland }; // the stable is built out of the same things

/** Something woven, so nothing shines. */
function mat(q, x, y, rx, ry, cols) { q.p.fill(q.M().ellipse(x, y, rx + 1, ry + 1), INK); for (const [k, c] of cols) q.p.fill(q.M().ellipse(x, y, rx - k, ry - k * 0.7), (a, b) => mix(c, 0x1c1030, clamp((b - y) / ry, 0, 1) * 0.12 + (noise(a / 3, b / 2, 5) > 0.62 ? 0.07 : 0))); }

// --- Indoors ------------------------------------------------------------------------------------------------------------
export const SHOP = { w: 15, h: 11 }, INN = { w: 18, h: 13 }, TANK = { x: 176, y: 14, w: 108, h: 44 };
/** Floor boards, the wall over them and the way out at the bottom; `skin` paints the wall. */
function hall({ w: tw, h: th }, skin, boards, rim, door = 1) {
  const w = tw * T, h = th * T, q = pen(w, h), { p, M } = q, lo = (th - 1) * T;
  p.rect(0, 0, w, h, 0x0c1030); q.S(M().rect(6, 2, w - 12, lo + 4), rim, { R: 8 });
  p.fill(M().rect(14, 8, w - 28, 52), skin);
  p.fill(M().rect(14, 60, w - 28, lo - 66), (x, y) => { const k = Math.floor((y - 60) / 9), e = (y - 60) % 9; return e === 8 || (x + k * 41) % 64 === 0 ? boards[0] : pick(boards.slice(1), 1.4 + (noise(x / 18, k * 5, 5) - 0.5) * 3 + bayer(x, y) * 0.5 + (e === 0 ? 0.5 : 0)); });
  p.rect(14, 58, w - 28, 4, rim[2]); for (let y = 0; y < 5; y++) p.rect(14, 62 + y, w - 28, 1, 0x1c1020, 90 - y * 18);
  const D = door * T + 2; p.rect(w / 2 - D / 2, lo - 8, D, 28, 0x243054); for (const s of [-1, 1]) q.S(M().rect(Math.round(w / 2 + (s * (D + 4)) / 2 - 2), lo - 8, 4, 28), rim, { R: 2 }); p.rect(w / 2 - D / 2 + 2, lo - 12, D - 4, 12, 0xc04050).rect(w / 2 - D / 2 + 3, lo - 11, D - 6, 10, 0xe06070).rect(w / 2 - D / 2 + 1, lo, D - 2, 20, 0xb8d8f4);
  return q;
}
/** Holes for the sky, put in last. */
const porthole = (q, x, y, r, ring) => { const { p, M } = q; q.S(M().ellipse(x, y, r + 4), ring, { R: 4 }); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (Math.hypot(i + 0.5 - x, j + 0.5 - y) < r) p.d[(j * p.w + i) * 4 + 3] = 0; p.rect(x - 1, y - r, 2, r * 2, ring[4]).rect(x - r, y - 1, r * 2, 2, ring[4]); };
const garland = (q, x0, x1, y, n, deep = 9) => { const rope = []; for (let x = x0; x <= x1; x += 2) rope.push([x, y + Math.abs(Math.sin(((x - x0) / (x1 - x0)) * Math.PI * n)) * deep]); q.S(q.M().stroke(rope, 1.9), LEAF, { R: 2 }); rope.forEach(([x, v], i) => { if (i % 8 === 4) q.p.fill(q.M().ellipse(x, v + 1.6, 2.4), INK).fill(q.M().ellipse(x, v + 1.6, 1.6), [0xff4850, 0xffd040, 0x50b8ff, 0xff90d0][(i >> 3) % 4]); }); };
function shopRoom() {
  const q = hall(SHOP, (x, y) => { const e = (y - 8) % 10; return e === 9 ? 0x1c4450 : pick([0x2c6c74, 0x3c848c, 0x509ca0], 1.4 + (noise(x / 12, Math.floor((y - 8) / 10) * 4, 6) - 0.5) * 2.4 + (e === 0 ? 0.8 : 0)); }, [0x6c4428, 0x98683c, 0xac7848, 0xc08c58], WOOD), { p, M } = q;
  garland(q, 18, 168, 9, 4, 7);
  // Shelves full of reels, floats and jars behind the bar
  for (const y of [30, 48]) { q.S(M().rect(66, y, 92, 4), WOOD, { R: 2 }); for (let i = 0; i < 9; i++) { const x = 72 + i * 10, k = (i + y) % 4; if (k === 0) { q.S(M().ellipse(x, y - 5, 3.6), STEEL, { R: 2 }); p.fill(M().ellipse(x, y - 5, 1.2), 0xe03048); } else if (k === 1) { q.S(M().rect(x - 3, y - 9, 7, 9), MINT, { R: 3 }); p.rect(x - 3, y - 9, 7, 2, 0xffd040); } else if (k === 2) { p.fill(M().ellipse(x, y - 4, 3.6), INK).fill(M().ellipse(x, y - 4, 2.8), 0xffffff); p.rect(x - 2, y - 7, 5, 3, 0xe03048); } else q.S(M().rect(x - 3, y - 7, 6, 7), GINGER, { R: 2 }); } }
  // The tank: empty here, whoever has been caught swims in it later
  const { x, y, w, h } = TANK; q.S(M().rect(x - 5, y - 5, w + 10, h + 28), WOOD, { R: 5 }); p.fill(M().rect(x, y, w, h), (a, b) => pick([0x2c74b8, 0x3c90cc, 0x58acdc, 0x84cce8], 3.4 - ((b - y) / h) * 3 + bayer(a, b))); for (let i = 0; i < w; i++) { const d = 5 + Math.round(1.6 * Math.sin(i * 0.2) + Math.sin(i * 0.47)); p.rect(x + i, y + h - d, 1, d, i % 5 ? 0xf4e0ac : 0xe0c48c); } for (const [a, n, c] of [[16, 5, 0x309850], [22, 4, 0x74cc68], [88, 5, 0x309850], [60, 3, 0x74cc68]]) for (let k = 0; k < n * 4; k++) p.rect(x + a + Math.round(Math.sin(k * 0.6) * 1.6), y + h - 6 - k, 2, 1, c); q.S(M().rect(x + 38, y + h - 15, 12, 11), CRIMSON, { R: 3 }); q.S(M().rect(x + 36, y + h - 18, 16, 4), FUR, { R: 2 }); p.rect(x + 42, y + h - 11, 4, 7, 0x3c0c2c);
  for (let k = 0; k < 4; k++) p.rect(x + 6 + k * 26, y + h + 9, 18, 8, 0x5c3420).rect(x + 7 + k * 26, y + h + 10, 16, 6, 0xffd060); // brass plates
  // A rug, some rope, a crate of ice in the corner
  mat(q, 150, 152, 62, 28, [[0, 0x3c68c8], [5, 0xf0f4ff], [8, 0x4c80dc], [24, 0x3c68c8]]); star(q, 150, 152, 13, 0);
  porthole(q, 40, 34, 11, GOLD);
  return q.p;
}
function innRoom() {
  const q = hall(INN, (x, y) => pick([0x94502c, 0xb06838, 0xc88048, 0xdc9c60], 1.7 + (noise(x / 6, y / 5, 8) - 0.5) * 2.6 + bayer(x, y) * 0.5), [0x5c2c24, 0x94483c, 0xa85848, 0xbc6c58], GINGER, 2), { p, M } = q, W = INN.w * T;
  for (let x = 14; x < W - 14; x++) { const y = 10 + Math.round(Math.abs(Math.sin(x * 0.13)) * 6); p.rect(x, 8, 1, y - 8, 0xfffaf4); p.set(x, y, 0xe0c8b0); p.rect(x, 52 - Math.round(Math.abs(Math.sin(x * 0.2)) * 3), 1, 2, 0xfffaf4); }
  garland(q, 20, W - 20, 16, 6, 8);
  // Shelves with pots and pies over the bar on the right
  for (const y of [38]) { q.S(M().rect(216, y, 118, 4), FUR, { R: 2 }); for (let i = 0; i < 9; i++) { const x = 224 + i * 13; if (i % 3 === 0) { q.S(M().ellipse(x, y - 4, 5.4, 4), STEEL, { R: 3 }); p.rect(x - 1, y - 10, 2, 2, INK); } else if (i % 3 === 1) q.S(M().rect(x - 3, y - 10, 7, 10), [ROSE, MINT, YELLOW][i % 3], { R: 3 }); else { q.S(M().ellipse(x, y - 3, 5, 3), GINGER, { R: 3 }); p.rect(x - 2, y - 5, 4, 1, 0xfffaf4); } } }
  // Rugs under the tables
  for (const [x, y, rx, ry] of [[100, 172, 66, 28], [280, 172, 66, 28]]) mat(q, x, y, rx, ry, [[0, 0x98283c], [6, 0xf4e0d0], [9, 0xb83c4c], [28, 0x98283c]]);
  porthole(q, 62, 34, 11, FUR); porthole(q, 188, 34, 11, FUR);
  return q.p;
}
/** The great oven, wide enough for a pudding for forty. */
function oven() { const d = stand(68, 76, 34, 72), { q } = d, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y); q.S(q.M().rect(X(-9), Y(-72), 18, 24), BRICK, { R: 5 }); d.form([[-30, 0, 1], [-30, -34], [-18, -50], [18, -50], [30, -34], [30, 0, 1]], BRICK, { R: 10, tex: (x, y) => ((y - Y(0)) % 7 === 0 || (x + Math.floor((y - Y(0)) / 7) * 5 + 100) % 11 === 0 ? -0.18 : 0) }); q.S(q.M().rect(X(-32), Y(-54), 64, 5), FUR, { R: 3 }); d.form([[-17, -3, 1], [-17, -22], [0, -34], [17, -22], [17, -3, 1]], BLACK, { R: 6, bias: -0.16 }); for (const [x, c] of [[-22, CRIMSON], [0, LEAF], [22, CRIMSON]]) { d.form([[x - 3, -49, 1], [x + 3, -49, 1], [x + 3, -40], [x + 6, -37], [x - 2, -37]], c, { R: 2 }); d.dot(x, -48, 8, 2, 0xffffff); } return d; }

export const riverSteps = [
  (a) => { a.stream = stream().canvas(); a.fall = fall().canvas(); for (const [k, f] of Object.entries(things)) a.town[k] = still(f()); a.town.ducks = [0, 1].map((i) => still(duck(i))); a.town.oven = still(oven()); },
  (a) => {
    const three = (f) => Object.fromEntries([['stand', {}], ['blink', { face: 'blink' }], ['talk', { face: 'talk' }]].map(([k, o]) => [k, f(o).canvas()]));
    a.keeper = { walrus: three(walrus), cook: three(cook), pip: three((o) => elf(LEAF, BRICK, o)), lili: three((o) => elf(ROSE, YELLOW, o)) };
    for (const who of Object.keys(a.keeper)) a.faces[who] = Object.fromEntries(['open', 'talk', 'blink'].map((f) => [f, portrait(who, f).canvas()]));
    for (const [k, f] of Object.entries(ICONS)) a.icons[k] = f().canvas();
    a.shadow = Object.fromEntries(FISHES.map((k) => { const p = icon(FISH[k]); return [k, p.map(() => 0x4c4488).canvas()]; })); // not caught yet
  },
  (a) => { a.halls = { shop: shopRoom().canvas(), inn: innRoom().canvas() }; },
];
