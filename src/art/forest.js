// The forest east of the farm: its trees and everything that grows under them,
// Pistachio the squirrel, and what milk, copper and silver are good for.
import { ramp, bayer, noise, clamp, rng } from '../core/pix.js';
import { INK, FUR, STEEL, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, pen, star } from './chibi.js';
import { stand, BIG, FACE } from './walkers.js';
import { fir, FIR, BARK, ROCK, ICE, LEAF, WOOD, PLUM, CANVAS, BERRY, ROYAL, pick, spot, stripes, cane, icon, still } from './town.js';
import { GINGER, YELLOW, snowcap } from './river.js';
import { mini } from './reindeer.js';

const SPRUCE = ramp([0x10243c, 0x1c4058, 0x2c6478, 0x4c909c, 0x88c0c0, 0xccecdc], 9), FROST = ramp([0x3c5c84, 0x6c9cc0, 0xa4d0e4, 0xd8f0f8, 0xffffff], 9), AUTUMN = ramp([0x7c3c18, 0xc07024, 0xeca838, 0xfcd870, 0xfff4c0], 9);
const PALE = ramp([0x54506c, 0x9c98ac, 0xdcd8dc, 0xfaf8f4, 0xffffff], 8), FLOSS = ramp([0x8c3c7c, 0xd86cac, 0xf8a4cc, 0xffd0e4, 0xfff0f8, 0xffffff], 9), MOON = ramp([0x1c2c74, 0x3458c0, 0x4c98ec, 0x88dcfc, 0xd8fcff], 9), BLUE = ramp([0x1c2060, 0x343c98, 0x5468d0, 0x98a8f4, 0xe0e8ff], 7);
const COPPER = ramp([0x54200c, 0x9c4418, 0xdc7430, 0xf8a860, 0xffdcac, 0xfff4e0], 8), SILVER = ramp([0x3c4464, 0x7c88a8, 0xb4c4d8, 0xe4f0f8, 0xffffff], 8), RUSSET = ramp([0x4c1c10, 0x8c3c18, 0xc86428, 0xe88c48, 0xf8bc80, 0xffe4bc], 9), CREAM = ramp([0x9c7850, 0xd8b888, 0xf8e4c0, 0xfffaf0], 7), PUMP = ramp([0x6c240c, 0xb84c10, 0xf07c18, 0xfca840, 0xffd888], 8), CHEESE = ramp([0x9c5810, 0xdc9820, 0xfccc40, 0xffe880, 0xfffad0], 8), DARK = 0x1c1020;

