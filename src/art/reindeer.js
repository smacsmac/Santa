// Reindeer, and everything that comes with them: a candy cane to tie them to, a
// stable to keep them in, new rods, new dishes, and the signs of what a dish does.
import { Pix, ramp, bayer, noise, rng } from '../core/pix.js';
import { INK, FUR, STEEL, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, star } from './chibi.js';
import { stand } from './walkers.js';
import { T, BARK, ROCK, ICE, LEAF, WOOD, PLUM, CANVAS, BERRY, ROYAL, pick, spot, stripes, icon, still, yard } from './town.js';
import { things as bank, hall, garland, mat, rodIcon, GINGER, YELLOW, BRICK } from './river.js';

// --- The animal -------------------------------------------------------------------------------------------
export const DEER = { w: 80, h: 82, cx: 40, foot: 76, k: 1.22 }; // large enough for two riders, one behind the other
const COAT = ramp([0x3c2014, 0x6c3c20, 0xa06434, 0xc88c50, 0xe4b478, 0xf8dcac], 9), PALE = ramp([0x786878, 0xb0a0a4, 0xe0d4cc, 0xf8f0e6, 0xfffdf8], 8), HORN = ramp([0x4c3020, 0x8c6440, 0xc8a070, 0xecd4a4, 0xfff4d4], 7), HOOF = ramp([0x140c14, 0x2c2028, 0x4c3c44, 0x7c6c74], 5);
/** Five coats; the first is the one it is painted in. */
export const COATS = [COAT, ramp([0x5c5878, 0x948eac, 0xc8c4d4, 0xe8e4ec, 0xf8f6fa, 0xffffff], 9), ramp([0x1c1018, 0x382020, 0x583428, 0x7c4c38, 0xa06c50, 0xc89878], 9), ramp([0x283048, 0x485474, 0x74809c, 0xa0acc0, 0xc8d4e0, 0xecf4f8], 9), ramp([0x5c2008, 0x9c4010, 0xd46c20, 0xf49840, 0xfcc478, 0xffe8b8], 9)];
export const COAT_COUNT = COATS.length;
/** A nose is painted in colours that nothing else has, so that it can be given others; see suit() in town/reindeer.js. */
export const SNOUT = ramp([0x3f0e2e, 0x7f1a3a, 0xba2a46, 0xe24452, 0xf66a6e, 0xfdb2a6], 9);
/** The noses there are: colours from dark to light, and the light they give at night. The first one is small and black, the last one is all of the others in turn. */
export const NOSES = [
  { name: 'BLACK', dot: 0x2c2838 }, { name: 'RED', dot: 0xff4050, dye: ramp([0x3c0c2c, 0x7c1838, 0xb82844, 0xe04250, 0xf4686c, 0xffb0a4], 9) }, { name: 'ORANGE', dot: 0xff9030, dye: ramp([0x4c1808, 0x98400c, 0xd86c14, 0xf89434, 0xfcc070, 0xffeac0], 9) },
  { name: 'YELLOW', dot: 0xffd840, dye: ramp([0x4c3008, 0x946c10, 0xd8a820, 0xf8d43c, 0xfcf08c, 0xfffce0], 9) }, { name: 'GREEN', dot: 0x50e868, dye: ramp([0x0c3020, 0x14683c, 0x28a050, 0x54d070, 0xa0f098, 0xe4fcd4], 9) }, { name: 'BLUE', dot: 0x50a8ff, dye: ramp([0x101c50, 0x24409c, 0x3474dc, 0x60a8f8, 0xa8d8fc, 0xe8f8ff], 9) },
  { name: 'PURPLE', dot: 0xa868ff, dye: ramp([0x24144c, 0x4c2c94, 0x7c4cd4, 0xa880f0, 0xd4b8fc, 0xf4ecff], 9) }, { name: 'PINK', dot: 0xff70c8, dye: ramp([0x3c1048, 0x8c2878, 0xd850a8, 0xf488c8, 0xfcc0e4, 0xfff0fa], 9) }, { name: 'RAINBOW', dot: 0xffffff },
];
const LEGS = { stand: [0, 0, 0, 0], a: [6, 3, -4, -7], b: [-5, -2, 5, 2] }; // how far each hoof is from its place: far front, near front, far back, near back

