// Inside the castle: the great hall with its throne, a fire to sit by, a bar
// without a drop of anything strong, and everybody who likes to be there.
import { ramp, mix, bayer, noise, clamp } from '../core/pix.js';
import { INK, FUR, STEEL, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, pen, star } from './chibi.js';
import { stand, BIG, FACE } from './walkers.js';
import { T, BARK, ICE, LEAF, WOOD, PLUM, BERRY, ROYAL, pick, spot, icon, still } from './town.js';
import { YELLOW, BRICK, mat, garland } from './river.js';

const STONE = ramp([0x3a2c60, 0x64548c, 0x9888c0, 0xc8bce4, 0xeae0f8, 0xffffff], 10), CREAM = ramp([0x6c5848, 0xb8a084, 0xe8d8b8, 0xfcf4e0, 0xffffff], 8), COPPER = ramp([0x7c2c0c, 0xc05818, 0xf08c30, 0xffb860, 0xffe0a8], 8), COCOA = ramp([0x4a2418, 0x7c4428, 0xa8683c, 0xcc9058, 0xe8b884], 8), NIGHT = ramp([0x141430, 0x24244c, 0x3c3c70, 0x6468a0, 0xa4a8d8], 8), SILVER = ramp([0x5c6080, 0x9ca0bc, 0xd0d4e4, 0xf4f6fc, 0xffffff], 7), TEAL = ramp([0x10303c, 0x1c5460, 0x348088, 0x60acac, 0xa0d8d0, 0xe0f8f0], 9), PINK = ramp([0x8c2c5c, 0xd85c90, 0xf890b8, 0xffc0d8, 0xffe8f0], 8), OWL = ramp([0x5c4438, 0x94705c, 0xc8a890, 0xf0dcc8, 0xffffff], 8);
const DARK = 0x1c1020;
export const CASTLE = { w: 28, h: 17 };
/** Where the glass is, for the sky behind it: x, y, w and h. */
export const PANES = [[34, 20, 26, 56], [176, 20, 26, 56], [358, 20, 26, 56]];
/** Glass and bottles behind the bar, for the glitter on them. */
export const SHELF = { x: 404, y: 24, w: 130, h: 58 };

function court() {
  const w = CASTLE.w * T, h = CASTLE.h * T, q = pen(w, h), { p, M } = q, lo = (CASTLE.h - 1) * T, W = 98, mid = w / 2;
  p.rect(0, 0, w, h, 0x0c1030); q.S(M().rect(5, 1, w - 10, lo + 6), STONE, { R: 8 });
  // Walls: warm paper above, panels below, and a golden rail
  p.fill(M().rect(14, 8, w - 28, W - 8), (x, y) => { const d = (x + 6) % 24, e = (y + (Math.floor((x + 6) / 24) & 1) * 12) % 24, s = Math.abs(d - 12) + Math.abs(e - 12); return pick([0x5c2458, 0x7c3470, 0x964488, 0xac5a98], 1.5 + (s < 4 ? 1.2 : s === 11 ? 0.7 : 0) - (y < 22 ? (22 - y) * 0.06 : 0) + bayer(x, y) * 0.5); });
  p.fill(M().rect(14, 74, w - 28, W - 74), (x, y) => { const d = (x - 14) % 28; return d === 0 || d === 27 || y === 78 || y === 93 ? 0xb89c80 : pick([0xd8c4a8, 0xecdcc0, 0xf8ecd8], 1.6 + (y < 80 ? 0.6 : 0) + bayer(x, y) * 0.4); });
  p.rect(14, 71, w - 28, 4, 0xb87818).rect(14, 71, w - 28, 1, 0xffe890).rect(14, 72, w - 28, 1, 0xf0c040);
  // The floor: polished squares, with the light of the hall in them
  p.fill(M().rect(14, W, w - 28, lo - W - 6), (x, y) => { const u = Math.floor((x - mid + 600) / 20), v = Math.floor((y - W) / 14), odd = (u + v) & 1, a = (x - mid + 600) % 20, b = (y - W) % 14, shine = noise(x / 26, y / 20, 12) * 0.5 + (a + b < 7 ? 0.35 : 0); return a === 0 || b === 0 ? 0x8c7cb0 : odd ? pick([0xa898cc, 0xb8a8d8, 0xc8bce4], 0.8 + shine * 1.4 + bayer(x, y) * 0.5) : pick([0xe0d4ec, 0xeee6f6, 0xffffff], 0.8 + shine * 1.4 + bayer(x, y) * 0.5); });
  p.rect(14, W - 3, w - 28, 4, 0xb8a084).rect(14, W - 3, w - 28, 1, 0xfcf4e0); for (let y = 0; y < 7; y++) p.rect(14, W + 1 + y, w - 28, 1, 0x1c1020, 90 - y * 13);
  // The way out, four tiles wide
  const D = 4 * T + 2; p.rect(mid - D / 2, lo - 8, D, 28, 0x243054); for (const s of [-1, 1]) q.S(M().rect(Math.round(mid + (s * (D + 4)) / 2 - 2), lo - 8, 4, 28), GOLD, { R: 2 }); p.rect(mid - D / 2 + 1, lo, D - 2, 20, 0xb8d8f4);
  // A red carpet all the way, up two steps, to the throne
  for (const [a, y, e] of [[66, W, 34], [56, W, 24]]) q.S(M().ellipse(mid, y + e - 14, a, 16).or(M().rect(mid - a, y - 2, a * 2, e - 12)).and(M().rect(0, W, w, h)), STONE, { R: 4, bias: 0.14 });
  p.rect(mid - 26, W, 52, lo - W + 14, INK); p.fill(M().rect(mid - 25, W, 50, lo - W + 14), (x, y) => { const d = Math.abs(x - mid + 0.5); return d > 22 ? 0xffd040 : d > 20.5 ? 0xb8283c : noise(x / 3, y / 2, 5) > 0.6 ? 0xd84058 : 0xcc344c; }); for (let y = W + 34; y < lo; y += 38) { p.fill(M().poly([[mid, y - 7], [mid + 7, y], [mid, y + 7], [mid - 7, y]]), 0xffd040).fill(M().poly([[mid, y - 4], [mid + 4, y], [mid, y + 4], [mid - 4, y]]), 0xcc344c); }
  for (const [y, c] of [[W + 9, 0x8c1c30], [W + 19, 0x8c1c30]]) p.rect(mid - 25, y, 50, 2, c);
  // Two round rugs: one by the fire, one for dancing
  mat(q, 112, 196, 78, 34, [[0, 0x2c4c9c], [5, 0xffe08c], [8, 0x3c64bc], [30, 0xf4ecff], [33, 0x2c4c9c]]); star(q, 112, 196, 13, 0);
  // Curtains and the great round window over the throne
  q.S(M().ellipse(mid, 40, 31), GOLD, { R: 6 }); p.fill(M().ellipse(mid, 40, 26), INK); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, c = [0xff6880, 0xffd050, 0x70d0ff, 0xb088ff, 0x70e0a0, 0xffa060][k % 6]; p.fill(M().ellipse(mid + Math.cos(a) * 19, 40 + Math.sin(a) * 19, 4.4), (x, y) => (x + y < mid + 40 + Math.cos(a) * 19 + Math.sin(a) * 19 - 2 ? mix(c, 0xffffff, 0.5) : c)); } for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + 0.26; p.fill(M().ellipse(mid + Math.cos(a) * 9.6, 40 + Math.sin(a) * 9.6, 4), [0xffffff, 0xffe8a0][k % 2]); } star(q, mid, 40, 6, 0);
  for (const s of [-1, 1]) { const x = mid + s * 50; q.S(q.shape([[x - 10, 8, 1], [x + 10, 8, 1], [x + 10, 68, 1], [x, 60, 1], [x - 10, 68, 1]]), s < 0 ? CRIMSON : ROYAL, { R: 5 }); p.rect(x - 12, 8, 24, 3, 0xffd040); star(q, x, 34, 7, 0); p.rect(x - 8, 51, 16, 1, 0xffd040); }
  // Tall windows, cut out for the sky, with drapes
  for (const [x, y, ww, hh] of PANES) {
    const cx = x + ww / 2, form = (m) => q.shape([[x - m, y + hh + m, 1], [x - m, y + ww / 2], [cx, y - m], [x + ww + m, y + ww / 2], [x + ww + m, y + hh + m, 1]]); q.S(form(4), GOLD, { R: 4 }); const hole = form(0);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (hole.a[j * p.w + i]) p.d[(j * p.w + i) * 4 + 3] = 0;
    p.rect(cx - 1, y, 2, hh, 0xf0c040).rect(x, y + 24, ww, 2, 0xf0c040).rect(x, y + 42, ww, 1, 0xf0c040);
    for (const s of [-1, 1]) q.S(q.shape([[cx + s * 25, y - 8, 1], [cx + s * 8, y - 8, 1], [cx + s * 12, y + 14], [cx + s * 19, y + 34], [cx + s * 17, y + hh + 9, 1], [cx + s * 26, y + hh + 9, 1]]), CRIMSON, { R: 5, tex: (a) => Math.sin(a * 1.1) * 0.12 }); q.S(M().rect(cx - 28, y - 11, 56, 6), GOLD, { R: 3 });
  }
  // Behind the bar: a mirror and every colour there is
  q.S(M().rect(SHELF.x - 6, SHELF.y - 8, SHELF.w + 12, SHELF.h + 16), WOOD, { R: 5 }); p.fill(M().rect(SHELF.x, SHELF.y - 2, SHELF.w, SHELF.h + 2), (x, y) => pick([0x342848, 0x4c3c6c, 0x685490, 0x8c78b4], 1.2 + ((x + y) % 46 < 9 ? 1.1 : 0) + bayer(x, y) * 0.4));
  for (const [r, y] of [[0, 42], [1, 62], [2, 82]]) { q.S(M().rect(SHELF.x, y, SHELF.w, 4), WOOD, { R: 2, bias: 0.12 }); for (let i = 0; i < 12; i++) { const x = Math.round(SHELF.x + 7 + i * 10.6), c = [0xff5878, 0xffb038, 0xffe860, 0x58d870, 0x50b8ff, 0xb078ff, 0xff90d0][(i * 3 + r * 2) % 7], k = (i + r) % 3, H = k ? 9 : 12; p.fill(M().rect(x - 4, y - H, 8, H).or(M().rect(x - 2, y - H - 5, 4, 6)), INK); p.fill(M().rect(x - 3, y - H + 1, 6, H - 1), (a, b) => (b - y + H < 4 ? mix(c, 0xffffff, 0.7) : a < x - 1 ? mix(c, 0xffffff, 0.45) : c)); p.rect(x - 1, y - H - 4, 2, 4, 0xf8ecd8); if (k === 1) p.rect(x - 3, y - 5, 6, 3, 0xfff8e8); } }
  q.S(M().rect(SHELF.x + 30, 4, 70, 14), CREAM, { R: 4 }); for (let i = 0; i < 5; i++) star(q, SHELF.x + 41 + i * 12, 11, i === 2 ? 5 : 3.4, 0);
  garland(q, 66, 172, 13, 4, 8); garland(q, 394, 540, 21, 1, 0);
  return p;
}