// --- Trees ------------------------------------------------------------------------------------------------
/** White bark, and leaves the frost has painted. */
function birch(leaves, seed) {
  const d = stand(52, 78, 26, 74), r = rng(seed), top = d.q.path([[0, -1], [seed % 2 ? 1.4 : -1.4, -20], [0, -46]].map(d.at));
  d.limb([-3, -1.4], [-6, -0.4], 1.4, PALE); d.limb([3, -1.4], [6, -0.4], 1.4, PALE);
  d.limb([0, -30], [-13, -44], 1.3, PALE); d.limb([0, -34], [12, -48], 1.3, PALE); d.q.S(d.q.M().stroke(top, (t) => 3.4 - t * 1.2), PALE, { R: 3 });
  for (const [x, y, w] of [[-1.6, -6, 3], [1.4, -12, 3], [-1.4, -18, 3], [1.2, -25, 2], [-1, -31, 2]]) d.dot(x, y, w, 1, 0x3c3448);
  const tex = (x, y) => Math.sin(x * 1.3 + y * 0.4) * Math.sin(y * 1.1) * 0.13;
  for (const [x, y, a, b] of [[-12, -46, 9.4, 7.6], [12, -48, 9.4, 7.8], [0, -44, 9, 7], [-6, -58, 10, 8.4], [7, -60, 9.6, 8], [0, -52, 11, 9]]) d.blob(x, y, a, b, leaves, { tex, R: 8 });
  d.q.S(d.q.shape([[-14, -48], [-9, -57], [0, -63], [9, -58], [14, -50], [6, -49], [0, -52], [-7, -48]].map(d.at), 6), leaves, { R: 10, w: 0, bias: 0.05, tex });
  for (const [x, y, a] of [[-10, -62.6, 5], [7, -66, 5.4], [-17, -50.6, 4], [17, -53, 4]]) d.blob(x, y, a, 2.2, FUR, { w: 0 });
  for (let i = 0; i < 12; i++) d.dot(-16 + r() * 32, -66 + r() * 26, 2, 1, leaves[7]);
  return d;
}
/** A tree that grows what is sold at fairs. */
function flossTree(full) {
  const d = stand(58, 72, 29, 68), trunk = d.q.M().stroke(d.q.path([[0, -1], [1.6, -14], [0, -34]].map(d.at)), (t) => 4 - t * 1.2);
  d.blob(0, -1, 8, 3, FUR); d.q.S(trunk, FUR, { R: 4 }); stripes(d, trunk, 0xf07cb0, 8);
  for (const s of [-1, 1]) d.limb([0, -26], [s * 13, -36], 1.5, FUR);
  if (!full) { for (const [x, y, r] of [[-13, -38, 4], [13, -38, 4], [0, -40, 5]]) d.blob(x, y, r, r * 0.84, FLOSS, { bias: -0.05 }); for (const [x, y] of [[-6, -34], [7, -33]]) d.dot(x, y, 2, 2, 0xf8a4cc); return d; }
  const tex = (x, y) => Math.sin(Math.hypot(x - d.cx, (y - d.foot + 46) * 1.4) * 0.9 + Math.atan2(y - d.foot + 46, x - d.cx) * 2) * 0.1;
  for (const [x, y, a, b] of [[-15, -39, 9.6, 8], [15, -39, 9.6, 8], [0, -38, 11, 8], [-9, -51, 11, 9], [10, -52, 10.6, 9], [0, -58, 9, 7.4]]) d.blob(x, y, a, b, FLOSS, { R: 9, tex });
  d.q.S(d.q.shape([[-19, -40], [-13, -51], [0, -61], [13, -52], [19, -41], [9, -38], [0, -42], [-9, -38]].map(d.at), 6), FLOSS, { R: 14, w: 0, tex });
  for (const [x, y, c] of [[-14, -43, 0xffffff], [-3, -53, 0xfff0a0], [9, -47, 0xffffff], [15, -40, 0xfff0a0], [-8, -36, 0xfff0a0], [3, -40, 0xffffff]]) { d.dot(x, y, 3, 1, c); d.dot(x, y, 1, 3, c); }
  return d;
}
/** The oldest tree of the forest. Somebody lives in it. */
function oldTree() {
  const d = stand(196, 214, 98, 204), { q } = d, { p, M } = q, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y), tex = (x, y) => Math.sin(x * 0.9 + noise(x / 7, y / 16, 3) * 6) * 0.13;
  // Roots and trunk
  for (const [a, b, r] of [[-30, -58, 7], [30, 57, 7], [-16, -34, 6], [17, 38, 6]]) d.limb([a, -12], [b, -2], r, BARK, { r1: 3, tex });
  d.form([[-46, 1], [-38, -16], [-35, -50], [-38, -84], [-26, -104], [26, -104], [38, -84], [35, -50], [39, -16], [47, 1], [20, 3], [0, 0], [-20, 3]], BARK, { R: 24, tex });
  for (const s of [-1, 1]) { d.limb([s * 28, -78], [s * 62, -104], 8, BARK, { r1: 5, tex }); d.limb([s * 10, -92], [s * 26, -132], 8, BARK, { r1: 5, tex }); }
  // Crown: cushions of needles, snow on each
  const pad = (x, y, w, h, b = 0) => { d.form([[x - w, y + h * 0.35], [x - w * 0.8, y - h * 0.4], [x - w * 0.3, y - h], [x + w * 0.35, y - h], [x + w * 0.84, y - h * 0.36], [x + w, y + h * 0.4], [x + w * 0.6, y + h * 0.86, 1], [x + w * 0.34, y + h * 0.5], [x + w * 0.06, y + h, 1], [x - w * 0.24, y + h * 0.5], [x - w * 0.54, y + h * 0.9, 1], [x - w * 0.76, y + h * 0.46]], FIR, { R: 13, bias: b, tex: (u, v) => Math.sin(u * 0.9 + v * 0.5) * Math.sin(v * 0.7) * 0.1 });
    d.form([[x - w * 0.82, y - h * 0.3], [x - w * 0.32, y - h * 1.04], [x + w * 0.36, y - h * 1.04], [x + w * 0.86, y - h * 0.26], [x + w * 0.56, y - h * 0.3], [x + w * 0.34, y + h * 0.02], [x + w * 0.1, y - h * 0.36], [x - w * 0.18, y + h * 0.06], [x - w * 0.4, y - h * 0.34], [x - w * 0.6, y - h * 0.06]], FUR, { R: 7, w: 0, bias: 0.04 }); };
  pad(-58, -104, 38, 18, -0.05); pad(58, -106, 38, 18, -0.06); pad(0, -112, 44, 18, -0.04); pad(-36, -134, 38, 18); pad(38, -136, 38, 18, -0.01); pad(0, -156, 40, 19, 0.02); pad(0, -180, 25, 15, 0.05);
  for (const [i, [x, y]] of [[-78, -96], [-52, -90], [-24, -98], [6, -96], [34, -98], [60, -92], [80, -98], [-58, -124], [-30, -122], [-4, -128], [26, -122], [56, -126], [-24, -146], [6, -142], [28, -148], [-8, -170], [12, -172]].entries()) spot(d, x, y, 2.6, [0xff4850, 0xffd040, 0x50b8ff, 0xf080d0, 0x58d868][i % 5]);
  star(q, X(0), Y(-199), 9);
  // A round door, two windows, a chimney pot in a knot hole
  q.S(M().ellipse(X(0), Y(-20), 17, 20).and(M().rect(0, 0, 196, Y(1))), WOOD, { R: 4 }); const door = M().ellipse(X(0), Y(-19), 13, 16.4).and(M().rect(0, 0, 196, Y(0))); q.S(door, MINT, { R: 6, bias: -0.08, tex: (x) => ((x - X(0) + 60) % 6 === 0 ? -0.2 : 0) }); d.blob(8, -17, 1.8, 1.8, GOLD); p.fill(M().ellipse(X(0), Y(-26), 5), INK).fill(M().ellipse(X(0), Y(-26), 4), 0xffe08c); p.rect(X(0), Y(-30), 1, 8, 0xac6c40).rect(X(-4), Y(-26), 8, 1, 0xac6c40);
  for (const [x, y, r] of [[-22, -58, 8.6], [19, -66, 9.4]]) { q.S(M().ellipse(X(x), Y(y), r + 3), WOOD, { R: 3 }); p.fill(M().ellipse(X(x), Y(y), r), (a, b) => (a - X(x) + b - Y(y) < -3 ? 0xfff0b8 : 0xffd870)); p.rect(X(x), Y(y - r), 1, r * 2, 0xac6c40).rect(X(x - r), Y(y), r * 2, 1, 0xac6c40); snowcap(d, x - r - 2, x + r + 2, y + r + 3, 2, 3); }
  { const ring = M().ellipse(X(0), Y(-46), 7).sub(M().ellipse(X(0), Y(-46), 3.2)); q.S(ring, LEAF, { R: 3 }); for (const [x, y] of [[-5, -46], [5, -47], [0, -52]]) spot(d, x, y, 1.3, BERRY); d.form([[0, -40, 1], [-6, -42, 1], [-5, -36, 1]], CRIMSON, { R: 2 }); d.form([[0, -40, 1], [6, -42, 1], [5, -36, 1]], CRIMSON, { R: 2 }); }
  // Toadstools between the roots, a mat of snow
  for (const [x, k] of [[-44, 1], [-37, 0.7], [44, 0.9]]) { d.limb([x, 0], [x, -5 * k], 1.8 * k, CREAM); d.form([[x - 6 * k, -4 * k], [x, -12 * k], [x + 6 * k, -4 * k]], CRIMSON, { R: 3 }); d.dot(x - 1, -7 * k, 2, 2, 0xffffff); }
  d.blob(0, 1, 17, 2.6, FUR, { w: 0 }); d.blob(-34, 1.4, 14, 2.2, FUR, { w: 0 }); d.blob(35, 1.6, 13, 2.2, FUR, { w: 0 });
  return d;
}
/** Old workings in the cliff: boards across, for now. */
function mine(open = false) {
  const d = stand(100, 84, 50, 78), { q } = d, { p, M } = q, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y);
  d.form([[-46, 1], [-45, -34], [-34, -58], [-14, -68], [16, -69], [36, -58], [46, -32], [46, 1]], ROCK, { R: 16, tex: (x, y) => (noise(x / 5, y / 5, 7) - 0.5) * 0.4 });
  const hole = q.shape([[-26, 0, 1], [-26, -36], [-16, -48], [0, -51], [16, -48], [26, -36], [26, 0, 1]].map(d.at)); p.fill(hole.grow(1), INK); p.fill(hole, (x, y) => pick(open ? [0x2c1828, 0x5c3430, 0x9c6038, 0xe0a050] : [0x100818, 0x1c1028, 0x2c1c38, 0x443048], 3.6 - Math.hypot((x - X(0)) / 8, (y - Y(4)) / 14) * -0.2 - (Y(0) - y) * 0.07 + bayer(x, y)));
  for (const s of [-1, 1]) d.limb([s * 28, 0], [s * 25, -46], 3.6, WOOD); d.limb([-33, -47], [33, -49], 4, WOOD); for (const x of [-26, 26]) d.dot(x, -47.6, 2, 2, 0x4c2c1c);
  // Rails that come out of the dark
  for (const y of [-3, -9, -14]) p.rect(X(-10 - (y > -5 ? 2 : 0)), Y(y), 21 + (y > -5 ? 4 : 0), 2, 0x744028); p.line(X(-8), Y(0), X(-5), Y(-18), 0x94a8c4).line(X(8), Y(0), X(5), Y(-18), 0x94a8c4).line(X(-7), Y(0), X(-4), Y(-18), 0x323c58).line(X(9), Y(0), X(6), Y(-18), 0x323c58);
  // Closed
  if (!open) {
    for (const [a, b] of [[[-29, -20], [29, -34]], [[-29, -36], [29, -18]]]) { d.limb(a, b, 2.8, CANVAS); for (const [x, y] of [a, b]) d.dot(x * 0.9, y, 2, 2, 0x606c90); }
    q.S(M().rect(X(-11), Y(-34), 22, 13), GOLD, { R: 3 }); d.dot(0, -29.6, 2, 5, 0x7c2010); d.dot(0, -25, 2, 2, 0x7c2010);
  } else { for (const [x, y, u, v] of [[-34, -1, -18, 2], [20, 2, 36, 0], [-38, -3, -30, 3]]) d.limb([x, y], [u, v], 2.2, CANVAS); }
  for (const [x, y, c] of [[-38, -20, COPPER], [-36, -36, COPPER], [38, -16, COPPER], [36, -42, SILVER], [-22, -60, SILVER]]) { d.form([[x - 3, y, 1], [x - 1, y - 4, 1], [x + 3, y - 1, 1], [x, y + 3, 1]], c, { R: 2, w: 0, bias: 0.1 }); }
  d.form([[-44, -36], [-34, -60], [-14, -70], [16, -71], [36, -60], [45, -36], [38, -40], [32, -51], [22, -53], [12, -60], [0, -57], [-12, -60], [-24, -52], [-32, -52], [-38, -42]], FUR, { R: 7, w: 0 });
  for (const s of [-1, 1]) { d.limb([s * 34, -46], [s * 34, -40], 0.8, BLACK); d.form([[s * 34 - 3.6, -40, 1], [s * 34 + 3.6, -40, 1], [s * 34 + 3, -31, 1], [s * 34 - 3, -31, 1]], GOLD, { R: 3, bias: 0.14 }); }
  return d;
}

