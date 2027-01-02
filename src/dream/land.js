// The lie of the land: a valley among mountains, half a kilometre wide. North is
// where z gets smaller. Heights are worked out once and then looked up.
import { clamp, lerp, step, fbm, ridged, noise2, dice, TAU } from './math.js';
import { desert, reddish, dunes, MESAS, CAVES, carved } from './hollow.js';
import { PEAK, START, raise, icing, room, nearPeak } from './peak.js';
import { build, space, smooth, cream, nearCream, deck } from './track.js';
import { level, yard, lid, room as roomAt } from './house.js';

export const SIZE = 512, HALF = SIZE / 2, N = SIZE + 1, WATER = 0;
/** Where things are, for the builder as well as for the story. */
export const PLACE = { wake: [8, 178], edge: [7, 121], foot: [20, 42], lake: [-74, 8], isle: [-88, -2], ruin: [60, -120], camp: [-26, -92], grove: [78, 4], wood: [-120, -110], pine: [128, -106], sand: [-98, 112], far: [-260, -1650], peak: [PEAK.x, PEAK.z] };
const WAY = [[20, 158, 45.6], [40, 155, 44.4], [64, 148, 39], [84, 128, 31], [88, 100, 23.5], [70, 74, 15.5], [44, 54, 9.6], [20, 34, 6.6]];
const ROADS = [WAY, [[20, 34], [10, 4], [14, -30], [26, -62], [42, -84], [53, -98]], [[10, 4], [-12, 16], [-30, 18]], [[14, -30], [-4, -62], [-20, -86]], [[20, 34], [58, 26], [68, 13]], [[58, 26], [84, 36], [103, 47], START]];
/** How far from a string of points, and how far along it. */
function along(pts, x, z) {
  let d = 1e9, h = 0;
  for (let i = 1; i < pts.length; i++) { const [ax, az, ah = 0] = pts[i - 1], [bx, bz, bh = 0] = pts[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q < d) { d = q; h = lerp(ah, bh, t); } }
  return [d, h];
}
const smoothmax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const hill = (x, z, a, b, r) => { const d = ((x - a) ** 2 + (z - b) ** 2) / (r * r); return d > 1 ? 0 : (1 - d) ** 2; };