// --- Furniture -----------------------------------------------------------------------------------------------------------
const things = {
  /** White marble with a garland wound round it. */
  pillar: () => { const d = stand(44, 132, 22, 124), { q } = d; d.form([[-13, 0, 1], [-13, -7, 1], [13, -7, 1], [13, 0, 1]], STONE, { R: 3, bias: 0.05 }); q.S(q.M().rect(12, 20, 20, 98), STONE, { R: 11, tex: (x) => ((x - 12) % 5 === 0 ? -0.13 : 0) }); d.form([[-12, -101, 1], [-15, -112, 1], [15, -112, 1], [12, -101, 1]], GOLD, { R: 4 }); d.form([[-17, -112, 1], [-17, -118, 1], [17, -118, 1], [17, -112, 1]], STONE, { R: 3, bias: 0.1 }); for (let k = 0; k < 4; k++) { const y = -18 - k * 22; d.band([[-11, y], [-3, y - 9], [4, y - 12], [11, y - 17]], 2.6, LEAF); spot(d, -5, y - 7, 1.8, [BERRY, 0xffd040, 0x50b8ff][k % 3]); spot(d, 6, y - 13, 1.8, [0xffd040, 0xff90d0, BERRY][k % 3]); } d.dot(0, -10, 21, 2, 0xffd040); return d; },
  /** For anybody who dares. */
  throne: () => {
    const d = stand(84, 104, 42, 96), { q } = d; for (const s of [-1, 1]) { d.limb([s * 25, 0], [s * 25, -58], 3.4, GOLD); d.blob(s * 25, -63, 5, 5, GOLD); }
    d.form([[-23, -10, 1], [-23, -58], [-18, -74], [0, -84], [18, -74], [23, -58], [23, -10, 1]], GOLD, { R: 6 }); d.form([[-17, -18, 1], [-17, -56], [-12, -68], [0, -75], [12, -68], [17, -56], [17, -18, 1]], CRIMSON, { R: 8 }); for (const [x, y] of [[-8, -60], [8, -60], [0, -50], [-8, -40], [8, -40]]) d.dot(x, y, 2, 2, 0xffd848);
    d.form([[-27, -8, 1], [-24, -26, 1], [24, -26, 1], [27, -8, 1]], CRIMSON, { R: 7, bias: 0.07 }); q.S(q.M().rect(14, 84, 56, 9), GOLD, { R: 4 }); for (const s of [-1, 1]) { d.limb([s * 25, -10], [s * 25, -34], 3.6, GOLD); d.blob(s * 25, -36, 5.4, 4, CRIMSON); d.limb([s * 24, 0], [s * 24, -6], 3, GOLD); }
    d.form([[-10, -83, 1], [-13, -96, 1], [-5, -90, 1], [0, -99, 1], [5, -90, 1], [13, -96, 1], [10, -83, 1]], GOLD, { R: 4, bias: 0.08 }); for (const [x, y, c] of [[-12, -96, BERRY], [0, -98, 0x50b8ff], [12, -96, BERRY]]) spot(d, x, y, 1.8, c); d.blob(0, -88, 2, 2, CRIMSON); return d;
  },
  /** Wide enough to roast chestnuts for a whole town. */
  fireplace: () => {
    const d = stand(112, 112, 56, 104), { q } = d, X = (x) => d.cx + x, Y = (y) => d.foot + y; q.S(q.M().rect(X(-30), Y(-102), 60, 48), STONE, { R: 7, bias: -0.04 }); d.form([[-46, 0, 1], [-46, -54, 1], [46, -54, 1], [46, 0, 1]], STONE, { R: 9, tex: (x, y) => ((y - Y(0)) % 9 === 0 || (x + (Math.floor((y - Y(0)) / 9) & 1) * 8 + 300) % 16 === 0 ? -0.1 : 0) });
    d.form([[-29, -2, 1], [-29, -28], [-16, -41], [0, -44], [16, -41], [29, -28], [29, -2, 1]], BLACK, { R: 6, bias: -0.16 }); d.form([[-52, -53, 1], [-52, -61, 1], [52, -61, 1], [52, -53, 1]], GOLD, { R: 4 });
    star(q, X(0), Y(-82), 13, 0); for (const [x, c] of [[-38, CRIMSON], [-20, LEAF], [20, ROYAL], [38, CRIMSON]]) { d.form([[x - 4, -52, 1], [x + 4, -52, 1], [x + 4, -40], [x + 8, -36], [x - 3, -35]], c, { R: 3 }); d.dot(x, -51, 10, 3, 0xffffff); }
    for (const [x, c] of [[-42, 0xffd848], [42, 0xffd848]]) { d.limb([x, -61], [x, -70], 1.8, CREAM); d.dot(x, -73, 2, 4, c); } for (const x of [-10, 10]) d.blob(x, -5, 8, 3, BARK); return d;
  },
  /** A long sofa, soft as snow. */
  sofa: () => { const d = stand(76, 48, 38, 42); d.form([[-31, -8, 1], [-32, -28], [-26, -35], [0, -37], [26, -35], [32, -28], [31, -8, 1]], PLUM, { R: 8 }); for (const x of [-16, 0, 16]) d.dot(x, -26, 2, 2, 0xffd848); d.form([[-28, -5, 1], [-28, -17], [28, -17], [28, -5, 1]], PLUM, { R: 6, bias: 0.12 }); d.dot(0, -11, 1, 11, 0x3c1c54); for (const s of [-1, 1]) { d.form([[s * 26, -1, 1], [s * 26, -20], [s * 31, -24], [s * 36, -19], [s * 35, -1, 1]], PLUM, { R: 5, bias: 0.05 }); d.dot(s * 31, -1, 8, 2, 0xffd040); } d.blob(-19, -21, 7, 6, YELLOW, { rot: -0.3 }); d.blob(20, -21, 7, 6, ROSE, { rot: 0.3 }); return d; },
  /** The bar. */
  bar: () => {
    const d = stand(168, 60, 84, 55), { q } = d; q.S(q.M().rect(4, 27, 160, 27), WOOD, { R: 5, bias: -0.04 }); for (let i = 0; i < 6; i++) { const x = 10 + i * 25.6; q.S(q.M().rect(Math.round(x), 32, 20, 17), PLUM, { R: 3 }); star(q, x + 10, 40.5, 5, 0); } q.S(q.M().rect(4, 50, 160, 4), GOLD, { R: 2 }); q.S(q.M().rect(0, 19, 168, 9), STONE, { R: 4, bias: 0.08 }); q.p.rect(1, 27, 166, 1, 0xffd040);
    for (const [x, c, u] of [[14, 0xff78b0, 0], [150, 0x70d0ff, 1], [132, 0xffc040, 2]]) { q.p.fill(q.shape([[x - 6, 6, 1], [x + 6, 6, 1], [x + 3, 19, 1], [x - 3, 19, 1]]), INK).fill(q.shape([[x - 5, 7, 1], [x + 5, 7, 1], [x + 2, 18, 1], [x - 2, 18, 1]]), c); q.p.rect(x - 4, 8, 2, 7, 0xffffff); if (u === 0) { q.p.line(x + 1, 7, x + 6, 0, 0xe03048); } else if (u === 1) q.p.fill(q.M().ellipse(x + 5, 6, 3), 0xffe060); else q.p.fill(q.M().ellipse(x, 5, 4, 2.4), 0xffffff); }
    d.blob(-50, -37, 11, 3, STEEL); for (const [x, y, c] of [[-56, -41, CRIMSON], [-50, -42, YELLOW], [-44, -41, LEAF], [-53, -46, YELLOW], [-47, -46, CRIMSON]]) d.blob(x, y, 3.6, 3.6, c); return d;
  },
  stool: () => { const d = stand(24, 30, 12, 26); for (const s of [-1, 1]) d.limb([s * 2, -12], [s * 6, 0], 1.4, WOOD); d.dot(0, -5, 10, 1, 0xffd040); d.blob(0, -14, 8, 4, CRIMSON); d.dot(0, -11, 14, 1, 0xffd040); return d; },
  punch: () => { const d = stand(48, 52, 24, 46), { q } = d; d.limb([0, -2], [0, -14], 3, GOLD); d.blob(0, -1.4, 9, 3, GOLD); d.blob(0, -17, 19, 6, CREAM); d.form([[-13, -28], [-9, -18], [0, -16], [9, -18], [13, -28]], ICE, { R: 6, bias: 0.1 }); q.p.fill(q.M().ellipse(d.cx, d.foot - 28, 12, 3.6), 0xff5c84); for (const [x, c] of [[-6, 0xffe060], [1, 0xffa040], [7, 0xffe060]]) q.p.fill(q.M().ellipse(d.cx + x, d.foot - 28, 2.6, 1.6), c); d.limb([6, -28], [12, -38], 1, STEEL); return d; },
  /** Light for the whole hall. i: a flicker. */
  chandelier0: () => chandelier(0), chandelier1: () => chandelier(1),
};
function chandelier(i) { const d = stand(92, 62, 46, 54); d.limb([0, -52], [0, -30], 1.2, GOLD); d.blob(0, -28, 5, 6, GOLD); d.band([[-38, -20], [-20, -10], [0, -7], [20, -10], [38, -20]], 2.4, GOLD); for (const s of [-1, 1]) d.band([[0, -28], [s * 14, -24], [s * 26, -14]], 1.4, GOLD); for (const [k, [x, y]] of [[-38, -22], [-21, -13], [0, -10], [21, -13], [38, -22]].entries()) { d.dot(x, y - 5, 5, 8, INK); d.dot(x, y - 5, 3, 7, 0xfff8e8); const f = (k + i) % 2; d.blob(x, y - 13 - f, 2.2, 3.4 + f, YELLOW, { bias: 0.25, w: 0 }); } for (const x of [-29, -10, 10, 29]) { d.dot(x, -5 + Math.abs(x) * -0.16, 3, 5, 0xc8ecff); d.dot(x, -6 + Math.abs(x) * -0.16, 1, 2, 0xffffff); } return d; }