// --- What grows under them ----------------------------------------------------------------------------------
const cap = (d, x, y, k, col) => { d.limb([x, y], [x, y - 5 * k], 2 * k, CREAM); d.form([[x - 6.4 * k, y - 4.6 * k], [x - 4 * k, y - 10 * k], [x + 1.4 * k, y - 15 * k], [x + 4.4 * k, y - 10 * k], [x + 6.4 * k, y - 4.6 * k], [x, y - 3.8 * k]], col, { R: 5 * k }); };
const things = {
  fir4: () => fir({ h: 1.36, w: 0.86, seed: 5, needles: SPRUCE }),
  fir5: () => fir({ h: 0.62, w: 0.72, seed: 6 }),
  birch0: () => birch(FROST, 11), birch1: () => birch(AUTUMN, 12),
  floss0: () => flossTree(false), floss1: () => flossTree(true),
  stump: () => { const d = stand(34, 26, 17, 22); for (const s of [-1, 1]) d.limb([s * 7, -2], [s * 12, 0], 2.4, BARK); d.form([[-10, 0], [-9.4, -11], [9.4, -11], [10, 0], [0, 1.4]], BARK, { R: 7, tex: (x) => Math.sin(x * 1.5) * 0.12 }); d.blob(0, -11.4, 9.6, 3.8, WOOD, { bias: 0.1 }); for (const r of [6, 3]) d.q.p.outline(d.q.M().ellipse(d.cx, d.foot - 11.4, r, r * 0.4), 0xac6c40); d.form([[-10, -11], [-7, -15], [-1, -15], [1, -12.6], [-4, -11.4]], FUR, { R: 3, w: 0 }); cap(d, 11, 0, 0.5, YELLOW); cap(d, 7.6, 1, 0.38, YELLOW); return d; },
  berries0: () => { const d = stand(32, 26, 16, 22); berryBush(d); return d; },
  berries1: () => { const d = stand(32, 26, 16, 22); berryBush(d); for (const [x, y] of [[-9, -6], [-5, -10], [-3, -4], [1, -12], [3, -7], [7, -11], [9, -5], [6, -3]]) { d.blob(x, y, 2, 2, BLUE, { w: 1 }); d.dot(x - 0.6, y - 0.8, 1, 1, 0xe0e8ff); } return d; },
  fern: () => { const d = stand(30, 22, 15, 19); for (const [x, y, b] of [[-12, -5, -0.06], [12, -5, -0.08], [-7, -12, 0.02], [7, -12, 0], [0, -14, 0.05]]) { d.band([[0, 0], [x * 0.5, y * 0.8 - 1], [x, y]], 1.1, FROST, { bias: b - 0.12 }); for (let i = 1; i < 5; i++) { const u = i / 5, X = d.cx + x * u, Y = d.foot + (y - 1) * u - Math.sin(u * 3.14) * 2; d.q.p.line(X, Y, X - 2, Y - 2.4, 0xa4d0e4).line(X, Y, X + 2, Y - 2.4, 0xd8f0f8); } } return d; },
  shroom: () => { const d = stand(26, 26, 13, 22); cap(d, -2, 0, 1.05, CRIMSON); d.band([[-8.4, -5], [-2, -3.6], [4.4, -5]], 1.7, FUR); d.blob(-0.4, -16.6, 2.2, 2.2, FUR); cap(d, 7, 0.6, 0.56, CRIMSON); d.band([[3.6, -2], [7, -1.4], [10.6, -2]], 1.1, FUR); d.blob(7.8, -8.4, 1.3, 1.3, FUR); return d; }, // it wears a hat, like everybody here
  moon: () => { const d = stand(30, 26, 15, 22); for (const [x, y, k] of [[-5, -1, 1], [5, 1, 1.24], [-1, 2, 0.6]]) { d.limb([x, y], [x, y - 6 * k], 1.6 * k, PALE); d.form([[x - 6 * k, y - 5 * k], [x - 4 * k, y - 10.6 * k], [x + 4 * k, y - 10.6 * k], [x + 6 * k, y - 5 * k], [x, y - 4 * k]], MOON, { R: 4, bias: 0.1 }); d.dot(x - 2 * k, y - 8 * k, 2, 1, 0xffffff); d.dot(x + 2 * k, y - 7 * k, 1, 1, 0xffffff); } return d; },
  snowdrop: () => { const d = stand(24, 24, 12, 21); for (const [x, h, s] of [[-5, 11, -1], [0, 15, 1], [5, 10, 1]]) { d.q.p.path([[0.4 * x, 0], [x, -h], [x + s * 3, -h - 1], [x + s * 4, -h + 2]].map((v) => d.at(v).map(Math.round)), 0x186040); d.form([[x + s * 4, -h, 1], [x + s * 4 - 3.4, -h + 6], [x + s * 4, -h + 5], [x + s * 4 + 3.4, -h + 6]], FUR, { R: 3, bias: 0.1 }); d.dot(x + s * 4, -h + 5, 1, 1, 0x50b060); } for (const s of [-1, 1]) d.form([[0, 0, 1], [s * 5, -5], [s * 8, -9, 1], [s * 3, -2]], LEAF, { R: 2 }); return d; },
  bloom: () => { const d = stand(24, 24, 12, 21); d.limb([0, 0], [0, -6], 1, LEAF); for (const s of [-1, 1]) d.form([[0, -2, 1], [s * 5, -5.6], [s * 9, -2.6, 1], [s * 4, -0.6]], LEAF, { R: 3 }); flower(d, 0, -10, 8); return d; },
  cone: () => { const d = stand(16, 16, 8, 13); d.form([[0, 0, 1], [-4.4, -3], [-3.6, -7], [0, -9.6, 1], [3.6, -7], [4.4, -3]], BARK, { R: 4, bias: 0.06, tex: (x, y) => ((x + y) % 3 === 0 || (x - y + 60) % 3 === 0 ? -0.2 : 0.06) }); d.form([[-2.6, -8], [0, -10.6], [2.6, -8]], FUR, { R: 2, w: 0 }); return d; },
  herb: () => crop(1, 4),
  ore0: () => ore(COPPER), ore1: () => ore(SILVER),
  oak: oldTree, mine: () => mine(), mineOpen: () => mine(true),
};
function berryBush(d) { for (const [x, y, r] of [[-7, -6, 6.6], [7, -6, 6.6], [0, -10, 7.6], [0, -5, 7]]) d.blob(x, y, r, r * 0.84, SPRUCE, { tex: (a, b) => Math.sin(a * 1.4) * Math.sin(b * 1.2) * 0.14 }); d.form([[-9, -11.4], [0, -18], [9, -11.4], [4, -12.6], [0, -11], [-4, -13]], FUR, { R: 4, w: 0 }); }
/** A Christmas star: red leaves around a golden middle. */
function flower(d, x, y, r, col = CRIMSON) { for (const [n, k, o, b] of [[6, 1, 0, -0.04], [5, 0.62, 0.5, 0.1]]) for (let i = 0; i < n; i++) { const a = o + (i / n) * 6.283, c = Math.cos(a) * r * k, s = Math.sin(a) * r * k * 0.8; d.form([[x, y, 1], [x + c * 0.55 - s * 0.32, y + s * 0.55 + c * 0.26], [x + c, y + s, 1], [x + c * 0.55 + s * 0.32, y + s * 0.55 - c * 0.26]], col, { R: 2.4, bias: b }); } for (const [a, b] of [[-1, 0], [1, 0], [0, -1]]) d.dot(x + a, y + b, 2, 2, 0xffd848); }
/** A rock worth hitting. */
function ore(metal) {
  const d = stand(32, 32, 16, 28); d.form([[-12, 0], [-13, -9], [-7, -18], [2, -20], [10, -14], [12.6, -5], [9, 0.6], [-5, 1.4]], ROCK, { R: 9, bias: -0.08, tex: (x, y) => (noise(x / 3, y / 3, 5) - 0.5) * 0.24 });
  for (const [x, y, w, h] of [[-7, -6, 3.4, 4], [1, -12, 3.6, 5], [6, -5, 3.6, 3.8], [-3, -2, 2.4, 2.6]]) { d.form([[x - w, y + h * 0.2, 1], [x - w * 0.3, y - h, 1], [x + w * 0.6, y - h * 0.7, 1], [x + w, y + h * 0.3, 1], [x, y + h, 1]], metal, { R: 2.6, bias: 0.12 }); d.dot(x - w * 0.2, y - h * 0.4, 1, 2, 0xffffff); }
  d.form([[-11, -11], [-7, -18.6], [2, -20.6], [9, -15], [4, -15], [0, -17], [-4, -14.6]], FUR, { R: 4, w: 0 }); return d;
}

