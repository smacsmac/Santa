// Plum, the elf who stayed in the dream too long: black hair with a lock of
// silver, a braid tied with a red ribbon, a plum blossom on a patched hat, a
// patch over one eye, lines of light on her skin. Same skeleton as the others,
// but no rocket on her back: her own two legs will do.
import { ramp } from '../core/pix.js';
import { BRASS, LEATHER, STEEL, INK } from './palette.js';
import { GOLD, CRIMSON, ROSE, eyes, mouth, frame, spread } from './chibi.js';
import { heroFrames, small, POSES } from './santa.js';

export const HONEY = ramp([0x5c2c2c, 0xa85c44, 0xdc986c, 0xf4c090, 0xfde0b4, 0xfff4da], 9);
export const RAVEN = ramp([0x0c0a18, 0x1a182c, 0x2c2a48, 0x484870, 0x787ca8], 9);
export const SILVER = ramp([0x4a4672, 0x8480ac, 0xb8b8d8, 0xe2e6f6, 0xfafcff, 0xffffff], 9);
export const GRAPE = ramp([0x24104a, 0x4c2a8a, 0x7c4cc0, 0xa87ce4, 0xd4b4f8, 0xf4e6ff], 9);
export const MOSS = ramp([0x1c2a1c, 0x3a5428, 0x648038, 0x9cb04c, 0xd0d078, 0xf2f0b8], 9);
const HIDE = ramp([0x24140c, 0x5c3418, 0x94582c, 0xc88848, 0xf0c080], 8), DARK = 0x140c18, WARM = 0xf09080;
/** Strips of old cloth round her hands, and trousers the colour of dusk. */
export const WRAPS = ramp([0x6a5a68, 0xa89a94, 0xdcd0bc, 0xf6eede, 0xfffdf4], 8), DUSK = ramp([0x141a34, 0x28345c, 0x445484, 0x6c80ac, 0xa0b4d4], 8);
/** The light in her skin. */
export const RUNE = 0x58e8f4;

