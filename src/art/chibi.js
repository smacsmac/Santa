// The heroes' faces and their little rockets, drawn once and used everywhere:
// in the level at a few pixels per feature, on the title and portraits enlarged.
// Shapes are given in units around the middle of the head; `k` is pixels per unit.
import { Pix, Mask, curve, ramp, bayer } from '../core/pix.js';
import { INK, FUR, BEARD, STEEL } from './palette.js';

/** Warm crimson with plum shadows. */
export const CRIMSON = ramp([0x3c0c2c, 0x7c1838, 0xb82844, 0xe04250, 0xf4686c, 0xffb0a4], 9);
export const PEACH = ramp([0x8c4450, 0xd08078, 0xf4bca4, 0xfcdcc6, 0xffeedc, 0xfffaf0], 9);
export const MINT = ramp([0x123c48, 0x2c6c74, 0x5ca49c, 0x90d0bc, 0xccf4e0, 0xffffff], 9);
export const ROSE = ramp([0x4c1c48, 0x9c4484, 0xe07cb4, 0xf8b0d0, 0xffe0ec, 0xffffff], 9);
export const SACK = ramp([0x2c1420, 0x5c3230, 0x8c5844, 0xb07c5c, 0xd4a884], 8);
export const GOLD = ramp([0x9c5010, 0xe09020, 0xffc838, 0xfff088, 0xfffce0], 7);
export const HAIR = ramp([0x3c1c18, 0x743c20, 0xac6830, 0xdc9c4c, 0xf8cc80, 0xfff0bc], 9);
export const GOWN = ramp([0x341050, 0x6c2c94, 0xa454c8, 0xd488ec, 0xf4c0fc, 0xffecff], 9);
const BLUSH = 0xf88c94, DARK = 0x140c18, MAROON = 0x9c1c40;

/** A drawing table with thick cartoon outlines. */
export function pen(w, h, { k = 1, line = k > 1.4 ? 2 : 1, light = [-0.45, -0.75, 0.5] } = {}) {
  const p = new Pix(w, h), M = () => new Mask(w, h);
  return {
    p, M, k, line,
    S(m, colors, { R = 6, ink = INK, w: lw = line, ...o } = {}) { if (lw) p.fill(m.grow(lw), ink); return p.shade(m, colors, { R: R * k, light, dither: k > 1.4 ? 0.9 : 0.45, ...o }); },
    shape: (pts, seg = 8) => M().poly(curve(pts, true, seg)),
    path: (pts) => curve(pts, false, 8),
  };
}
/** Units to pixels, turned by `tilt` radians. */
export const frame = (X, Y, k, tilt = 0) => { const c = Math.cos(tilt) * k, s = Math.sin(tilt) * k; return (x, y, sharp) => (sharp ? [X + x * c - y * s, Y + x * s + y * c, 1] : [X + x * c - y * s, Y + x * s + y * c]); };
export const spread = (at) => (pts) => pts.map(([x, y, z]) => at(x, y, z));

