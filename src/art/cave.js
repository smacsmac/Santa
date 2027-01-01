// A cave that nobody is supposed to find: a fire that never goes out, and round
// it the five elves who were locked up with Santa at the very beginning.
import { ramp, mix, bayer, noise, fbm, clamp, rng, curve } from '../core/pix.js';
import { INK, FUR } from './palette.js';
import { CRIMSON, PEACH, GOLD, ROSE, pen, star } from './chibi.js';
import { stand, FACE } from './walkers.js';
import { T, BARK, LEAF, WOOD, ICE, ROCK, BERRY, pick, icon, still } from './town.js';
import { YELLOW, BRICK } from './river.js';
import { HONEY, RAVEN } from './elf.js';

const DARK = 0x1c1020, WALL = [0x140c28, 0x20163c, 0x302252, 0x443268, 0x5a4480, 0x745c9c, 0x9078b4], FLOOR = [0x4c3c64, 0x5c4a76, 0x6c5886, 0x7c6896, 0x8c78a6, 0xa08cb8, 0xb4a2c8], OCHRE = 0xd88440, CHALK = 0xf0dcc4, BLOOD = 0xb44830;
const BLUE = ramp([0x142458, 0x2c4c9c, 0x4c7cd0, 0x80acf0, 0xc0dcff], 8), AMBER = ramp([0x6c2c10, 0xb85c18, 0xf09030, 0xffc060, 0xffe8a8], 8), GRAPE = ramp([0x2c1450, 0x54308c, 0x8454c0, 0xb48ce4, 0xe4d0fc], 8), ASH = ramp([0x2c2440, 0x4c4064, 0x786c90, 0xa89cbc, 0xd8d0e4], 8), GEM = ramp([0x3c2c90, 0x6858d0, 0xa094f4, 0xd8d4ff, 0xffffff], 7);
export const CAVE = { w: 34, h: 22 };
/** Round rooms that run into each other: the middle, the spring in the west, the beds in the east and the way in. x, y, rx, ry, in tiles. */
const ROOMS = [[17, 11.4, 9.8, 5.9], [6.2, 10.7, 4.7, 3.8], [27.9, 10.9, 4.8, 3.9], [11, 11.2, 5, 2.8], [23, 11.4, 5, 2.8], [17, 18.6, 2.5, 5.4]];
/** How far a spot is from the nearest rock, in tiles, more or less; less than nothing: inside it. */
export const within = (x, y) => Math.max(...ROOMS.map(([a, b, rx, ry]) => (1 - Math.hypot((x - a) / rx, (y - b) / ry)) * Math.min(rx, ry)));
/** The great picture on the back wall. x, y: its middle, in dots; five pieces of a star fall through it. */
export const MURAL = { x: 340, y: 74, star: [62, -28], bits: [[-74, -19], [-47, -25], [-18, -27], [8, -25], [33, -19]] };
/** Water, in tiles. */
export const SPRING = { x: 5.2, y: 9.6, rx: 2.5, ry: 1.25 };