/** dir: d, u, s, and f and b half way between them, as in walkers.js. pose: stand, a, b, graze or blink. only: 'head' leaves everything else out. */
function deer(dir, pose, { tame = false, nose = false, only = null } = {}) {
  const d = stand(DEER.w, DEER.h, DEER.cx, DEER.foot, DEER.k), step = LEGS[pose] ?? LEGS.stand, run = pose === 'a' || pose === 'b', b = pose === 'a' ? -2 : 0, shut = pose === 'blink', snout = nose ? SNOUT : BLACK;
  // Antlers in one piece: a beam and its tines, joined before anything is painted
  const antler = (x, y, s, k = 1) => { const m = d.q.M(); for (const [pts, r] of [[[[0, 0], [2.4, -4.4], [6, -8.6], [6.2, -15.6]], 1.25], [[[2.2, -4], [6.6, -3.8], [8.6, -6.4]], 0.95], [[[5.8, -8.4], [10.6, -9.6], [12, -13.4]], 1]]) m.or(d.q.M().stroke(d.q.path(pts.map(([a, b]) => d.at([x + s * a * k, y + b * k ** 0.5]))), r)); d.q.S(m, HORN, { R: 2, bias: s < 0 ? 0.04 : -0.04 }); };
  const bell = (x, y) => { d.blob(x, y, 1.9, 1.9, GOLD, { R: 2 }); d.dot(x, y + 0.8, 1, 1, 0x7c4410); };
  const eye = (x, y, w = 3) => { if (shut) { d.dot(x, y + 1, w + 1, 1, INK); return; } d.dot(x, y, w, 5, INK); d.dot(x - (w > 2 ? 0.8 : 0), y - 1, 1, 2, 0xffffff); };
  const leg = (x, y, dx, far, len = 11) => { const up = Math.abs(dx) > 3 ? 1.4 : 0; d.limb([x, y], [x + dx * 0.45, y + len * 0.5 - up], 2.5, COAT, { bias: far ? -0.14 : -0.02, r1: 2 }); d.limb([x + dx * 0.45, y + len * 0.5 - up], [x + dx, y + len - up], 2, PALE, { bias: far ? -0.2 : -0.06 }); d.blob(x + dx + (dir === 's' ? 0.5 : 0), y + len + 0.8 - up, 2.5, 1.7, HOOF, { bias: far ? -0.1 : 0.04 }); };
  if (dir === 's') {
    const low = pose === 'graze', hx = low ? 19 : 15 + (run ? 1.6 : 0), hy = low ? -7.4 : -32 + b;
    if (only) return d.p;
    leg(6.6, -13 + b, step[0], true, 11 - b); leg(-10, -13 + b, step[2], true, 11 - b); leg(9, -13 + b, step[1], false, 11 - b); leg(-7.6, -13 + b, step[3], false, 11 - b);
    d.form([[-14, -23 + b], [-19.6, -27.6 + b], [-19, -20.6 + b]], PALE, { R: 2 }); // tail
    const body = d.q.shape([[-15.6, -18 + b], [-12.6, -24 + b], [-5, -25 + b], [4, -24.4 + b], [10, -23 + b], [12, -16 + b], [8, -10.6 + b], [0, -9.8 + b], [-7, -9.6 + b], [-13, -11.6 + b]].map(d.at)).or(d.q.shape((low ? [[3, -23], [9, -24], [17, -14], [17, -6], [11, -9], [5, -13]] : [[1, -24 + b], [7, -31 + b], [12, -36 + b], [18, -30 + b], [14.6, -21 + b], [12, -13 + b], [6, -13 + b]]).map(d.at)));
    d.q.S(body, COAT, { R: 8 });
    const chest = (pts, o) => d.q.S(d.q.shape(pts.map(d.at)).and(body), PALE, { R: 4, w: 0, ...o });
    chest([[-9, -10.6 + b], [0, -11.6 + b], [8, -12 + b], [4, -8 + b], [-5, -7.6 + b]], { bias: -0.1 }); chest(low ? [[9, -14], [14, -11], [18, -4], [11, -5], [7, -10]] : [[11, -28 + b], [16, -28 + b], [15.6, -20 + b], [11, -10 + b], [7, -14 + b]]);
    if (tame) { d.form([[-9, -25.6 + b, 1], [3, -26.4 + b, 1], [5, -14 + b, 1], [-10.4, -13.6 + b, 1]], CRIMSON, { R: 6 }); d.band([[-10.2, -14 + b], [4.8, -14.4 + b]], 1, GOLD, { R: 1, w: 0 }); d.dot(-3, -19 + b, 3, 3, 0xffe070); d.dot(-3, -19 + b, 1, 5, 0xffe070); d.dot(-3, -19 + b, 5, 1, 0xffe070); }
    if (tame && !low) { d.band([[6, -23 + b], [10, -20 + b], [14, -21.6 + b]], 1.7, CRIMSON); bell(8, -20 + b); bell(12, -19 + b); }
    // Ear, antlers, head
    antler(hx + 1.4, hy - 6, 1, 0.8); antler(hx - 3, hy - 6, -1, 0.95);
    d.form([[hx - 5, hy - 3], [hx - 12, hy - 6, 1], [hx - 7, hy + 1.6]], COAT, { R: 2.4, bias: -0.05 });
    d.blob(hx, hy - 0.4, 7.8, 7, COAT, { R: 6, bias: 0.03 }); d.blob(hx + 6.6, hy + 2.8, 4.8, 3.8, PALE, { R: 4 });
    d.blob(hx + 9.8, hy + 0.8, nose ? 2.7 : 2.2, nose ? 2.5 : 1.8, snout, { bias: nose ? 0.14 : 0 }); if (nose) d.dot(hx + 9, hy, 1, 1, 0xffffff);
    d.dot(hx + 6.6, hy + 4.8, 4, 1, 0x8c6460); eye(hx + 1.8, hy - 0.6); d.dot(hx - 1.4, hy + 3, 3, 1, 0xf49c90);
    if (tame) d.band([[hx + 2.6, hy + 5.4], [hx + 3.6, hy - 2.6]], 0.8, CRIMSON, { w: 0 });
    return d.p;
  }
  if (dir === 'd') {
    const hy = -21 + b + (pose === 'graze' ? 6 : 0), head = () => {
      antler(-4, hy - 5.6, -1); antler(4, hy - 5.6, 1);
      for (const s of [-1, 1]) { d.form([[s * 6, hy - 4], [s * 15, hy - 6.4, 1], [s * 7.6, hy + 1.4]], COAT, { R: 2.4, bias: s < 0 ? 0 : -0.06 }); d.form([[s * 8, hy - 3], [s * 13, hy - 5, 1], [s * 8.4, hy - 0.4]], PEACH, { R: 2, w: 0, bias: -0.06 }); }
      d.form([[-8, hy - 3], [-5, hy - 7.6], [5, hy - 7.6], [8, hy - 3], [7, hy + 4], [4.4, hy + 9], [-4.4, hy + 9], [-7, hy + 4]], COAT, { R: 7, bias: 0.02 });
      d.blob(0, hy + 6.6, 5.6, 4.4, PALE, { R: 4 }); d.blob(0, hy + 4.4, nose ? 3.2 : 2.6, nose ? 2.8 : 1.9, snout, { bias: nose ? 0.14 : 0 }); d.dot(-1, hy + 3.4, 1, 1, nose ? 0xffffff : 0xc8d0f0);
      d.dot(-1.6, hy + 9, 2, 1, 0x8c6460); d.dot(1.6, hy + 9, 2, 1, 0x8c6460); for (const s of [-1, 1]) { eye(s * 5, hy - 0.4); d.dot(s * 6.4, hy + 3.6, 2, 1, 0xf49c90); }
      if (tame) { for (const s of [-1, 1]) d.band([[s * 7, hy + 0.4], [s * 5.6, hy + 5]], 0.8, CRIMSON, { w: 0 }); d.blob(0, hy - 7, 2, 1.8, LEAF); d.dot(0, hy - 7.4, 2, 2, BERRY); }
    };
    if (only) { head(); return d.p; }
    for (const s of [-1, 1]) leg(s * 7, -12 + b, 0, true, 9 - b);
    d.blob(0, -18 + b, 11, 9.6, COAT, { R: 9, bias: -0.06 });
    for (const [i, s] of [-1, 1].entries()) leg(s * 4.6, -11 + b, 0, false, 10 - b - (run && (i ? pose === 'a' : pose === 'b') ? 3 : 0));
    d.form([[-6, -20 + b], [6, -20 + b], [5, -9 + b], [0, -6.6 + b], [-5, -9 + b]], PALE, { R: 5 });
    if (tame) { for (const s of [-1, 1]) d.form([[s * 4, -27 + b, 1], [s * 9.4, -25 + b], [s * 12, -14 + b, 1], [s * 8, -13 + b, 1]], CRIMSON, { R: 3, bias: s > 0 ? -0.06 : 0 }); d.band([[-7, -14 + b], [0, -10.4 + b], [7, -14 + b]], 1.8, CRIMSON); for (const [x, y] of [[-4.4, -11], [0, -9], [4.4, -11]]) bell(x, y + b); }
    head(); return d.p;
  }
  if (dir === 'f') {
    // Half way between the side and the front: rump at the back on the left, head in front on the right
    const hx = 9.6, hy = -28 + b, head = () => {
      antler(hx + 4, hy - 5.6, 1, 0.85); if (!only) antler(hx - 3.6, hy - 5.8, -1, 0.95); // the other one stays behind the rider, whose face is worth seeing
      d.form([[hx + 5, hy - 3.6], [hx + 12, hy - 7, 1], [hx + 7.4, hy + 0.6]], COAT, { R: 2.4, bias: -0.08 });
      d.form([[hx - 5, hy - 3.4], [hx - 13, hy - 6, 1], [hx - 6.8, hy + 1.8]], COAT, { R: 2.4 }); d.form([[hx - 6.6, hy - 2.6], [hx - 11, hy - 4.6, 1], [hx - 7, hy]], PEACH, { R: 2, w: 0, bias: -0.06 });
      d.form([[hx - 7.8, hy - 2.6], [hx - 4.6, hy - 7.4], [hx + 4.6, hy - 7.4], [hx + 7.8, hy - 3], [hx + 7.8, hy + 3.4], [hx + 6.6, hy + 8.4], [hx - 1, hy + 8.6], [hx - 6, hy + 4.4]], COAT, { R: 7, bias: 0.03 });
      d.blob(hx + 3.6, hy + 5.6, 5.3, 4.2, PALE, { R: 4 }); d.blob(hx + 5.6, hy + 3.4, nose ? 3 : 2.5, nose ? 2.7 : 1.9, snout, { bias: nose ? 0.14 : 0 }); d.dot(hx + 4.6, hy + 2.4, 1, 1, nose ? 0xffffff : 0xc8d0f0);
      d.dot(hx + 3.4, hy + 8, 4, 1, 0x8c6460); eye(hx - 2.2, hy - 0.4); eye(hx + 6.4, hy - 1, 2); d.dot(hx - 3.6, hy + 3.4, 3, 1, 0xf49c90);
      if (tame) { d.band([[hx - 6.6, hy + 1.4], [hx - 1.6, hy + 5]], 0.8, CRIMSON, { w: 0 }); d.blob(hx + 0.4, hy - 7, 2, 1.8, LEAF); d.dot(hx + 0.4, hy - 7.4, 2, 2, BERRY); }
    };
    if (only) { head(); return d.p; }
    const pace = (x, y, k, far, len) => leg(x, y, k * 0.8, far, len + k * 0.34);
    pace(-3, -14 + b, step[2], true, 7.6 - b); pace(-9.4, -13 + b, step[3], false, 9.6 - b); pace(8.4, -12 + b, step[0], true, 10 - b);
    d.form([[-13, -21 + b], [-17.4, -26 + b], [-17, -18.6 + b]], PALE, { R: 2 });
    const body = d.q.shape([[-13.6, -17 + b], [-11.4, -24 + b], [-4.6, -26 + b], [3, -25 + b], [9.6, -21 + b], [11.4, -14 + b], [8, -8.4 + b], [2, -7.6 + b], [-5, -9.6 + b], [-11, -11.4 + b]].map(d.at)).or(d.q.shape([[0, -23 + b], [3.6, -30 + b], [10, -33 + b], [15, -27 + b], [13, -17 + b], [8, -9 + b], [2, -13 + b]].map(d.at)));
    d.q.S(body, COAT, { R: 8 });
    const fur = (pts, o) => d.q.S(d.q.shape(pts.map(d.at)).and(body), PALE, { R: 4, w: 0, ...o }); fur([[3.6, -24 + b], [13, -24 + b], [12.4, -15 + b], [8.4, -8 + b], [4.4, -11 + b]]); fur([[-10, -11.4 + b], [-4, -11.4 + b], [2, -9 + b], [-3, -7 + b]], { bias: -0.1 });
    if (tame) { d.form([[-11, -24.6 + b, 1], [-1, -26.6 + b, 1], [2.6, -13 + b, 1], [-8.4, -14.6 + b, 1]], CRIMSON, { R: 6 }); d.band([[-8.2, -14.8 + b], [2.4, -13.2 + b]], 1, GOLD, { R: 1, w: 0 }); d.dot(-4, -19 + b, 3, 3, 0xffe070); d.dot(-4, -19 + b, 1, 5, 0xffe070); d.dot(-4, -19 + b, 5, 1, 0xffe070); d.band([[3.4, -18 + b], [7.6, -13.4 + b], [12.6, -16.4 + b]], 1.8, CRIMSON); }
    pace(3, -11.6 + b, step[1], false, 12 - b);
    if (tame) for (const [x, y] of [[4.6, -15], [8, -12.4], [11.6, -14.4]]) bell(x, y + b);
    head(); return d.p;
  }
  if (only) return d.p;
  if (dir === 'b') {
    // Half way between the side and the back: rump in front on the left, head away on the right
    const hx = 9.4, hy = -36 + b, pace = (x, y, k, far, len) => leg(x, y, k * 0.8, far, len - k * 0.34);
    antler(hx + 3.4, hy - 4.6, 1, 0.85); antler(hx - 3.4, hy - 4.8, -1, 0.95);
    pace(3.4, -14 + b, step[0], true, 8 - b); pace(-8.6, -13 + b, step[2], true, 11 - b); pace(9, -13.6 + b, step[1], false, 10 - b);
    d.blob(hx + 6, hy + 3.4, 3.4, 3, PALE, { R: 3, bias: -0.04 }); d.blob(hx + 8.6, hy + 2, nose ? 2 : 1.5, nose ? 2 : 1.4, snout, { bias: nose ? 0.14 : 0 });
    for (const [s, k] of [[-1, 1], [1, 0.8]]) d.form([[hx + s * 5 * k, hy - 2.4], [hx + s * 13 * k, hy - 5.4, 1], [hx + s * 7 * k, hy + 2.4]], COAT, { R: 2.4, bias: s > 0 ? -0.08 : -0.02 });
    const body = d.q.shape([[-14, -15 + b], [-12, -23 + b], [-5, -26.4 + b], [4, -26 + b], [10.4, -22 + b], [11.4, -15 + b], [6, -10.6 + b], [-2, -8.6 + b], [-9, -8.4 + b]].map(d.at)).or(d.q.shape([[-1, -23 + b], [3.6, -31 + b], [9, -36 + b], [15, -31 + b], [14, -20 + b], [8, -14 + b]].map(d.at)));
    d.q.S(body, COAT, { R: 8 }); d.blob(hx, hy + 0.6, 7.3, 6.8, COAT, { R: 6, bias: 0.02 }); d.dot(hx + 5.6, hy + 0.6, 1, 3, INK);
    if (tame) { d.form([[-8.6, -25.6 + b, 1], [2, -27 + b, 1], [6.4, -13 + b, 1], [-3.6, -12.4 + b, 1]], CRIMSON, { R: 6 }); d.band([[-3.4, -12.8 + b], [6.2, -13.2 + b]], 1, GOLD, { R: 1, w: 0 }); d.dot(1, -19 + b, 3, 3, 0xffe070); d.dot(1, -19 + b, 1, 5, 0xffe070); d.dot(1, -19 + b, 5, 1, 0xffe070); d.band([[hx - 5.6, hy + 7], [hx, hy + 9], [hx + 6, hy + 7.4]], 1.6, CRIMSON); }
    pace(-3, -11 + b, step[3], false, 12 - b);
    d.blob(-9.4, -13.4 + b, 3.8, 4.8, PALE, { R: 4, w: 0, bias: -0.03 }); d.form([[-12, -17.6 + b], [-10.4, -22 + b], [-7, -18 + b], [-10.6, -11.6 + b, 1]], PALE, { R: 2, bias: 0.08 });
    return d.p;
  }
  // From behind
  const hy = -33 + b + (pose === 'graze' ? 12 : 0);
  if (pose !== 'graze') { antler(-4, hy - 4, -1); antler(4, hy - 4, 1); for (const s of [-1, 1]) d.form([[s * 5, hy - 2], [s * 14, hy - 5, 1], [s * 7, hy + 3]], COAT, { R: 2.4, bias: -0.05 }); d.blob(0, hy + 1, 7.4, 7, COAT, { R: 6 }); d.form([[-6, hy + 2], [6, hy + 2], [8, -21 + b], [-8, -21 + b]], COAT, { R: 6, w: 1 }); if (tame) d.band([[-6.4, hy + 7], [0, hy + 8.4], [6.4, hy + 7]], 1.6, CRIMSON); }
  for (const s of [-1, 1]) leg(s * 4.4, -12 + b, 0, true, 9 - b);
  d.form([[-10.6, -18 + b], [-7.6, -26 + b], [0, -28 + b], [7.6, -26 + b], [10.6, -18 + b], [8, -10 + b], [0, -8 + b], [-8, -10 + b]], COAT, { R: 9 });
  for (const [i, s] of [-1, 1].entries()) leg(s * 6.6, -12 + b, 0, false, 11 - b - (run && (i ? pose === 'a' : pose === 'b') ? 3 : 0));
  if (tame) { d.form([[-8.6, -26 + b], [0, -28.6 + b], [8.6, -26 + b], [11.6, -17 + b, 1], [0, -20 + b], [-11.6, -17 + b, 1]], CRIMSON, { R: 6 }); d.band([[-11, -17.4 + b], [0, -20.2 + b], [11, -17.4 + b]], 0.9, GOLD, { w: 0 }); }
  d.blob(0, -13.6 + b, 5, 5, PALE, { R: 4, w: 0 }); d.form([[-2.6, -18 + b], [0, -22 + b], [2.6, -18 + b], [0, -11.6 + b, 1]], PALE, { R: 2, bias: 0.08 });
  return d.p;
}
const POSES = { f: ['stand', 'blink', 'a', 'b'], b: ['stand', 'a', 'b'], d: ['stand', 'blink', 'a', 'b', 'graze'], u: ['stand', 'a', 'b'], s: ['stand', 'blink', 'a', 'b', 'graze'] };
function herd(opts) {
  const set = {};
  for (const [dir, list] of Object.entries(POSES)) set[dir] = Object.fromEntries(list.map((k) => [k, deer(dir, k, opts)]));
  for (const [name, dir] of [['head', 'd'], ['headf', 'f']]) set[name] = Object.fromEntries(['stand', 'a', 'b'].map((k) => [k, deer(dir, k, { ...opts, only: 'head' })])); // drawn once more, over whoever sits behind it
  return Object.fromEntries(Object.entries(set).map(([dir, v]) => [dir, Object.fromEntries(Object.entries(v).map(([k, p]) => [k, p.canvas()]))]));
}