/** A plump five-pointed star. */
export function star(q, x, y, r, a = -0.2) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const b = a - Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.56 : r; pts.push([x + Math.cos(b) * d, y + Math.sin(b) * d]); }
  q.S(q.shape(pts, 4), GOLD, { R: r / q.k, bias: 0.06 });
}
/** Big shining eyes, the heart of the whole look. */
export function eyes(q, at, o, { spots, color, lash }) {
  const { p, M, k } = q, big = k > 1.4, tilt = o.tilt ?? 0;
  spots.forEach(([x, y, rx, ry], i) => {
    const [ex, ey] = at(x, y);
    if (o.face === 'ouch') { const d = i ? 1 : -1; for (let w = 0; w < (big ? 3 : 2); w++) p.path([at(x + d * 2.6, y - 2.6 + w * 0.7), at(x - d * 1.8, y + w * 0.7), at(x + d * 2.6, y + 2.6 + w * 0.7)], DARK); return; }
    if (o.face === 'blink' || o.face === 'joy') { const s = o.face === 'joy' ? -1 : 1; for (let w = 0; w < (big ? 4 : 2); w++) p.path(curve([at(x - rx, y + 1 - s * 0.4 + w / k), at(x, y + 1 + s * 2 + w / k), at(x + rx, y + 1 - s * 0.4 + w / k)], false), DARK); return; }
    const eye = M().ellipse(ex, ey, rx * k, ry * k, tilt);
    p.fill(eye, DARK);
    if (color) p.fill(M().ellipse(...at(x, y + ry * 0.55), rx * 0.74 * k, ry * 0.42 * k, tilt).and(eye), (a, b) => color[bayer(a, b) + (b - ey) / (ry * k) > 0.5 ? 1 : 0]);
    p.fill(M().ellipse(...at(x - 0.9, y - ry * 0.42), Math.max(1.5, 1.9 * k), Math.max(1.5, 1.9 * k)), 0xffffff);
    if (big) p.fill(M().ellipse(...at(x + 1.7, y + ry * 0.45), 1.15 * k), 0xf0f4ff); else p.set(...at(x + 1.6, y + 1.8).map(Math.round), 0xe8f0ff);
    if (lash) for (const [u, v] of [[-1, -0.5], [-0.8, -0.95]]) if (!i || big) p.path([at(x + u * rx * (i ? -1 : 1), y + v * ry), at(x + u * rx * (i ? -1.5 : 1.5), y + v * ry * 1.35)], DARK);
  });
}
/** Open and laughing, a small cat's smile, or a wobble. */
export function mouth(q, at, o, x, y) {
  const { p, M, k } = q, big = k > 1.4, tilt = o.tilt ?? 0;
  if (o.face === 'ouch') { p.fill(M().ellipse(...at(x, y + 1), 2.4 * k, 2 * k, tilt), DARK).fill(M().ellipse(...at(x, y + 1.4), 1.4 * k, 1 * k, tilt), 0xc83c50); return; }
  const shut = o.face === 'calm' || o.face === 'blink';
  if (shut && !big) { p.path([at(x - 2.6, y - 1.4), at(x - 1.2, y - 0.2), at(x + 1.4, y - 0.2), at(x + 2.8, y - 1.4)], DARK); return; }
  for (let w = 0; w < (big ? Math.round(k * 0.9) : 1); w++) p.path(curve([at(x - 3.6, y - 2.4 + w / k), at(x - 1.8, y - 1 + w / k), at(x, y - 2.2 + w / k), at(x + 1.8, y - 1 + w / k), at(x + 3.6, y - 2.4 + w / k)], false), DARK);
  if (shut) return;
  const m = q.shape([at(x - 2.4, y - 1), at(x, y - 1.6), at(x + 2.4, y - 1), at(x + 2.1, y + 2), at(x, y + 3.4), at(x - 2.1, y + 2)]);
  p.fill(m.grow(big ? k * 0.7 : 1), DARK).fill(m, 0x9c2038).fill(M().ellipse(...at(x, y + 2.4), 1.8 * k, 1.5 * k, tilt).and(m), 0xf47c80);
}
export const cheeks = (q, at, spots, tilt = 0) => { for (const [x, y, rx, ry] of spots) q.p.fill(q.M().ellipse(...at(x, y), rx * q.k, ry * q.k, tilt), (a, b) => (bayer(a, b) > 0.36 ? 0xffb8b0 : BLUSH)); };