/** The ground without any small stuff. */
function shape(x, z) {
  const wx = x + 16 * (noise2(x / 46, z / 46, 91) - 0.5), wz = z + 16 * (noise2(x / 46, z / 46, 92) - 0.5), r = Math.hypot(x, z * 0.97) + 22 * (noise2(x / 58, z / 58, 5) - 0.5);
  let h = 6 + 15 * (fbm(wx / 120 + 7, wz / 120 + 2, 4, 11) - 0.5) + 3 * (noise2(x / 26, z / 26, 17) - 0.5);
  // Knolls to run over, and higher ground in the west and the north-east
  h += 11 * hill(wx, wz, -30, 74, 40) + 8 * hill(wx, wz, 46, -24, 36) + 15 * hill(wx, wz, 138, -40, 62) + 12 * hill(wx, wz, -140, -84, 76) + 7 * hill(wx, wz, 122, 52, 42) + 6 * hill(wx, wz, -66, -60, 34);
  // Mountains all round, lower in the north so that one sees far
  const open = clamp(0.5 + z / Math.max(1, r) * 0.62 + Math.abs(x) / Math.max(1, r) * 0.2), rim = step(172, 246, r) * room(x, z) * space(x, z); // but they make room for the one that stands in front of them
  h += rim * (10 + 78 * open) * (0.4 + 0.85 * ridged(x / 74, z / 74, 4, 23));
  // The lake, with an island
  const [lx, lz] = PLACE.lake, q = Math.hypot((x - lx) / 64, (z - lz) / 47) + 0.24 * (noise2(x / 22, z / 22, 31) - 0.5); h = lerp(h, -6.5, step(1.24, 0.5, q)); h += 9.6 * hill(x, z, ...PLACE.isle, 19);
  // The hill with the old stones on it
  const [ax, az] = PLACE.ruin, d = Math.hypot(x - ax, z - az), rock = 3 * (noise2(x / 12, z / 12, 41) - 0.5); h = smoothmax(h, 23.5 - Math.max(0, d - 27) * 0.62 + (d > 28 ? rock : 0), 7); h = lerp(h, 23.5, step(31, 25, d));
  // Where it all begins: a high rock with a path down its side
  const [wd, wh] = along(WAY, x, z), edge = 5 * (noise2(x / 9, z / 9, 51) - 0.5) + 3 * (noise2(x / 3.7, z / 3.7, 52) - 0.5); h = smoothmax(h, wh - 0.4 - Math.max(0, wd - 5) * (0.72 + 0.3 * noise2(x / 16, z / 16, 53)), 5);
  const cap = Math.min(Math.hypot((x - 6) / 1.12, z - 178) - 34, along([[7, 152], [7, 128]], x, z)[0] - 10 - (z - 128) * 0.09) + edge * 0.6, top = 45.5 + 1.6 * (fbm(x / 20, z / 20, 3, 55) - 0.5) + 3.4 * hill(x, z, 8, 190, 24); h = lerp(h, top, step(5.5, -1.5, cap));
  h = lerp(h, wh, step(6.5, 2.2, wd)); // the path itself
  const [cx, cz] = PLACE.camp, e = Math.hypot(x - cx, z - cz); h = lerp(h, 8.4, step(18, 10, e));
  // And a corner that has dried out long ago, with flat-topped rocks standing in the sand
  const dry = desert(x, z); if (dry > 0) { h = lerp(h, dunes(x, z), dry * step(15, 8, h)); for (const [a, b, r, up] of MESAS) { const q = Math.hypot(x - a, z - b) + 3.4 * (noise2(x / 6, z / 6, 57) - 0.5) + 1.2 * (noise2(x / 2.2, z / 2.2, 58) - 0.5); if (q < r + 4) h = Math.max(h, lerp(h, 4.4 + up + 0.5 * (noise2(x / 4, z / 4, 59) - 0.5), step(r, r - 2.1, q)), h + 1.1 * step(r + 4, r, q)); } }
  return build(x, z, raise(x, z, level(x, z, h)));
}
/** Beyond the valley nobody can walk, but the eye can: plains, a last range with snow on it. */
export function beyond(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(x, -z), north = clamp(0.5 - z / r * 0.75), k = step(250, 420, r), low = 5 + 34 * fbm(x / 420, z / 420, 4, 71) * step(400, 900, r);
  const range = step(820, 1500, r) * step(3300, 2000, r), peaks = (70 + 560 * ridged(x / 760 + 3, z / 760 + 9, 5, 77) ** 1.25) * (0.55 + 0.6 * noise2(a * 2.3 + 9, 1, 79)), near = step(300, 520, r) * (1 - north) * 210 * ridged(x / 300, z / 300, 5, 83);
  const gap = Math.exp(-(((a + 0.155) / 0.1) ** 2)); // and a gap for what stands between the mountains
  return lerp(shape(clamp(x, -HALF, HALF), clamp(z, -HALF, HALF)), low * (1 - gap * 0.6) + near + range * peaks * (1 - 0.72 * gap), k);
}

