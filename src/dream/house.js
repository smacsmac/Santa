// A little house by the snowy road. Like a doll's house: whoever goes in looks at it from above,
// without the roof. Only numbers in here, as in peak.js and track.js.
import { step } from './math.js';

/** Where its middle is, how high its floor lies, and how far the walls are from the middle. The door looks north, to the road. */
export const HUT = { x: 41, z: 43, y: 5.9, wide: 6.6, deep: 3.7, high: 2.6, inner: 2.3 };
const H = HUT;
/** What stands in it: [what, to the right, to the back, turned by, size, more]. */
export const THINGS = [
  ['house', 0, 0, 0, 1], ['front', 0, 0, 0, 1], ['roof', 0, 0, 0, 1],
  // the living room
  ['hearth', 0, 3.24, 0, 1], ['rug', 0, 0.75, 0, 1], ['chair', 1.45, 1.55, 228, 1], ['shelf', -2.02, 1.35, 270, 1], ['musicbox', -1.55, 3.05, 150, 1],
  // the kitchen
  ['stove', -4.4, 3.2, 0, 1], ['table', -4.5, 0.35, 0, 1], ['stool', -5.55, 0.2, 0, 1], ['stool', -3.5, 0.75, 0, 1], ['stool', -4.5, -0.75, 0, 1],
  // the bedroom
  ['bed', 5.35, 2.3, 180, 1], ['bed', 3.45, 2.3, 180, 1, { hue: 1 }], ['toybox', 3.0, -3.05, 180, 1], ['teddy', 3.4, 2.95, 180, 0.9, { up: 0.56 }],
];
/** The walls, as strings of round posts: somebody who walks only knows round things. */
const LINES = [[-6.6, 3.7, 6.6, 3.7], [-6.6, -3.7, -0.95, -3.7], [0.95, -3.7, 6.6, -3.7], [-6.6, -3.7, -6.6, 3.7], [6.6, -3.7, 6.6, 3.7], [-2.3, -3.7, -2.3, -2.25], [-2.3, -0.35, -2.3, 3.7], [2.3, -3.7, 2.3, -2.25], [2.3, -0.35, 2.3, 3.7], [-0.72, 3.25, 0.72, 3.25], [-5.9, 3.2, -2.9, 3.2], [5.35, 1.7, 5.35, 3.2], [3.45, 1.7, 3.45, 3.2], [1.6, 3.0, 1.6, 3.0], [5.2, -2.0, 5.2, -2.0]];
const TOP = [H.high, H.high, H.high, H.high, H.high, H.high, H.high, H.high, H.high, H.high, 0.95, 0.52, 0.52, 2, 0.8], FAT = [0.2, 0.2, 0.2, 0.2, 0.2, 0.17, 0.17, 0.17, 0.17, 0.42, 0.4, 0.44, 0.44, 0.5, 0.4];
export const POSTS = LINES.flatMap(([a, b, c, d], i) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 0.28) || 1; return Array.from({ length: n + 1 }, (_, k) => [H.x + a + ((c - a) * k) / n, H.z + b + ((d - b) * k) / n, FAT[i], H.y + TOP[i]]); });
export const near = (x, z, more = 0) => Math.abs(x - H.x) < H.wide + more && Math.abs(z - H.z) < H.deep + more;
/** Nobody has built on a slope. */
export function level(x, z, h) { const d = Math.hypot(Math.max(0, Math.abs(x - H.x) - 7.6), Math.max(0, Math.abs(z - H.z + 1) - 5.8)); return d > 9 ? h : h + (H.y - h) * step(9, 0, d); }
/** Bare earth under it, and a path to the road. */
export const yard = (x, z) => { const u = x - H.x, v = z - H.z; return Math.max(step(0.9, 0.2, Math.max(Math.abs(u) - 7, Math.abs(v) - 4.1)), step(1.5, 0.7, Math.abs(u + 0.25 * Math.sin(v * 0.9))) * (v < -3.6 && v > -13.5 ? 1 : 0)); };
/** The roof over x, z: how high one would stand on it, and how high the ceiling is under it. */
export function lid(x, z) { const u = Math.abs(x - H.x), v = Math.abs(z - H.z); if (u > 7.15 || v > 4.4) return null; return { top: H.y + 2.98 + (4.3 - Math.min(v, 4.3)) * 0.62, under: u < H.wide && v < H.deep ? H.y + 2.95 : 1e9 }; }
/** In which room somebody is: 1 kitchen, 2 living room, 3 bedroom, and 0 outside. */
export const room = (p) => (near(p[0], p[2], -0.05) && p[1] > H.y - 1 && p[1] < H.y + 2.6 ? (p[0] - H.x < -H.inner ? 1 : p[0] - H.x < H.inner ? 2 : 3) : 0);
export const inHut = (u, v, y = 0) => [H.x + u, H.y + y, H.z + v];
