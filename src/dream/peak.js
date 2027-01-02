// A mountain of gingerbread with icing on it. A white road winds round it from the foot to the top,
// like the icing on a cone; between one turn and the next there is a wall to climb. Only numbers
// in here: the workshop, the picture and the game all ask the same questions.
import { clamp, lerp, step, noise2, turn, TAU } from './math.js';

/** Where it stands, how wide it is at the foot, how wide one turn is, how high each turn climbs, and how many there are. */
export const PEAK = { x: 146, z: 88, wide: 50, turn: 12, road: 0.55, foot: 8.5, rise: 24, turns: 3.35 };
const P = PEAK, FROM = Math.atan2(-0.62, 0.78), WALL = 1 - P.road, NEAR = 68;
export const TOP = P.foot + P.rise * P.turns, SNOWLINE = 44;
/** Half-way up the road is a place to rest, cut into the wall. */
export const REST = 1.64;
const smoothmin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** No circle is perfect, least of all one made of dough. */
const wobble = (a) => 4.4 * (noise2(Math.sin(a) * 1.7 + 5, Math.cos(a) * 1.7 + 9, 501) - 0.5) + 1.6 * (noise2(Math.sin(a) * 5 + 5, Math.cos(a) * 5 + 9, 503) - 0.5);
const nook = (q) => 0.24 * step(0.075, 0.035, Math.abs(q - REST));
/** How much of the wall one has climbed: nearly straight, and nobody's arms are strong enough for all of it. But here and there is a ledge to stand on, now a low one and now a high one. */
const LEDGES = [13, 13, 10, 7, 5];
function wall(g, a, n) { const N = LEDGES[n + 1] ?? 5, k = ((a - FROM) / TAU + n * 0.37 + 9) * N, i = Math.floor(k), u = Math.abs(k - i - 0.5), s = step(0.43, 0.37, u), c = i % 2 ? 0.64 : 0.37, v = lerp(g, step(0, 1, g), 0.3), W = 0.19; if (s <= 0) return v; const t = g < c - W ? c * step(-0.25, 1, g / (c - W)) : g < c + W ? c : c + (1 - c) * step(0, 1.25, (g - c - W) / (1 - c - W)); return lerp(v, t, s); }
/** Where somebody is on the mountain. q: how many turns up the road; f: 0 at the outer edge of the road, 0.55 where the wall begins, 1 on top of it. */
export function lane(x, z) {
  const dx = x - P.x, dz = z - P.z, r = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), t = (((a - FROM) / TAU) % 1 + 1) % 1, u = (P.wide + wobble(a) - r) / P.turn - t, n = Math.floor(u); return { r, a, t, u, n, f: u - n, q: n + t };
}
/** And the other way round: q turns up the road, and f across it. */
export function spot(q, f = 0.3) { const a = FROM + (q % 1) * TAU, r = P.wide + wobble(a) - P.turn * (q + f); return [P.x + Math.sin(a) * r, P.z - Math.cos(a) * r]; }
/** Which way the road goes down from here. */
export const downhill = (a) => Math.atan2(-Math.cos(a), -Math.sin(a));
/** Is the road, or its run-out at the foot, under these feet? */
const [SX, SZ] = spot(0, P.road / 2), OUT = [Math.sin(downhill(FROM)), Math.cos(downhill(FROM))];
export const START = [SX, SZ], RUNOUT = [SX + OUT[0] * 27, SZ + OUT[1] * 27], CAMP = [SX + OUT[0] * 12 + Math.sin(FROM) * 8.5, SZ + OUT[1] * 12 - Math.cos(FROM) * 8.5];
const runout = (x, z) => { const k = clamp((x - SX) * OUT[0] + (z - SZ) * OUT[1], 0, 27); return [Math.hypot(x - SX - OUT[0] * k, z - SZ - OUT[1] * k), k]; };
export const nearPeak = (x, z, far = NEAR) => Math.hypot(x - P.x, z - P.z) < far;
/** Trees and boulders stay off the road, the walls and the place at the foot. */
export const swept = (x, z) => nearPeak(x, z, 55) || runout(x, z)[0] < 6.5 || Math.hypot(x - CAMP[0], z - CAMP[1]) < 8;

