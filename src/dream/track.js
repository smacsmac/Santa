// The great sled run: from the top of the gingerbread peak over a rainbow with balloons on it, all
// round a mountain of ice cream, and down into the middle of the valley. Only numbers in here, as in
// peak.js: the workshop, the picture and the game all ask the same questions.
import { clamp, lerp, step, noise2, TAU } from './math.js';
import { PEAK, START, white } from './peak.js';

/** [x, z, height]. Somebody has skied this with a pencil. */
const PATH = [[144.6, 85.4, 88.9], [143, 81.5, 88.9], [141.5, 70, 87.6], [143, 55, 85.2], [150, 40, 82.4], [161, 27, 79.6], [173, 15, 76.6], [185, 2, 73], [192.5, -14, 69], [190, -31, 64.6], [177, -42, 60.4], [161, -42, 56.2], [150, -31, 52.4], [149, -15, 48.8], [143, 0, 45], [129, 4, 41], [118, -6, 37.4], [115, -22, 33.8], [121.5, -37, 30.6], [126, -52, 27.6], [120, -67, 24.8], [106, -73, 22.3], [93, -66, 20], [86, -52, 17.8], [76, -42, 15.9], [63, -41, 14.3], [51, -33, 12.8], [44, -20, 11.2], [37, -8, 9.8], [25, -2.5, 8.6], [12, -5.8, 7.3], [0, -7, 6.3], [-9, -4.5, 5.5], [-15, 2.5, 4.8], [-14.5, 11, 4.3], [-8.5, 18, 4.2], [0, 22.5, 4.5], [10, 27.5, 5.2], [20, 34, 6.6]];
/** From here to there it is a bridge; from here on there is a mountain under it. Counted in points of the path. */
const AIR = [1.05, 5.75];
/** Little ramps: [where, how high]. */
const RAMPS = [[12.55, 0.9], [18.6, 1.1], [24.4, 1], [28.2, 1.2]];
export const HALF = 4.6, DECK = 3.3;
const mix = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Every metre and a half: x, z, height, how far along, which way it goes down, and whether there is only air below. */
export const RUN = (() => {
  const o = []; let s = 0, last = null;
  for (let i = 0; i < PATH.length - 1; i++) { const q = (k) => PATH[clamp(i + k, 0, PATH.length - 1)], n = 12; for (let j = 0; j < n + (i === PATH.length - 2 ? 1 : 0); j++) { const t = j / n, [x, z, y] = [0, 1, 2].map((a) => mix(q(-1)[a], q(0)[a], q(1)[a], q(2)[a], t)); if (last) s += Math.hypot(x - last.x, z - last.z); let up = 0; for (const [k, h] of RAMPS) { const d = i + t - k; if (d > -0.4 && d < 0.02) up = h * step(-0.4, 0, d); } o.push((last = { x, z, y: y + up, s, u: i + t, air: i + t > AIR[0] && i + t < AIR[1] })); } }
  o.forEach((p, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)]; p.yaw = Math.atan2(b.x - a.x, b.z - a.z); }); return o;
})();
export const LONG = RUN.at(-1).s;
const at = (u) => RUN.reduce((a, p) => (Math.abs(p.u - u) < Math.abs(a.u - u) ? p : a));
/** Who rides over one of these is in the air, whether he wants to or not. */
export const LIPS = RAMPS.map(([k]) => at(k).s);
export const TAKEOFF = at(0.62), SPAN = [at(AIR[0]), at(AIR[1])], GOAL = at(30.4), FLAT = RUN.at(-1);
/** Gates of candy canes, all the way down: how far along each of them stands. */
export const GATES = [6.3, 8, 9.9, 12, 14.2, 16.3, 18.2, 20.3, 22.4, 24, 26, 27.8, 29.3].map((u) => at(u));
/** The pieces of the rainbow. */
export const PLANKS = (() => { const o = [], gap = 2.2; for (let s = SPAN[0].s + gap / 2; s < SPAN[1].s + 1; s += gap) { const p = along(s); o.push(p); } return o; })();
export function along(s) { let a = 0, b = RUN.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (RUN[m].s <= s) a = m; else b = m; } const p = RUN[a], q = RUN[b], t = clamp((s - p.s) / (q.s - p.s || 1)); return { x: lerp(p.x, q.x, t), z: lerp(p.z, q.z, t), y: lerp(p.y, q.y, t), yaw: p.yaw + turned(q.yaw - p.yaw) * t, s, pitch: Math.atan2(p.y - q.y, q.s - p.s), i: a }; }
function turned(a) { return a - TAU * Math.round(a / TAU); }
// Which pieces of it are anywhere near: squares of eight metres
const CELL = 8, REACH = 44, near = new Map(); RUN.forEach((p, i) => { const r = Math.ceil(REACH / CELL), a = Math.floor(p.x / CELL), b = Math.floor(p.z / CELL); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const k = (a + u) * 1000 + b + v; if (!near.has(k)) near.set(k, []); near.get(k).push(i); } });
const list = (x, z) => near.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL));
/** The piece of the run next to x, z. d: how far from its middle; off: the same, more than nothing on the left hand of somebody who rides down. */
export function locate(x, z, y = null) {
  const L = list(x, z); if (!L) return null; let best = null, D = 1e9;
  for (const i of L) { const p = RUN[i], q = RUN[i + 1]; if (!q || (y !== null && Math.abs(p.y - y) > 7)) continue; const dx = q.x - p.x, dz = q.z - p.z, t = clamp(((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)), ex = x - p.x - dx * t, ez = z - p.z - dz * t, d = ex * ex + ez * ez; if (d < D) { D = d; best = [p, q, t, ex, ez]; } }
  if (!best) return null; const [p, q, t, ex, ez] = best, yaw = p.yaw + turned(q.yaw - p.yaw) * t; return { d: Math.sqrt(D), off: ex * Math.cos(yaw) - ez * Math.sin(yaw), y: lerp(p.y, q.y, t), yaw, s: lerp(p.s, q.s, t), air: p.air && q.air, last: q === RUN.at(-1) && t >= 1, first: p === RUN[0] && t <= 0 };
}
/** The edges are a little higher, so that one can lean into a turn. */
const bowl = (d) => 1.5 * step(1.6, HALF + 0.6, d) ** 2;
/** From the finish back to the foot of the peak there is snow on the road, so that nobody has to walk. */
const HOMEWARD = [[3, -2], [10, 5], [20, 34], [58, 26], [84, 36], [103, 47], START], [LX, LZ] = [-6, 5];
const homeward = (x, z) => { let d = 1e9; for (let i = 1; i < HOMEWARD.length; i++) { const [a, b] = HOMEWARD[i - 1], dx = HOMEWARD[i][0] - a, dz = HOMEWARD[i][1] - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - a - dx * t, z - b - dz * t)); } return d; };
/** Is there a bridge over this place? Then how high it is. */
const box = RUN.reduce((b, p) => (p.air ? [Math.min(b[0], p.x - 4), Math.max(b[1], p.x + 4), Math.min(b[2], p.z - 4), Math.max(b[3], p.z + 4)] : b), [1e9, -1e9, 1e9, -1e9]);
export function deck(x, z, wide = DECK) { if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return null; const L = locate(x, z); return L && L.air && L.d < wide ? L.y + 0.1 * (Math.min(L.d, DECK) / DECK) ** 2 : null; }