// --- Who is there -------------------------------------------------------------------------------------------------------
const eyes = (d, spots, face, h = 5) => { for (const [x, y] of spots) { if (face === 'blink') { d.dot(x, y + 1, 4, 1, DARK); continue; } d.dot(x, y, 3, h, DARK); d.dot(x - 0.6, y - 1, 1, 2, 0xffffff); } };
const cheeks = (d, x, y, c = 0xf88c94) => { for (const s of [-1, 1]) d.dot(s * x, y, 3, 2, c); };
const lips = (d, y, face, c = 0xb04050) => { if (face === 'talk') { d.dot(0, y + 0.6, 4, 3, DARK); d.dot(0, y + 1.4, 2, 1, 0xf47c80); } else { d.dot(0, y + 0.5, 3, 1, c); d.dot(-2.5 / d.k, y - 0.6, 1, 1, c); d.dot(2.5 / d.k, y - 0.6, 1, 1, c); } };
const FOLK = {
  /** Clementine, who knows what everybody likes to drink. */
  fox({ face } = {}) {
    const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot, 0.86), y = -31;
    d.form([[8, -10], [18, -8], [22, -20], [19, -30], [15, -22], [10, -16]], COPPER, { R: 6 }); d.form([[17, -22], [22, -21], [19, -31], [15.6, -24]], FUR, { R: 3, w: 0 });
    for (const s of [-1, 1]) d.blob(s * 5, -2.6, 4.6, 3, NIGHT); d.form([[-8, -24], [8, -24], [11, -13], [9, -5], [0, -4], [-9, -5], [-11, -13]], COPPER, { R: 9 }); d.form([[-8, -22, 1], [-2, -18, 1], [0, -8, 1], [2, -18, 1], [8, -22, 1], [10, -9], [0, -5], [-10, -9]], TEAL, { R: 5 }); d.form([[-2.4, -21, 1], [2.4, -21, 1], [1.4, -10, 1], [-1.4, -10, 1]], FUR, { R: 2, w: 0 }); for (const v of [-9, -6]) d.dot(0, v, 2, 2, 0xffd848);
    for (const s of [-1, 1]) { d.limb([s * 9, -21], [s * 14, -13], 3.2, COPPER, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 14.6, -11, 3.2, 3.2, NIGHT); }
    d.form([[-19, -11, 1], [-17.6, -23, 1], [-11.6, -23, 1], [-10, -11, 1]].map(([x, v, z]) => [x, v - 3, z]), STEEL, { R: 3 }); d.dot(-14.6, -27, 5, 2, 0xffd848); // the shaker
    for (const s of [-1, 1]) { d.form([[s * 4, y - 9, 1], [s * 11, y - 22, 1], [s * 13, y - 5, 1]], COPPER, { R: 4 }); d.form([[s * 7, y - 9, 1], [s * 10.6, y - 17, 1], [s * 11.4, y - 6, 1]], NIGHT, { R: 2, w: 0 }); }
    d.blob(0, y, 13, 11, COPPER, { R: 9, bias: 0.04 }); for (const s of [-1, 1]) d.form([[0, y + 2], [s * 6, y + 0.6], [s * 13, y + 2], [s * 9, y + 9], [0, y + 11]], FUR, { R: 5, w: 0 }); eyes(d, [[-5.8, y - 0.4], [5.8, y - 0.4]], face); cheeks(d, 9.6, y + 4.4); d.blob(0, y + 3.6, 2.2, 1.7, BLACK); lips(d, y + 7, face);
    for (const s of [-1, 1]) d.form([[0, -21.6, 1], [s * 6, -24.6, 1], [s * 6, -18.6, 1]], CRIMSON, { R: 2 }); d.blob(0, -21.6, 1.6, 1.6, GOLD); return d;
  },
  /** Mister Albert, who has opened this door for forty years. */
  albert({ face } = {}) {
    const d = stand(BIG.w, 66, BIG.cx, 62, 0.86), y = -38; for (const s of [-1, 1]) { d.limb([s * 4, -4], [s * 4, -16], 3.4, NIGHT); d.blob(s * 5, -2, 4.6, 2.4, BLACK); }
    d.form([[-7, -30], [7, -30], [9.6, -20], [11, -9, 1], [6, -11, 1], [0, -15], [-6, -11, 1], [-11, -9, 1], [-9.6, -20]], NIGHT, { R: 7 }); d.form([[-4, -30, 1], [4, -30, 1], [0, -17, 1]], FUR, { R: 2, w: 0 }); for (const v of [-22, -19]) d.dot(0, v, 2, 1, 0xffd848); for (const s of [-1, 1]) d.form([[0, -28, 1], [s * 4.6, -30.6, 1], [s * 4.6, -25.6, 1]], CRIMSON, { R: 2 });
    d.limb([-8, -28], [-12, -18], 2.8, NIGHT, { bias: 0.04 }); d.blob(-12, -15.6, 2.8, 2.8, FUR); d.limb([8, -28], [12, -21], 2.8, NIGHT); d.blob(13, -20, 2.8, 2.8, FUR); d.blob(17, -23, 6.4, 1.8, STEEL); d.dot(17, -27, 4, 5, 0xff90b0); d.dot(16, -28, 1, 5, 0xffffff);
    d.blob(0, y, 10, 9.4, PEACH, { R: 8, bias: 0.1 }); for (const s of [-1, 1]) { d.blob(s * 10, y + 1, 2, 2.6, PEACH); d.blob(s * 9.4, y - 2, 3, 4.6, SILVER); } eyes(d, [[-4, y], [4, y]], face, 4); for (const s of [-1, 1]) d.dot(s * 4, y - 4, 5, 1, 0x9ca0bc); cheeks(d, 7, y + 3.6); d.q.p.path(Array.from({ length: 13 }, (_, i) => d.at([4 + Math.cos(i * 0.5236) * 4, y + Math.sin(i * 0.5236) * 4]).map(Math.round)), 0xd09020);
    lips(d, y + 6.6, face); for (const s of [-1, 1]) d.form([[0, y + 3.4], [s * 4, y + 3], [s * 9.6, y + 4, 1], [s * 5, y + 6.8], [0, y + 5.6]], SILVER, { R: 2, bias: 0.1 }); d.blob(0, y + 2.4, 1.8, 1.5, PEACH, { bias: -0.05 }); return d;
  },
  /** Grandma Rose, in her rocking chair, with a scarf that is never finished. */
  rose({ face } = {}) {
    const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot), y = -31; d.band([[-19, -4], [-10, -1], [10, -1], [19, -4]], 1.8, WOOD); d.form([[-15, -6, 1], [-14, -34], [-9, -39], [9, -39], [14, -34], [15, -6, 1]], WOOD, { R: 5, tex: (x) => (x % 5 === 0 ? -0.16 : 0) });
    d.form([[-9, -22], [9, -22], [13, -11], [12, -4], [0, -3], [-12, -4], [-13, -11]], PINK, { R: 8 }); for (const s of [-1, 1]) d.blob(s * 5, -2.6, 3.8, 2.4, BARK); d.form([[-10, -24], [0, -21], [10, -24], [12, -15], [4, -13, 1], [0, -17], [-4, -13, 1], [-12, -15]], PLUM, { R: 4 });
    d.form([[-7, -13, 1], [7, -13, 1], [8, -8], [14, -5], [19, 0, 1], [13, 0, 1], [6, -5], [-7, -6, 1]], YELLOW, { R: 3 }); for (const [x, v] of [[-3, -10], [3, -9], [12, -3.6]]) d.dot(x, v, 2, 5, 0xe03048); for (const s of [-1, 1]) { d.limb([s * 9, -13], [s * -3, -19], 0.8, STEEL); d.blob(s * 8, -13, 2.6, 2.6, PEACH); }
    d.blob(0, y - 12, 6, 5.4, SILVER); d.blob(0, y, 10.6, 9.6, PEACH, { R: 8, bias: 0.12 }); d.form([[-11, y + 2, 1], [-11, y - 5], [-5, y - 11], [5, y - 11], [11, y - 5], [11, y + 2, 1], [7, y - 4], [0, y - 6.6], [-7, y - 4]], SILVER, { R: 4 }); eyes(d, [[-4.4, y + 1], [4.4, y + 1]], face, 4); for (const s of [-1, 1]) d.q.p.path(Array.from({ length: 13 }, (_, i) => [Math.round(d.cx + s * 4.6 + Math.cos(i * 0.5236) * 4), Math.round(d.foot + y + 1 + Math.sin(i * 0.5236) * 3.6)]), 0xc87818); cheeks(d, 7.6, y + 4.6); lips(d, y + 6, face); d.dot(4, y - 13, 5, 2, 0xe03048); return d;
  },
  /** Amelie and her golden harp. */
  amelie({ face } = {}) {
    const d = stand(70, 72, 40, 66), y = -34; for (const s of [-1, 1]) d.blob(s * 4, -2, 3.8, 2.2, CRIMSON); d.form([[-6, -26], [6, -26], [9, -14], [12, -3], [0, -1.6], [-12, -3], [-9, -14]], TEAL, { R: 8 }); d.band([[-11, -5], [0, -3.4], [11, -5]], 1.2, GOLD); d.dot(0, -17, 13, 2, 0xffd040);
    d.form([[-10, y - 4], [-12, y + 8], [-9, y + 17], [9, y + 17], [12, y + 8], [10, y - 4]], BRICK, { R: 6 }); d.form([[-5, -25], [5, -25], [6, -18], [-6, -18]], TEAL, { R: 4 }); d.blob(0, y, 9.6, 8.8, PEACH, { R: 8, bias: 0.12 }); d.form([[-10, y + 4, 1], [-10.6, y - 4], [-5, y - 10], [5, y - 10], [10.6, y - 4], [10, y + 4, 1], [7, y - 3], [2, y - 4.4], [-3, y - 2.4], [-7, y - 2]], BRICK, { R: 5 }); eyes(d, [[-4, y + 1.4], [4, y + 1.4]], face); cheeks(d, 7, y + 5); lips(d, y + 6, face); d.blob(6, y - 9, 2.6, 2.6, ROSE); d.blob(3, y - 10.6, 1.8, 1.8, FUR);
    // The harp stands in front, on the left
    d.band([[-12, -2], [-14, -20], [-20, -38], [-27, -52]], 2.6, GOLD); d.band([[-27, -52], [-32, -58], [-36, -52], [-33, -48]], 2, GOLD); d.limb([-34, -50], [-26, -3], 2.2, GOLD); d.band([[-28, -2], [-10, -2]], 3, GOLD); for (let i = 0; i < 5; i++) { const x = -29 + i * 3.4; d.q.p.line(Math.round(d.cx + x), Math.round(d.foot - 46 + i * 7), Math.round(d.cx + x + 2), d.foot - 6, 0xfffce8); }
    d.limb([-6, -22], [-16, -22], 2.2, PEACH); d.limb([6, -22], [-13, -16], 2.2, PEACH); return d;
  },
  /** Leo, seven and three quarters. */
  leo({ face } = {}) {
    const d = stand(36, 46, 18, 43), y = -23; for (const s of [-1, 1]) d.blob(s * 3.6, -2, 3.2, 2.4, CRIMSON); d.form([[-5, -15], [5, -15], [7, -5], [0, -3], [-7, -5]], ROYAL, { R: 6 }); d.dot(0, -9, 3, 3, 0xffd040); for (const s of [-1, 1]) { d.limb([s * 5, -13], [s * 8, -8], 2.2, ROYAL); d.blob(s * 8, -6.6, 2, 2, COCOA); }
    for (const [x, v, r] of [[-7, y - 3, 4.4], [7, y - 3, 4.4], [-4, y - 8, 4.6], [4, y - 8, 4.6], [0, y - 9, 4.6]]) d.blob(x, v, r, r, BARK, { R: 3, bias: -0.2 }); d.blob(0, y, 8.8, 7.8, COCOA, { R: 7, bias: 0.12 }); for (const x of [-6, -2, 2, 6]) d.blob(x, y - 6.4 + Math.abs(x) * 0.2, 2.8, 2.2, BARK, { R: 2, bias: -0.2, w: 0 }); eyes(d, [[-3.6, y + 1], [3.6, y + 1]], face); cheeks(d, 6, y + 4.4, 0xe07858); if (face === 'talk') lips(d, y + 5, face); else { d.dot(0, y + 5, 5, 2, 0xffffff); d.dot(0, y + 6, 3, 1, 0xb04050); } d.band([[-6, -15.4], [0, -13.6], [6, -15.4]], 2.2, YELLOW); d.limb([4, -14], [6, -7], 1.8, YELLOW); return d;
  },
  /** The professor: mostly feathers and books. */
  owl({ face } = {}) {
    const d = stand(44, 58, 22, 54), y = -29; for (const [x, v, c] of [[0, -2, ROYAL], [-1, -6, CRIMSON], [1, -10, LEAF]]) { d.q.S(d.q.M().rect(d.cx + x - 13, d.foot + v - 3, 26, 5), c, { R: 2 }); d.dot(x + 11, v - 0.4, 3, 3, 0xfcf4e0); }
    d.form([[-9, -34], [9, -34], [13, -20], [8, -12], [0, -11], [-8, -12], [-13, -20]], OWL, { R: 9, bias: 0.08 }); for (const [x, v] of [[-4, -20], [0, -18], [4, -20], [-2, -15], [2, -15]]) d.dot(x, v, 3, 1, 0x94705c); for (const s of [-1, 1]) d.form([[s * 9, -29], [s * 15, -20], [s * 10, -13], [s * 8, -20]], OWL, { R: 4, bias: -0.16 }); for (const s of [-1, 1]) d.dot(s * 3.6, -11, 4, 2, 0xf0a030);
    d.blob(0, y - 5, 12.4, 10.4, OWL, { R: 9, bias: 0.1 }); for (const s of [-1, 1]) { d.form([[s * 5, y - 12], [s * 13, y - 18, 1], [s * 11, y - 8]], OWL, { R: 3 }); d.blob(s * 5.4, y - 4.6, 5.6, 5.6, FUR, { R: 5 }); d.q.p.path(Array.from({ length: 17 }, (_, i) => [Math.round(d.cx + s * 5.4 + Math.cos(i * 0.3927) * 5.4), Math.round(d.foot + y - 4.6 + Math.sin(i * 0.3927) * 5.4)]), 0xc87818); if (face === 'blink') d.dot(s * 5.4, y - 4, 6, 1, DARK); else { d.q.p.fill(d.q.M().ellipse(d.cx + s * 5.2, d.foot + y - 4.4, 3), 0xf0a030).fill(d.q.M().ellipse(d.cx + s * 5.2, d.foot + y - 4.4, 2), DARK); d.dot(s * 5.2 - 0.6, y - 5.4, 1, 1, 0xffffff); } }
    d.form([[-2, y - 2, 1], [2, y - 2, 1], [0, y + (face === 'talk' ? 4 : 2.4), 1]], YELLOW, { R: 2 }); d.form([[-11, y - 14, 1], [0, y - 18.6, 1], [11, y - 14, 1], [0, y - 10.4, 1]], NIGHT, { R: 3 }); d.limb([9, y - 14], [12, y - 7], 0.7, GOLD); d.blob(12, y - 6, 1.6, 2, GOLD); return d;
  },
  /** Pierrot, who used to be a pirate. */
  pierrot({ face } = {}) {
    const d = stand(40, 50, 20, 46), y = -24; for (const s of [-1, 1]) d.blob(s * 4.6, -2, 4.6, 2.4, YELLOW, { bias: -0.1 }); d.form([[-8, -28], [8, -28], [12, -13], [9, -4], [0, -3], [-9, -4], [-12, -13]], NIGHT, { R: 9 }); d.form([[-5, -20], [5, -20], [8, -11], [6, -4.4], [0, -3.6], [-6, -4.4], [-8, -11]], FUR, { R: 6, w: 0 }); d.form([[-11, -18], [-16, -8], [-12, -9]], NIGHT, { R: 3 }); d.limb([10, -17], [14, -13], 2.4, NIGHT);
    d.form([[12, -20, 1], [19, -20, 1], [17.6, -10, 1], [13.4, -10, 1]], YELLOW, { R: 2, bias: 0.12 }); d.dot(14, -17, 1, 5, 0xffffff); d.limb([16, -20], [19, -26], 0.8, CRIMSON); d.blob(0, y, 11, 9.6, NIGHT, { R: 8 }); for (const s of [-1, 1]) d.blob(s * 4.4, y + 1, 5, 6, FUR, { R: 4, w: 0 }); eyes(d, [[-4.4, y + 1], [4.4, y + 1]], face); cheeks(d, 7.6, y + 5); d.form([[-3, y + 3.4, 1], [3, y + 3.4, 1], [0, y + (face === 'talk' ? 8.4 : 6.4), 1]], YELLOW, { R: 2, bias: -0.05 });
    d.form([[-11, y - 2], [-10, y - 8], [0, y - 11.4], [10, y - 8], [11, y - 2], [0, y - 4.6]], CRIMSON, { R: 5 }); for (const [x, v] of [[-6, y - 6], [0, y - 8], [6, y - 6]]) d.dot(x, v, 2, 2, 0xffffff); d.form([[10, y - 4, 1], [16, y - 7, 1], [15, y - 1, 1]], CRIMSON, { R: 2 }); return d;
  },
  /** Praline, who dances wherever there is music. */
  praline({ face } = {}) {
    const d = stand(40, 60, 20, 56), y = -26; for (const s of [-1, 1]) { d.limb([s * 2.6, -10], [s * 3, -3], 2.2, FUR); d.blob(s * 3.6, -1.8, 3.2, 1.9, ROSE); }
    d.form([[-4, -20], [4, -20], [5, -12], [-5, -12]], ROSE, { R: 4 }); d.form([[-4, -14], [-15, -10, 1], [-10, -6], [-4, -8], [0, -6], [4, -8], [10, -6], [15, -10, 1], [4, -14]], PINK, { R: 4, bias: 0.08 }); d.limb([-4, -18], [-11, -25], 1.9, FUR); d.limb([4, -18], [11, -25], 1.9, FUR);
    for (const s of [-1, 1]) { d.form([[s * 2, y - 6], [s * 3, y - 24], [s * 7, y - 26], [s * 8, y - 18], [s * 7, y - 5]], FUR, { R: 4 }); d.form([[s * 4, y - 8], [s * 5, y - 20], [s * 6.4, y - 20], [s * 6, y - 8]], PINK, { R: 2, w: 0 }); } d.blob(0, y, 9.4, 8.2, FUR, { R: 7 }); eyes(d, [[-4, y], [4, y]], face); cheeks(d, 6.8, y + 4); d.blob(0, y + 2.6, 1.6, 1.2, ROSE); lips(d, y + 5, face); for (const s of [-1, 1]) d.form([[0, y - 8, 1], [s * 5, y - 11, 1], [s * 5, y - 5.6, 1]], ROSE, { R: 2 }); return d;
  },
};
/** Whoever walks through town. leg: which foot is in front. */
function citizen({ coat, hair, skin = PEACH, hat, skirt, beard, scarf, tails, veil, skates, old }, { face, leg = 0 } = {}) {
  const d = stand(36, 46, 18, 43), y = -25; for (const s of [-1, 1]) { const up = leg === s ? 2.4 : 0; d.limb([s * 3, -9], [s * 3.4, -4 - up], 2.2, old ? NIGHT : BARK); d.blob(s * 3.8, -2 - up, 3.4, 2, skates ? FUR : BARK); if (skates) d.dot(s * 3.8, 0 - up, 7, 1, 0xa0b0d0); }
  if (veil) d.form([[-8, y - 2], [-9, y + 9], [-7, y + 14], [7, y + 14], [9, y + 9], [8, y - 2]], veil, { R: 5 });
  d.form(skirt ? [[-5, -18], [5, -18], [9, -6], [0, -4.4], [-9, -6]] : [[-5, -18], [5, -18], [7, -7], [0, -5.4], [-7, -7]], coat, { R: 6 }); d.dot(0, -11, 1, 9, mix(coat[2], 0x1c1020, 0.3)); for (const s of [-1, 1]) { d.limb([s * 5.4, -16], [s * 8.4, -10 + leg * s], 2.1, coat, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 8.6, -8.4 + leg * s, 1.9, 1.9, skin); }
  if (tails) for (const s of [-1, 1]) { d.band([[s * 8, y + 1], [s * 12, y + 5], [s * 11, y + 10]], 2.6, hair); d.blob(s * 9, y + 2, 1.7, 1.7, CRIMSON); }
  d.blob(0, y, 8.8, 7.9, skin, { R: 7, bias: 0.12 }); eyes(d, [[-3.5, y + 1], [3.5, y + 1]], face); cheeks(d, 6, y + 4.4, skin === COCOA ? 0xe07858 : 0xf88c94); if (beard) { d.form([[-8.6, y + 2, 1], [-7, y + 8], [0, y + 11], [7, y + 8], [8.6, y + 2, 1], [4, y + 4.4], [0, y + 3.6], [-4, y + 4.4]], beard, { R: 4 }); } else lips(d, y + 5, face);
  if (veil) d.form([[-9.4, y + 4, 1], [-9.6, y - 4], [-5, y - 9], [5, y - 9], [9.6, y - 4], [9.4, y + 4, 1], [6, y - 4], [0, y - 5.6], [-6, y - 4]], veil, { R: 4 }); else d.form([[-8.8, y + 2, 1], [-9.2, y - 4], [-4, y - 8.6], [4, y - 8.6], [9.2, y - 4], [8.8, y + 2, 1], [5, y - 3.4], [0, y - 2.4], [-5, y - 3.4]], hair, { R: 4 });
  if (hat) { d.form([[-9, y - 4], [-7.4, y - 11], [0, y - 13.4], [7.4, y - 11], [9, y - 4]], hat, { R: 6 }); d.band([[-9, y - 4], [0, y - 5.8], [9, y - 4]], 1.9, FUR); d.blob(0, y - 14.6, 2.6, 2.6, FUR); }
  if (scarf) { d.band([[-6, -18.4], [0, -16.6], [6, -18.4]], 2, scarf); d.limb([4, -17], [5.4, -10], 1.7, scarf); } if (old) { d.limb([10.6, -9], [11, 0], 1, WOOD); }
  return d.p;
}
const CITIZENS = [{ coat: CRIMSON, hair: BRICK, hat: ROYAL, skirt: true, scarf: YELLOW }, { coat: LEAF, hair: BARK, hat: BARK, beard: BARK, scarf: CRIMSON }, { coat: PLUM, hair: BARK, skin: COCOA, veil: TEAL, skirt: true }, { coat: NIGHT, hair: SILVER, beard: SILVER, scarf: LEAF, old: true, hat: CRIMSON }, { coat: ROSE, hair: YELLOW, tails: true, skirt: true, hat: ROSE, skates: true }, { coat: ROYAL, hair: BARK, skin: COCOA, hat: YELLOW, scarf: CRIMSON, skates: true }, { coat: MINT, hair: COPPER, hat: LEAF, scarf: FUR, skates: true }];
/** Close up, for the box they talk in. */
function portrait(who, face) {
  const q = pen(FACE, FACE, { k: 1.06 }), k = q.k, X = 29, Y = 32, at = (l) => l.map(([x, y, z]) => (z ? [X + x * k, Y + y * k, 1] : [X + x * k, Y + y * k])), B = (x, y, rx, ry, col, o = {}) => q.S(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k, o.rot ?? 0), col, { R: Math.min(rx, ry), ...o }), dark = (x, y, rx, ry, c = DARK, r = 0) => q.p.fill(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k, r), c), F = (pts, col, o) => q.S(q.shape(at(pts)), col, { R: 5, ...o }), L = (pts, r, col, o) => q.S(q.M().stroke(q.path(at(pts)), r * k), col, { R: r, ...o }), line = (pts, c) => q.p.path(at(pts).map((v) => v.map(Math.round)), c);
  const see = (x, y, rx = 3.6, ry = 4.8) => { for (const s of [-1, 1]) { if (face === 'blink') dark(s * x, y + 1, rx, 1); else { dark(s * x, y, rx, ry); dark(s * x - 1.1, y - 2, 1.5, 1.7, 0xffffff); dark(s * x + 1.2, y + 2.4, 0.9, 0.9, 0xe8f0ff); } } }, blush = (x, y, c = 0xffa0a4) => { for (const s of [-1, 1]) dark(s * x, y, 3.2, 2.1, c); }, mouth = (y, w = 3.6) => { if (face === 'talk') { dark(0, y + 1, w, 3); dark(0, y + 2.2, w * 0.6, 1.4, 0xf47c80); } else for (const v of [0, 0.7]) line([[-w, y + v], [0, y + 1.6 + v], [w, y + v]], DARK); };
  const ring = (x, y, r, c = 0xc87818) => { for (const e of [0, 0.7]) line(Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * 0.2618) * (r + e), y + Math.sin(i * 0.2618) * (r + e)]), c); };
  if (who === 'fox') {
    F([[-14, 19], [0, 17], [14, 19], [18, 30, 1], [-18, 30, 1]], TEAL); for (const s of [-1, 1]) { F([[s * 6, -12, 1], [s * 19, -31, 1], [s * 22, -4, 1]], COPPER, { R: 6 }); F([[s * 11, -12, 1], [s * 18, -24, 1], [s * 19, -6, 1]], NIGHT, { R: 3, w: 0 }); } B(0, 1, 22, 17.6, COPPER, { R: 15, bias: 0.04 }); for (const s of [-1, 1]) F([[0, 4], [s * 9, 2], [s * 21, 4], [s * 14, 15], [0, 18]], FUR, { R: 8, w: 0 }); see(9.6, 0); blush(15.6, 7); B(0, 7, 3.4, 2.6, BLACK); dark(-1, 6.2, 1, 0.7, 0xd0d8f8); mouth(12.4, 3.4); for (const s of [-1, 1]) F([[0, 22, 1], [s * 10, 17, 1], [s * 10, 27, 1]], CRIMSON, { R: 3 }); B(0, 22, 2.8, 2.8, GOLD);
  } else if (who === 'albert') {
    F([[-15, 20], [0, 17], [15, 20], [20, 30, 1], [-20, 30, 1]], NIGHT); F([[-7, 18, 1], [7, 18, 1], [0, 30, 1]], FUR, { R: 3, w: 0 }); for (const s of [-1, 1]) F([[0, 22, 1], [s * 8, 18, 1], [s * 8, 26, 1]], CRIMSON, { R: 3 }); for (const s of [-1, 1]) { B(s * 18, 3, 3.6, 5, PEACH); B(s * 16.6, -4, 5.4, 9, SILVER, { R: 5 }); } B(0, 0, 17.6, 17, PEACH, { R: 14, bias: 0.1 }); for (const s of [-1, 1]) F([[s * 13, -13], [s * 19, -9], [s * 19, 3, 1], [s * 14, -2]], SILVER, { R: 4 }); see(7.2, -1, 3, 4); for (const s of [-1, 1]) L([[s * 3.6, -9], [s * 8, -10.6], [s * 12, -8]], 1.3, SILVER); ring(7.4, -1, 6.6, 0xe0a020); line([[13, 3], [15, 12], [12, 20]], 0xe0a020); blush(12, 6); mouth(12, 3); for (const s of [-1, 1]) F([[0, 7], [s * 7, 6], [s * 17, 8, 1], [s * 9, 12.6], [0, 11]], SILVER, { R: 4, bias: 0.1 }); B(0, 4.4, 3.4, 2.8, PEACH);
  } else if (who === 'rose') {
    F([[-15, 20], [0, 16], [15, 20], [19, 30, 1], [-19, 30, 1]], PLUM); B(2, -24, 10, 8, SILVER, { R: 7 }); B(0, 2, 19, 17, PEACH, { R: 14, bias: 0.12 }); F([[-20, 6, 1], [-20, -8], [-9, -18], [9, -18], [20, -8], [20, 6, 1], [14, -5], [4, -9], [-5, -9], [-14, -5]], SILVER, { R: 7 }); see(7.8, 3, 3, 4); for (const s of [-1, 1]) ring(s * 7.8, 3, 6.6); line([[-1.4, 2], [1.4, 2]], 0xc87818); blush(13.4, 10); mouth(12.6, 4); F([[8, -20, 1], [15, -25, 1], [15, -17, 1]], CRIMSON, { R: 2 }); F([[8, -20, 1], [2, -26, 1], [2, -17, 1]], CRIMSON, { R: 2 });
  } else if (who === 'amelie') {
    F([[-19, -4], [-22, 14], [-18, 30, 1], [18, 30, 1], [22, 14], [19, -4]], BRICK, { R: 10 }); F([[-11, 20], [0, 17], [11, 20], [14, 30, 1], [-14, 30, 1]], TEAL); B(0, 3, 17.4, 15.6, PEACH, { R: 14, bias: 0.12 }); F([[-19, 12, 1], [-20, -5], [-10, -17], [8, -18], [19, -6], [19, 12, 1], [14, -2], [6, -8], [-4, -2], [-13, 0]], BRICK, { R: 8 }); see(7.2, 4, 3.4, 4.8); blush(12.6, 11); mouth(13, 3.4); B(12, -15, 4.4, 4.4, ROSE); dark(12, -15, 1.4, 1.4, 0xffe060); B(6, -18, 3.2, 3.2, FUR); dark(6, -18, 1, 1, 0xffe060);
  } else if (who === 'leo') {
    F([[-14, 20], [0, 17], [14, 20], [18, 30, 1], [-18, 30, 1]], ROYAL); for (const [x, y, r] of [[-16, -4, 7], [16, -4, 7], [-14, -13, 7.6], [14, -13, 7.6], [-6, -19, 8], [6, -19, 8], [0, -20, 7]]) B(x, y, r, r, BARK, { R: 5, bias: -0.18 }); for (const s of [-1, 1]) B(s * 18, 5, 3.4, 4, COCOA); B(0, 3, 18, 15.6, COCOA, { R: 14, bias: 0.12 }); for (const x of [-12, -6, 0, 6, 12]) B(x, -10 + Math.abs(x) * 0.18, 5, 4.4, BARK, { R: 3, bias: -0.18, w: 0 }); see(7.4, 4, 3.4, 4.8); blush(12.6, 11, 0xe07858); if (face === 'talk') mouth(12.6, 4); else { dark(0, 13, 5, 2.6); dark(0, 12.2, 4, 1.4, 0xffffff); } L([[-12, 21], [0, 25], [12, 21]], 4, YELLOW);
  } else if (who === 'owl') {
    F([[-16, 14], [0, 10], [16, 14], [21, 30, 1], [-21, 30, 1]], OWL, { R: 9 }); for (const [x, y] of [[-7, 22], [0, 24], [7, 22], [-3.4, 27], [3.4, 27]]) dark(x, y, 2.4, 1, 0x94705c); for (const s of [-1, 1]) F([[s * 8, -13], [s * 23, -25, 1], [s * 21, -6]], OWL, { R: 5 }); B(0, 1, 23, 19, OWL, { R: 15, bias: 0.1 }); for (const s of [-1, 1]) { B(s * 9.6, 1, 9.6, 9.6, FUR, { R: 8 }); ring(s * 9.6, 1, 9); if (face === 'blink') dark(s * 9.6, 2, 6, 1); else { dark(s * 9.4, 1, 5.6, 5.6, 0xf0a030); dark(s * 9.4, 1, 3.6, 3.8); dark(s * 9.4 - 1.2, -0.6, 1.3, 1.4, 0xffffff); } } F([[-3.6, 6, 1], [3.6, 6, 1], [0, face === 'talk' ? 17 : 13, 1]], YELLOW, { R: 3 }); if (face === 'talk') dark(0, 9.6, 2, 1.6, 0x8c3020); F([[-20, -17, 1], [0, -26, 1], [20, -17, 1], [0, -10, 1]], NIGHT, { R: 5 }); L([[14, -17], [19, -6]], 1, GOLD); B(19, -4, 2.6, 3.4, GOLD);
  } else if (who === 'pierrot') {
    F([[-15, 14], [0, 10], [15, 14], [20, 30, 1], [-20, 30, 1]], NIGHT, { R: 9 }); F([[-8, 19], [0, 17], [8, 19], [10, 30, 1], [-10, 30, 1]], FUR, { R: 5, w: 0 }); B(0, 2, 21, 18, NIGHT, { R: 15 }); for (const s of [-1, 1]) B(s * 8, 4, 9.4, 11.4, FUR, { R: 8, w: 0 }); see(8, 2); blush(14, 9.6); F([[-6, 7, 1], [6, 7, 1], [0, face === 'talk' ? 17 : 13, 1]], YELLOW, { R: 3 }); if (face === 'talk') dark(0, 10, 3, 1.6, 0x8c3020); F([[-21, -3], [-18, -16], [0, -23], [18, -16], [21, -3], [0, -9]], CRIMSON, { R: 9 }); for (const [x, y] of [[-12, -11], [-4, -16], [5, -13], [13, -9]]) dark(x, y, 1.8, 1.8, 0xffffff); F([[19, -8, 1], [29, -13, 1], [27, -2, 1]], CRIMSON, { R: 3 });
  } else {
    F([[-12, 20], [0, 17], [12, 20], [16, 30, 1], [-16, 30, 1]], ROSE); for (const s of [-1, 1]) { F([[s * 4, -10], [s * 6, -30], [s * 13, -31], [s * 15, -20], [s * 13, -8]], FUR, { R: 6 }); F([[s * 7, -12], [s * 8.6, -26], [s * 11.6, -26], [s * 11.6, -12]], PINK, { R: 3, w: 0 }); } B(0, 3, 19.6, 16.6, FUR, { R: 14 }); see(8.4, 2); blush(14, 9, 0xffb0c4); B(0, 7, 2.8, 2, ROSE); mouth(11.4, 3.4); for (const s of [-1, 1]) F([[0, -13, 1], [s * 9, -18, 1], [s * 9, -8, 1]], ROSE, { R: 3 }); B(0, -13, 2.4, 2.4, GOLD);
  }
  return q.p;
}