/** The mountains behind it make room. */
export const room = (x, z) => step(47, 68, Math.hypot(x - P.x, z - P.z));
/** The ground at x, z, where without the mountain it would be h. */
export function raise(x, z, h) {
  const d = Math.hypot(x - P.x, z - P.z); if (d > NEAR + 12) return h; const [o] = runout(x, z); h = lerp(h, P.foot - 0.4 * step(4, 1, o), Math.max(step(15, 6, o), step(13, 7, Math.hypot(x - CAMP[0], z - CAMP[1])), step(62, 49, d))); if (d > NEAR) return h;
  const L = lane(x, z), u = L.u + 0.05 * (noise2(x / 4.3, z / 4.3, 507) - 0.5), n = Math.floor(u), f = u - n, road = P.road + (n === 1 ? nook(L.q) : 0); if (u < -WALL) return h;
  if (u < 0) return lerp(h, P.foot + P.rise * L.t, wall(1 + u / WALL, L.a, -1)); const y = P.foot + P.rise * (n + L.t), bank = 0.85 * step(0.2, 0.03, f) * step(0.02, 0.12, L.q) * step(P.turns + 0.02, P.turns - 0.12, L.q);
  return smoothmin(y + bank + (f > road ? P.rise * wall((f - road) / (1 - road), L.a, n) : 0), TOP, 1.6) + 0.35 * (noise2(x / 7, z / 7, 509) - 0.5) * step(0.3, 0.5, f);
}
/** What it is covered with. snow: 0 to 1; cake: how much of the stone is gingerbread; bare: no grass here. */
export function icing(x, z, h, g) {
  const d = Math.hypot(x - P.x, z - P.z), [o, k] = runout(x, z), b = noise2(x / 3.1, z / 3.1, 511), trail = step(5, 3.4, o + (b - 0.5) * 2.4) * step(27, 17, k + (b - 0.5) * 8); if (d > NEAR) return { snow: trail, cake: 0, bare: trail };
  const L = lane(x, z), on = L.u >= 0 ? 1 : 0, road = P.road + (L.n === 1 ? nook(L.q) : 0), high = step(SNOWLINE - 6, SNOWLINE + 8, h + (b - 0.5) * 9), flat = step(1.5, 0.75, g); let snow = 0;
  if (on && L.f < road + 0.03) snow = 1; const up = L.u < 0 ? (L.u > -WALL ? 1 + L.u / WALL : 0) : L.f > road ? (L.f - road) / (1 - road) : 0; if (up > 0) { const drip = 0.1 + 0.42 * step(0.42, 0.78, noise2(L.a * (13 - L.n * 2.4), L.n * 9.1, 513)) + 0.12 * (b - 0.5); snow = Math.max(snow, step(1 - drip - 0.05, 1 - drip + 0.04, up)); }
  if (up > 0.08 && up < 0.94) snow = Math.max(snow, step(1.9, 1.1, g)); snow = Math.max(snow, high * flat, h > TOP - 1.2 ? 1 : 0, trail); return { snow, cake: step(-WALL - 0.12, -WALL, L.u) * step(0.5, 0.9, g), bare: Math.max(snow, step(-WALL - 0.1, -WALL + 0.02, L.u)) };
}
/** How cold it is up here: 0 in the valley, 1 near the top. */
export const frost = (p) => (nearPeak(p[0], p[2], 60) ? step(SNOWLINE - 8, SNOWLINE + 14, p[1]) : 0) || step(62, 80, p[1]);
/** Snow under somebody's feet? */
export const white = (x, z, y) => { if (!nearPeak(x, z, NEAR)) { const [o, k] = runout(x, z); return (o < 4 && k < 22) || y > 76; } const L = lane(x, z); return (L.u >= 0 && L.f < P.road + 0.02) || runout(x, z)[0] < 4 || y > SNOWLINE; };
/** How a sled finds its way: where the middle of the road is from here, seen along it. */
export function guide(x, z) { const L = lane(x, z); if (L.q < 0 || L.u < 0) { const [o, k] = runout(x, z); return o < 9 && k < 26 ? { yaw: Math.atan2(OUT[0], OUT[1]), off: 0, q: 0 } : null; } return L.f > P.road + 0.1 || L.q > P.turns + 0.3 ? null : { yaw: downhill(L.a), off: (L.f - P.road * 0.5) * P.turn, q: L.q }; }
export { turn };