/** Everything the game and the picture need to know about the ground. Takes a second or two. */
export function survey(tell = () => {}) {
  const H = new Float32Array(N * N), at = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  for (let j = 0, k = 0; j < N; j++) { for (let i = 0; i < N; i++, k++) H[k] = shape(i - HALF, j - HALF); if (j % 64 === 0) tell((j / N) * 0.6); }
  // Steep faces break up into ledges
  const raw = new Float32Array(H), old = (i, j) => raw[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const g = Math.hypot(old(i + 2, j) - old(i - 2, j), old(i, j + 2) - old(i, j - 2)) / 4, s = step(0.85, 1.9, g); if (s > 0) { const x = i - HALF, z = j - HALF, h = raw[k], f = h / 4.2 + 1.2 * noise2(x / 14, z / 14, 61), u = f - Math.floor(f); H[k] = h + s * (nearPeak(x, z, 53) ? 0.3 : nearCream(x, z, 70) ? 0.15 : 1) * smooth(x, z) * ((step(0.2, 0.85, u) - u) * 2.1 + 1.5 * (fbm(x / 9, z / 9, 2, 63) - 0.5)); } }
  // Slopes, shade, and what grows where
  const Q = 1024, land = new Uint8Array(Q * Q * 4), M = 512, info = new Uint8Array(M * M * 4), whole = H.slice(), height = (x, z) => { const u = clamp(x + HALF, 0, SIZE - 0.001), v = clamp(z + HALF, 0, SIZE - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; };
  tell(0.66);
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k += 4) {
    const x = i + 0.5 - HALF, z = j + 0.5 - HALF, gx = (height(x + 0.9, z) - height(x - 0.9, z)) / 1.8, gz = (height(x, z + 0.9) - height(x, z - 0.9)) / 1.8, n = Math.hypot(gx, 1, gz), h = height(x, z);
    let o = 0; for (const [r, w] of [[3, 0.9], [8, 0.7], [18, 0.5]]) for (let a = 0; a < 6; a++) o += w * Math.max(0, Math.atan2(height(x + Math.cos(a * 1.047 + r) * r, z + Math.sin(a * 1.047 + r) * r) - h, r)); // hollows are darker
    info[k] = Math.round((-gx / n) * 127 + 128); info[k + 1] = Math.round((-gz / n) * 127 + 128); info[k + 2] = Math.round(255 * clamp(1.04 - o * 0.085, 0.3, 1)); info[k + 3] = Math.round(255 * step(0.62, 1.05, Math.hypot(gx, gz)));
  }
  tell(0.8);
  const [rx, rz] = PLACE.ruin, [cx, cz] = PLACE.camp, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const LUSH = [104, 158, 52], DEEP = [70, 128, 48], DRY = [172, 180, 78], EARTH = [158, 124, 84], SAND = [226, 204, 150], ROCK = [140, 134, 128], FLAG = [150, 146, 138], SNOWY = [236, 242, 252], MUD = [96, 92, 70], DUNE = [236, 190, 122], CLAY = [[206, 104, 66], [240, 196, 150], [224, 138, 92], [250, 226, 194], [188, 82, 62], [236, 172, 124]], CAKE = [[204, 134, 80], [228, 164, 104], [174, 108, 64]]; // CLAY: layers of red and cream, like a stick of candy. CAKE: gingerbread
  for (let j = 0, k = 0; j < Q; j++) for (let i = 0; i < Q; i++, k += 4) {
    const x = (i + 0.5) / 2 - HALF, z = (j + 0.5) / 2 - HALF, h = height(x, z), g = Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2, a = noise2(x / 34, z / 34, 101), b = noise2(x / 9, z / 9, 103), c = noise2(x / 2.6, z / 2.6, 107);
    let col = mix(mix(DEEP, LUSH, step(0.25, 0.7, a * 0.7 + b * 0.3)), DRY, 0.75 * step(0.5, 0.86, noise2(x / 58, z / 58, 109) * 0.7 + b * 0.3)), grass = 1;
    let road = 1e9; for (const w of ROADS) road = Math.min(road, along(w, x, z)[0]); const way = step(2.5, 1.2, road + (b - 0.5) * 1.7 + (c - 0.5) * 1.1); col = mix(col, mix(EARTH, [188, 154, 108], c), way); grass *= 1 - way;
    const dry = desert(x, z); if (dry > 0) { col = mix(col, mix(mix(DUNE, [250, 214, 150], step(0.3, 0.75, b)), [216, 158, 98], 0.5 * step(0.55, 0.8, a)), dry); grass *= 1 - step(0.15, 0.6, dry + (b - 0.5) * 0.3); }
    const s = step(0.62, 0.95, g + (c - 0.5) * 0.25), red = s > 0 ? reddish(x, z) * step(64, 30, h) : 0; let stone = mix(ROCK, [120, 112, 108], b); if (red > 0) { const lay = (h + 3.4 * (a - 0.5) + 1.3 * (b - 0.5)) / 1.55, i = Math.floor(lay), k = (q) => CLAY[((q % 6) + 6) % 6]; stone = mix(stone, mix(k(i), k(i + 1), step(0.84, 1, lay - i)), red); } const iced = nearPeak(x, z, 92) ? icing(x, z, h, g) : null, ice2 = cream(x, z, h, g, mix); if (iced) stone = mix(stone, mix(CAKE[0], mix(CAKE[1], CAKE[2], c), b), iced.cake); col = mix(col, stone, s); grass *= 1 - step(0.55, 0.85, g + (c - 0.5) * 0.2);
    const shore = step(1.5, 0.55, h + (b - 0.5) * 0.7); col = mix(col, h < -0.4 ? mix(SAND, MUD, step(-0.4, -3, h)) : SAND, shore); grass *= 1 - step(1.7, 0.9, h + (b - 0.5) * 0.7);
    const d = Math.hypot(x - rx, z - rz), f = step(24.5, 22.5, d + (c - 0.5) * 2.4); if (f > 0) { const lay = Math.floor(d / 2.6), arc = Math.floor((Math.atan2(z - rz, x - rx) / TAU) * Math.max(6, Math.round(lay * 6.3))), e = noise2(arc * 7.3, lay * 3.1, 113); col = mix(col, mix(FLAG, [176, 172, 158], e), f * (0.72 + 0.28 * step(0.35, 0.5, c))); grass *= 1 - f * (0.84 + 0.16 * step(0.66, 0.5, b)); }
    const e = step(9, 5.5, Math.hypot(x - cx, z - cz) + (b - 0.5) * 4); col = mix(col, EARTH, e * 0.8); grass *= 1 - e;
    const w = step(5.5, 3.2, Math.hypot(x - PLACE.wake[0], z - PLACE.wake[1]) + (c - 0.5) * 2); col = mix(col, FLAG, w * 0.8); grass *= 1 - w;
    const ice = step(64, 84, h + (a - 0.5) * 16) * step(1.9, 0.9, g); col = mix(col, SNOWY, ice); grass *= 1 - step(50, 66, h); const lot = Math.abs(x - 41) < 16 && Math.abs(z - 40) < 16 ? yard(x, z) : 0; col = mix(col, mix(EARTH, [188, 154, 108], c), lot * 0.9); grass *= 1 - lot; if (iced) { col = mix(col, mix(SNOWY, [214, 226, 246], c), iced.snow); grass *= 1 - iced.bare; } if (ice2.k > 0) col = mix(col, ice2.c, ice2.k); if (ice2.snow > 0) col = mix(col, mix(SNOWY, [214, 226, 246], c), ice2.snow); if (ice2.curb) col = mix(col, ice2.curb[1], ice2.curb[0]); grass *= 1 - ice2.bare;
    const tall = 0.45 + 0.8 * noise2(x / 15, z / 15, 127) * (0.6 + 0.4 * b); // how high it grows
    land[k] = col[0]; land[k + 1] = col[1]; land[k + 2] = col[2]; land[k + 3] = Math.round(255 * clamp(grass * tall));
  }
  tell(0.97);
  let then; const caves = CAVES.map((C, i) => { if (i) { const was = H.slice(); then = { land: land.slice(), info: info.slice(), height: (x, z) => read(was, x, z) }; } return hollows(C, H, land, info, (x, z) => height(x, z)); }); for (const c of caves) { c.seal(); delete c.seal; } tell(1); // then: before the second one was dug. Whatever grows here has been planted by then
  return { H, whole, caves, land, info, height, then };
}
/**
 * Hollows the mountain out: H becomes the ground inside. The mountain as it was becomes a lid on top of it,
 * and a ceiling hangs underneath. Returns the pictures and the heights of both, for a square of its own.
 */