/** Santa, looking right. o: { hat: how far the tail swings up, tilt, face } */
export function santaHead(q, X, Y, o = {}) {
  const { p, M, S, shape, path, k } = q, tilt = o.tilt ?? 0, at = frame(X, Y, k, tilt), P = spread(at), sw = o.hat ?? 0;
  // Hat: the tail folds back and carries a pompom
  S(M().stroke(path(P([[-8, -20], [-19, -23 - sw * 3], [-27, -16 - sw * 9], [-30, -6 - sw * 13]])), (t) => (8.4 - t * 4.6) * k), CRIMSON, { R: 7, bias: -0.1 });
  S(M().ellipse(...at(-31, -1 - sw * 14), 5.2 * k), FUR, { R: 6 });
  S(shape(P([[-21, 0], [-22, -12], [-15, -24], [-2, -30], [11, -26], [20, -15], [22, -2]])), CRIMSON, { R: 16, bias: -0.02 });
  p.path(path(P([[-15, -19], [-19, -12], [-19, -5]])), CRIMSON[2]);
  // Face, then the beard around it
  S(M().ellipse(...at(3.5, 3), 17 * k, 13 * k, tilt), PEACH, { R: 14, bias: 0.12 });
  const lift = Math.max(0, sw) * 1.6;
  S(shape(P([[-14, -3], [-12.4, 5], [-7, 10.4], [-1, 7], [4.8, 4.6], [10, 7], [14.6, 9.6], [18.4, 4], [19.4, -2], [22.6, -1.4], [21, 4], [25, 6.6 - lift], [20.6, 10], [21.6, 13 - lift], [14, 17.4], [5, 20.4 - lift * 0.5], [-5, 19.6 - lift], [-12, 16.4 - lift], [-18.6, 16.6 - lift * 2], [-17.6, 11.6], [-24, 9.4 - lift * 2], [-19, 4], [-18, -2]])), BEARD, { R: 7, bias: 0.05 });
  if (k > 1.4) for (const c of [[[-11, 12], [-6, 15], [-1, 14.4]], [[9, 15], [14, 13.6], [17, 10]], [[-15, 5], [-15.6, 9], [-13.6, 12]]]) p.fill(M().stroke(path(P(c)), (t) => 0.5 * k * Math.sin(Math.PI * t)), BEARD[2]);
  cheeks(q, at, [[-7.4, 8, 3.4, 2.1], [16, 7, 2.5, 2]], tilt);
  mouth(q, at, o, 4.8, 10);
  p.fill(M().ellipse(...at(4.8, 4.4), 2.4 * k, 1.8 * k, tilt), 0xc84858).fill(M().ellipse(...at(4.7, 4), 1.8 * k, 1.25 * k, tilt), 0xff8c94);
  eyes(q, at, o, { spots: [[-5, 1.8, 4.7, 5], [12.8, 1.6, 4.1, 4.8]] });
  for (const [x, y, r] of [[-5, -5.6, 2], [11, -5.8, 1.7]]) p.fill(M().ellipse(...at(x, y - (o.face === 'ouch' ? 1 : 0)), r * k, 0.95 * k, tilt - 0.1), 0x4c2c34);
  // The brim, thick as a pillow, and a star sewn on the hat
  S(M().stroke(path(P([[-20, 6], [-18.6, -4], [-10, -11.4], [3, -14], [14, -11.6], [20, -4.6]])), (t) => (5.6 - t * 1.5) * k), FUR, { R: 7, tex: k > 1.4 ? (x, y) => (Math.sin(x * 0.55) * Math.sin(y * 0.6) > 0.72 ? -0.08 : 0) : undefined });
  star(q, ...at(-6, -21.6), 5.4 * k, tilt - 0.2);
}

/** The princess, looking right. Same options. */
export function princessHead(q, X, Y, o = {}) {
  const { p, M, S, shape, path, k } = q, tilt = o.tilt ?? 0, at = frame(X, Y, k, tilt), P = spread(at), sw = o.hat ?? 0, strand = k > 1.4 ? (x, y) => Math.sin((x - X) * 0.42 + (y - Y) * 0.16) * 0.07 : undefined;
  // A long plait swings behind her, tied with a bow
  const plait = path(P([[-15, 4], [-24 - sw * 2, 9 - sw * 7], [-27 - sw * 7, 18 - sw * 17], [-24 - sw * 13, 27 - sw * 25]])), n = plait.length - 1;
  for (let i = 0; i <= n; i += 4) S(M().ellipse(plait[i][0] + (i % 8 ? 1 : -1) * k, plait[i][1], (5.6 - i * 0.07) * k, (4.8 - i * 0.05) * k), HAIR, { R: 5, bias: i % 8 ? 0 : -0.06 });
  const [bx, by] = plait[n];
  for (const s of [-1, 1]) S(M().ellipse(bx + s * 3.2 * k, by + 0.6 * k, 3 * k, 2.4 * k, s * 0.4), ROSE, { R: 3 });
  S(M().ellipse(bx, by + 0.4 * k, 1.5 * k), ROSE, { R: 2, bias: 0.2 });
  S(M().ellipse(...at(-1.5, -4.5), 22 * k, 20.5 * k, tilt), HAIR, { R: 18, bias: -0.04, tex: strand });
  S(shape(P([[-12, 0], [-8, -9], [4, -12], [16, -8], [20, 1], [18, 9], [11, 15], [4.6, 17], [-3, 15], [-10, 9]])), PEACH, { R: 14, bias: 0.13 });
  cheeks(q, at, [[-5.6, 9.4, 3.6, 2.2], [14.6, 8.6, 2.9, 2]], tilt);
  mouth(q, at, o, 5, 11.4);
  if (k > 1.4) p.path([at(4.6, 6.6), at(5.6, 7), at(6.4, 6.6)], PEACH[2]);
  eyes(q, at, o, { spots: [[-4.4, 3, 4.8, 5.6], [13, 2.8, 4.1, 5.3]], color: [0x28845c, 0x68d898], lash: true });
  for (const [x, y] of [[-4.6, -5.4], [11.6, -5.6]]) p.fill(M().ellipse(...at(x, y - (o.face === 'ouch' ? 1 : 0)), 2.1 * k, 0.7 * k, tilt - 0.12), HAIR[1]);
  // Fringe swept to the side, a lock by the ear, a pearl
  S(shape(P([[-21.6, 6], [-23, -8], [-16, -21], [-1, -26], [14, -22], [22, -9], [22.4, 4], [18.6, -3], [14, -9.6], [6, -8], [-3, -8.6], [-10, -3.4], [-13, 5], [-15.6, 13], [-20, 11]])), HAIR, { R: 8, bias: 0.05, tex: strand });
  p.path(path(P([[8, -22], [3, -15], [-7, -10]])), HAIR[2]).path(path(P([[-9, -20], [-15, -11], [-17, 1]])), HAIR[2]);
  p.fill(M().ellipse(...at(-12.4, 13.6), 2 * k), INK).fill(M().ellipse(...at(-12.4, 13.6), 1.3 * k), 0xffffff);
  // Crown: three rounded points and a jewel
  S(shape(P([[-10, -18, 1], [-12.6, -29, 1], [-5.4, -24.4, 1], [0.6, -34, 1], [6.6, -25, 1], [13.6, -29.6, 1], [12.4, -18.6, 1], [1, -21.4]])), GOLD, { R: 5, bias: 0.02 });
  for (const [x, y] of [[-12.6, -29.6], [0.6, -34.6], [13.6, -30.2]]) S(M().ellipse(...at(x, y), 1.9 * k), GOLD, { R: 2, bias: 0.12 });
  S(M().ellipse(...at(0.8, -25), 2.5 * k, 2.8 * k), ROSE, { R: 3, bias: -0.06 });
}