function cavern() {
  const w = CAVE.w * T, h = CAVE.h * T, q = pen(w, h), { p, M } = q, r = rng(77), ground = (x, y) => within(x / T, y / T) + (noise(x / 15, y / 12, 3) - 0.5) * 0.55 + 0.14 > 0, inside = M(), face = M(), high = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ground(x, y)) inside.a[y * w + x] = 1;
  // Wherever the floor ends in the north, the wall can be seen
  for (let x = 0; x < w; x++) { let top = -1; const tall = 52 + 30 * Math.exp(-(((x - MURAL.x) / 125) ** 4)) + 8 * noise(x / 19, 2, 8) + 4 * Math.sin(x * 0.05); for (let y = h - 1; y >= 0; y--) { if (inside.a[y * w + x]) top = y; else if (top >= 0 && top - y < tall) face.a[y * w + x] = 1; } high[x] = tall; }
  p.fill(M().rect(0, 0, w, h), (x, y) => pick(WALL, 0.55 + (fbm(x / 26, y / 20, 5) - 0.5) * 2.2 + bayer(x, y) * 0.5)); // solid rock
  p.fill(inside, (x, y) => { const d = within(x / T, y / T), c = Math.abs(noise(x / 11 + 3 * noise(x / 24, y / 20, 2), y / 8, 21) - 0.5); return pick(FLOOR, 1.5 + clamp(d * 0.55, 0, 2.2) + (fbm(x / 20, y / 13, 9) - 0.5) * 3 - (c < 0.018 ? 1.3 : 0) + bayer(x, y) * 0.7); });
  p.fill(face, (x, y) => { let n = 0; while (n < 90 && !inside.a[(y + n) * w + x]) n++; const k = n / high[x], rib = noise(x / 7, y / 34, 14) * 0.9 + noise(x / 17, y / 50, 15), lump = fbm(x / 13, y / 11, 31); return pick(WALL, 1.5 + rib * 1.5 + lump * 2.2 - k * 1.7 - (n < 4 ? 1.2 : 0) + bayer(x, y) * 0.55); });
  // Edges: a lip of light on top of the walls, and a shadow where they meet the floor
  for (let x = 1; x < w - 1; x++) for (let y = 1; y < h - 1; y++) { const a = y * w + x; if (face.a[a] && !face.a[a - w] && !inside.a[a - w]) { p.set(x, y, WALL[5]); p.set(x, y + 1, WALL[4]); p.set(x, y - 1, 0x0c0618); } if (inside.a[a] && face.a[a - w]) for (let k = 0; k < 7; k++) p.set(x, y + k, DARK, 110 - k * 15); if (inside.a[a] && !inside.a[a + w]) { p.set(x, y, 0x0c0618); for (let k = 1; k < 4; k++) p.set(x, y + k, WALL[5 - k]); } if (inside.a[a] && !face.a[a - w] && (!inside.a[a - 1] || !inside.a[a + 1])) { const s = inside.a[a - 1] ? 1 : -1; p.set(x, y, 0x0c0618); for (let k = 1; k < 3; k++) p.set(x + s * k, y, WALL[4 - k]); } }
  // Teeth of stone along the walls, and pebbles
  for (let x = 24; x < w - 24; x += 13 + Math.floor(r() * 17)) { if (Math.abs(x - MURAL.x) < 128) continue; let y = 0; while (y < h && !face.a[y * w + x]) y++; if (y >= h - 9) continue; const l = 9 + r() * 15, b = 3 + r() * 3; q.S(M().poly([[x - b, y - 1], [x + b, y - 1], [x + r() * 2 - 1, y + l]]), ASH.slice(0, 6), { R: 4, ink: 0x0c0618, bias: -0.08 }); }
  for (let i = 0; i < 90; i++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); if (within(x / T, y / T) < 0.35 || Math.hypot((x - 340) / 70, (y - 230) / 36) < 1) continue; p.rect(x, y, 2 + (i % 3 === 0), 1, FLOOR[5]).rect(x, y + 1, 3, 1, FLOOR[0]); if (i % 5 === 0) q.S(M().ellipse(x, y, 4.4, 2.7), ASH, { R: 3, ink: FLOOR[0] }); }
  // Feet have worn a path from the way in to the fire, and the floor round it is black with soot
  p.fill(M().ellipse(340, 236, 62, 30).and(inside), (x, y) => { const d = Math.hypot((x - 340) / 62, (y - 236) / 30); return bayer(x, y) + 0.5 > d * 1.1 ? pick([0x2c2038, 0x3c2c48, 0x4c3a58], 0.4 + d * 2.6) : -1; });
  // The spring: still, black water with a pale rim
  const { x: sx, y: sy, rx, ry } = SPRING, pool = q.shape(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283, k = 1 + 0.09 * Math.sin(i * 2.3); return [(sx + Math.cos(a) * rx * k) * T, (sy + Math.sin(a) * ry * k) * T]; }));
  q.S(pool.grow(4), ASH, { R: 4, ink: FLOOR[0] }); p.fill(pool, (x, y) => pick([0x14285c, 0x1c3c80, 0x2c5ca4, 0x4484c8], 1.1 + (y / T - sy) * 0.9 + (noise(x / 13, y / 4, 6) - 0.5) * 2 + bayer(x, y) * 0.6)); for (let x = 0; x < w; x++) for (let y = 1; y < h; y++) if (pool.get(x, y) && !pool.get(x, y - 1)) p.rect(x, y, 1, 3, 0x0c1840);
  // Carpets of moss and little things that grow in it
  for (const [x, y, a, b] of [[34, 226, 20, 8], [158, 168, 17, 7], [66, 262, 26, 8], [512, 272, 18, 7], [240, 300, 20, 7], [438, 312, 24, 7]]) { const m = M().ellipse(x, y, a, b).and(inside); p.fill(m, (u, v) => (noise(u / 3, v / 2.4, 11) + bayer(u, v) * 0.4 > 0.4 + 0.35 * Math.hypot((u - x) / a, (v - y) / b) ? pick([0x2c6c74, 0x3c8c84, 0x5cb494], noise(u / 2, v / 2, 4) * 3.4) : -1)); }
  // The way out: daylight on snow
  const mid = w / 2; p.fill(M().rect(mid - 20, h - T, 40, T), (x, y) => pick([0x8c98d8, 0xb4c4f0, 0xdce8ff, 0xffffff], (y - h + T) * 0.16 + bayer(x, y) * 0.8)); for (let y = h - 92; y < h; y++) for (let x = mid - 60; x < mid + 60; x++) { const k = 1.1 - Math.hypot((x - mid) / 44, (y - h + 8) / 78); if (inside.a[y * w + x] && y < h - T + 2 && k > 0 && bayer(x, y) * 0.5 + 0.5 > 1 - k * 1.1) p.set(x, y, 0xc8d0fc, 60 + k * 130); } for (const s of [-1, 1]) for (let y = h - T; y < h; y++) p.rect(s < 0 ? mid - 21 : mid + 20, y, 1, 1, 0x0c0618);
  mural(q); camp(q);
  return p;
}
/** Painted with earth and fingers, long ago or not yet. */
function mural(q) {
  const { p, M } = q, { x: X, y: Y, star: [sx, sy], bits } = MURAL, rub = (m, c, a = 235) => p.fill(m, (x, y) => (noise(x / 2.2, y / 2.2, 17) > 0.16 ? mix(c, 0x443268, 0.04 + noise(x / 5, y / 5, 19) * 0.24) : -1), a), line = (pts, r, c) => rub(M().stroke(curve(pts.map(([x, y]) => [X + x, Y + y]), false, 6), r), c), form = (pts, c) => rub(M().poly(curve(pts.map(([x, y, s]) => (s ? [X + x, Y + y, 1] : [X + x, Y + y])), true, 6)), c), dot = (x, y, r, c) => rub(M().ellipse(X + x, Y + y, r), c);
  // Mountains, and the great tree at the end of the world
  line([[-112, 24], [-98, 4], [-88, 15], [-76, -4], [-58, 22]], 1.3, CHALK); line([[22, 20], [32, 4], [41, 14]], 1.3, CHALK); line([[82, 14], [92, 2], [102, 16], [110, 8], [118, 22]], 1.3, CHALK);
  for (let i = 0; i < 5; i++) form([[sx, sy + 7 + i * 9, 1], [sx + 7 + i * 3.6, sy + 20 + i * 9, 1], [sx - 7 - i * 3.6, sy + 20 + i * 9, 1]], [0xe08848, 0xd07838, 0xc06c34, 0xb05c2c, 0xa05028][i]); for (let i = 0; i < 12; i++) dot(sx - 12 + ((i * 7) % 25), sy + 20 + i * 2.9, 1.3, CHALK);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; line([[sx + Math.cos(a) * 7, sy + Math.sin(a) * 7], [sx + Math.cos(a) * 12, sy + Math.sin(a) * 12]], 1, CHALK); } for (const [a, b] of bits) { dot(a, b, 4.4, 0x6c4858); dot(a, b, 2.6, 0x54385c); }
  // Somebody small in a red hat, with a blade of light; and somebody very tall
  const x = -36, y = 30; form([[x - 6, y - 3, 1], [x - 4, y - 15], [x + 4, y - 15], [x + 6, y - 3, 1]], BLOOD); dot(x, y - 19, 4.6, CHALK); form([[x - 5.4, y - 21, 1], [x + 1, y - 34], [x + 10, y - 27], [x + 5.4, y - 21, 1]], BLOOD); line([[x - 3, y - 3], [x - 5, y + 4]], 1.3, BLOOD); line([[x + 3, y - 3], [x + 5, y + 4]], 1.3, BLOOD); line([[x + 4, y - 12], [x + 11, y - 14]], 1.5, BLOOD); line([[x + 11, y - 14], [x + 25, y - 27]], 1.6, 0xfffae0);
  const u = 2, v = 30; form([[u - 6.4, v - 3, 1], [u - 5, v - 23], [u + 5, v - 23], [u + 6.4, v - 3, 1]], OCHRE); dot(u, v - 27, 4.6, OCHRE); form([[u - 5.6, v - 30, 1], [u - 5.6, v - 45, 1], [u + 5.6, v - 45, 1], [u + 5.6, v - 30, 1]], 0x8c3440); line([[u - 2.6, v - 3], [u - 2.6, v + 4]], 1.5, OCHRE); line([[u + 2.6, v - 3], [u + 2.6, v + 4]], 1.5, OCHRE); line([[u - 5, v - 19], [u - 11, v - 11]], 1.4, OCHRE);
  // Reindeer, the way one draws them on the wall of a cave
  for (const [a, b, s] of [[-98, 32, 1.2], [-70, 34, 0.95]]) { form([[a - 8 * s, b - 8 * s], [a, b - 10 * s], [a + 8 * s, b - 9 * s], [a + 7 * s, b - 4 * s], [a - 7 * s, b - 4 * s]], BLOOD); line([[a + 7 * s, b - 8 * s], [a + 12 * s, b - 14 * s]], 1.8 * s, BLOOD); for (const k of [-6, -3, 4, 7]) line([[a + k * s, b - 5 * s], [a + k * s - 1, b + 2 * s]], 0.9, BLOOD); line([[a + 12 * s, b - 15 * s], [a + 10 * s, b - 22 * s], [a + 14 * s, b - 25 * s]], 0.8, BLOOD); line([[a + 11 * s, b - 20 * s], [a + 6 * s, b - 23 * s]], 0.8, BLOOD); }
  // Whoever painted it signed it with a hand
  for (const [a, b, c] of [[104, 32, OCHRE], [91, 35, CHALK]]) { dot(a, b, 3, c); for (let i = 0; i < 4; i++) line([[a - 2 + i * 1.6, b - 2], [a - 4.4 + i * 2.8, b - 8.6 + Math.abs(i - 1.5)]], 0.8, c); line([[a + 2, b], [a + 6, b - 2]], 0.8, c); }
}
/** Where they sleep: blankets on straw, and a string of lights. */
function camp(q) {
  const { p, M } = q, rope = []; for (let x = 496; x <= 622; x += 2) rope.push([x, 106 + Math.abs(Math.sin(((x - 496) / 126) * Math.PI * 2)) * 11]);
  p.path(rope.map((v) => v.map(Math.round)), 0x1c1030); rope.forEach(([x, y], i) => { if (i % 6 === 3) p.fill(M().ellipse(x, y + 2.4, 2.6), INK).fill(M().ellipse(x, y + 2.4, 1.8), [0xff6068, 0xffd860, 0x70c8ff, 0x78e080, 0xffa0d8][(i / 6 | 0) % 5]); });
}