function hollows({ x: X, z: Z, n, hollow, paint: P }, H, land, info, height) {
  const W = n + 1, lid = new Float32Array(W * W), roof = new Float32Array(W * W).fill(-1), all = new Array(W * W), I = (i, j) => (Z + HALF + j) * N + X + HALF + i;
  for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) { const o = (all[k] = hollow(X + i, Z + j)); lid[k] = H[I(i, j)]; if (!o) continue; if (o.roof) roof[k] = Math.min(o.top, lid[k]); H[I(i, j)] = Math.min(lid[k], carved(o)); }
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const k = j * W + i; if (roof[k] >= 0 && roof[k] < lid[k] && [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W].some((q) => roof[k + q] < 0 && H[I(i, j) + (q > 1 ? N : q < -1 ? -N : 0) + (q === 1 || q === W + 1 || q === 1 - W ? 1 : q === -1 || q === W - 1 || q === -1 - W ? -1 : 0)] < lid[k + q] - 0.3)) roof[k] = lid[k]; } // no gaps along the edge
  // Both are only there where the mountain has been hollowed out. [corner, corner, corner] and so on
  const cells = { lid: [], roof: [] }, shut = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const c = [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1], [a, b, d, e] = c; if (c.some((k) => roof[k] < 0) || !c.some((k) => H[I(k % W, Math.floor(k / W))] < lid[k] - 0.01)) continue; const t = (i + j) % 2 ? [a, d, b, b, d, e] : [a, d, e, a, e, b]; shut[j * n + i] = 1; cells.lid.push(...t); cells.roof.push(...t.reverse()); }
  const field = (A) => (x, z) => { const u = clamp(x - X, 0, n - 0.001), v = clamp(z - Z, 0, n - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * W + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + W] * (1 - a) + A[k + W + 1] * a) * b; }, top = field(roof);
  const copy = (A, size, k) => { const S = n * k, o = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) { const q = ((Z + HALF) * k + j) * size + (X + HALF) * k; o.set(A.subarray(q * 4, (q + S) * 4), j * S * 4); } return o; }, skin = { land: copy(land, 1024, 2), info: copy(info, 512, 1) }, under = { land: new Uint8Array(skin.land.length), info: new Uint8Array(skin.info.length) };
  // New colours for what is inside: sand by the door, and dark, violet stone further on
  const DARK = P.dark, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  for (let j = 0; j < n * 2; j++) for (let i = 0; i < n * 2; i++) {
    const x = X + (i + 0.5) / 2, z = Z + (j + 0.5) / 2, o = hollow(x, z); if (!o || o.d > 9) continue; const a = noise2(x / 7, z / 7, 131), b = noise2(x / 2.4, z / 2.4, 133), rock = mix(mix(DARK[0], DARK[1], a), DARK[2], 0.6 * step(0.55, 0.8, b)), deep = o.gloom, k = (((Z + HALF) * 2 + j) * 1024 + (X + HALF) * 2 + i) * 4, side = step(-1.1, 0.1, o.d), ground = mix(P.door, mix(...P.floor, a), step(0.15, 0.95, deep + (b - 0.5) * 0.3));
    if (o.d < 2.5 && (shut[(j >> 1) * n + (i >> 1)] || (!o.roof && o.d < 0.4))) { const c = o.roof || deep > 0 ? mix(ground, mix([land[k], land[k + 1], land[k + 2]], rock, step(0, 0.6, deep)), side) : mix(ground, [land[k], land[k + 1], land[k + 2]], side); land[k] = c[0]; land[k + 1] = c[1]; land[k + 2] = c[2]; land[k + 3] = 0; }
    const q = (j * n * 2 + i) * 4, f = mix(rock, P.deep, 0.45), g = mix(P.light, f, step(-0.1, 0.5, deep)); under.land.set([g[0], g[1], g[2], 0], q);
  }
  const slope = (f, x, z) => { const gx = (f(x + 0.9, z) - f(x - 0.9, z)) / 1.8, gz = (f(x, z + 0.9) - f(x, z - 0.9)) / 1.8, l = Math.hypot(gx, 1, gz); return [gx / l, gz / l, Math.hypot(gx, gz)]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = X + i + 0.5, z = Z + j + 0.5, o = hollow(x, z); if (!o) continue; const k = ((Z + HALF + j) * 512 + X + HALF + i) * 4, q = (j * n + i) * 4, nook = step(-4.5, 0.3, o.d), dim = (v) => 255 * clamp(v);
    if (o.d < 3) { const [gx, gz, g] = slope(height, x, z), open = clamp(1 - 0.5 * step(-2.5, 1.5, o.d)); info[k] = Math.round(-gx * 127 + 128); info[k + 1] = Math.round(-gz * 127 + 128); info[k + 2] = Math.round(dim(lerp(open * 0.86, 0.34 - 0.12 * nook, o.gloom))); info[k + 3] = Math.round(dim(step(0.62, 1.05, g))); }
    if (roof[j * (n + 1) + i] >= 0) { const [gx, gz] = slope(top, x, z); under.info.set([Math.round(gx * 127 + 128), Math.round(gz * 127 + 128), Math.round(dim(lerp(0.6, 0.27 - 0.1 * nook, o.gloom))), 255], q); }
  }
  // Where the stone begins again, the mountain is as whole as it ever was. (Called at the very end: what grows up there has known the ground for longer.)
  const seal = () => { const rock = (k) => !all[k] || all[k].rock; for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) { const o = all[k]; if (!o || i < 1 || j < 1 || i >= n || j >= n) continue; if (o.rock) H[I(i, j)] = lid[k]; else if (o.roof && [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W].some((q) => rock(k + q))) H[I(i, j)] = roof[k] = lid[k]; } };
  return { seal, lid: { h: lid, ...skin, cells: new Uint16Array(cells.lid) }, roof: { h: roof, ...under, cells: new Uint16Array(cells.roof) } };
}

