// The knight: green tunic, feathered cap, a steel sword, and a peppermint for a
// shield. Same skeleton as the others, so he knows every pose they know.
import { ramp } from '../core/pix.js';
import { FUR, BRASS, LEATHER, STEEL, INK } from './palette.js';
import { PEACH, GOLD, CRIMSON, eyes, mouth, cheeks, frame, spread, pen } from './chibi.js';
import { heroFrames, small } from './santa.js';

export const TUNIC = ramp([0x0c2c28, 0x14583c, 0x2c8c48, 0x5cbc54, 0xa0e078, 0xe4fcb0], 9);
export const BLOND = ramp([0x5c3414, 0xa86c20, 0xe0a434, 0xfcd460, 0xfff0a0, 0xfffce0], 9);
const SHIRT = ramp([0x7c7090, 0xb8b0b8, 0xe8e0d0, 0xfffaf0], 8), HIDE = ramp([0x24140c, 0x5c3418, 0x94582c, 0xc88848, 0xf0c080], 8), IVORY = ramp([0x5c5470, 0xa8a0ac, 0xe8e0d4, 0xffffff], 8);

/** The knight, looking right. Same options as the other heads. */
export function knightHead(q, X, Y, o = {}) {
  const { p, M, S, shape, path, k } = q, tilt = o.tilt ?? 0, at = frame(X, Y, k, tilt), P = spread(at), sw = o.hat ?? 0, strand = k > 1.4 ? (x, y) => Math.sin((x - X) * 0.5 - (y - Y) * 0.22) * 0.07 : undefined;
  // The tip of the cap folds back; hair at the nape
  S(M().stroke(path(P([[-4, -24], [-17, -27 - sw * 3], [-28, -19 - sw * 10], [-35, -6 - sw * 16]])), (t) => (9.4 - t * 7.8) * k), TUNIC, { R: 7, bias: -0.12 });
  S(shape(P([[-14, -10], [-21, -5], [-21.4, 3], [-26, 8 - sw * 3, 1], [-19.4, 8.6], [-20, 13.6 - sw * 2, 1], [-13, 12], [-6, 6]])), BLOND, { R: 8, bias: -0.08, tex: strand });
  S(shape(P([[-13, -1], [-9, -10], [4, -13], [16, -9], [20.4, 1], [18.4, 9], [11.4, 15], [4.6, 17], [-3.4, 15], [-10.6, 9]])), PEACH, { R: 14, bias: 0.13 });
  cheeks(q, at, [[-6, 9.4, 3.4, 2.1], [15, 8.6, 2.7, 1.9]], tilt);
  mouth(q, at, o, 5, 11.4);
  if (k > 1.4) p.path([at(4.6, 6.6), at(5.8, 7.2), at(6.6, 6.6)], PEACH[2]);
  eyes(q, at, o, { spots: [[-4.6, 2.8, 4.6, 5.3], [13, 2.6, 4, 5]], color: [0x2c5cb0, 0x70b8f8] });
  for (const [x, y, d] of [[-5, -4.8, 0.16], [12, -5, -0.22]]) p.fill(M().ellipse(...at(x, y - (o.face === 'ouch' ? 1 : 0)), 2.9 * k, 1.15 * k, tilt + d), BLOND[1]);
  // Fringe in three thick locks, one in front of the ear
  S(shape(P([[-21, 2], [-22, -9], [-10, -19], [8, -20], [20, -12], [22.6, -1], [19, -4.6], [15.4, -9], [12.6, -3.4, 1], [8, -9.6], [1, -4, 1], [-1.6, -9.6], [-8.6, -3.6], [-12, 1.6], [-13, 7.6, 1], [-18, 5]])), BLOND, { R: 7, bias: 0.05, tex: strand });
  // Cap with a turned-up brim, a gold star's worth of badge, and a red feather
  S(shape(P([[-21.6, -8], [-21, -20], [-12, -31], [2, -33], [14, -26], [21.4, -11], [6, -15.6], [-9, -14]])), TUNIC, { R: 13, bias: 0 });
  p.path(path(P([[-10, -25], [-16, -18], [-17, -11]])), TUNIC[2]);
  S(shape(P([[14, -16], [19, -27 - sw * 2], [27, -35 - sw * 3], [35, -37 - sw * 4, 1], [33.6, -27 - sw * 3], [26, -18], [17, -13]])), CRIMSON, { R: 6, bias: 0.06 });
  p.path(path(P([[16, -15], [23, -24 - sw * 2], [32, -34 - sw * 4]])), CRIMSON[7]);
  S(M().stroke(path(P([[-22.4, -7], [-13, -12], [2, -15], [14, -13], [22.4, -7.4]])), (t) => (3.3 - t * 0.4) * k), TUNIC, { R: 6, bias: 0.16 });
  S(M().ellipse(...at(15.6, -13.6), 3.5 * k), GOLD, { R: 3 });
  if (k > 1.4) p.fill(M().ellipse(...at(14.8, -14.6), 1.1 * k), 0xffffff);
}