/** The elf, looking right. Same options as the other heads. */
export function elfHead(q, X, Y, o = {}) {
  const { p, M, S, shape, path, k } = q, tilt = o.tilt ?? 0, at = frame(X, Y, k, tilt), P = spread(at), sw = o.hat ?? 0, big = k > 1.4, strand = big ? (x, y) => Math.sin((x - X) * 0.42 + (y - Y) * 0.2) * 0.07 : undefined;
  // The tip of the hat has been bent so often that it stays that way; it still has its bell
  S(M().stroke(path(P([[-5, -24], [-18, -31 - sw * 3], [-30, -25 - sw * 9], [-35, -12 - sw * 15]])), (t) => (9 - t * 7) * k), GRAPE, { R: 7, bias: -0.1 });
  S(M().ellipse(...at(-35.6, -8.4 - sw * 16), 3.5 * k), GOLD, { R: 4 }); if (big) p.fill(M().ellipse(...at(-35.6, -6.6 - sw * 16), 1 * k), DARK);
  // A braid as long as the story
  const plait = path(P([[-14, 7], [-23 - sw * 2, 12 - sw * 7], [-27 - sw * 7, 20 - sw * 17], [-25 - sw * 13, 30 - sw * 25]])), n = plait.length - 1;
  for (let i = 0; i <= n; i += 4) S(M().ellipse(plait[i][0] + (i % 8 ? 1 : -1) * k, plait[i][1], (5.4 - i * 0.07) * k, (4.7 - i * 0.05) * k), i % 24 === 8 ? SILVER : RAVEN, { R: 5, bias: i % 8 ? 0.06 : -0.02 });
  ribbon(q, ...plait[n], sw, big);
  S(M().ellipse(...at(-2, -3.4), 20.6 * k, 18.6 * k, tilt), RAVEN, { R: 17, bias: 0, tex: strand });
  S(shape(P([[-12, 0], [-8, -9], [4, -12], [16, -8], [20, 1], [18, 9], [11, 15], [4.6, 17], [-3, 15], [-10, 9]])), HONEY, { R: 14, bias: 0.1 });
  for (const [x, y, rx, ry] of [[-5.2, 9.6, 3, 1.8], [14.4, 9.4, 2.4, 1.6]]) p.fill(M().ellipse(...at(x, y), rx * k, ry * k, tilt), (a, b) => ((a + b) & 1 || big ? WARM : -1), big ? 120 : 255);
  mouth(q, at, o, 5.4, 11.8);
  if (big) { p.path([at(4.8, 7), at(5.8, 7.5), at(6.8, 7)], HONEY[1]); for (const [a, b] of [[[-11, 2], [-9.8, 3.4]], [[-11, 5], [-9.6, 5.2]]]) p.path([at(...a), at(...b)], HONEY[2]); }
  eyes(q, at, o, { spots: [[-4.2, 3, 4.7, 5.3]], color: [0x6c3818, 0xd89850], lash: true });
  // The other one has seen enough
  p.fill(M().stroke(path(P([[-15, -11], [0, -8], [9, -2]])), 1.1 * k), DARK).fill(M().stroke(path(P([[17, 5], [20.4, 8]])), 1 * k), DARK);
  S(shape(P([[7.4, -2.4, 1], [13, -3.6], [19.2, -1.4, 1], [18.8, 4.4], [13.4, 8.6], [8.2, 5]])), LEATHER.slice(0, 5), { R: 5, bias: -0.04 });
  if (big) p.path([at(9.6, 0), at(13, -1.2), at(16.6, 0)], LEATHER[4]);
  // Lines of light: three strokes under the eye, one over it
  for (const pts of [[[-9.4, 9], [-8.2, 12]], [[-6.2, 10.4], [-5.2, 13.4]], [[-3, 11.4], [-2.4, 14]]]) p.fill(M().stroke(P(pts), (big ? 0.62 : 0.5) * k), RUNE);
  for (const [x, y, d] of [[-4.6, -5.2, -0.16]]) p.fill(M().ellipse(...at(x, y - (o.face === 'ouch' ? 1 : 0)), 3 * k, 1.1 * k, tilt + d), RAVEN[1]);
  // A long ear with a notch in it, and two rings
  S(shape(P([[-9.6, 7], [-13, -1], [-22, -7 - sw * 2], [-34, -12 - sw * 4, 1], [-29, -3.6 - sw * 2], [-26.4, -3, 1], [-25, 1.6], [-16, 8.6]])), HONEY, { R: 6, bias: 0.06 });
  p.path(path(P([[-13, 3], [-20, -1.4], [-27, -6.6 - sw * 2]])), HONEY[2]);
  for (const [x, y] of [[-22.6, 4], [-18, 7.4]]) { const c = M().ellipse(...at(x, y), 2 * k); p.fill(c, INK); p.fill(M().ellipse(...at(x, y), 1.35 * k), GOLD[4]); }
  // Hair out from under the hat, swept to one side
  S(shape(P([[-15.6, 2, 1], [-20, -8], [-10, -18], [6, -19], [19, -12], [22, -2, 1], [16, -7.4], [9, -8.4], [4, -4.6, 1], [0, -7.6], [-7, -5], [-11, -1]])), RAVEN, { R: 7, bias: 0.06, tex: strand });
  S(shape(P([[-16.4, 3.4, 1], [-20.4, -6], [-14, -14], [-9, -9], [-12.6, -2]])), SILVER, { R: 5, bias: 0.05, tex: strand }); // the years have left one lock of silver
  // The hat: a turned-up brim, and a patch somebody has sewn on by firelight
  S(shape(P([[-21.4, -8], [-21, -19], [-13, -29], [2, -31.6], [14, -25], [21.4, -11], [6, -15.6], [-9, -14]])), GRAPE, { R: 13, bias: 0 });
  p.path(path(P([[-11, -24], [-16.6, -18], [-18, -11]])), GRAPE[2]);
  S(shape(P([[1, -28, 1], [9, -25.6, 1], [7.4, -18.6, 1], [-0.4, -20.6, 1]]), 2), MOSS, { R: 4, w: big ? 1 : 0, ink: GRAPE[1] });
  if (big) for (const [x, y] of [[1, -26], [5, -27.4], [8.8, -23], [3.4, -18.6], [0, -23]]) p.fill(M().ellipse(...at(x, y), 0.6 * k), 0xfff0c8);
  S(M().stroke(path(P([[-22.4, -7], [-13, -12], [2, -15], [14, -13], [22.4, -7.4]])), (t) => (3.4 - t * 0.4) * k), HIDE, { R: 6, bias: 0.06 });
  blossom(q, ...at(-8, -14.4), (big ? 4.6 : 4.2) * k, big);
}
/** Five petals: the plum trees flower while the snow is still lying. */
function blossom({ p, M, S }, x, y, r, big) { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; S(M().ellipse(x + Math.cos(a) * r * 0.56, y + Math.sin(a) * r * 0.56, r * 0.5), ROSE, { R: 3, w: big ? 1 : 0.6, bias: 0.16 }); } p.fill(M().ellipse(x, y, r * 0.28), GOLD[5]); if (big) p.fill(M().ellipse(x, y, r * 0.12), 0xb85820); }
/** The red ribbon at the end of her braid, with a little gold on it. */
function ribbon({ p, M, S, path, k }, x, y, sw, big) { S(M().stroke(path([[x, y], [x - (1 + sw * 4) * k, y + (5 - sw * 2) * k], [x + (1 - sw * 7) * k, y + (10 - sw * 5) * k]]), (t) => (2 + t * 1.4) * k), CRIMSON, { R: 3, bias: 0.05 }); S(M().ellipse(x, y, 3.8 * k, 2.3 * k, 0.3), CRIMSON, { R: 3, bias: 0.1 }); if (big) for (const u of [0.45, 0.8]) p.fill(M().ellipse(x - (0.6 + sw * 4) * k, y + 10 * u * k, 0.8 * k), GOLD[5]); }