/** The same question, asked by the game: how high is the ground here, and how steep? */
const read = (H, x, z) => { const u = clamp(x + HALF, 0, SIZE - 0.001), v = clamp(z + HALF, 0, SIZE - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b; };
export class Ground {
  /** Two answers where the mountain is hollow: what one sees from outside, and what is there for somebody inside. */
  constructor(H, whole = H, roofs = []) { this.H = H; this.whole = whole; this.roofs = roofs; this.up = this.home = false; this.y = 0; }
  /** Where there is a bridge, and somebody is on top of it. */
  bridge(x, y, z) { const d = deck(x, z); if (d !== null && y > d - 1.1) return d; const l = this.home ? null : lid(x, z); return l && y > l.top - 0.6 ? l.top : null; }
  /** How high somebody may jump before the head hits something. */
  over(x, y, z) { if (this.under(x, y, z)) return this.ceiling(x, z); const l = lid(x, z); return l && y < l.under ? l.under : 1e9; }
  /** How high the ceiling is, and a great deal where there is only sky. */
  ceiling(x, z) { const c = x < 0 ? 0 : 1, { x: X, z: Z, n } = CAVES[c], u = x - X, v = z - Z, W = n + 1, R = this.roofs[c]; if (!R || !(u >= 0 && v >= 0 && u < n && v < n)) return 1e9; const i = Math.floor(u), j = Math.floor(v), k = j * W + i, a = u - i, b = v - j; return R[k] < 0 || R[k + 1] < 0 || R[k + W] < 0 || R[k + W + 1] < 0 ? 1e9 : (R[k] * (1 - a) + R[k + 1] * a) * (1 - b) + (R[k + W] * (1 - a) + R[k + W + 1] * a) * b; }
  /** Is this point inside the mountain, and not on top of it? */
  under(x, y, z) { const c = this.ceiling(x, z); return c < 1e8 && y < (c + read(this.whole, x, z)) / 2; }
  /** From here on everybody is asked as if they were where Santa is: on the mountain, or under it. */
  notice(p) { this.home = roomAt(p) > 0; this.up = this.bridge(p[0], p[1], p[2]) !== null; this.y = p[1]; }
  height(x, z) { if (this.up) { const d = deck(x, z) ?? lid(x, z)?.top; if (d !== undefined) return d; } const c = this.ceiling(x, z); if (c > 1e8) return read(this.H, x, z); const h = read(this.whole, x, z); return this.y < (c + h) / 2 ? read(this.H, x, z) : h; }
  heightAt(x, y, z) { const d = this.bridge(x, y, z); if (d !== null) return d; const c = this.ceiling(x, z); if (c > 1e8) return read(this.H, x, z); const h = read(this.whole, x, z); return y < (c + h) / 2 ? read(this.H, x, z) : h; }
  normal(x, z, e = 0.6) { const a = (this.height(x - e, z) - this.height(x + e, z)) / (2 * e), b = (this.height(x, z - e) - this.height(x, z + e)) / (2 * e), n = Math.hypot(a, 1, b); return [a / n, 1 / n, b / n]; }
  /** First point of the ground along a ray, or null. */
  hit(p, d, far) { let t = 0; for (let i = 0; i < 80 && t < far; i++) { const y = p[1] + d[1] * t - this.height(p[0] + d[0] * t, p[2] + d[2] * t); if (y < 0.02) return t; t += Math.max(0.15, y * 0.55); } return null; }
}
export const ways = ROADS, roadAt = (x, z) => Math.min(...ROADS.map((w) => along(w, x, z)[0]));
export { shape };