/** Round shield, painted like a peppermint. rx, ry: how much of its face can be seen. */
export function shield(q, x, y, rx, ry, turn = 0.3) {
  const { p, M, S } = q, r = Math.max(rx, ry), disc = M().ellipse(x, y, rx, ry);
  S(disc, IVORY, { R: 7, bias: 0.04 });
  p.fill(disc, (i, j) => { const u = (i + 0.5 - x) / rx, v = (j + 0.5 - y) / ry, d = Math.hypot(u, v), a = Math.atan2(v, u) + d * 1.5 + turn; return Math.sin(a * 5) > 0 && d > 0.2 ? CRIMSON[Math.max(2, Math.min(7, Math.round(5 - u * 1.3 - v * 1.5)))] : -1; });
  p.shade(disc.clone().sub(M().ellipse(x, y, Math.max(1, rx - 2.1 * q.k), Math.max(1, ry - 2.1 * q.k))), GOLD, { R: 2.4 * q.k, light: [-0.45, -0.75, 0.5], dither: 0.4 });
  S(M().ellipse(x, y, rx * 0.26, ry * 0.26), GOLD, { R: r * 0.26, w: q.k > 1.4 ? 1 : 0 });
}
/** The sword lying at an angle, for pictures. */
export function sword(q, x, y, a, len) {
  const { p, M, S, k } = q, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v], w = 2.6 * k;
  S(M().poly([at(5 * k, -w), at(len - 6 * k, -w), at(len, 0), at(len - 6 * k, w), at(5 * k, w)]), STEEL, { R: 3, bias: 0.1 });
  p.path([at(6 * k, 0), at(len - 5 * k, 0)].map((v) => v.map(Math.round)), 0xffffff);
  S(M().stroke([at(-7 * k, 0), at(3 * k, 0)], 1.7 * k), HIDE, { R: 2 });
  S(M().stroke([at(3.6 * k, -6 * k), at(3.6 * k, 6 * k)], 1.6 * k), GOLD, { R: 2 });
  S(M().ellipse(...at(-8 * k, 0), 2.4 * k), GOLD, { R: 2 });
}

export const GALLANT = {
  coat: SHIRT, trim: BRASS, boot: HIDE, glove: LEATHER, leg: IVORY, body: IVORY, tip: TUNIC, neck: 28, head: small(knightHead), face: knightHead,
  /** Tunic, belt and a scarf that never stays in place. */
  dress(q, along, o, legs) {
    const { p, M, S, shape, path } = q, sw = Math.max(0, o.hat), front = Math.max(legs[0].kx, legs[1].kx), back = Math.min(legs[0].kx, legs[1].kx), hf = along(9.4 + front * 0.4, -3.4), hb = along(-10.4 + back * 0.4 - sw, -3.4 + sw), mid = along((front + back) * 0.3, -5.4);
    S(shape([[...along(-6, 12), 1], [...along(6, 12), 1], along(8.4, 4), [...hf, 1], mid, [...hb, 1], along(-9, 4)]), TUNIC, { R: 8, bias: 0.02 });
    S(M().stroke(path([hb, mid, hf]), 1.5), GOLD, { R: 2 });
    S(M().capsule(...along(0, 8), 6.6, ...along(0, 13 + o.breath), 6.4), TUNIC, { R: 8, bias: 0.05 });
    S(M().stroke([along(-7.6, 6), along(0, 4.8), along(8, 6)], 1.7), HIDE, { R: 2 });
    S(M().rect(...along(3, 6.6).map(Math.round), 5, 4), BRASS, { R: 2 });
    p.set(...along(5, 5).map(Math.round), INK);
    const [nx, ny] = along(-6, 15.6 + o.breath);
    S(M().stroke(path([[nx, ny], [nx - 7, ny + 1 - sw * 5], [nx - 13, ny + 6 - sw * 11]]), (t) => 3.2 - t * 0.6), CRIMSON, { R: 3, bias: -0.06 });
    S(M().stroke([along(-6, 15 + o.breath), along(2, 14 + o.breath), along(7.4, 15.6 + o.breath)], 2.8), CRIMSON, { R: 3 });
  },
  /** On the far arm, or up in front of him. */
  shield(q, x, y, up) { if (up) shield(q, x + 3, y - 3, 10, 15); else shield(q, x + 1, y + 1, 9, 11); },
};
export const knightFrames = (jet, dye) => heroFrames(GALLANT, jet, null, dye);
/** Sword and shield side by side, for the select screen. */
export function arms() {
  const q = pen(96, 34, { k: 1.2, line: 1 });
  sword(q, 14, 17, 0, 52); shield(q, 80, 17, 13, 13);
  return q.p.canvas();
}
export { FUR };