/** What can be sown. k: 1 mint, 2 strawberries, 3 pumpkins; i: from a seed to something worth picking. */
function crop(k, i) {
  const d = stand(36, 38, 18, 34), leaf = (x, y, q, c = LEAF) => d.form([[0, y, 1], [x * 0.5, y - q], [x, y - q * 0.7, 1], [x * 0.5, y + 1]], c, { R: 3 });
  if (i === 0) { for (const [x, y] of [[-5, -4], [0, -7], [5, -3], [-1, -2]]) { d.dot(x, y, 3, 2, 0x3c2018); d.dot(x, y - 0.6, 2, 1, [0, 0xb0f0d0, 0xffb0b0, 0xffd890][k]); } return d; }
  if (i === 1) { leaf(-6, -2, 4); leaf(6, -2, 4); d.dot(0, -5, 2, 2, [0, 0x90d0bc, 0xf4686c, 0xf07c18][k]); return d; }
  if (k === 1) { // mint: every leaf has a stripe of sugar
    const n = [0, 0, 2, 3, 4][i], h = [0, 0, 10, 16, 22][i];
    for (const [x, u] of [[-6, 0.8], [6, 0.76], [0, 1]]) { d.limb([x * 0.4, 0], [x, -h * u], 0.9, LEAF); for (let j = 0; j < n; j++) { const y = -h * u * ((j + 1) / n); for (const s of [-1, 1]) { d.form([[x, y, 1], [x + s * 3, y - 3], [x + s * 6.4, y - 1.6, 1], [x + s * 3, y + 1.4]], MINT, { R: 2.4, bias: 0.04 }); d.dot(x + s * 3.4, y - 1, 3, 1, 0xffffff); } } if (i > 3) d.blob(x, -h * u - 2, 2.2, 2, MINT, { bias: 0.1 }); }
    return d;
  }
  if (k === 2) { // strawberries
    const r = [0, 0, 5, 7, 8][i]; for (const [x, y] of [[-r, -3], [r, -3], [-r * 0.5, -r - 1], [r * 0.5, -r - 1], [0, -4]]) { d.blob(x, y, r * 0.7, r * 0.56, LEAF, { tex: (a, b) => ((a + b) % 4 === 0 ? -0.14 : 0) }); }
    if (i === 3) for (const [x, y] of [[-6, -6], [5, -8], [0, -3]]) { d.blob(x, y, 2.2, 2, FUR); d.dot(x, y, 1, 1, 0xffd040); }
    if (i > 3) for (const [x, y] of [[-10, -3], [-3, -2], [5, -3.4], [11, -5], [-6, -10], [3, -11]]) { d.form([[x, y + 3.4, 1], [x - 3, y - 1], [x, y - 2.4], [x + 3, y - 1]], CRIMSON, { R: 2.6, bias: 0.06 }); d.dot(x, y - 2.4, 3, 1, 0x309850); d.dot(x - 1, y, 1, 1, 0xffe0a0); d.dot(x + 1, y + 1, 1, 1, 0xffe0a0); }
    return d;
  }
  for (const [x, q] of [[-12, 6], [12, 6], [-7, 9]].slice(0, i)) leaf(x, -3, q);
  if (i === 2) { flower(d, 3, -7, 5, YELLOW); return d; }
  gourd(d, 0, i > 3 ? -1 : 0, i > 3 ? 1 : 0.55); return d;
}
/** A pumpkin with sugar on top. */
function gourd(d, x, y, k) { for (const [a, w, b] of [[-7.4, 5.4, -0.06], [7.4, 5.4, -0.1], [-3.6, 5.4, 0], [3.8, 5.4, -0.03], [0, 5, 0.05]]) d.blob(x + a * k, y - 8 * k, w * k, 8.4 * k, PUMP, { bias: b, R: 6 * k }); d.limb([x, y - 15 * k], [x + 2 * k, y - 19 * k], 1.5 * k, LEAF); if (k > 0.8) d.form([[x - 9, y - 12], [x - 4, y - 17], [x + 4, y - 17], [x + 9, y - 12], [x + 5, y - 10.4], [x + 2, y - 13], [x - 2, y - 9.6], [x - 5, y - 12.4]], FUR, { R: 3, w: 0 }); }