// --- Where they live -----------------------------------------------------------------------------------------
export const BARN = { w: 15, h: 11, stalls: 6, x: 25, step: 42 }; // inside; stalls begin at x and are `step` pixels wide
/** A candy cane as tall as a grown-up, with a ribbon and a ring for the rope. */
function hitch(tint) {
  const d = stand(34, 56, 14, 51), { q } = d, path = q.path([[0, 0], [0, -34], [3, -42], [10, -43], [13, -36]].map(d.at)), m = q.M().stroke(path, 3.4);
  d.blob(0, -0.6, 8, 3.6, FUR, { R: 4 }); q.S(m, FUR, { R: 4 }); stripes(d, m); d.blob(0, 1, 6, 2, FUR, { w: 0 });
  for (const s of [-1, 1]) { d.form([[0, -24], [s * 7, -29], [s * 8, -22]], tint, { R: 3 }); d.form([[s * 0.6, -23], [s * 5, -15, 1], [s * 1.6, -16, 1]], tint, { R: 2, bias: -0.05 }); } d.blob(0, -24, 2.2, 2.2, tint, { bias: 0.08 });
  { const r = q.M().ellipse(d.cx, d.foot - 11, 3.6).sub(q.M().ellipse(d.cx, d.foot - 11, 1.8)); q.S(r, GOLD, { R: 2 }); }
  return d;
}
/** Red boards, white beams, a loft full of hay and a door wide enough for a pair of antlers. */
function barn() {
  const d = stand(150, 146, 75, 136), { q } = d, { p } = q, M = q.M, X = (x) => Math.round(d.cx + x), Y = (y) => Math.round(d.foot + y), beam = (m) => { q.S(m, FUR, { R: 3 }); stripes(d, m); };
  const wall = q.shape([[-57, 0, 1], [-57, -52, 1], [-34, -92, 1], [34, -92, 1], [57, -52, 1], [57, 0, 1]].map(d.at));
  q.S(wall, CRIMSON, { R: 10, bias: -0.04, tex: (x) => ((x - X(0) + 700) % 7 === 0 ? -0.2 : 0) + (noise(x / 3, 7, 4) - 0.5) * 0.12 });
  for (let i = 0; i < 14; i++) d.blob(-54 + i * 8.3, -2, 4.8, 3.4, ROCK, { bias: (i % 3) * 0.05 - 0.05 });
  for (const s of [-1, 1]) beam(M().capsule(X(s * 55), Y(-3), 3, X(s * 55), Y(-50), 3));
  // The hay loft
  q.S(q.shape([[-13, -58, 1], [-13, -74], [0, -82], [13, -74], [13, -58, 1]].map(d.at)), FUR, { R: 3 }); p.fill(q.shape([[-10, -60, 1], [-10, -73], [0, -78.6], [10, -73], [10, -60, 1]].map(d.at)), 0x3c1c24); d.form([[-9, -59], [-8, -67], [-2, -70], [4, -68], [9, -65], [10, -59]], YELLOW, { R: 5, w: 0 }); for (const [x, y, a] of [[-6, -62, 3], [-1, -66, -2], [4, -62, 3], [7, -64, -3], [-9, -58, -4], [2, -58, 4]]) p.line(X(x), Y(y), X(x + a), Y(y + 5), 0xb87818);
  // Two doors, open: straw and lantern light inside
  q.S(q.shape([[-25, 0, 1], [-25, -34], [0, -50], [25, -34], [25, 0, 1]].map(d.at)), FUR, { R: 4 }); const hole = q.shape([[-20, 0, 1], [-20, -32], [0, -44.6], [20, -32], [20, 0, 1]].map(d.at)); p.fill(hole, (x, y) => pick([0x2c1420, 0x4c2428, 0x7c4430, 0xb87038, 0xe8a850], 2.3 - Math.hypot(x - X(0), y - Y(-20)) * 0.075 + bayer(x, y) * 0.8)); p.fill(M().ellipse(X(0), Y(-1), 19, 5).and(hole), (x, y) => ((x * 3 + y * 5) % 7 < 2 ? 0xb87818 : 0xf0c048));
  for (const s of [-1, 1]) { const m = q.shape([[s * 20, 0, 1], [s * 20, -33, 1], [s * 33, -30, 1], [s * 33, 2, 1]].map(d.at)); q.S(m, CRIMSON, { R: 4, bias: 0.04 }); for (const [a, b] of [[[s * 21, -31], [s * 32, -1]], [[s * 21, -1], [s * 32, -28]]]) q.S(M().capsule(X(a[0]), Y(a[1]), 1, X(b[0]), Y(b[1]), 1), FUR, { R: 1, w: 0 }); }
  // Roof
  const roof = q.shape([[-70, -44, 1], [-42, -100, 1], [0, -112, 1], [42, -100, 1], [70, -44, 1], [60, -44, 1], [36, -90, 1], [0, -100, 1], [-36, -90, 1], [-60, -44, 1]].map(d.at)); q.S(roof, BARK, { R: 5 });
  d.form([[-72, -47], [-60, -76], [-44, -104], [-22, -112], [0, -118], [22, -112], [44, -104], [60, -76], [72, -47], [64, -43], [58, -54], [50, -60], [46, -74], [36, -82], [30, -92], [16, -94], [6, -101], [-6, -98], [-16, -95], [-26, -92], [-36, -84], [-46, -72], [-51, -60], [-58, -52], [-65, -42]], FUR, { R: 9 });
  // Lamps, and a star over the door
  for (const s of [-1, 1]) { d.limb([s * 41, -40], [s * 41, -34], 0.8, BLACK); d.form([[s * 41 - 4, -34, 1], [s * 41 + 4, -34, 1], [s * 41 + 3.4, -25, 1], [s * 41 - 3.4, -25, 1]], GOLD, { R: 3, bias: 0.14 }); } star(q, X(0), Y(-51), 6, 0);
  for (const [x, w] of [[-46, 9], [47, 8]]) { d.form([[x - w, 1, 1], [x - w, -9], [x, -11], [x + w, -9], [x + w, 1, 1]], YELLOW, { R: 4, tex: (a, b) => ((a * 3 + b * 7) % 5 === 0 ? -0.2 : 0) }); d.dot(x, -5, w * 2, 1, 0xc04050); }
  return d;
}
function bale() { const d = stand(38, 34, 19, 30), t = (x, y) => ((x * 3 + y * 7) % 5 === 0 ? -0.18 : (x + y * 3) % 7 === 0 ? 0.12 : 0); d.form([[-16, 0, 1], [-16, -13, 1], [16, -13, 1], [16, 0, 1]], YELLOW, { R: 5, bias: -0.06, tex: t }); d.form([[-16, -13, 1], [-12, -20, 1], [14, -20, 1], [16, -13, 1]], YELLOW, { R: 4, bias: 0.1, tex: t }); for (const x of [-7, 7]) { d.dot(x, -6, 2, 13, 0xc03048); d.dot(x + 0.5, -16, 2, 7, 0xe85868); } for (const [x, y, a] of [[-17, 0, -3], [15, -1, 4], [3, -21, 3]]) d.q.p.line(Math.round(19 + x), Math.round(30 + y), Math.round(19 + x + a), Math.round(27 + y), 0xf4c840); return d; }
function trough() { const d = stand(50, 28, 25, 24); d.form([[-21, 0, 1], [-23, -12, 1], [23, -12, 1], [21, 0, 1]], WOOD, { R: 5, tex: (x, y) => ((y - 24) % 6 === 0 ? -0.18 : 0) }); d.blob(0, -12, 21, 4, ICE); d.dot(-6, -13, 9, 1, 0xffffff); d.dot(7, -11, 6, 1, 0xffffff); for (const x of [-14, 14]) d.dot(x, -5, 3, 11, 0x94a8c4); return d; }

