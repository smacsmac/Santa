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
// And a second one, under the mountain of ice cream: a mouth in the north, a den of bats, a cellar full of jujubes, and a hall with a throne in it
const GAP = [[162, -95, 3.8, 9.4, 9], [161, -87, 3.2, 9.7, 9], [160, -80, 2.8, 10, 5.6]];
const SWEETS = [[160, -80, 2.8, 10, 5.6], [157, -71.5, 2.7, 10, 5.3], [150.5, -61, 8.8, 9.6, 9], [160, -49.5, 2.8, 9, 5.4], [170, -40.5, 10.8, 8.4, 11], [181.5, -28, 2.9, 7.6, 5.6], [175, -10.5, 13.2, 6.6, 13]];
export const SWEET = { mouth: SWEETS[0], den: SWEETS[2], cellar: SWEETS[4], gate: SWEETS[5], throne: SWEETS[6], gap: GAP[0] };
/** Rooms are round, passages are straight; a room does not grow along the passage that leads into it. */
const limbs = (L) => { const o = []; for (let i = 0; i < L.length; i++) { if (L[i][2] > 6) o.push([L[i], L[i], L[i][2], L[i][2]]); if (i) { const w = Math.min(3.4, L[i - 1][2]), v = Math.min(3.4, L[i][2]); o.push([L[i - 1], L[i], L[i - 1][2] > 6 ? v : w, L[i][2] > 6 ? w : v]); } } return o; };
function probe(list, x, z, o) {
  for (const [a, b, ra, rb] of list) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz, t = L ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L) : 0, d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - lerp(ra, rb, t);
    const h = Math.max(1.6 - Math.abs(o.d - d), 0) / 1.6; o.d = Math.min(o.d, d) - h * h * 0.4; const w = Math.exp(-Math.max(-4, Math.min(12, d)) * 1.1) * (L ? 1 : 3); o.w += w; o.f += w * lerp(a[3], b[3], t); o.v += w * lerp(a[4], b[4], t);
  } return o;
}
const rough = (x, z) => 1.5 * (fbm(x / 5.5, z / 5.5, 2, 411) - 0.5) + 0.5 * (noise2(x / 1.9, z / 1.9, 413) - 0.5);
/** Somebody has dug here. outside: the way up to the mouth, inside: from there on; patch: the piece of land it is in, which is kept twice: as it looks from outside, and as it is inside. */
function dig(outside, inside, patch, paint) {
  const OPEN = limbs(outside), ROOFED = limbs(inside), M = inside[0], dx = inside[1][0] - M[0], dz = inside[1][1] - M[1], n = Math.hypot(dx, dz), IN = [dx / n, dz / n], none = () => ({ d: 50, w: 0, f: 0, v: 0 });
  const edge = patch.rim ?? 4, near = (x, z) => x > patch.x + 4 && x < patch.x + patch.n - edge && z > patch.z + 4 && z < patch.z + patch.n - edge;
  /** How far the nearest wall is, for somebody standing in there: less than nothing means there is room. */
  const wall = (x, z) => { if (!near(x, z)) return 50; const o = none(); probe(ROOFED, x, z, o); probe(OPEN, x, z, o); return o.d + rough(x, z); };
  /** How far one has come in from the mouth, where that matters. */
  const inward = (x, z) => { const a = x - M[0], b = z - M[1]; return Math.hypot(a, b) < 9 ? a * IN[0] + b * IN[1] : 9; };
  /** Everything at once: { d: to the wall, floor, top: of the ceiling, roof: is there any, rock: too far inside the stone for anybody to have dug there, gloom: 0 in the light, 1 in the dark }. */
  const hollow = (x, z) => {
    if (!near(x, z)) return null; const r = rough(x, z), c = probe(ROOFED, x, z, none()), out = probe(OPEN, x, z, none()).d, a = probe(OPEN, x, z, { ...c }), d = a.d + r; if (d > 14) return null;
    const s = inward(x, z), under = c.d + r, mine = c.d < out + 0.4, roof = under < 7 && s > -0.9 && mine, f = a.f / a.w + 0.35 * (noise2(x / 4, z / 4, 415) - 0.5), v = (c.w ? c.v / c.w : 6);
    const drip = 1.9 * step(0.62, 0.86, noise2(x / 2.3, z / 2.3, 417)) * step(-1.5, -5, under), top = f + v * (0.52 + 0.48 * step(0.2, -Math.min(6, v * 0.55), under)) + 0.9 * (fbm(x / 4, z / 4, 2, 419) - 0.5) - drip + Math.max(0, 1.6 - s) ** 1.5 * 3.2;
    return { d, floor: f, top, roof, rock: mine && s > -0.9 && !roof, gloom: under < 7 && mine ? step(-0.5, 8.5, s) : 0 };
  };
  return { ...patch, paint, wall, hollow, mouth: M, way: IN, roofed: ROOFED };
}
/** Both of them. paint: dark stone, sand or sugar by the door, the floor further in, and what the ceiling looks like there and by the door. */
export const CAVES = [
  dig(CLEFT, CAVE, { x: -176, z: 112, n: 96, rim: 8, box: [-166, -99, 126, 192, 15.5] }, { dark: [[128, 104, 128], [96, 80, 112], [150, 116, 122]], door: [232, 186, 124], floor: [[142, 116, 116], [112, 94, 116]], deep: [84, 70, 104], light: [214, 128, 92] }),
  dig(GAP, SWEETS, { x: 128, z: -104, n: 112, box: [138, 191, -83, 5, 24] }, { dark: [[196, 92, 148], [150, 70, 160], [236, 140, 170]], door: [250, 236, 224], floor: [[236, 196, 206], [206, 150, 190]], deep: [126, 58, 140], light: [250, 214, 190] }),
];
/** How far the nearest wall is in there. */
export const wall = CAVES[0].wall;
/** Nobody walks through rock, in neither of them. */
export function hold(p, r = 0.5) { const { wall: f } = CAVES[p[0] < 0 ? 0 : 1]; for (let i = 0; i < 3; i++) { const d = f(p[0], p[2]) + r; if (d < 0) return i > 0; const e = 0.35, a = f(p[0] + e, p[2]) - f(p[0] - e, p[2]), b = f(p[0], p[2] + e) - f(p[0], p[2] - e), n = Math.hypot(a, b) || 1; p[0] -= (a / n) * Math.min(d, 0.6); p[2] -= (b / n) * Math.min(d, 0.6); } return true; }
export const hollow = (x, z) => CAVES[0].hollow(x, z) ?? CAVES[1].hollow(x, z);
/** The height of the ground in there: a floor with rubble along the edge, and walls. */
export const carved = (o) => o.floor + 0.55 * step(-1.9, -0.35, o.d) + Math.max(0, o.d + 0.25) * 5.2;