// --- What stands in it ----------------------------------------------------------------------------------------------------
const HUES = [[0x9c2010, 0xe04c18, 0xff8c28, 0xffc850, 0xfff8d0], [0x4c1484, 0x8424cc, 0xbc58fc, 0xe8a4ff, 0xfff4ff]];
const LOOP = 8;
/** One picture out of eight of a big fire. hue: 0 as fires are, 1 as they are when they dream. */
function blaze(i, hue) {
  const d = stand(92, 112, 46, 100), { q } = d, { p, M } = q, a = (i / LOOP) * 6.283, X = d.cx, Y = d.foot;
  // A ring of stones, back half first
  const stones = Array.from({ length: 13 }, (_, k) => { const b = (k / 13) * 6.283; return [Math.cos(b) * 35, -8 + Math.sin(b) * 11, 5.2 + (k % 3) * 0.7]; }).sort((u, v) => u[1] - v[1]);
  for (const [x, y, r] of stones.filter((s) => s[1] < -8)) d.blob(x, y, r, r * 0.78, ASH, { R: 4 });
  p.fill(M().ellipse(X, Y - 8, 31, 9), pick([0x3c1420, 0x2c1038], hue));
  for (const [x0, y0, x1, y1, r] of [[-25, -5, 15, -20, 4.2], [25, -5, -15, -20, 4.2], [-17, -2, 9, -25, 3.6], [18, -2, -7, -25, 3.6]]) d.limb([x0, y0], [x1, y1], r, BARK);
  // Tongues: a teardrop each, leaning and stretching on its own beat; the same again, smaller and brighter
  const tongues = [[0, 74, 15, 0, 1], [-13, 47, 10, 2, 2], [13, 50, 10, 4, 1], [-22, 28, 7, 1, 2], [22, 30, 7, 5, 2], [-6, 60, 9, 3, 2], [7, 62, 9, 5.5, 2]];
  const layer = (k, c) => { const m = M(); for (const [x, hh, w, ph, n] of tongues) { const up = hh * k * (1 + 0.11 * Math.sin(a * n + ph)), lean = Math.sin(a * n + ph * 1.7) * 5 * k, W = w * (0.45 + 0.55 * k), y0 = -5 - (1 - k) * 4; m.poly(curve([[X + x * k - W, Y + y0 - up * 0.2], [X + x * k - W * 0.75, Y + y0 - up * 0.46], [X + x * k + lean * 0.5 - W * 0.24, Y + y0 - up * 0.76], [X + x * k + lean, Y + y0 - up, 1], [X + x * k + lean * 0.3 + W * 0.42, Y + y0 - up * 0.66], [X + x * k + W * 0.9, Y + y0 - up * 0.36], [X + x * k + W * 0.8, Y + y0], [X + x * k - W * 0.7, Y + y0]], true, 6)); } p.fill(m, c); return m; };
  const H = HUES[hue]; layer(1, H[0]); layer(0.9, H[1]); layer(0.72, H[2]); layer(0.52, H[3]); layer(0.3, H[4]);
  for (let k = 0; k < 4; k++) { const t = (i / LOOP + k * 0.27) % 1, x = X + Math.sin(k * 5 + t * 5) * 13, y = Y - 56 - t * 40; if (t < 0.8) p.fill(M().ellipse(x, y, 2.4 * (1 - t) + 0.5, 3.4 * (1 - t) + 0.6), H[t < 0.3 ? 3 : t < 0.55 ? 2 : 1]); }
  for (const [x0, y0, x1, y1] of [[-20, -3, 4, -9], [20, -3, -3, -9]]) d.limb([x0, y0], [x1, y1], 3.4, BARK);
  for (const [x, y, r] of stones.filter((s) => s[1] >= -8)) d.blob(x, y, r, r * 0.78, ASH, { R: 4, bias: 0.06 });
  return d;
}
const gem = (d, x, y, w, h, lean) => { d.q.S(d.q.M().poly([[x - w, y], [x - w * 0.8 + lean * 0.7, y - h * 0.74], [x + lean, y - h], [x + w * 0.9 + lean * 0.7, y - h * 0.7], [x + w, y]].map(([a, b]) => [d.cx + a, d.foot + b])), GEM, { R: 3, gain: 1.2 }); d.q.p.line(...d.at([x - w * 0.15 + lean * 0.9, y - h * 0.9]).slice(0, 2), ...d.at([x - w * 0.1, y - 1]).slice(0, 2), 0xffffff, 120); };
const cap = (d, x, y, r, col, lean = 0) => { d.limb([x, y], [x + lean, y - r * 1.5], Math.max(1.3, r * 0.3), FUR, { bias: -0.06 }); d.form([[x + lean - r, y - r * 1.3], [x + lean - r * 0.7, y - r * 2.1], [x + lean, y - r * 2.5], [x + lean + r * 0.7, y - r * 2.1], [x + lean + r, y - r * 1.3], [x + lean, y - r * 1.1]], col, { R: 3 }); if (r > 3) { d.dot(x + lean - r * 0.4, y - r * 1.9, 2, 2, 0xffffff); d.dot(x + lean + r * 0.5, y - r * 1.6, 2, 1, 0xffffff); } };
const things = {
  crystal() { const d = stand(44, 48, 22, 43); gem(d, -8, 0, 4, 18, -5); gem(d, 9, 0, 4, 22, 6); gem(d, 0, 1, 6, 36, 1); gem(d, -4, 2, 3, 13, -2); gem(d, 6, 2, 3, 11, 2); return d; },
  crystal2() { const d = stand(36, 34, 18, 30); gem(d, -5, 0, 4, 16, -4); gem(d, 5, 0, 4.4, 24, 3); gem(d, 0, 1, 3, 10, 0); return d; },
  glowcap() { const d = stand(44, 44, 22, 39), col = ramp([0x14486c, 0x2c90b8, 0x64d8e8, 0xc0fff8], 7); cap(d, -9, 0, 6, col, -3); cap(d, 8, 0, 8.6, col, 3); cap(d, -1, 1, 4, col, -1); cap(d, 15, 2, 3, col, 1); return d; },
  tooth() { const d = stand(30, 48, 15, 43); d.form([[-10, 0], [-6, -14], [-1.6, -38, 1], [4, -16], [10, 0], [0, 2]], ASH, { R: 7, bias: -0.06, tex: (x, y) => (noise(x / 3, y / 5, 9) - 0.5) * 0.3 }); return d; },
  /** Blankets, a pillow, and a hat on a nail. */
  cot(col) { const d = stand(48, 30, 24, 25); for (let i = 0; i < 16; i++) d.limb([-20 + i * 2.6, 1], [-22 + i * 2.7 + ((i * 5) % 4), -3 - (i % 3)], 0.9, YELLOW, { w: 0 }); d.form([[-21, -2], [-20, -10], [-10, -12], [12, -12], [21, -9], [21, -2], [0, 0]], col, { R: 6 }); d.form([[-20, -8], [-20, -15], [-10, -16], [-8, -9]], FUR, { R: 4 }); for (const x of [0, 9]) d.band([[x, -11.6], [x + 1, -1.4]], 1.1, FUR, { w: 0 }); return d; },
  perch() { const d = stand(36, 24, 18, 19); d.limb([-11, -4.6], [10, -4.6], 4.6, BARK); d.blob(11.4, -4.6, 2.6, 4.6, WOOD); d.dot(11.4, -4.6, 2, 3, 0x8c5c38); d.form([[-9, -8], [6, -8], [8, -5], [-10, -5]], CRIMSON, { R: 3 }); return d; },
  /** Somebody used to sit here. */
  logseat() { const d = stand(36, 24, 18, 19); d.limb([-12, -4], [11, -4], 4.2, BARK); d.blob(12, -4, 2.4, 4.2, WOOD); d.dot(12, -4, 2, 3, 0x8c5c38); return d; },
  specs() { const d = things.logseat(); for (const x of [-5, 4]) d.q.p.outline(d.q.M().ellipse(d.cx + x, d.foot - 10, 4, 3.6), 0xffe8a0); d.dot(-0.6, -10, 2, 1, 0xffe8a0); for (const x of [-6, 3]) d.dot(x, -11, 2, 2, 0xffffff); return d; },
  /** From outside: a dark mouth in the snow, with a light in it that should not be there. */
  cave() {
    const d = stand(112, 92, 56, 84), { q } = d, { p, M } = q; d.form([[-52, 2], [-51, -30], [-41, -56], [-20, -70], [14, -72], [38, -60], [51, -34], [53, 2]], ROCK, { R: 18, tex: (x, y) => (fbm(x / 9, y / 7, 7) - 0.5) * 0.55 });
    const hole = q.shape([[-21, 1, 1], [-23, -22], [-17, -38], [-3, -46], [12, -43], [21, -28], [21, 1, 1]].map(d.at)); p.fill(hole.grow(1.6), INK); p.fill(hole, (x, y) => { const k = Math.hypot((x - d.cx) / 19, (y - d.foot - 2) / 33); return pick([0x7c48b0, 0x5c3494, 0x3c2070, 0x241448, 0x140c2c], k * 4.6 - 0.2 + bayer(x, y) * 0.9); });
    for (const [x, l, b] of [[-13, 9, 2.4], [-5, 14, 3], [4, 8, 2.2], [12, 12, 2.6]]) q.S(M().poly([[x - b, -45 + Math.abs(x) * 0.2], [x + b, -45 + Math.abs(x) * 0.2], [x, -45 + l + Math.abs(x) * 0.2]].map(([u, v]) => [d.cx + u, d.foot + v])), ICE, { R: 2 });
    d.form([[-53, -24], [-43, -57], [-20, -73], [15, -75], [40, -62], [53, -28], [47, -36], [40, -46], [32, -48], [24, -58], [12, -56], [2, -62], [-9, -56], [-20, -58], [-28, -48], [-37, -47], [-45, -34]], FUR, { R: 8, w: 0 }); for (const [x, y, a] of [[-44, 1, 12], [45, 1, 11], [-30, 3, 8], [33, 3, 8]]) d.blob(x, y, a, 3.2, FUR, { w: 0 });
    cap(d, -34, 0, 4.4, CRIMSON, -1); cap(d, -40, 2, 3, CRIMSON, 1); cap(d, 33, 1, 3.4, GRAPE, 1); d.limb([30, -22], [36, -24], 1, WOOD); d.form([[28, -21], [32, -21], [33, -12], [27, -12]], GOLD, { R: 2 }); return d;
  },
};