function barnRoom() {
  const q = hall(BARN, (x, y) => { const e = (x - 14) % 9; return e === 8 ? 0x54182c : pick([0x8c283c, 0x983040, 0xa43a48, 0xb44854], 1.5 + (noise(Math.floor((x - 14) / 9) * 3, y / 40, 6) - 0.5) * 1.6 + (e === 0 ? 1 : 0)); }, [0x6c4428, 0x98683c, 0xac7848, 0xc08c58], WOOD, 3), { p, M } = q, W = BARN.w * T, { x: x0, step, stalls } = BARN;
  // Straw, thick in the stalls and thin where people walk
  const r = rng(77);
  p.fill(M().rect(15, 62, W - 30, 40), (x, y) => pick([0xc89030, 0xd8a43c, 0xe4b448], 1.4 + (noise(x / 5, y / 4, 9) - 0.5) * 2 + bayer(x, y) * 0.8));
  for (let i = 0; i < 900; i++) { const y = 62 + (i < 640 ? r() * 42 : 42 + r() * r() * 70), x = 17 + r() * (W - 40), a = (r() - 0.5) * 2.6, l = 3 + r() * 5; p.line(Math.round(x), Math.round(y), Math.round(x + Math.cos(a) * l), Math.round(y + Math.sin(a) * l * 0.6), [0xa87020, 0xf4cc58, 0xfce490, 0xe0ac3c][i % 4]); }
  garland(q, 20, W - 20, 10, 6, 7);
  // Partitions with candy cane posts, a plate with a star over every stall
  for (let i = 0; i <= stalls; i++) { const x = x0 + i * step - 1; q.S(M().rect(x - 2, 58, 5, 40), WOOD, { R: 2 }); q.S(M().rect(x - 3, 96, 7, 10), WOOD, { R: 2, bias: 0.05 }); const m = M().capsule(x + 0.5, 100, 3.2, x + 0.5, 66, 3.2); q.S(m, FUR, { R: 3 }); p.fill(m, (a, b) => ((a + b) % 9 < 4 ? CRIMSON[5] : -1)); q.S(M().ellipse(x + 0.5, 63, 4.4), GOLD, { R: 3 }); }
  for (let i = 0; i < stalls; i++) { const x = x0 + i * step + step / 2; q.S(M().rect(Math.round(x - 11), 33, 22, 12), WOOD, { R: 3, bias: 0.05 }); star(q, x, 39.4, 4.4, 0); q.S(M().rect(Math.round(x - 13), 50, 26, 8), WOOD, { R: 2, bias: -0.06 }); p.fill(M().ellipse(x, 50, 11, 3.4), (a, b) => ((a * 3 + b * 5) % 6 < 2 ? 0xb87818 : 0xf4cc58)); }
  return q.p;
}