// --- What Nougat makes of it all -----------------------------------------------------------------------------------
/** The cheese machine: milk goes in at the top, and after a good deal of bubbling cheese comes out at the side. */
function press(i) {
  const d = stand(56, 62, 28, 57), { q } = d, b = i % 2;
  for (const x of [-20, -4, 20]) d.limb([x, -6], [x, 0], 1.8, BLACK); d.q.S(q.M().rect(4, d.foot - 9, 48, 5), WOOD, { R: 3 });
  // The kettle, round and coppery
  d.form([[-22, -10], [-24, -22], [-17, -33], [-3, -33], [4, -22], [2, -10], [-10, -7.4]], COPPER, { R: 10, bias: 0.04 }); d.band([[-23, -17], [-10, -14.6], [3, -17]], 1.3, GOLD); for (const x of [-20, -10, 0]) d.dot(x, -13.6, 2, 2, 0xfff0b0);
  d.form([[-16, -33, 1], [-19, -44, 1], [-1, -44, 1], [-4, -33, 1]], STEEL, { R: 4 }); d.blob(-10, -44, 9, 2.6, STEEL, { bias: 0.1 }); d.blob(-10, -44, 7, 1.7, FUR, { w: 0 }); // the funnel
  q.S(q.M().ellipse(d.cx - 10, d.foot - 23, 5), GOLD, { R: 2 }); q.p.fill(q.M().ellipse(d.cx - 10, d.foot - 23, 3.6), 0xfffaf0); d.q.p.line(d.cx - 10, d.foot - 23, d.cx - 10 + [-2, 0, 2, 0][i], d.foot - 23 - [2, 3, 2, 3][i], 0xd83048); // a dial
  // A pipe to the screw press, and the little chimney
  q.S(q.M().stroke(q.path([[3, -26], [10, -30], [13, -25]].map(d.at)), 1.8), COPPER, { R: 2 }); d.limb([-19, -34], [-21, -50 - b], 1.6, BLACK); d.form([[-24, -50 - b, 1], [-21, -54 - b], [-18, -50 - b, 1]], CRIMSON, { R: 2 });
  for (const x of [9, 24]) d.limb([x, -9], [x, -34], 1.5, WOOD); d.limb([7, -35], [26, -35], 2.2, WOOD); d.limb([16.5, -42 + b * 2], [16.5, -20 + b * 2], 1.3, STEEL); d.limb([11, -43 + b * 2], [22, -43 + b * 2], 1.4, CRIMSON); d.blob(11, -43 + b * 2, 1.9, 1.9, GOLD); d.blob(22, -43 + b * 2, 1.9, 1.9, GOLD);
  d.q.S(q.M().rect(d.cx + 11, d.foot - 21 + b * 2, 11, 3), WOOD, { R: 2 }); d.form([[10, -9, 1], [9.6, -16, 1], [23.4, -16, 1], [23, -9, 1]], CANVAS, { R: 3 }); d.dot(16.5, -12, 12, 1, 0xc8bca8);
  snowcap(d, 7, 26, -36.4, 1.6, 2); star(q, d.cx - 21, d.foot - 29, 2.6); return d;
}
/** A bit of fence. mask: 1 goes on to the right, 2 to the left, 4 down, 8 up. */
function fence(mask) {
  const d = stand(24, 34, 12, 30), { q } = d;
  if (mask & 8) for (const x of [-3, 3]) d.limb([x * 0.5, -10], [x * 0.5, -19], 1.1, FUR);
  for (const [m, s] of [[1, 1], [2, -1]]) if (mask & m) for (const y of [-6, -12]) { const r = q.M().rect(s > 0 ? 12 : 1, d.foot + y - 1, 11, 3); q.S(r, FUR, { R: 2 }); stripes(d, r, 0xe03048, 6); }
  const post = q.M().capsule(d.cx, d.foot - 2, 2.6, d.cx, d.foot - 17, 2.6); q.S(post, FUR, { R: 3 }); stripes(d, post, 0xe03048, 7); d.blob(0, -19, 3, 2.6, GOLD); d.blob(0, -0.4, 4.4, 1.8, FUR, { w: 0 });
  if (mask & 4) for (const y of [-6, -12]) { const r = q.M().rect(11, d.foot + y, 3, 7); q.S(r, FUR, { R: 2, bias: -0.05 }); }
  return d;
}
function trunk(open) {
  const d = stand(34, open ? 40 : 32, 17, open ? 36 : 28);
  if (open) { d.form([[-14, -16, 1], [-13, -29], [0, -32], [13, -29], [14, -16, 1]], LEAF, { R: 6, bias: -0.1 }); d.dot(0, -21, 23, 9, 0x10302c); }
  d.q.S(d.q.M().rect(3, d.foot - 15, 28, 15), LEAF, { R: 4 }); if (!open) d.form([[-14, -14, 1], [-13, -22], [0, -24.6], [13, -22], [14, -14, 1]], LEAF, { R: 6, bias: 0.06 });
  d.dot(0, -14, 27, 2, 0xffc838); for (const x of [-9, 9]) { d.dot(x, open ? -7 : -11, 3, open ? 14 : 21, 0xe09828); d.dot(x, -7, 1, 12, 0xffe080); } if (open) d.dot(0, -15.6, 24, 3, 0xfff0a0); d.blob(0, -12, 3, 3.4, GOLD); d.dot(0, -11.6, 2, 2, 0x4c2810);
  if (!open) d.form([[-13, -20], [-8, -25], [4, -26], [11, -23], [5, -21.6], [0, -23], [-6, -20.6]], FUR, { R: 3, w: 0 });
  return d;
}
function planter() {
  const d = stand(44, 32, 22, 28); d.form([[-19, 0, 1], [-20, -9, 1], [20, -9, 1], [19, 0, 1]], WOOD, { R: 4, tex: (x) => ((x - 2) % 8 === 0 ? -0.2 : 0) }); d.dot(0, -9, 38, 2, 0x4c2c24);
  for (const [x, y] of [[-15, -12], [-8, -11], [0, -12], [8, -11], [15, -12]]) d.blob(x, y, 4.4, 3, LEAF); for (const x of [-10, 10]) flower(d, x, -16, 6.4); for (const x of [-17, -2, 3, 18]) { d.limb([x, -11], [x, -17], 0.6, LEAF); d.form([[x, -20, 1], [x - 3, -14.6], [x + 3, -14.6]], FUR, { R: 2, bias: 0.1 }); } snowcap(d, -20, 20, -8, 1.4, 4); return d;
}
/** A gingerbread house on a pole, for guests with wings. */
function birdhouse() {
  const d = stand(34, 60, 17, 56), { q } = d, pole = q.M().capsule(d.cx, d.foot - 1, 2.2, d.cx, d.foot - 28, 2.2); q.S(pole, FUR, { R: 3 }); stripes(d, pole); d.blob(0, -0.6, 6, 2.2, FUR, { w: 0 });
  d.limb([-11, -27], [11, -27], 1.8, WOOD); d.form([[-8.6, -28, 1], [-8.6, -40, 1], [0, -48, 1], [8.6, -40, 1], [8.6, -28, 1]], GINGER, { R: 5 }); d.blob(0, -36, 3.4, 3.4, BLACK, { bias: -0.2 }); for (let x = -7; x < 8; x += 3) d.dot(x, -29.4, 2, 1, 0xfffaf4);
  d.form([[-13.6, -38], [-1, -51.6, 1], [1, -51.6, 1], [13.6, -38], [10.4, -37], [6, -43], [2.4, -41.6], [0, -45], [-3, -42], [-6, -43], [-10, -36.6]], FUR, { R: 4 }); spot(d, -6, -33, 1.2, 0x50c060); spot(d, 6, -33, 1.2, BERRY); spot(d, 0, -52, 1.8, 0xffd040); return d;
}
/** A star that never freezes. i: three pictures of falling water. */
function fountain(i) {
  const d = stand(56, 70, 28, 63), { q } = d, { p, M } = q, foot = d.foot;
  d.blob(0, -9, 25, 10, ROCK, { R: 8 }); d.form([[-25, -10], [-24, -16], [0, -22], [24, -16], [25, -10], [22, -3], [0, 1.6], [-22, -3]], ROCK, { R: 8, bias: 0.05, tex: (x, y) => ((x + Math.floor((y - foot) / 7) * 6 + 100) % 13 === 0 || (y - foot + 70) % 7 === 0 ? -0.14 : 0) });
  const pool = M().ellipse(d.cx, foot - 15, 21, 6.6); p.fill(pool.grow(1), INK).fill(pool, (x, y) => pick([0x3084c8, 0x4ca4dc, 0x88d0f0, 0xd8f8ff], 1.4 + Math.sin(x * 0.7 + i * 2.1) * Math.sin(y * 1.4 + i * 2.1) * 1.5 + bayer(x, y)));
  const post = M().capsule(d.cx, foot - 14, 3.4, d.cx, foot - 34, 2.8); q.S(post, FUR, { R: 3 }); stripes(d, post); d.blob(0, -34, 10, 3.4, ICE); star(q, d.cx, foot - 45, 8);
  const drop = (x, y, w, h, c) => p.rect(Math.round(d.cx + x), Math.round(foot + y), w, h, c);
  for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const u = k / 12, x = s * (6 + u * 9), y = -36 - Math.sin(u * 1.9) * 6 + u * u * 24; drop(x - 1, y, 2, 2, (k + i) % 3 ? 0x9ce0fc : 0xffffff); } for (const [x, k] of [[-8, 0], [0, 1], [8, 2]]) for (let v = 0; v < 6; v++) drop(x, -31 + v * 2.6, 1, 2, (v + i + k) % 3 ? 0x9ce0fc : 0xffffff);
  for (const x of [-15, -6, 6, 14]) drop(x - 2 + ((i + x) & 1), -15 + (x & 1), 4, 1, 0xffffff);
  d.form([[-25, -12], [-20, -17], [-14, -16], [-19, -12]], FUR, { R: 3, w: 0 }); d.form([[25, -12], [20, -17], [14, -16], [19, -12]], FUR, { R: 3, w: 0 }); return d;
}
/** The bucket while somebody is milking; k: from empty to full. */
function pail(k) { const d = stand(18, 18, 9, 15); d.form([[-6.6, -9, 1], [-5, 0, 1], [5, 0, 1], [6.6, -9, 1]], STEEL, { R: 4 }); d.dot(0, -3, 11, 1, 0x5c6c90); d.blob(0, -9, 6.6, 2.4, STEEL, { bias: -0.2 }); if (k) d.blob(0, -8 - k * 0.5, 3.4 + k * 0.6, 1 + k * 0.3, FUR, { w: 0, bias: 0.2 }); d.band([[-6.4, -9], [-3, -3.6], [3, -3.6], [6.4, -9]], 0.7, BLACK, { w: 0 }); return d; }
/** Robins: 0 stands, 1 pecks, 2 and 3 fly. */
function robin(i) { const d = stand(18, 16, 9, 13); if (i > 1) d.form([[0, -6, 1], [-4, i === 2 ? -13 : -1, 1], [3, i === 2 ? -11 : -3]], BARK, { R: 2, bias: 0.1 }); d.form([[-7, -5, 1], [-3, -7], [2, -7], [4, -3], [0, -1], [-4, -2]], BARK, { R: 3, bias: 0.06 }); const y = i === 1 ? -4 : -8; d.blob(3, y, 3, 2.8, BARK, { bias: 0.06 }); d.blob(2.6, i === 1 ? -3 : -4.6, 2.8, 2.6, CRIMSON, { w: 0, bias: 0.12 }); d.dot(6.6, y + 0.6 + (i === 1 ? 1 : 0), 2, 1, 0xf8b030); d.dot(3.6, y - 0.8, 1, 1, INK); if (i < 2) for (const x of [-0.6, 1.4]) d.dot(x, 0, 1, 2, 0x84502c); return d; }

