// The corner where the valley has dried out, and what is hidden in the mountain behind it.
// The workshop, the picture and the game all ask here, so that they agree on every wall.
import { clamp, lerp, step, fbm, noise2 } from './math.js';

/** Where the sand lies, and how far the red stone reaches: 0 to 1. */
const MID = [-104, 114];
export function desert(x, z) { const q = Math.hypot((x - MID[0]) / 62, (z - MID[1]) / 50) + 0.2 * (fbm(x / 30, z / 30, 2, 401) - 0.5); return step(1.02, 0.86, q); }
export const SAND = { mid: MID, wide: [62, 54] };
export const reddish = (x, z) => step(1.5, 1.15, Math.hypot((x - MID[0]) / 62, (z - MID[1]) / 54) + 0.2 * (noise2(x / 24, z / 24, 403) - 0.5));
/** Flat-topped rocks standing about in the sand: [x, z, how wide, how high]. */
export const MESAS = [[-86, 99, 7.5, 9.5], [-119, 101, 9, 12.5], [-103, 126, 5.4, 9], [-69, 124, 6, 7.5], [-141, 93, 5.5, 8], [-93, 146, 6.5, 8.5]];
/** Wind has been at work here: a long slope on one side, a short one on the other. */
export function dunes(x, z) {
  const u = (x * 0.82 + z * 0.57 + 13 * noise2(x / 30, z / 30, 405)) / 19, f = u - Math.floor(u), up = f < 0.7 ? step(0, 0.7, f) : step(1, 0.7, f), big = 0.25 + 0.75 * step(0.3, 0.7, noise2(x / 38, z / 38, 407));
  return 4.1 + 2.7 * up * big + 0.5 * (noise2(x / 9, z / 9, 409) - 0.5);
}

/**
 * The way in and through: [x, z, half as wide, floor, how high the ceiling is above it].
 * First an open cleft in the cliff that ends nowhere, or so it seems; the real way in is round its corner.
 */
const CLEFT = [[-109, 127.5, 3.3, 5, 9], [-117, 135.5, 2.9, 5, 9], [-124.5, 142, 3.4, 4.8, 9], [-130.5, 136.6, 2.7, 4.7, 5.6]];
const CAVE = [[-130.5, 136.6, 2.7, 4.7, 5.6], [-139, 132.6, 2.6, 4.5, 5.2], [-146, 139.5, 2.8, 4.5, 5.6], [-151, 150, 10.2, 4.4, 10.5], [-148.5, 163.5, 2.9, 4.2, 5.4], [-140, 170, 2.9, 3.6, 5.6], [-126.5, 172, 12.2, 3.2, 11.5], [-113.5, 180.5, 2.8, 3.3, 5.8], [-104.5, 186, 2.8, 3.6, 5.6]];
export const MOUTH = CAVE[0], HOME = CAVE[3], HALL = CAVE[6], GATE = [-115.8, 179.05], OUT = CAVE[8];
/** Rooms are round, passages are straight; a room does not grow along the passage that leads into it. */
const limbs = (L) => { const o = []; for (let i = 0; i < L.length; i++) { if (L[i][2] > 6) o.push([L[i], L[i], L[i][2], L[i][2]]); if (i) { const w = Math.min(3.4, L[i - 1][2]), v = Math.min(3.4, L[i][2]); o.push([L[i - 1], L[i], L[i - 1][2] > 6 ? v : w, L[i][2] > 6 ? w : v]); } } return o; };
const OPEN = limbs(CLEFT), ROOFED = limbs(CAVE), IN = (() => { const dx = CAVE[1][0] - MOUTH[0], dz = CAVE[1][1] - MOUTH[1], n = Math.hypot(dx, dz); return [dx / n, dz / n]; })();
function probe(list, x, z, o) {
  for (const [a, b, ra, rb] of list) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L) : 0, d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - lerp(ra, rb, t);
    const h = Math.max(1.6 - Math.abs(o.d - d), 0) / 1.6; o.d = Math.min(o.d, d) - h * h * 0.4; const w = Math.exp(-Math.max(-4, Math.min(12, d)) * 1.1) * (L ? 1 : 3); o.w += w; o.f += w * lerp(a[3], b[3], t); o.v += w * lerp(a[4], b[4], t);
  } return o;
}
const rough = (x, z) => 1.5 * (fbm(x / 5.5, z / 5.5, 2, 411) - 0.5) + 0.5 * (noise2(x / 1.9, z / 1.9, 413) - 0.5);
const near = (x, z) => x > -172 && x < -92 && z > 116 && z < 200;
/** How far the nearest wall is, for somebody standing in the cleft or in the cave: less than nothing means there is room. */
export function wall(x, z) { if (!near(x, z)) return 50; const o = { d: 50, w: 0, f: 0, v: 0 }; probe(ROOFED, x, z, o); probe(OPEN, x, z, o); return o.d + rough(x, z); }
/** How far one has come in from the mouth, where that matters. */
const inward = (x, z) => { const dx = x - MOUTH[0], dz = z - MOUTH[1]; return Math.hypot(dx, dz) < 9 ? dx * IN[0] + dz * IN[1] : 9; };
/** Everything at once: { d: to the wall, floor, top: of the ceiling, roof: is there any, gloom: 0 in the light, 1 in the dark }. */
export function hollow(x, z) {
  if (!near(x, z)) return null; const r = rough(x, z), c = probe(ROOFED, x, z, { d: 50, w: 0, f: 0, v: 0 }), out = probe(OPEN, x, z, { d: 50, w: 0, f: 0, v: 0 }).d, a = probe(OPEN, x, z, { ...c }), d = a.d + r; if (d > 14) return null;
  const s = inward(x, z), under = c.d + r, mine = c.d < out + 0.4, roof = under < 7 && s > -0.9 && mine, f = a.f / a.w + 0.35 * (noise2(x / 4, z / 4, 415) - 0.5), v = (c.w ? c.v / c.w : 6);
  const drip = 1.9 * step(0.62, 0.86, noise2(x / 2.3, z / 2.3, 417)) * step(-1.5, -5, under), top = f + v * (0.52 + 0.48 * step(0.2, -Math.min(6, v * 0.55), under)) + 0.9 * (fbm(x / 4, z / 4, 2, 419) - 0.5) - drip + Math.max(0, 1.6 - s) ** 1.5 * 3.2;
  return { d, floor: f, top, roof, gloom: under < 7 && mine ? step(-0.5, 8.5, s) : 0 };
}
/** The height of the ground in there: a floor with rubble along the edge, and walls. */
export const carved = (o) => o.floor + 0.55 * step(-1.9, -0.35, o.d) + Math.max(0, o.d + 0.25) * 5.2;
/** The piece of land that is kept twice, once as it looks from outside and once as it is inside. */
export const PATCH = { x: -176, z: 112, n: 96 };
export const LIMBS = { ROOFED, IN };