// --- Things to hold and things to eat ---------------------------------------------------------------------------
const CANDY = ramp([0x7c1838, 0xe04250, 0xffd8d8, 0xffffff], 6), RED2 = ramp([0x5c0c14, 0xa81c20, 0xe04428, 0xf88838, 0xffc860], 7);
const ICONS = {
  rod3: () => rodIcon(CANDY, 0x38a058), rod4: () => rodIcon(ICE, 0xf080d0),
  /** A shield, baked. */
  bread: () => icon((d) => { d.form([[-7, -7, 1], [0, -8.4], [7, -7, 1], [6.6, 1], [0, 8.4, 1], [-6.6, 1]], GINGER, { R: 5 }); d.q.p.path([[4, 4], [10, 3], [16, 4], [15, 10], [10, 16], [5, 10], [4, 4]], 0xfffaf4); d.dot(0, -1, 2, 8, 0xfffaf4); d.dot(0, -2, 7, 2, 0xfffaf4); d.dot(0, -2, 2, 2, BERRY); }),
  /** Dragon soup: hotter than it looks, and it looks hot. */
  soup: () => icon((d, q) => { for (const [x, y] of [[-4, -6], [1, -8], [5, -5]]) q.p.path([[9 + x, 10 + y], [11 + x, 8 + y], [9 + x, 6 + y]].map(([a, b]) => [a, Math.max(0, b)]), 0xffffff); d.form([[-8, -1, 1], [8, -1, 1], [5, 6], [2.6, 7.4], [-2.6, 7.4], [-5, 6]], ROYAL, { R: 5 }); d.blob(0, -1, 8, 2.8, RED2); for (const [x, y, c] of [[-3, -1.4, 0xffe070], [2, -0.6, 0x50c060], [4.4, -1.8, 0xffe070]]) d.dot(x, y, 2, 1, c); d.dot(0, 3.4, 9, 1, 0xffffff); }),
  /** A meringue as light as a cloud, asleep. */
  cloud: () => icon((d) => { d.blob(0, 6, 8.4, 2.4, MINT); for (const [x, y, r] of [[-4.6, 2, 4], [4.6, 2.2, 3.8], [0, -1, 5.4], [0, 3, 4.6]]) d.blob(x, y, r, r * 0.86, FUR, { R: 4, w: 1 }); d.form([[-5, 3], [-5, 0], [0, -4], [5, 0], [5, 3], [0, 5]], FUR, { R: 6, w: 0, bias: 0.25 }); d.dot(-2.4, 1, 3, 1, INK); d.dot(2.4, 1, 3, 1, INK); d.dot(-4, 2.6, 2, 1, 0xf8a0a8); d.dot(4, 2.6, 2, 1, 0xf8a0a8); d.blob(0, -6.4, 1.8, 1.8, CRIMSON); }),
  gift: () => icon((d, q) => { q.S(q.M().rect(3, 8, 14, 9), ROSE, { R: 4 }); q.S(q.M().rect(2, 5, 16, 4), ROSE, { R: 2, bias: 0.08 }); q.p.rect(9, 5, 3, 12, 0xffe070); for (const s of [-1, 1]) d.form([[0, -5], [s * 6, -9], [s * 5, -4.6]], GOLD, { R: 2 }); }),
};