export const VETERAN = {
  coat: MOSS, sleeve: HONEY, trim: HIDE, boot: GRAPE, glove: WRAPS, leg: DUSK, body: STEEL, tip: GRAPE, neck: 27.4, head: small(elfHead), face: elfHead,
  /** A tunic that has lost its hem, two belts, and a scarf that never stays in place. */
  dress(q, along, o, legs) {
    const { p, M, S, shape, path } = q, sw = Math.max(0, o.hat), front = Math.max(legs[0].kx, legs[1].kx), back = Math.min(legs[0].kx, legs[1].kx), hf = along(9 + front * 0.4, -2.6), hb = along(-10 + back * 0.4 - sw, -2.6 + sw), m = (front + back) * 0.3;
    S(shape([[...along(-5.6, 12), 1], [...along(5.6, 12), 1], along(8, 4), [...hf, 1], [...along(m + 4.4, -0.4), 1], [...along(m + 0.6, -5.6), 1], [...along(m - 4, -1.4), 1], [...hb, 1], along(-8.6, 4)], 5), MOSS, { R: 8, bias: 0.02 });
    S(M().capsule(...along(0, 8), 6.2, ...along(0, 13 + o.breath), 6), MOSS, { R: 8, bias: 0.04 });
    S(M().stroke([along(7, 13.4 + o.breath), along(1, 9.4), along(-1.4, 7)], 1.2), WRAPS, { R: 2, bias: 0.1 }); // the white collar crosses over, and a ribbon ties it
    S(M().stroke([along(-7.6, 5.4), along(0, 4.2), along(8, 5.4)], 1.6), LEATHER, { R: 2 });
    S(M().rect(...along(2.6, 6).map(Math.round), 4, 4), BRASS, { R: 2 });
    S(M().stroke(path([along(1.6, 8.4), along(3 - sw * 2, 3), along(1.6 - sw * 5, -3)]), 1.3), CRIMSON, { R: 2, bias: 0.06 }); S(M().ellipse(...along(1.8, 8.6), 2.2, 1.6), CRIMSON, { R: 2, bias: 0.12 });
    const [nx, ny] = along(-5.6, 15.4 + o.breath);
    S(M().stroke(path([[nx, ny], [nx - 8, ny + 1 - sw * 6], [nx - 15, ny + 7 - sw * 12]]), (t) => 3.1 - t * 0.9), GRAPE, { R: 3, bias: -0.06 });
    S(M().stroke([along(-6, 15 + o.breath), along(2, 14 + o.breath), along(7.2, 15.6 + o.breath)], 2.7), GRAPE, { R: 3 });
  },
  /** Rings of light round her arms. */
  marks(q, a, b, c, far) { const at = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; for (const [x, y] of [at(a, b, 0.72), at(b, c, 0.24)]) { const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1; q.p.path([[x - (dy / d) * 2.6, y + (dx / d) * 2.6], [x + (dy / d) * 2.6, y - (dx / d) * 2.6]], far ? 0x3098ac : RUNE); } },
};
const WALKS = ['roll', ...Object.keys(POSES).filter((k) => !['jet', 'dash', 'guard'].includes(k))];
/** On her own feet; and, because there is no other way off a cliff, with a borrowed rocket. */
export const elfFrames = (dye) => heroFrames(VETERAN, false, WALKS, dye);
export const elfFlights = (dye) => heroFrames(VETERAN, true, ['idle', 'crouch', 'rise', 'apex', 'fall', 'jet', 'dash', 'hurt', 'roll'], dye);