// --- What Clementine mixes ------------------------------------------------------------------------------------------------
/** A tall glass. fill: colours from the bottom to the top. */
function glass(fill, top) { return icon((d, q) => { const m = q.shape([[4.4, 5, 1], [15.6, 5, 1], [13.6, 18.4, 1], [6.4, 18.4, 1]]); q.p.fill(m.grow(1), INK); q.p.fill(m, (x, y) => { const c = fill[clamp(Math.floor(((18.4 - y) / 13.4) * fill.length), 0, fill.length - 1)]; return x < 8 ? mix(c, 0xffffff, 0.55) : x > 13 ? mix(c, 0x1c1030, 0.16) : c; }); top?.(d, q); }); }
const straw = (q, c) => { for (let i = 0; i < 8; i++) q.p.rect(11 + Math.floor(i / 2), 6 - i, 2, 1, i % 3 ? c : 0xffffff); };
const ICONS = {
  fizz: () => glass([0xb878ff, 0x48a8ff, 0x50e070, 0xffe048, 0xff9838, 0xff4860], (d, q) => straw(q, 0xff4860)),
  teeny: () => icon((d, q) => { q.S(q.shape([[6, 11, 1], [14, 11, 1], [13, 16], [7, 16]]), ROSE, { R: 3 }); q.S(q.M().ellipse(10, 17, 6, 1.6), ROSE, { R: 2 }); q.p.rect(7, 11, 6, 1, 0xa05828); q.p.path([[14, 12], [16, 12], [16, 14], [14, 15]], 0xd85c90); for (const [x, y] of [[9, 8], [11, 6], [9, 4]]) q.p.rect(x, y, 1, 2, 0xffffff); }),
  giant: () => icon((d, q) => { q.S(q.shape([[2, 6, 1], [15, 6, 1], [14, 19, 1], [3, 19, 1]]), CRIMSON, { R: 5 }); q.p.path([[15, 8], [18, 9], [18, 14], [15, 16]], 0xc02840).path([[15, 9], [17, 10], [17, 14], [15, 15]], 0xff8090); q.S(q.M().ellipse(6, 5, 4, 3).or(q.M().ellipse(11, 5, 4, 3)).or(q.M().ellipse(8.6, 3, 3.4, 2.6)), FUR, { R: 3 }); q.p.rect(7, 11, 4, 4, 0xffd848); }),
  bubbles: () => glass([0x58c8ff, 0x80dcff, 0xa8ecff, 0xd8f8ff], (d, q) => { for (const [x, y, r] of [[7, 3, 2.2], [12, 1.8, 1.6], [15.6, 4.4, 1.4], [9, 11, 1.4], [11, 15, 1]]) { q.p.fill(q.M().ellipse(x, y, r + 0.6), 0x3c88d8).fill(q.M().ellipse(x, y, r), 0xe8faff); q.p.set(x - 1, y - 1, 0xffffff); } }),
  petals: () => glass([0xff70a8, 0xff90c0, 0xffb8d8, 0xfff0f8], (d, q) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; q.p.fill(q.M().ellipse(12.4 + Math.cos(a) * 2.8, 4.4 + Math.sin(a) * 2.8, 2), i % 2 ? 0xfff0a0 : 0xffffff); } q.p.fill(q.M().ellipse(12.4, 4.4, 1.4), 0xffa820); }),
  starry: () => glass([0x201860, 0x342890, 0x5048c0, 0x8078e8], (d, q) => { star(q, 13.6, 4, 4.4, 0); for (const [x, y] of [[8, 9], [11, 13], [8.4, 15], [12, 9.6]]) { q.p.set(x, y, 0xffffff); q.p.set(x + 1, y, 0xffe890); } }),
  mystery: () => glass([0x5c3490, 0x9048c0, 0x6058d0, 0x40a0c8, 0x58d0a0], (d, q) => { straw(q, 0xffd040); q.p.rect(8, 8, 4, 1, 0xffffff).rect(11, 9, 2, 2, 0xffffff).rect(9, 11, 3, 1, 0xffffff).rect(9, 12, 2, 1, 0xffffff).rect(9, 14, 2, 2, 0xffffff); }),
};

export const courtSteps = [
  (a) => { a.halls.castle = court().canvas(); },
  (a) => { for (const [k, f] of Object.entries(things)) a.town[k] = still(f()); for (const [k, f] of Object.entries(ICONS)) a.icons[k] = f().canvas(); },
  (a) => { for (const [who, f] of Object.entries(FOLK)) { const all = Object.fromEntries([['stand', {}], ['blink', { face: 'blink' }], ['talk', { face: 'talk' }]].map(([k, o]) => [k, f(o)])); a.keeper[who] = { stand: all.stand.p.canvas(), blink: all.blink.p.canvas(), talk: all.talk.p.canvas(), cx: all.stand.cx, foot: all.stand.foot, tall: Math.round((all.stand.foot - 4) * all.stand.k) }; } a.citizen = CITIZENS.map((o) => Object.fromEntries([['stand', {}], ['blink', { face: 'blink' }], ['a', { leg: 1 }], ['b', { leg: -1 }]].map(([k, v]) => [k, citizen(o, v).canvas()]))); },
  (a) => { for (const who of Object.keys(FOLK)) a.faces[who] = Object.fromEntries(['open', 'talk', 'blink'].map((f) => [f, portrait(who, f).canvas()])); },
];