/** Something big made small, for a menu: every pixel is the middle colour of the patch it stands for. part: how much of it to show, from the top. */
export function mini({ p }, size, part = 1) {
  let x0 = p.w, y0 = p.h, x1 = 0, y1 = 0; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) >= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  y1 = y0 + Math.round((y1 - y0) * part);
  const k = Math.max(1, (x1 - x0) / (size - 2), (y1 - y0) / (size - 2)), w = (x1 - x0) / k, h = (y1 - y0) / k, ox = (size - w) / 2, oy = (size - h) / 2, o = new Pix(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const s = [0, 0, 0, 0]; let all = 0;
    for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) { const X = x0 + (i + (a + 0.5) / 6 - ox) * k, Y = y0 + (j + (b + 0.5) / 6 - oy) * k, c = X < x0 || Y < y0 || X >= x1 || Y >= y1 ? -1 : p.get(Math.floor(X), Math.floor(Y)); all++; if (c >= 0) { s[0] += c >> 16; s[1] += (c >> 8) & 255; s[2] += c & 255; s[3]++; } }
    if (s[3] > all * 0.45) o.set(i, j, (Math.round(s[0] / s[3]) << 16) | (Math.round(s[1] / s[3]) << 8) | Math.round(s[2] / s[3]));
  }
  const line = []; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) if (o.get(i, j) < 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => o.get(i + a, j + b) >= 0)) line.push([i, j]);
  for (const [i, j] of line) o.set(i, j, INK);
  return o;
}

export const reindeerSteps = [
  (a) => {
    // Brown, with a red saddle: everything else is a matter of dye. bright: with a nose that shines
    a.deer = Object.fromEntries([['plain', false], ['bright', true]].map(([name, nose]) => [name, { wild: herd({ nose }), tame: herd({ nose, tame: true }) }]));
  },
  (a) => {
    a.town.hitch = [still(hitch(CRIMSON)), still(hitch(ROYAL))]; a.town.stable = still(barn()); a.town.bale = still(bale()); a.town.trough = still(trough());
    a.halls.stable = barnRoom().canvas();
    for (const [k, f] of Object.entries(ICONS)) a.icons[k] = f().canvas();
    a.mini = {}; a.model = {}; // twenty and forty pixels wide
    for (const [k, f, part] of [['igloo', yard.igloo], ['hitch', () => hitch(CRIMSON), 0.6], ['stable', barn], ['lamp', yard.lamp, 0.62], ['tree', yard.fir3], ['bench', bank.bench], ['snowman', bank.snowman]]) { const d = f(); a.mini[k] = mini(d, 20, part).canvas(); a.model[k] = mini(d, 40).canvas(); }
  },
];