/** Scoops: [x, z, how wide, where it begins, how high it is, which flavour]. */
const SCOOPS = [[173, -15, 25, 46, 36, 0], [146, -26, 27, 22, 27, 1], [170, -36, 30, 14, 42, 2], [190, -12, 30, 10, 52, 2], [124, -18, 27, 7, 30, 3], [148, 0, 23, 8, 33, 4], [172, 10, 20, 10, 56, 4], [122, -50, 22, 8, 18, 1]];
const MID = [158, -18];
export const nearCream = (x, z, far = 64) => Math.hypot((x - MID[0]) * 0.86, z - MID[1]) < far;
const smoothmax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/** One scoop: round on top, steep at the side, with a skirt where it was pressed down. */
function scoop([a, b, r, low, high], x, z) { const q = Math.atan2(z - b, x - a), w = r * (1 + 0.09 * (noise2(Math.cos(q) * 2.2 + a, Math.sin(q) * 2.2 + b, 521) - 0.5)), d = Math.hypot(x - a, z - b) / w; return d >= 1.35 ? -99 : d < 1 ? low + high * Math.sqrt(1 - d * d * 0.96) : low + high * 0.2 * (1.35 - d) / 0.35 - (d - 1) * 30; }
/** The mountains behind it make room. */
export const space = (x, z) => step(36, 62, Math.hypot((x - 168) * 0.9, z + 16));
const PAD = RUN.filter((p) => p.u < 1.3);
/** The ground at x, z, where without all this it would be h. */
export function build(x, z, h) { // between the two mountains there is a gorge, and the gingerbread one stays as it is
  if (Math.hypot(x - 143.5, z - 82.5) < 12) for (const p of PAD) h = Math.max(h, p.y - 0.12 - Math.max(0, Math.hypot(x - p.x, z - p.z) - 4.2) * 3.2); // room enough for two sleds up here
  const far = step(55, 68, Math.hypot(x - PEAK.x, z - PEAK.z)); return far > 0 ? lerp(h, pile(x, z, h), far) : h;
}
function pile(x, z, h) {
  if (nearCream(x, z, 76)) for (const S of SCOOPS) { const v = scoop(S, x, z); if (v > -50) h = smoothmax(h, v + 0.9 * (noise2(x / 6, z / 6, 523) - 0.5), 4); }
  const ex = x - LX, ez = z - LZ, er = Math.hypot(ex, ez); if (er < 25 && ex < 0) { const w = step(-0.3, -0.62, ex / er) * step(5, 9, er); h = lerp(h, 4.2 + 2.8 * step(13, 18, er), w * step(24, 20.5, er)); } // a bank of snow, or else everybody ends up in the lake
  const L = list(x, z); if (!L) return h; let low = -1e9, high = 1e9, best = 1e9, y = 0;
  for (const i of L) { const p = RUN[i]; if (p.air || p.u < 2) continue; const d = Math.hypot(x - p.x, z - p.z), e = Math.max(0, d - HALF - 0.9), tall = lerp(0.34, 1.05, step(9, 32, p.y)); low = Math.max(low, p.y - e * tall - e * e * 0.012); high = Math.min(high, p.y + e * 1.25 + e * e * 0.03); if (d < best) { best = d; y = p.y; } }
  if (best > 40) return h; const q = locate(x, z); h = low > high ? (low + high) / 2 : clamp(h, low, high); if (best < HALF + 3 && q && !q.air && !q.first) { const end = q.last ? step(0, 9, q.d) : 0; h = lerp(h, lerp(q.y + bowl(q.d) * (1 - end), h, end), step(HALF + 2.6, HALF + 0.4, q.d)); } return h;
}
/** Something to steer for: stars, now on the left and now on the right. [how far along, how far from the middle] */
export const STARS = [[16, -1.2], [34, 1.6], [53, -1.6], [88, -2], [110, 2.2], [135, 2.4], [162, -2.2], [192, 2.4], [208, 2.4], [238, -2.4], [262, 2.2], [292, 2.4], [318, -2.2], [345, -2.4], [372, 1.5], [402, -2], [428, 2]];
/** Nothing stands in the way of a sled. */
export const clear = (x, z, more = 2.4) => { const q = locate(x, z); return !!q && !q.air && q.d < HALF + more; };
export const smooth = (x, z) => { const q = locate(x, z); return q && !q.air ? step(HALF + 1, HALF + 5, q.d) : 1; };
const FLAVOUR = [[[246, 150, 172], [252, 186, 198], [232, 116, 146]], [[150, 222, 190], [190, 240, 214], [112, 196, 164]], [[252, 234, 190], [255, 244, 214], [240, 212, 156]], [[138, 90, 64], [168, 114, 82], [108, 66, 48]], [[166, 160, 232], [196, 190, 246], [134, 124, 210]]], BITS = [[255, 70, 90], [255, 200, 50], [90, 200, 255], [120, 220, 90], [255, 255, 255], [200, 110, 255]];
/** What it is covered with: a colour and how much of it, and where there is snow. */
export function cream(x, z, h, g, mixed) {
  const q = locate(x, z), b = noise2(x / 3.3, z / 3.3, 531), ground = q && !q.air ? step(HALF + 1.5, HALF + 0.3, q.d + (b - 0.5) * 1.8) * (q.first ? 0 : 1) : 0, field = Math.max(step(17, 12, Math.hypot(x - LX, z - LZ) + (b - 0.5) * 6), step(13, 9, Math.hypot(x - GOAL.x, z - GOAL.z) + (b - 0.5) * 5), x > -4 && x < 125 && z > -6 && z < 60 ? step(3.7, 2.6, homeward(x, z) + (b - 0.5) * 2.2) : 0) * step(0.5, 1.1, h); let snow = Math.max(ground, field), best = -99, kind = -1;
  // A white track on a white mountain? Then the edges should look like a candy cane
  const line = q && !q.air && !q.first && q.s < GOAL.s ? step(0.75, 0.35, Math.abs(q.d - HALF - 0.35)) * 0.95 : 0, curb = line > 0 ? [line, Math.floor(q.s / 2.4) % 2 ? [226, 44, 66] : [255, 250, 246]] : ground > 0 ? [0.55 * ground * step(0.5, 0.8, noise2(q.off * 1.5 + 50, q.s / 11, 545)), [186, 206, 240]] : null;
  if (nearCream(x, z, 92)) for (const [a, e, r, , , f] of SCOOPS) { const v = 1 - Math.hypot(x - a, z - e) / r + 0.22 * (noise2(x / 9 + f * 7, z / 9, 543) - 0.5); if (v > best) { best = v; kind = f; } } const k = kind < 0 ? 0 : step(-1.1, -0.8, best) * Math.max(step(0.5, 0.75, g + (b - 0.5) * 0.3), step(20, 25, h + b * 3)) * step(56, 60, Math.hypot(x - PEAK.x, z - PEAK.z)) * step(5, 8, h); if (k <= 0) return { k: 0, c: null, snow, bare: snow, curb };
  const F = FLAVOUR[kind], a = noise2(x / 5, z / 5, 533), swirl = 0.5 + 0.5 * Math.sin(h * 0.9 + 5 * noise2(x / 13, z / 13, 535)); let c = mixed(mixed(F[0], F[1], swirl), F[2], 0.5 * step(0.55, 0.85, a)); const i = Math.floor(x * 1.1), j = Math.floor(z * 1.1), dot = noise2(i * 5.7 + 0.5, j * 3.9 + 0.5, 537); if (dot > 0.79 && kind !== 4) c = BITS[Math.floor(noise2(i * 2.3, j * 7.1, 539) * 5.99)];
  const drip = q && !q.air ? step(HALF + 4.5 + 5 * step(0.4, 0.8, noise2(x / 2.1 + z / 2.1, 3, 541)), HALF + 1, q.d) * 0.9 : 0; snow = Math.max(snow, drip * step(2.2, 1, g) + 0, step(70, 76, h + b * 3)); return { k, c, snow, bare: Math.max(k, snow), curb };
}
/** Snow under somebody's feet? */
export const powder = (x, z, y) => { const q = locate(x, z, y); return (!!q && Math.abs(q.y - y) < 3 && q.d < HALF + 1) || (y < 20 && y > 0.7 && (Math.hypot(x - LX, z - LZ) < 14 || Math.hypot(x - GOAL.x, z - GOAL.z) < 10.5 || (x < 125 && homeward(x, z) < 3.2))) || white(x, z, y); };
/** How a sled finds its way down. off: metres from the middle, more than nothing on the left; edge: how far into the soft snow at the side. */
export function course(x, z, y) { const q = locate(x, z, y); if (!q || q.last || q.first || Math.abs(q.y - y) > 4 || q.d > HALF + 2) return null; const air = q.s < SPAN[1].s + 1, wide = air ? DECK : HALF, side = q.off > 0 ? 1 : -1; return { yaw: q.yaw, off: q.off, s: q.s, run: true, air, edge: q.d - (wide - 2), side, out: [side * Math.cos(q.yaw), -side * Math.sin(q.yaw)] }; }