/**
 * A small round rocket. `tail` and `nose` are its ends in pixels.
 * Red nose, steel ring, one glowing button, two stubby fins.
 */
export function rocket(q, tail, nose, r, { body = MINT, tip = CRIMSON } = {}) {
  const { p, M, S, shape } = q, dx = nose[0] - tail[0], dy = nose[1] - tail[1], L = Math.hypot(dx, dy), c = dx / L, s = dy / L;
  const at = (u, v, z) => { const x = tail[0] + c * u * L - s * v * r, y = tail[1] + s * u * L + c * v * r; return z ? [x, y, 1] : [x, y]; };
  const poly = (pts) => shape(pts.map((t) => at(...t))), R = (r / q.k) * 0.9;
  S(poly([[-0.1, -0.62, 1], [0.1, -0.7, 1], [0.1, 0.7, 1], [-0.1, 0.62, 1]]), STEEL, { R: R * 0.6, bias: -0.16 });
  S(poly([[0.24, -0.8, 1], [0.04, -1.42], [-0.12, -1.5, 1], [0.02, -0.7, 1]]), tip, { R: R * 0.5, bias: -0.1 });
  S(poly([[0.04, -0.66, 1], [0.2, -0.92], [0.45, -1.04], [0.68, -0.94, 1], [0.68, 0.94, 1], [0.45, 1.04], [0.2, 0.92], [0.04, 0.66, 1]]), body, { R });
  S(poly([[0.68, -0.9, 1], [0.84, -0.66], [0.98, -0.16], [0.98, 0.16], [0.84, 0.66], [0.68, 0.9, 1]]), tip, { R });
  S(poly([[0.62, -0.99, 1], [0.7, -0.96, 1], [0.7, 0.96, 1], [0.62, 0.99, 1]]), STEEL, { R: R * 0.5 });
  S(poly([[0.26, 0.5, 1], [0.04, 1.3], [-0.12, 1.4, 1], [0.0, 0.5, 1]]), tip, { R: R * 0.5, bias: 0.04 });
  S(M().ellipse(...at(0.4, 0.12), r * 0.32), GOLD, { R: R * 0.4, bias: -0.06 });
  p.fill(M().ellipse(...at(0.8, -0.42), r * 0.2, r * 0.13, Math.atan2(s, c)), 0xffe8dc);
}

const HEAT = [0xe85028, 0xf87c30, 0xffa440, 0xffc858, 0xffe88c, 0xfffbd8, 0xffffff];
/**
 * A cartoon flame, `len` pixels long, blowing along angle `dir` (radians).
 * Returns { canvas (or pix, when raw), x, y }: x, y is the point that sits on the nozzle.
 */