// --- The five of them ---------------------------------------------------------------------------------------------------------
/** Colour of the clothes and of the hair, and which side of the fire: d: behind it, r: looking right, l: looking left. */
export const ELVES = { basil: { side: 'r', stick: true }, rosie: { side: 'r' }, plum: { side: 'd' }, elder: { side: 'd' }, berry: { side: 'd', stick: true }, ginger: { side: 'l', stick: true } };
const LOOKS = { basil: [LEAF, BRICK], rosie: [ROSE, YELLOW], plum: [GRAPE, RAVEN], elder: [GRAPE, RAVEN], berry: [BLUE, YELLOW], ginger: [AMBER, BRICK] };
/** Everybody has a colour of their own. */
const skinOf = (who) => (who === 'plum' || who === 'elder' ? HONEY : PEACH), blush = (who) => (who === 'plum' ? 0xf48c78 : 0xf88c94);
const see = (d, spots, face) => { for (const [x, y] of spots) { if (face === 'blink') d.dot(x, y + 1, 4, 1, DARK); else if (face === 'joy') { d.dot(x, y - 0.5, 3, 1, DARK); d.dot(x - 1.5, y + 0.6, 1, 1, DARK); d.dot(x + 1.5, y + 0.6, 1, 1, DARK); } else { d.dot(x, y, 3, 5, DARK); d.dot(x - 0.6, y - 1, 1, 2, 0xffffff); } } };
/** On a log by the fire. */
function sitter(who, { face = 'open' } = {}) {
  const [col, hair] = LOOKS[who], SKIN = skinOf(who), { side, stick } = ELVES[who], joy = face === 'joy', say = face === 'talk' || joy, log = (a, b) => { d.limb([a, -4], [b, -4], 4.2, BARK); d.blob(b + 1, -4, 2.4, 4.2, WOOD); d.dot(b + 1, -4, 2, 3, 0x8c5c38); };
  const d = stand(66, 58, 26, 53);
  if (side === 'd') {
    const y = -27; log(-12, 11);
    d.form([[-5, -20], [5, -20], [7.4, -9], [0, -7], [-7.4, -9]], col, { R: 6 }); for (const s of [-1, 1]) { d.limb([s * 3.4, -8], [s * 4.6, -3.4], 2.5, col); d.blob(s * 5, -1.4, 3.4, 2.3, BARK); } d.dot(0, -12.4, 12, 2, 0x3c2018); d.dot(0, -12.4, 3, 3, 0xffd040);
    for (const s of [-1, 1]) { if (joy) { d.limb([s * 5, -18], [s * 11.4, -28], 2.1, col); d.blob(s * 12, -29.6, 2.2, 2.2, SKIN); } else if (stick && s > 0) { d.limb([5, -17], [10, -12], 2.1, col); d.blob(10.6, -11, 2.1, 2.1, SKIN); } else { d.limb([s * 5, -17], [s * 7.6, -11], 2.1, col); d.blob(s * 6.6, -9.4, 2.1, 2.1, SKIN); } }
    if (stick && !joy) { d.limb([10, -11], [21, -3], 0.8, BARK); d.form([[19, -6], [24, -6], [24, -1], [19, -1]], FUR, { R: 2 }); d.dot(22, -2, 4, 1, 0xd09458); }
    for (const s of [-1, 1]) d.form([[s * 7, y - 2], [s * 14, y - 5, 1], [s * 8, y + 3]], SKIN, { R: 2 });
    d.blob(0, y, 8.8, 7.8, SKIN, { R: 7, bias: 0.12 }); see(d, [[-3.6, y + 1], [3.6, y + 1]], face); for (const s of [-1, 1]) d.dot(s * 6, y + 4, 2, 1, blush(who)); if (say) { d.dot(0, y + 5, 4, 3, DARK); d.dot(0, y + 6, 2, 1, 0xf47c80); } else d.dot(0, y + 5, 3, 1, 0xb04050);
    d.form([[-8.6, y + 2, 1], [-9, y - 4], [0, y - 7], [9, y - 4], [8.6, y + 2, 1], [5, y - 3], [0, y - 2], [-5, y - 3]], hair, { R: 3 });
    d.form([[-9, y - 4], [-6, y - 11], [2, y - 17], [9, y - 14], [6, y - 11], [9, y - 4]], col, { R: 6 }); d.band([[-9, y - 4], [0, y - 5.6], [9, y - 4]], 1.8, FUR); d.blob(10, y - 13, 2.2, 2.2, GOLD);
    if (who === 'elder') { d.limb([-8, y - 2], [8, y - 4.6], 0.7, BARK, { w: 0 }); d.blob(3.8, y + 1, 3, 3, BARK); for (const [a, b] of [[-7.4, 3], [-5.6, 4], [-3.8, 4.6]]) d.dot(a, y + b, 1, 2, 0x50e8f4); d.form([[-9, y - 3], [-6.6, y - 3.6], [-7.4, y + 6], [-9.4, y + 5]], [0x5c5c84, 0xa8a8cc, 0xe0e4f4, 0xffffff].map((c) => c), { R: 2, w: 0 }); d.blob(-7.6, y - 5, 2.1, 2.1, ROSE); d.dot(-7.6, y - 5, 1, 1, 0xffe080); d.form([[-3, y - 12], [1, y - 13], [2, y - 9.4], [-2.4, y - 8.6]], LEAF, { R: 2 }); d.band([[-6.6, -19], [0, -17.4], [6.6, -19]], 1.9, GRAPE); }
    return d.p;
  }
  // From the side, always drawn looking right
  const y = -27; log(-12, 4);
  d.limb([-1, -9], [7, -9.6], 2.5, col, { bias: -0.14 }); d.limb([7, -9.6], [8, -4], 2.2, col, { bias: -0.14 }); d.blob(10.4, -2, 3.4, 2.2, BARK);
  if (joy) { d.limb([-3, -18], [-9, -27], 2, col, { bias: -0.14 }); d.blob(-9.6, -28.6, 2, 2, SKIN); }
  d.form([[-6, -20], [3, -20], [5.4, -9], [-1, -7], [-7.4, -9]], col, { R: 6 }); d.limb([-2, -8], [6, -8], 2.7, col); d.limb([6, -8], [6.4, -3.4], 2.3, col); d.blob(8.6, -1.4, 3.5, 2.3, BARK); d.dot(-1, -12.4, 11, 2, 0x3c2018); d.dot(2.6, -12.4, 3, 3, 0xffd040);
  if (joy) { d.limb([1, -17], [9, -27], 2.1, col); d.blob(9.8, -28.6, 2.2, 2.2, SKIN); } else { if (stick) { d.limb([9, -14], [27, -20], 0.8, BARK); d.form([[26, -24], [31, -23], [30, -18], [25, -19]], FUR, { R: 2 }); d.dot(29, -19, 4, 1, 0xd09458); } d.limb([0, -17], [8.4, -14], 2.1, col); d.blob(9.6, -13.8, 2.2, 2.2, SKIN); }
  d.form([[-4, y - 2], [-11, y - 6, 1], [-5, y + 3]], SKIN, { R: 2 });
  d.blob(1, y, 8.8, 7.8, SKIN, { R: 7, bias: 0.12 }); see(d, [[1.4, y + 1], [7, y + 1]], face); d.dot(-1, y + 4, 2, 1, blush(who)); d.dot(9, y + 4, 1, 1, blush(who)); if (say) { d.dot(4.6, y + 5, 3, 3, DARK); d.dot(4.6, y + 6, 1, 1, 0xf47c80); } else d.dot(4.6, y + 5, 3, 1, 0xb04050);
  d.form([[-7.6, y + 3, 1], [-8, y - 4], [0, y - 7], [9.6, y - 4], [9, y - 1, 1], [5, y - 3], [-1, y - 2], [-3.6, y + 2]], hair, { R: 3 });
  d.form([[-8, y - 4], [-8, y - 11], [-14, y - 13], [-9, y - 17], [0, y - 16], [7, y - 10], [9.8, y - 4]], col, { R: 6 }); d.band([[-8, y - 4], [1, y - 5.8], [9.8, y - 4]], 1.8, FUR); d.blob(-14.6, y - 11.4, 2.2, 2.2, GOLD);
  return d.p;
}
/** Close up, for the box they talk in. */
function portrait(who, face) {
  const [col, hair] = LOOKS[who], SKIN = skinOf(who), q = pen(FACE, FACE, { k: 1.06 }), k = q.k, X = 29, Y = 32, at = (l) => l.map(([x, y, z]) => (z ? [X + x * k, Y + y * k, 1] : [X + x * k, Y + y * k])), B = (x, y, rx, ry, c, o = {}) => q.S(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k), c, { R: Math.min(rx, ry), ...o }), dark = (x, y, rx, ry, c = DARK) => q.p.fill(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k), c), F = (pts, c, o) => q.S(q.shape(at(pts)), c, { R: 5, ...o }), L = (pts, r, c) => q.S(q.M().stroke(q.path(at(pts)), r * k), c, { R: r }), line = (pts, c) => q.p.path(at(pts).map((v) => v.map(Math.round)), c);
  F([[-13, 20], [0, 17], [13, 20], [17, 30, 1], [-17, 30, 1]], col); for (const s of [-1, 1]) F([[s * 15, 0], [s * 27, -7, 1], [s * 17, 11]], SKIN, { R: 3 });
  if (who === 'rosie') for (const s of [-1, 1]) { L([[s * 17, 6], [s * 21, 14], [s * 18, 23]], 4.4, hair); B(s * 19.6, 12, 3, 2.4, CRIMSON); }
  B(0, 5, 18, 15.6, SKIN, { R: 14, bias: 0.12 });
  for (const s of [-1, 1]) { if (face === 'blink') dark(s * 7.4, 6, 3.4, 1); else { dark(s * 7.4, 5, 3.4, 4.8); dark(s * 7.4, 7.6, 2.3, 1.6, { basil: 0x3c8c50, rosie: 0xa04888, plum: 0x7c4820, berry: 0x3c78d0, ginger: 0xa86024 }[who]); dark(s * 7.4 - 1.1, 3, 1.5, 1.7, 0xffffff); dark(s * 7.4 + 1.2, 7.4, 0.9, 0.9, 0xe8f0ff); } dark(s * 12.4, 12, 3, 2, who === 'plum' ? 0xffa890 : 0xffa8a8); }
  if (who === 'ginger' || who === 'basil') for (const [x, y] of [[-10, 9], [-7, 10.4], [7, 10.4], [10, 9]]) dark(x, y, 0.8, 0.8, 0xd08060);
  if (face === 'talk') { dark(0, 15, 3.6, 3); dark(0, 16.2, 2.2, 1.4, 0xf47c80); } else line([[-3.6, 14], [0, 15.6], [3.6, 14]], DARK);
  F([[-18, 9, 1], [-19, -5], [0, -12], [19, -5], [18, 9, 1], [13, -2], [6, 1, 1], [1, -4], [-6, 1, 1], [-13, -2]], hair, { R: 6 });
  F([[-18, -5], [-13, -18], [2, -30], [18, -25], [12, -19], [18, -5], [0, -9]], col, { R: 10 }); L([[-18, -5], [0, -9], [18, -5]], 3.2, FUR); B(19, -24, 4, 4, GOLD);
  if (who === 'plum') for (const s of [-1, 1]) { const r = at(Array.from({ length: 21 }, (_, i) => [s * 7.4 + Math.cos(i * 0.3142) * 6.6, 5 + Math.sin(i * 0.3142) * 6.6])); q.p.path(r.map((v) => v.map(Math.round)), 0x5c3018); line([[-1.4, 4], [1.4, 4]], 0x5c3018); }
  return q.p;
}

export const caveSteps = [
  (a) => { a.halls.cave = cavern().canvas(); for (const [k, f] of Object.entries(things)) if (k !== 'cot') a.town[k] = still(f()); a.town.cots = [LEAF, ROSE, BLUE].map((c) => still(things.cot(c))); },
  (a) => { a.town.blaze = HUES.map((_, hue) => Array.from({ length: LOOP }, (_, i) => still(blaze(i, hue)))); },
  (a) => { for (const who of Object.keys(ELVES)) { a.keeper[who] = { ...Object.fromEntries(['stand', 'blink', 'talk', 'joy'].map((f) => [f, sitter(who, { face: f === 'stand' ? 'open' : f }).canvas()])), cx: 26, foot: 53 }; if (who !== 'elder') a.faces[who] = Object.fromEntries(['open', 'talk', 'blink'].map((f) => [f, portrait(who, f).canvas()])); } },
];