/** For the select screen: no rocket, just a leap, and a hand full of light. Units are those of her head. */
export function leaping(q, X, Y) {
  const { p, M, S, shape, path, k } = q, at = frame(X, Y, k), P = spread(at), cap = (a, b, r, c, o) => S(M().capsule(...at(...a), r * k, ...at(...b), (o?.r1 ?? r) * k), c, { R: 6, ...o });
  // The way she came: twice round in mid-air
  for (const [r, w, c] of [[38, 1.5, 0x2c9cc8], [33, 0.8, RUNE]]) p.fill(M().stroke(path(Array.from({ length: 15 }, (_, i) => at(-2 + Math.cos(2.0 + i * 0.16) * r, 20 + Math.sin(2.0 + i * 0.16) * r * 0.86))), (t) => w * k * Math.sin(Math.PI * Math.min(1, t * 1.02)) + 0.3), c);
  cap([-8, 36], [-19, 42], 5, DUSK, { bias: -0.14 }); cap([-19, 42], [-28, 37], 4.4, DUSK, { bias: -0.14 }); S(shape(P([[-25, 33], [-30, 30], [-35, 34], [-36, 43], [-32, 45], [-26, 41]])), GRAPE, { R: 5, bias: -0.1 });
  cap([8, 20], [17, 28], 4.4, HONEY, { bias: -0.16 }); cap([17, 28], [25, 33], 3.8, HONEY, { bias: -0.16 }); S(M().ellipse(...at(27, 35), 4 * k), WRAPS, { R: 4, bias: -0.1 });
  S(shape(P([[-12, 14, 1], [8, 14, 1], [10, 26], [14, 36, 1], [7, 34, 1], [3, 41, 1], [-3, 36, 1], [-9, 43, 1], [-15, 36, 1], [-13, 26]])), MOSS, { R: 11 });
  S(M().stroke(P([[10, 17], [2, 24], [-3, 29]]), 1.7 * k), WRAPS, { R: 3, bias: 0.1 }); S(M().stroke(path(P([[-14, 30], [-2, 31.4], [11, 29]])), 2.3 * k), LEATHER, { R: 3 }); S(M().ellipse(...at(-5, 31.4), 3 * k), BRASS, { R: 3 }); S(M().stroke(path(P([[7, 33], [10, 39], [8, 46]])), (t) => (1.5 + t) * k), CRIMSON, { R: 3, bias: 0.06 });
  cap([2, 37], [15, 39], 5.4, DUSK); cap([15, 39], [12, 47], 4.6, DUSK); S(M().stroke(P([[7, 47.6], [17, 48.4]]), 2 * k), HIDE, { R: 3 }); S(shape(P([[7, 49], [16, 49.6], [22, 53], [23, 57, 1], [6, 56, 1]])), GRAPE, { R: 5, bias: 0.06 });
  elfHead(q, X, Y, { face: 'open', hat: 0.25 });
  S(M().stroke(path(P([[-14, 15.6], [-5, 20.4], [5, 21], [12, 18.4]])), 2.8 * k), GRAPE, { R: 5, bias: 0.04 });
  cap([-13, 24], [-7, 33], 4.7, HONEY, { bias: 0.05 }); cap([-7, 33], [4, 31], 4.2, HONEY, { bias: 0.05 });
  for (const [a, b] of [[[-13.6, 29], [-5.8, 26.4]], [[-4.6, 36.6], [-3.4, 29]], [[-1.4, 36], [-0.2, 28.4]]]) p.fill(M().stroke(P([a, b]), 0.7 * k), RUNE);
  S(M().ellipse(...at(7.6, 30), 4.4 * k, 4 * k), WRAPS, { R: 4, bias: 0.08 });
  for (const [r, w, c] of [[7.6, 1.1, 0xd8fcff], [11, 0.9, RUNE], [14.6, 0.6, 0x38a8e0]]) p.fill(M().stroke(path(Array.from({ length: 9 }, (_, i) => at(8 + Math.cos(-0.9 + i * 0.225) * r, 30 + Math.sin(-0.9 + i * 0.225) * r))), w * k), c);
}