// --- Pistachio -------------------------------------------------------------------------------------------------------
const eyes2 = (d, spots, face) => { for (const [x, y] of spots) { if (face === 'blink') { d.dot(x, y + 1, 4, 1, DARK); continue; } d.dot(x, y, 4, 5, DARK); d.dot(x - 0.6, y - 1, 1, 2, 0xffffff); d.dot(x + 1, y + 1.4, 1, 1, 0xc89070); } };
/** A squirrel with an acorn for a hat. */
function squirrel({ face = 'open' } = {}) {
  const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot, 0.82), y = -27, tex = (a, b) => Math.sin(a * 1.1 + b * 0.5) * 0.08;
  // The tail goes first: it is larger than she is
  d.form([[4, -5], [13, -4], [20, -12], [18.6, -24], [21, -34], [17, -43], [9, -42], [7, -34], [11, -30], [9, -20], [5, -13]], RUSSET, { R: 9, tex }); d.form([[8, -9], [14, -11], [14.6, -22], [17, -33], [13.6, -38.4], [11, -35], [13, -28], [11, -18]], CREAM, { R: 5, w: 0, bias: -0.05 });
  for (const s of [-1, 1]) d.blob(s * 5, -2.2, 5.4, 3, RUSSET);
  d.form([[-7, -20], [7, -20], [10, -9], [7, -3], [-7, -3], [-10, -9]], RUSSET, { R: 8 }); d.form([[-5, -19, 1], [5, -19, 1], [7.4, -9], [5.4, -3.4, 1], [-5.4, -3.4, 1], [-7.4, -9]], LEAF, { R: 6 }); d.dot(0, -10, 12, 1, 0xc0f090); d.form([[-3, -9, 1], [3, -9, 1], [2.6, -5], [-2.6, -5]], GOLD, { R: 2 });
  for (const s of [-1, 1]) { d.limb([s * 7, -17], [s * 10.6, -11], 2.6, RUSSET, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 10.4, -9.4, 2.6, 2.6, CREAM); }
  { d.form([[-13.6, -11], [-14, -16], [-10, -18], [-6.6, -16], [-7, -11], [-10, -8, 1]], WOOD, { R: 4 }); d.form([[-15, -15], [-10, -20], [-5.6, -15], [-10, -13.6]], BARK, { R: 3 }); } // never without a nut
  d.band([[-7, -19], [0, -17], [7, -19]], 2, CRIMSON);
  for (const s of [-1, 1]) { d.form([[s * 5, y - 7], [s * 8.4, y - 19, 1], [s * 12.6, y - 5]], RUSSET, { R: 4 }); d.form([[s * 7, y - 8], [s * 8.8, y - 14.4, 1], [s * 10.6, y - 6]], PEACH, { R: 2, w: 0 }); d.dot(s * 8.4, y - 19, 1, 3, 0x8c3c18); }
  d.blob(0, y, 13, 10.6, RUSSET, { R: 9, tex }); d.blob(-5, y + 4.4, 6, 4.6, CREAM, { w: 0, R: 5 }); d.blob(5, y + 4.4, 6, 4.6, CREAM, { w: 0, R: 5 }); d.blob(0, y + 3, 4, 4.4, CREAM, { w: 0 });
  eyes2(d, [[-5.8, y + 0.2], [5.8, y + 0.2]], face); for (const s of [-1, 1]) d.dot(s * 9.8, y + 4, 3, 2, 0xf49890); d.blob(0, y + 2.6, 2, 1.5, BLACK); d.dot(-0.6, y + 2, 1, 1, 0xd0d8f8);
  if (face === 'talk') { d.dot(0, y + 7, 5, 4, DARK); d.dot(0, y + 5.6, 3, 1, 0xffffff); d.dot(0, y + 8, 3, 1, 0xf47c80); } else { d.dot(0, y + 5, 1, 2, DARK); d.dot(0, y + 6.4, 5, 1, DARK); d.dot(0, y + 7.4, 2, 2, 0xffffff); }
  d.form([[-11, y - 5.4], [-9, y - 11], [0, y - 14], [9, y - 11], [11, y - 5.4], [0, y - 7.6]], BARK, { R: 6, bias: 0.1, tex: (a, b) => ((a + b) % 3 === 0 || (a - b + 90) % 3 === 0 ? -0.16 : 0.03) }); d.limb([0, y - 13], [2, y - 17], 1.2, WOOD); d.form([[2, y - 15, 1], [7, y - 18], [9, y - 14, 1], [5, y - 13]], LEAF, { R: 2 });
  return d.p;
}
function portrait(face) {
  const q = pen(FACE, FACE, { k: 1.06 }), k = q.k, X = 29, Y = 34, at = (l) => l.map(([x, y, z]) => (z ? [X + x * k, Y + y * k, 1] : [X + x * k, Y + y * k])), B = (x, y, rx, ry, col, o = {}) => q.S(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k, o.rot ?? 0), col, { R: Math.min(rx, ry), ...o }), dark = (x, y, rx, ry, c = DARK) => q.p.fill(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k), c), F = (pts, col, o) => q.S(q.shape(at(pts)), col, { R: 5, ...o }), tex = (a, b) => Math.sin(a * 0.9 + b * 0.4) * 0.07;
  F([[16, 26], [26, 14], [23, 0], [27, -14], [20, -22], [15, -12], [17, 4], [12, 18]], RUSSET, { R: 9, tex }); F([[-15, 21], [0, 17], [15, 21], [18, 30, 1], [-18, 30, 1]], LEAF); q.S(q.M().stroke(q.path(at([[-13, 20], [0, 23], [13, 20]])), 3.6 * k), CRIMSON, { R: 3 });
  for (const s of [-1, 1]) { F([[s * 8, -9], [s * 15, -30, 1], [s * 21, -5]], RUSSET, { R: 6 }); F([[s * 12, -10], [s * 15.4, -22, 1], [s * 18, -6]], PEACH, { R: 3, w: 0 }); }
  B(0, 3, 21, 17.6, RUSSET, { R: 15, tex }); B(-8, 10.4, 10.4, 8, CREAM, { w: 0, R: 7 }); B(8, 10.4, 10.4, 8, CREAM, { w: 0, R: 7 }); B(0, 8, 7, 8, CREAM, { w: 0 });
  for (const s of [-1, 1]) { if (face === 'blink') dark(s * 9.6, 4, 4, 1); else { dark(s * 9.6, 3, 4.2, 5.4); dark(s * 9.6 - 1.2, 0.8, 1.7, 1.9, 0xffffff); dark(s * 9.6 + 1.4, 5.4, 1, 1, 0xe8d0b8); } dark(s * 15.6, 10, 3.4, 2.2, 0xf8a498); }
  B(0, 7.4, 3.2, 2.3, BLACK); dark(-1, 6.8, 0.9, 0.7, 0xd0d8f8);
  if (face === 'talk') { dark(0, 14.6, 4.6, 3.8); dark(0, 12.6, 2.2, 1.7, 0xffffff); dark(0, 16.6, 2.8, 1.4, 0xf47c80); } else { q.p.path(at([[-5, 12], [-2.4, 13.4], [0, 11.6], [2.4, 13.4], [5, 12]]).map((v) => v.map(Math.round)), DARK); dark(0, 15, 1.7, 1.7, 0xffffff); }
  F([[-18, -7], [-15, -17], [0, -23], [15, -17], [18, -7], [0, -11]], BARK, { R: 8, bias: 0.1, tex: (a, b) => ((a + b) % 4 === 0 || (a - b + 90) % 4 === 0 ? -0.15 : 0.03) }); q.S(q.M().capsule(...at([[0, -21]])[0], 1.8, ...at([[3, -28]])[0], 1.6), WOOD, { R: 2 }); F([[3, -25, 1], [11, -30], [15, -23, 1], [8, -21]], LEAF, { R: 3 });
  return q.p;
}