export function flame(len, wide, dir, phase, line = 1, raw = false) {
  const size = Math.ceil(len + wide * 2 + 8), w = size * 2, p = new Pix(w, w), c = Math.cos(dir), s = Math.sin(dir), sway = (u) => Math.sin(phase - u * 3.4) * wide * 0.34 * u;
  const side = [[0, 0.5], [0.1, 0.84], [0.26, 1], [0.44, 0.92], [0.64, 0.6], [0.84, 0.24]], at = ([u, v]) => [size + c * u * len - s * (v * wide + sway(u)), size + s * u * len + c * (v * wide + sway(u))];
  const lick = 0.78 + 0.07 * Math.sin(phase * 2); // a second tongue on one side
  const m = new Mask(w, w).poly(curve([...side.map(([u, v]) => at([u, -v])), [...at([1.04 + 0.07 * Math.sin(phase * 3), 0]), 1], at([0.74, 0.2]), [...at([lick, 0.62]), 1], ...side.slice(0, 4).reverse().map(at)], true, 6));
  p.fill(m.grow(line), MAROON);
  p.fill(m, (x, y) => {
    const dx = x + 0.5 - size, dy = y + 0.5 - size, u = (dx * c + dy * s) / len, v = (-dx * s + dy * c - sway(u)) / wide, t = Math.max(0, Math.min(1, u));
    const heat = (1 - Math.abs(v) * (0.9 + t * 0.9)) * (1 - t * 0.72) + (Math.sin(v * 9 + phase + t * 5) > 0.86 && t > 0.15 ? 0.22 : 0);
    return HEAT[Math.max(0, Math.min(6, Math.floor(heat * 7.4 + bayer(x, y) * 0.9)))];
  });
  const [x0, y0, x1, y1] = p.mask().bbox(), out = new Pix(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const v = p.get(x, y); if (v >= 0) out.set(x - x0, y - y0, v); }
  return { ...(raw ? { pix: out } : { canvas: out.canvas() }), x: size - x0, y: size - y0 };
}

/**
 * Hugging the rocket, as on the title screen: up and away to the right.
 * X, Y is the middle of the head. o: { hat, face, sack, kick }
 */
export function riding(q, X, Y, look, o = {}) {
  const { M, S, shape, path, k } = q, at = frame(X, Y, k), P = spread(at), { coat, trim, boot, glove, head, body, tip } = look, kick = o.kick ?? 0;
  if (o.sack) {
    S(shape(P([[-31, 5], [-20, 10], [-17, 22], [-22, 32], [-33, 33.6], [-42, 26], [-42.6, 14]])), SACK, { R: 14 });
    S(shape(P([[-32, 6, 1], [-36, -3, 1], [-30, -5.4], [-24, -2.6, 1], [-26, 6, 1]])), SACK, { R: 5, bias: 0.05 });
    S(shape(P([[-29, 8, 1], [-36, 11], [-37, 17, 1], [-31, 13]])), GOLD, { R: 3 }); S(shape(P([[-29, 8, 1], [-24, 11], [-24, 17, 1], [-28, 13]])), GOLD, { R: 3 });
    S(M().stroke(path(P([[-34, 6], [-29, 7.4], [-24, 6]])), 2.2 * k), GOLD, { R: 3 });
  }
  // Far foot under the hull, body behind it
  S(M().capsule(...at(3, 40), 4.6 * k, ...at(7, 46.4 + kick * 0.5), 3.8 * k), boot, { R: 5, bias: -0.14 });
  S(shape(P([[-14, 14], [-4, 14], [4, 24], [0, 34], [-12, 40], [-20, 36], [-20, 24]])), coat, { R: 12, bias: -0.05 });
  S(M().stroke(path(P([[-21, 27], [-19, 34], [-13, 40]])), 3.8 * k), trim, { R: 4 });
  rocket(q, at(-20, 40), at(31, 20), 11.6 * k, { body, tip });
  // Near leg bent around it, arm over the top
  S(M().capsule(...at(-15, 37), 5.2 * k, ...at(-9, 44 + kick), 4.6 * k), look.leg, { R: 6 });
  S(M().capsule(...at(-8, 48 + kick), 4 * k, ...at(-4.6, 48.6 + kick), 3.6 * k), boot, { R: 5, bias: 0.06 });
  S(M().stroke(P([[-12.6, 45.4 + kick], [-4.6, 44 + kick]]), 2 * k), trim, { R: 3 });
  head(q, X, Y, o);
  S(M().capsule(...at(-15, 23), 5.4 * k, ...at(-7, 25.6), 4.6 * k), look.sleeve ?? coat, { R: 6, bias: 0.04 });
  S(M().ellipse(...at(1.6, 24), 4 * k, 3.6 * k), glove, { R: 4, bias: 0.06 });
  S(M().stroke(P([[-4.6, 21], [-3.6, 28]]), 2.7 * k), trim, { R: 3 });
}
/** Direction of the exhaust while riding, and where it leaves, in units from the head. */
export const RIDE_JET = { x: -24, y: 41.6, dir: Math.atan2(20, -51) };