// --- Things to carry ---------------------------------------------------------------------------------------------------
const bagOf = (col, draw) => icon((d, q) => { q.S(q.M().rect(4, 3, 12, 14), CANVAS, { R: 3 }); q.p.rect(4, 3, 12, 3, col).rect(4, 5, 12, 1, INK, 90); draw(d, q); });
const lump = (c) => icon((d) => { for (const [x, y, w, h] of [[-3, 2, 5.4, 4.8], [4, 3, 4.4, 4], [1, -3.4, 4.8, 4.6]]) { d.form([[x - w, y + h * 0.3, 1], [x - w * 0.4, y - h, 1], [x + w * 0.6, y - h * 0.8, 1], [x + w, y + h * 0.2, 1], [x + w * 0.3, y + h, 1], [x - w * 0.6, y + h * 0.9, 1]], c, { R: 4, bias: 0.05 }); d.dot(x - w * 0.2, y - h * 0.4, 2, 1, 0xffffff); } });
const wedge = (d, col, dot) => { d.form([[-8, 1, 1], [5, -6, 1], [8, -2.4], [8, 1, 1]], col, { R: 4, bias: 0.12 }); d.form([[-8, 1, 1], [8, 1, 1], [8, 6.6, 1], [-8, 6.6, 1]], col, { R: 4 }); for (const [x, y, r] of [[-3, 4, 1.7], [3.4, 3.4, 1.3], [5.6, -1.6, 1], [0, -0.6, 1]]) d.q.p.fill(d.q.M().ellipse(10 + x, 10 + y, r, r * 0.9), dot); };
const ICONS = {
  pail: () => icon((d) => { d.band([[-6, -4], [-4, -9], [4, -9], [6, -4]], 0.8, BLACK); d.form([[-7, -4, 1], [-5, 7, 1], [5, 7, 1], [7, -4, 1]], STEEL, { R: 5 }); d.blob(0, -4, 7, 2.2, STEEL, { bias: -0.24 }); d.dot(0, 3, 11, 1, 0x5c6c90); d.dot(0, 1, 11, 1, 0xe03048); }),
  milk: () => icon((d, q) => { d.form([[-5, 7.4], [-5.4, -1], [-2.4, -5, 1], [-2.4, -8, 1], [2.4, -8, 1], [2.4, -5, 1], [5.4, -1], [5, 7.4]], FUR, { R: 5 }); q.S(q.M().rect(7, 1, 7, 3), CRIMSON, { R: 2 }); q.p.rect(6, 11, 9, 4, 0x9cd4f8); q.p.rect(8, 12, 1, 2, 0x744028).rect(12, 12, 1, 2, 0x744028).rect(9, 13, 3, 2, 0x744028); q.p.set(7, 11, 0x744028); q.p.set(13, 11, 0x744028); }),
  cheese: () => icon((d) => wedge(d, CHEESE, 0xc88018)),
  brie: () => icon((d) => { wedge(d, FUR, 0xb8c4e0); d.dot(0, 1, 15, 1, 0xf8e0a0); for (const [x, y] of [[-4, 4], [2, 5], [5, 3]]) d.dot(x, y, 2, 1, 0x50a068); d.blob(1, -4.6, 2.6, 2, CRIMSON); d.dot(1, -3.4, 5, 1, 0xffffff); }),
  copper: () => lump(COPPER), silver: () => lump(SILVER),
  shroom: () => icon((d) => { cap(d, 0, 7.4, 1.05, CRIMSON); d.band([[-6.4, 2.4], [0, 3.8], [6.4, 2.4]], 1.7, FUR); d.blob(1.6, -7.4, 1.8, 1.8, FUR); }),
  moon: () => icon((d) => { d.limb([0, 7], [0, 0], 2.2, PALE); d.form([[-8, 1], [-5.6, -6], [5.6, -6], [8, 1], [0, 2.4]], MOON, { R: 6, bias: 0.08 }); for (const [x, y] of [[-3, -2], [2, -4], [4.6, -0.6]]) d.dot(x, y, 2, 2, 0xffffff); }),
  berry: () => icon((d) => { for (const [x, y] of [[-3.8, 2], [3.8, 2.6], [0, -3]]) { d.blob(x, y, 4, 4, BLUE); d.dot(x + 0.4, y - 1.4, 2, 1, 0x1c2060); d.dot(x - 1.6, y - 1.4, 1, 1, 0xffffff); } d.form([[0, -7, 1], [5, -9], [7, -5.6, 1], [3, -5]], LEAF, { R: 2 }); }),
  snowdrop: () => icon((d, q) => { q.p.path([[7, 18], [8, 9], [11, 4], [14, 6]], 0x186040); q.p.path([[8, 18], [9, 9], [11, 5]], 0x74cc68); d.form([[4, -5, 1], [-0.4, 4], [2.4, 3], [4, 5.4], [5.8, 3], [8.4, 4]], FUR, { R: 4, bias: 0.1 }); d.dot(4, 3, 2, 1, 0x50b060); d.form([[-3, 7, 1], [-7.6, 1], [-7, -4, 1], [-3.6, 2]], LEAF, { R: 2 }); }),
  bloom: () => icon((d) => flower(d, 0, 0, 9)),
  cone: () => icon((d) => { d.form([[0, 8, 1], [-5.6, 3], [-4.8, -3], [0, -7, 1], [4.8, -3], [5.6, 3]], BARK, { R: 5, bias: 0.08, tex: (x, y) => ((x + y) % 4 === 0 || (x - y + 60) % 4 === 0 ? -0.22 : 0.05) }); d.form([[-3, -4.6], [0, -8.4], [3, -4.6]], FUR, { R: 2, w: 0 }); }),
  floss: () => icon((d) => { d.limb([0, 1], [0, 8.4], 1.1, WOOD); for (const [x, y, r] of [[-3.4, 0, 4.4], [3.4, 0, 4.4], [0, -4, 5]]) d.blob(x, y, r, r * 0.9, FLOSS); d.blob(0, -1.4, 6, 5, FLOSS, { w: 0, tex: (x, y) => Math.sin(x * 0.9 + y * 1.3) * 0.12 }); }),
  mint: () => icon((d) => { for (const [x, y, r] of [[-4, 2.4, 0.5], [4, 2.4, -0.5]]) d.blob(x, y, 5.4, 3.2, MINT, { rot: r }); d.blob(0, -3, 3.8, 5.4, MINT, { bias: 0.06 }); for (const [x, y, w, h] of [[0, -3, 1, 8], [-4, 2.4, 6, 1], [4, 2.4, 6, 1]]) d.dot(x, y, w, h, 0xffffff); d.limb([0, 3], [0, 7.6], 0.8, LEAF); }),
  straw: () => icon((d) => { d.form([[0, 8, 1], [-6, 1], [-4.6, -4], [0, -3], [4.6, -4], [6, 1]], CRIMSON, { R: 5, bias: 0.04 }); for (const [x, y] of [[-3, 0], [1, -0.6], [3.6, 1], [-1, 3], [1.6, 4]]) d.dot(x, y, 1, 1, 0xffe0a0); for (const s of [-1, 0, 1]) d.form([[0, -3, 1], [s * 5 - 1.6, -5.4], [s * 5, -8, 1], [s * 5 + 1.6, -5]], LEAF, { R: 2 }); }),
  pumpkin: () => icon((d) => gourd(d, 0, 7.6, 0.74)),
  mintseed: () => bagOf(0x5ca49c, (d) => { d.blob(-2, 3, 2.6, 1.8, MINT, { rot: 0.5 }); d.blob(2, 1, 2.6, 1.8, MINT, { rot: -0.5 }); }),
  strawseed: () => bagOf(0xe04250, (d) => { d.form([[0, 5.6, 1], [-3, 1], [0, -1], [3, 1]], CRIMSON, { R: 3 }); d.dot(0, -1, 4, 1, 0x309850); }),
  pumpseed: () => bagOf(0xf07c18, (d) => { d.blob(-1.6, 2.4, 2.4, 2.8, PUMP); d.blob(1.8, 2.4, 2.4, 2.8, PUMP); d.dot(0, -1, 1, 2, 0x309850); }),
};

export const forestSteps = [
  (a) => {
    for (const [k, f] of Object.entries(things)) a.town[k] = still(f());
    a.town.crops = [a.town.crop, ...[1, 2, 3].map((k) => [0, 1, 2, 3, 4].map((i) => still(crop(k, i))))];
    a.town.robin = [0, 1, 2, 3].map((i) => still(robin(i))); a.town.pail = [0, 1, 2, 3, 4].map((k) => still(pail(k)));
    for (const [k, f] of Object.entries(ICONS)) a.icons[k] = f().canvas();
  },
  (a) => {
    a.town.press = [0, 1, 2, 3].map((i) => still(press(i))); a.town.fence = Array.from({ length: 16 }, (_, i) => still(fence(i))); a.town.trunk = still(trunk(false)); a.town.trunkOpen = still(trunk(true)); a.town.planter = still(planter()); a.town.birdhouse = still(birdhouse()); a.town.fountain = [0, 1, 2].map((i) => still(fountain(i)));
    a.keeper.squirrel = Object.fromEntries([['stand', {}], ['blink', { face: 'blink' }], ['talk', { face: 'talk' }]].map(([k, o]) => [k, squirrel(o).canvas()])); a.faces.squirrel = Object.fromEntries(['open', 'talk', 'blink'].map((f) => [f, portrait(f).canvas()]));
    for (const [k, f] of [['press', () => press(0)], ['fence', () => fence(3)], ['trunk', () => trunk(false)], ['planter', planter], ['birdhouse', birdhouse], ['fountain', () => fountain(0)]]) { const d = f(); a.mini[k] = mini(d, 20).canvas(); a.model[k] = mini(d, 40).canvas(); }
  },
];
