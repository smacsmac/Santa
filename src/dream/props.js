// Trees, stones, old toys, and the pictures they are dressed in. Only used by the background workers.
import { ball, egg, limb, rope, box, ring, drum, wall, both, melt, cut, carve, common, twins, rough, placed, net, weld, pack, rgb } from './sdf.js';
import { noise2, noise3, fbm, ridged, dice, clamp, lerp, step, mix3, norm, add, sub, mul, mad, cross, len, dot, qeuler, qrot, TAU } from './math.js';

const mixc = (a, b, t) => mix3(rgb(a), rgb(b), clamp(t));
// --- Pictures ------------------------------------------------------------------------------------------------------------
/** Noise that repeats: n lumps across, and finer ones on top. */
function weave(W, n, oct, seed) {
  const o = new Float32Array(W * W), r = dice(seed), G = []; for (let k = 0, m = n; k < oct; k++, m *= 2) G.push([m, Float32Array.from({ length: m * m }, () => r() * TAU)]);
  const g = (T, m, a, b, x, y) => { const t = T[((b % m + m) % m) * m + ((a % m) + m) % m]; return Math.cos(t) * x + Math.sin(t) * y; }, f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  let amp = 1, lo = 1e9, hi = -1e9; for (const [m, T] of G) { for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) { const x = ((i + 0.5) / W) * m, y = ((j + 0.5) / W) * m, a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b, u = f(p), v = f(q); o[k] += amp * lerp(lerp(g(T, m, a, b, p, q), g(T, m, a + 1, b, p - 1, q), u), lerp(g(T, m, a, b + 1, p, q - 1), g(T, m, a + 1, b + 1, p - 1, q - 1), u), v); } amp *= 0.52; }
  for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let k = 0; k < o.length; k++) o[k] = (o[k] - lo) / (hi - lo); return o;
}
export function noises() {
  const W = 256, a = weave(W, 4, 5, 3), b = weave(W, 5, 5, 4), c = weave(W, 24, 3, 5), d = weave(W, 10, 4, 6), N = new Uint8Array(W * W * 4), R = new Uint8Array(W * W * 4), h = weave(W, 7, 4, 9), at = (i, j) => h[((j + W) % W) * W + ((i + W) % W)], r = dice(77);
  for (let j = 0, k = 0; j < W; j++) for (let i = 0; i < W; i++, k++) {
    N[k * 4] = a[k] * 255; N[k * 4 + 1] = b[k] * 255; N[k * 4 + 2] = c[k] * 255; N[k * 4 + 3] = (1 - Math.abs(d[k] * 2 - 1)) * 255;
    R[k * 4] = clamp(0.5 + (at(i - 1, j) - at(i + 1, j)) * 5) * 255; R[k * 4 + 1] = clamp(0.5 + (at(i, j - 1) - at(i, j + 1)) * 5) * 255; R[k * 4 + 2] = h[k] * 255; R[k * 4 + 3] = r() * 255;
  }
  return { noise: N, ripple: R, W };
}
/** What clouds are made of: round lumps on soft waves, in three dimensions. */
export function vapour(S = 48) {
  const r = dice(21), o = new Uint8Array(S * S * S * 2), cells = [4, 8, 12].map((m) => [m, Float32Array.from({ length: m * m * m * 3 }, () => r())]);
  const worley = ([m, P], x, y, z) => { x *= m; y *= m; z *= m; const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let d = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = (((c + k + m) % m) * m * m + ((b + j + m) % m) * m + ((a + i + m) % m)) * 3, e = (a + i + P[q] - x) ** 2 + (b + j + P[q + 1] - y) ** 2 + (c + k + P[q + 2] - z) ** 2; if (e < d) d = e; } return 1 - Math.min(1, Math.sqrt(d)); };
  const m = 4, V = Float32Array.from({ length: m * m * m }, () => r()), wave = (x, y, z, q = m) => { x *= q; y *= q; z *= q; const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - a), v = f(y - b), w = f(z - c), g = (i, j, k) => V[((c + k) % m) * m * m + ((b + j) % m) * m + ((a + i) % m)]; return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  for (let k = 0, q = 0; k < S; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++, q += 2) { const x = (i + 0.5) / S, y = (j + 0.5) / S, z = (k + 0.5) / S, w0 = worley(cells[0], x, y, z), w1 = worley(cells[1], x, y, z), w2 = worley(cells[2], x, y, z); o[q] = 255 * clamp(wave(x, y, z) * 0.45 + w0 * 0.5 + w1 * 0.18); o[q + 1] = 255 * clamp(w1 * 0.55 + w2 * 0.45); }
  return { data: o, S };
}
/** Four kinds of foliage side by side. Red: light and dark; green: how thin; alpha: where there is a leaf. */
export function leaves() {
  const S = 256, W = S * 4, px = new Float32Array(W * S * 4);
  const leaf = (cell, x, y, a, l, w, tone, tip = 1.5) => { // one leaf: base, direction, length, width
    const c = Math.cos(a), s = Math.sin(a), R = l + 0.02, x0 = Math.max(2, Math.floor((x - R) * S)), x1 = Math.min(S - 3, Math.ceil((x + R) * S)), y0 = Math.max(2, Math.floor((y - R) * S)), y1 = Math.min(S - 3, Math.ceil((y + R) * S));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = (i + 0.5) / S - x, dy = (j + 0.5) / S - y, u = (dx * c + dy * s) / l, v = (-dx * s + dy * c) / w; if (u < 0 || u > 1) continue; const half = Math.sin(Math.PI * u ** (1 / tip)) * 0.5, e = (half - Math.abs(v)) * w * S; if (e < -0.5) continue; const k = (j * W + cell * S + i) * 4, cov = clamp(e + 0.5); px[k] = lerp(px[k], tone * (0.84 + 0.3 * u) * (Math.abs(v) < 0.05 ? 0.86 : 1) * (v > 0 ? 1.05 : 0.95), cov); px[k + 1] = lerp(px[k + 1], 0.35 + 0.65 * u, cov); px[k + 3] = Math.max(px[k + 3], cov); }
  };
  const r = dice(5);
  const tuft = (cell, n, l, w, tip, spread) => { for (let i = 0; i < n; i++) { const q = 1 - i / n, d = spread * Math.sqrt(q) * (0.88 + 0.2 * r()), a = i * 2.39996 + r() * 0.6, x = 0.5 + Math.cos(a) * d, y = 0.5 + Math.sin(a) * d, k = 0.75 + 0.5 * r(); leaf(cell, x - Math.cos(a) * l * 0.35, y - Math.sin(a) * l * 0.35, a + (r() - 0.5) * 2.3, l * k, w * k, 0.42 + 0.5 * r() ** 1.3 + 0.1 * (1 - q), tip); } };
  tuft(0, 190, 0.135, 0.078, 1.45, 0.36); tuft(1, 210, 0.088, 0.064, 1.25, 0.39); tuft(3, 130, 0.12, 0.1, 1.2, 0.36);
  for (const [ang, len, from, n] of [[0.5, 0.62, 0.2, 20], [-0.5, 0.62, 0.2, 20], [0.24, 0.8, 0.1, 25], [-0.24, 0.8, 0.1, 25], [0, 0.9, 0.05, 30]]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = from + Math.cos(ang) * len * t, y = 0.5 + Math.sin(ang) * len * t * (1 - 0.25 * t), e = ang * (1 - 0.5 * t); for (const s of [1, -1]) for (const k of [0, 1]) leaf(2, x + k * 0.012, y, e + s * (0.95 - 0.5 * t - 0.25 * k) + (r() - 0.5) * 0.16, 0.14 * (1.05 - 0.62 * t) * (0.85 + 0.3 * r()), 0.02, 0.36 + 0.42 * t + (r() - 0.5) * 0.18, 1); }
  // Smaller and smaller copies, each as dense as the first
  const levels = []; let w = W, h = S, cur = px; const share = (p, t) => { let n = 0; for (let i = 3; i < p.length; i += 4) if (p[i] > t) n++; return n / (p.length / 4); }, aim = share(px, 0.5);
  while (h >= 8) {
    let k = 1; if (levels.length) { let lo = 0.05, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (share(cur, m) > aim) lo = m; else hi = m; } k = 0.5 / ((lo + hi) / 2); }
    const d = new Uint8Array(w * h * 4); for (let i = 0; i < cur.length; i += 4) { d[i] = clamp(cur[i]) * 255; d[i + 1] = clamp(cur[i + 1]) * 255; d[i + 3] = clamp(cur[i + 3] * k) * 255; } levels.push({ w, h, data: d });
    const W2 = w >> 1, H2 = h >> 1, nx = new Float32Array(W2 * H2 * 4); for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { let a = 0, p = 0, q = 0; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((j * 2 + y) * w + i * 2 + x) * 4, e = cur[o + 3] + 1e-4; a += e; p += cur[o] * e; q += cur[o + 1] * e; } const o = (j * W2 + i) * 4; nx[o] = p / a; nx[o + 1] = q / a; nx[o + 3] = a / 4; } cur = nx; w = W2; h = H2;
  }
  return levels;
}

// --- Trees -----------------------------------------------------------------------------------------------------------------
class Heap {
  pos = []; nrm = []; col = []; mat = []; idx = [];
  get n() { return this.pos.length / 3; }
  put(p, n, c, m = [0, 0, 0, 0]) { this.pos.push(...p); this.nrm.push(...n); this.col.push(c[0], c[1], c[2], clamp(c[3]) * 255); this.mat.push(...m.map((v) => clamp(v) * 255)); return this.n - 1; }
  done() { return pack({ pos: new Float32Array(this.pos), nrm: new Float32Array(this.nrm), col: new Uint8Array(this.col), mat: new Uint8Array(this.mat), idx: new Uint32Array(this.idx) }); }
}
/** Wood, round and bent: a string of rings. pts: [x, y, z, radius] */
function tube(H, pts, sides, paint, look = [0.02, 0, 0.1]) {
  let x = [1, 0, 0]; const first = H.n;
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = norm(sub(b, a)); x = norm(mad(x, d, -dot(x, d))); const z = cross(x, d); for (let k = 0; k < sides; k++) { const t = (k / sides) * TAU, n = add(mul(x, Math.cos(t)), mul(z, Math.sin(t))), q = mad(p, n, p[3]); H.put(q, n, paint(q, n, i / (pts.length - 1)), [...look, 0]); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const a = first + i * sides + k, b = first + i * sides + ((k + 1) % sides); H.idx.push(a, b, a + sides, b, b + sides, a + sides); }
}
const arc = (a, b, lift, r0, r1, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = mix3(a, b, t); return [p[0], p[1] + Math.sin(t * Math.PI) * lift, p[2], lerp(r0, r1, t)]; });

/** A tree is wood plus cards of leaves; the cards come in an order where any first part of them is a whole, thinner tree. */
export const KINDS = { oak: { leaf: 0, n: 560 }, birch: { leaf: 1, n: 440 }, fir: { leaf: 2, n: 560 }, bush: { leaf: 3, n: 130 }, maple: { leaf: 0, n: 560 } };
export function tree(kind, seed) {
  const r = dice(seed), wood = new Heap(), L = [], n = KINDS[kind].n, blobs = [], rr = (a, b) => a + (b - a) * r();
  const bark = (c0, c1, marks) => (q, nrm, t) => { const v = fbm(Math.atan2(nrm[0], nrm[2]) * 1.6 + 5, q[1] * (marks ? 2.2 : 1.1), 3, seed), c = marks ? mixc(c0, c1, step(0.57, 0.62, noise2(Math.atan2(nrm[0], nrm[2]) * 0.9, q[1] * 5.2, seed))) : mixc(c0, c1, v); return [...c, clamp(0.45 + q[1] * 0.35)]; };
  let low = 0, high = 1, core = [0, 3, 0], colour;
  if (kind === 'oak' || kind === 'maple') {
    const top = [rr(-0.25, 0.25), 2.9, rr(-0.25, 0.25)], paint = bark(0x6a4a38, 0x927058); tube(wood, [[0, -0.5, 0, 0.5], [0, 0.05, 0, 0.36], [0.04, 0.6, 0.02, 0.26], [top[0] * 0.6, 1.7, top[2] * 0.6, 0.215], [...top, 0.17], [top[0], 4.4, top[2], 0.05]], 9, paint);
    blobs.push([[top[0], 4.5, top[2]], [1.75, 1.35, 1.75]], [[top[0] + rr(-0.3, 0.3), 5.5, top[2] + rr(-0.3, 0.3)], [1.25, 1, 1.25]]); const k = 6; for (let i = 0; i < k; i++) { const a = (i / k) * TAU + rr(-0.3, 0.3), d = rr(1.35, 1.75), c = [Math.cos(a) * d, rr(3.3, 4.3), Math.sin(a) * d], R = rr(0.95, 1.3); blobs.push([c, [R, R * 0.8, R]]); tube(wood, arc([top[0] * 0.7, rr(1.7, 2.7), top[2] * 0.7], c, 0.18, 0.1, 0.03), 5, paint); }
    low = 2.5; high = 6.5; core = [0, 4, 0]; colour = kind === 'oak' ? [0x3f7f2c, 0x86bb3c, 0xb4d24e] : [0xa8321c, 0xe8642c, 0xffa53c];
  } else if (kind === 'birch') {
    const lean = rr(-0.35, 0.35), paint = bark(0xf0ece4, 0x3a3436, true); { const P = [[0, -0.4, 0, 0.24], [0, 0.1, 0, 0.17], [lean * 0.2, 1.4, 0, 0.14], [lean * 0.6, 3.2, 0.05, 0.11], [lean, 5.2, 0.1, 0.07], [lean * 1.1, 6.8, 0.1, 0.02]], Q = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0, m = i < 3 ? 9 : 4; k < m; k++) Q.push(P[i].map((v, c) => lerp(v, P[i + 1][c], k / m))); Q.push(P[5]); tube(wood, Q, 9, paint); }
    for (let i = 0; i < 8; i++) { const y = lerp(2.9, 6.5, i / 7), a = i * 2.4 + rr(-0.3, 0.3), w = Math.sin(lerp(0.5, 2.85, i / 7)), d = w * rr(0.45, 0.75), c = [lean * (y / 6) + Math.cos(a) * d, y, Math.sin(a) * d], R = 0.5 + 0.55 * w; blobs.push([c, [R, R * 1.05, R]]); tube(wood, arc([lean * (y / 6.5), y - 0.9, 0.05], c, 0.05, 0.05, 0.015, 3), 4, paint); }
    low = 2.2; high = 7.5; core = [lean * 0.7, 4.7, 0]; colour = [0xc88a1c, 0xf2b830, 0xffe070];
  } else if (kind === 'fir') {
    tube(wood, [[0, -0.5, 0, 0.34], [0, 0.1, 0, 0.22], [0, 3, 0, 0.13], [0, 6.2, 0, 0.03]], 7, bark(0x4e3830, 0x7a5a48)); low = 0.7; high = 7.2; core = [0, 2.6, 0]; colour = [0x1e5240, 0x2f7a52, 0x5aa468];
  } else { const k = 4; for (let i = 0; i < k; i++) { const a = (i / k) * TAU + rr(-0.4, 0.4), d = rr(0.25, 0.5), R = rr(0.42, 0.6); blobs.push([[Math.cos(a) * d, R * 0.62, Math.sin(a) * d], [R, R * 0.85, R]]); } blobs.push([[0, 0.66, 0], [0.55, 0.45, 0.55]]); low = 0; high = 1.15; core = [0, 0.2, 0]; colour = [0x3c7a34, 0x70a840, 0xa4cc58]; }
  const inside = (p, skip) => { let d = -9; for (const b of blobs) { if (b === skip) continue; const q = sub(p, b[0]); d = Math.max(d, 1 - Math.hypot(q[0] / b[1][0], q[1] / b[1][1], q[2] / b[1][2])); } return d; };
  for (let i = 0; i < n; i++) {
    let p, nn, ao = 1, size;
    if (kind === 'fir') { // skirts of hanging branches, one over the other
      const tiers = 8, W = Array.from({ length: tiers }, (_, j) => lerp(1.95, 0.5, (j / (tiers - 1)) ** 0.9)), sum = W.reduce((a, v) => a + v ** 1.5, 0); let f = ((i * 0.61803 + 0.13) % 1) * sum, j = 0; while (j < tiers - 1 && f > W[j] ** 1.5) f -= W[j++] ** 1.5;
      const R = W[j], a = ((i * 0.5698402910) % 1) * TAU + rr(-0.25, 0.25), e = Math.sqrt(0.03 + 0.97 * r()), y0 = lerp(0.85, 5.75, (j / (tiers - 1)) ** 0.95), tall = lerp(1.75, 1.35, j / (tiers - 1)), wave = 1 + 0.12 * Math.sin(a * 5 + j * 2.1); p = [Math.cos(a) * R * e * wave, y0 + (1 - e ** 1.25) * tall, Math.sin(a) * R * e * wave]; nn = norm([Math.cos(a) * 0.82, 0.5 + (1 - e) * 0.3, Math.sin(a) * 0.82]); ao = clamp(0.3 + 0.7 * e ** 1.5); size = lerp(0.56, 0.34, j / (tiers - 1)) * rr(0.9, 1.12);
      if (i % 47 === 0) { p = [0, 6.9 + 0.28 * r(), 0]; nn = [0, 1, 0]; ao = 1; size = 0.2; } const snow = step(0.86, 1.02, e + 0.4 * (noise2(p[0] * 1.3 + 9, p[2] * 1.3 + p[1], 3) - 0.5)) * 0.42; L.push({ p, n: nn, ao, size, t: 0.12 + 0.25 * r() + 0.45 * e, snow });
    } else {
      let b = blobs[i % blobs.length]; for (let q = 0; q < 12; q++) { const y = 1 - 2 * ((i * 0.7548776662 + q * 0.377 + 0.07) % 1), a = ((i * 0.5698402910 + q * 0.23) % 1) * TAU, s = Math.sqrt(1 - y * y), v = [Math.cos(a) * s, y, Math.sin(a) * s]; p = add(b[0], [v[0] * b[1][0] * 0.9, v[1] * b[1][1] * 0.9, v[2] * b[1][2] * 0.9]); nn = norm(add(mul(v, 0.75), mul(norm(sub(p, core)), 0.65))); if (inside(p, b) < 0.22 && (v[1] > -0.75 || q > 6)) break; b = blobs[(i + q * 3 + 1) % blobs.length]; }
      const deep = clamp(inside(p, null) * 1.6); ao = clamp(0.38 + 0.62 * step(low - 0.4, lerp(low, high, 0.62), p[1]) * (1 - deep * 0.5) + 0.12 * nn[1]); size = (kind === 'bush' ? 0.3 : kind === 'birch' ? 0.47 : 0.58) * rr(0.85, 1.2); L.push({ p, n: nn, ao, size, t: clamp(0.3 + 0.24 * r() + 0.34 * nn[1]), snow: 0 });
    }
  }
  // Mix the order, keeping the first ones far apart
  const order = L.map((c, i) => [((i * 0.7548776662) % 1), c]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), cards = new Heap();
  for (const c of order) { const t = c.t, tint = mix3(t < 0.5 ? mixc(colour[0], colour[1], t * 2) : mixc(colour[1], colour[2], t * 2 - 1), rgb(0xe4f6f4), c.snow * 0.92), roll = r(), k = cards.n; const base = kind === 'fir' ? mix3(tint, colour[0], 0.55) : tint; for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) cards.put(c.p, c.n, [...(x ? tint : base), c.ao * (kind === 'fir' && !x ? 0.72 : 1)], [x, y, c.size / 1.6, roll]); cards.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return { wood: wood.n ? wood.done() : null, cards: cards.done(), n, leaf: KINDS[kind].leaf, high };
}

// --- Stones -----------------------------------------------------------------------------------------------------------------
const STONE = [0x8c8a86, 0xaaa69c, 0x6f6c72], MOSS = [0x5c8a38, 0x8cb04a];
const stony = (s = 1, moss = 0.8, pal = STONE) => (x, y, z, n) => { const a = fbm(x * 0.9 * s + 3, z * 0.9 * s + y * 0.7 * s, 3, 7), b = noise3(x * 7 * s, y * 7 * s, z * 7 * s), g = step(0.45, 0.75, n[1] + (noise3(x * 2.6 * s, y * 2.6 * s, z * 2.6 * s) - 0.5) * 0.9) * moss; const c = mix3(mix3(mixc(pal[0], pal[1], a * 1.5 - 0.25), rgb(pal[2]), 0.45 * step(0.55, 0.8, b)), mixc(MOSS[0], MOSS[1], b), g); return [...c, 0.04 * (1 - g), 0, 0.15 + 0.5 * g]; };
const worn = (f, a = 0.03, s = 3) => rough(f, (x, y, z) => a * ((noise3(x * s, y * s, z * s) - 0.5) * 2 + (noise3(x * s * 2.7, y * s * 2.7, z * s * 2.7) - 0.5)));
/** Somebody has taken a bite out of it. */
const chipped = (f, list) => cut(f, ...list.map(([p, r]) => ball(p, r)));
function boulder(seed) {
  const r = dice(seed), planes = Array.from({ length: 13 }, (_, i) => { const y = 1 - 2 * ((i + 0.5) / 13), a = i * 2.4 + r(), s = Math.sqrt(1 - y * y), n = norm([Math.cos(a) * s, y * 0.9 + 0.1, Math.sin(a) * s]); return [n, 0.62 + 0.3 * r()]; }), k = [1, 0.72 + 0.3 * r(), 0.85 + 0.25 * r()];
  return worn((x, y, z) => { let d = -9; const X = x / k[0], Y = y / k[1], Z = z / k[2]; for (const [n, w] of planes) { const v = n[0] * X + n[1] * Y + n[2] * Z - w, h = Math.max(0.09 - Math.abs(d - v), 0) / 0.09; d = Math.max(d, v) + h * h * 0.0225; } return d * 0.72; }, 0.035, 2.4);
}
const courses = (f, h, e = 0.035) => (x, y, z) => { const u = Math.abs(((y / h) % 1 + 1) % 1 - 0.5) * 2; return f(x, y, z) + e * step(0.86, 1, u); }; // joints between the layers
const candy = (k = 1, a = 0xf03048, b = 0xfff6f0) => (path) => (x, y, z, n) => { const t = path(x, y, z); return [...rgb(((t * k) % 1 + 1) % 1 < 0.5 ? a : b), 0.85, 0, 0.1]; };
const SHAPES = {
  rock0: () => [boulder(3), [-1.2, -1.1, -1.2], [1.2, 1.1, 1.2], 0.085, { paint: stony() }],
  rock1: () => [boulder(8), [-1.2, -1.1, -1.2], [1.2, 1.1, 1.2], 0.085, { paint: stony() }],
  rock2: () => [melt(0.25, boulder(14), placed(boulder(17), [0.9, -0.25, 0.3], qeuler(0, 40, 20))), [-1.3, -1.3, -1.3], [2.2, 1.1, 1.6], 0.1, { paint: stony() }],
  pillar: () => { const body = melt(0.05, courses(drum([0, 2.1, 0], 2.1, 0.5, 0.44, 0.05), 0.84), box([0, 0.16, 0], [0.72, 0.2, 0.72], 0.06), box([0, 4.25, 0], [0.68, 0.17, 0.68], 0.05)); return [worn(chipped(body, [[[0.7, 4.3, 0.6], 0.38], [[-0.6, 1.9, 0.3], 0.24]]), 0.028), [-0.9, -0.1, -0.9], [0.9, 4.6, 0.9], 0.09, { paint: stony(0.8, 0.9) }]; },
  stump: () => [worn(common(0.08, melt(0.05, courses(drum([0, 1.1, 0], 1.1, 0.5, 0.47, 0.05), 0.84), box([0, 0.16, 0], [0.72, 0.2, 0.72], 0.06)), wall([0, 1.55, 0], norm([0.35, 1, 0.2]))), 0.035), [-0.9, -0.1, -0.9], [0.9, 2.2, 0.9], 0.085, { paint: stony(0.8, 1) }],
  drumstone: () => [worn(placed(drum([0, 0, 0], 0.42, 0.5, 0.47, 0.06), [0, 0.42, 0], qeuler(84, 10, 0)), 0.03), [-0.8, -0.2, -0.8], [0.8, 1.1, 0.8], 0.085, { paint: stony(0.8, 1) }],
  arch: () => { const R = 2.15, c = (x, y, z) => { const q = Math.max(0, y - 3.1), d = Math.hypot(Math.max(Math.abs(Math.hypot(x, y > 3.1 ? q : 0) - R) - 0.42, 0), Math.max(Math.abs(z) - 0.42, 0)); return d - 0.07; }, joints = (x, y, z) => { const t = y > 3.1 ? Math.atan2(y - 3.1, x) * 2.4 : (y / 0.8), u = Math.abs(((t % 1) + 1) % 1 - 0.5) * 2; return c(x, y, z) + 0.05 * step(0.84, 1, u); }; return [worn(chipped(common(0.03, both(joints, twins(box([2.15, 0.14, 0], [0.66, 0.2, 0.68], 0.06))), wall([0, -0.1, 0], [0, -1, 0])), [[[1.5, 5.6, 0.5], 0.5], [[-2.7, 2.1, 0.5], 0.3]]), 0.03), [-3.1, -0.15, -0.85], [3.1, 6, 0.85], 0.115, { paint: stony(0.7, 0.9) }]; },
  rampart: () => [worn(chipped(courses(common(0.05, box([0, 1, 0], [2.4, 1.1, 0.34], 0.06), wall([0.6, 1.9, 0], norm([0.45, 1, 0]))), 0.55), [[[-2.5, 2.3, 0], 0.55], [[1.3, 1.6, 0.4], 0.35]]), 0.035), [-2.6, -0.2, -0.5], [2.6, 2.3, 0.5], 0.1, { paint: stony(0.8, 1) }],
  menhir: () => [worn(common(0.06, box([0, 0.8, 0], [0.36, 1.05, 0.2], 0.13), wall([0, 1.62, 0], norm([-0.5, 1, 0]))), 0.04, 2.2), [-0.65, -0.3, -0.5], [0.65, 2, 0.5], 0.06, { paint: (x, y, z, n) => { const s = Math.abs(z) > 0.16 ? Math.max(step(0.035, 0.015, Math.abs(Math.hypot(x, y - 1.15) - 0.15)), step(0.03, 0.012, Math.abs(x)) * step(1.0, 0.98, y) * step(0.5, 0.52, y), step(0.03, 0.012, Math.abs(Math.abs(x) + y - 0.92)) * step(0.14, 0.13, Math.abs(x))) : 0, b = stony(1, 0.9)(x, y, z, n); return s > 0.3 ? [...rgb(0xc890ff), 0.2, 0.75, 0] : b; } }],
  step: () => [worn(box([0, 0, 0], [1.7, 0.22, 0.6], 0.06), 0.03), [-1.95, -0.4, -0.85], [1.95, 0.4, 0.85], 0.09, { paint: stony(0.9, 0.5) }],
  // Toys from a giant's nursery, left out in the grass for a hundred years
  cane: () => { const pts = [[0, -0.6, 0, 0.3], [0, 3.6, 0, 0.3], [0.14, 4.3, 0, 0.3], [0.62, 4.85, 0, 0.3], [1.3, 5.0, 0, 0.3], [1.95, 4.72, 0, 0.3], [2.25, 4.1, 0, 0.3], [2.28, 3.6, 0, 0.29]], f = rope(pts, 0.05), path = (x, y, z) => (x > 0.9 || y > 4 ? 4.1 + Math.atan2(4.1 - y, x - 1.15) * 1.05 + 3.3 : y) + Math.atan2(z, x - (x > 1.2 ? 2.25 : 0)) * 0.19; return [f, [-0.5, -0.5, -0.5], [2.8, 5.5, 0.5], 0.1, { paint: candy(0.8)(path) }]; },
  block: () => { const c = [[0xf0505a, 0xffe2a0], [0x48a0e8, 0xfff2c8], [0xffc040, 0xe04858]], f = box([0, 0, 0], [1.02, 1.02, 1.02], 0.14), a = (u, v) => (Math.abs(Math.abs(u) + (v + 0.52) * 0.44 - 0.5) < 0.11 && Math.abs(v) < 0.6) || (Math.abs(v + 0.14) < 0.1 && Math.abs(u) < 0.34), b = (u, v) => Math.abs(v) < 0.6 && Math.abs(u + 0.04) < 0.44 && (u < -0.18 || Math.abs(v) > 0.4 || Math.abs(v) < 0.1 || (u > 0.18 && Math.abs(Math.abs(v) - 0.27) < 0.2)), s = (u, v) => { const t = Math.atan2(u, v), k = Math.cos(t * 5) * 0.16 + 0.42; return Math.hypot(u, v) < k; }; return [worn(f, 0.016, 2), [-1.3, -1.3, -1.3], [1.3, 1.3, 1.3], 0.062, { paint: (x, y, z, n) => { const A = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])], k = A[0] > A[1] && A[0] > A[2] ? 0 : A[1] > A[2] ? 1 : 2, [u, v, g] = k === 0 ? [-z * Math.sign(x), y, a] : k === 1 ? [x, z, s] : [x * Math.sign(z), y, b], q = c[k], frame = Math.max(Math.abs(u), Math.abs(v)) > 0.84, mark = g(u, v), moss = step(0.2, 0.6, n[1] + noise3(x * 2 + 4, y * 2, z * 2) * 0.9 - 0.75); return [...mix3(rgb(frame || mark ? q[0] : q[1]), rgb(MOSS[1]), moss * 0.85), 0.25, 0, 0.1]; } }]; },
  bell: () => { const f = carve(0.03, melt(0.12, egg([0, 1.18, 0], [0.7, 0.82, 0.7]), drum([0, 0.62, 0], 0.5, 1.1, 0.68, 0.04), ring([0, 0.16, 0], 1.06, 0.1)), drum([0, 0.35, 0], 0.5, 0.96, 0.56, 0.02), egg([0, 0.95, 0], [0.54, 0.7, 0.54])); return [both(f, ring([0, 2.08, 0], 0.16, 0.06, [1, 1]), ball([0, 0.22, 0], 0.2)), [-1.3, -0.1, -1.3], [1.3, 2.4, 1.3], 0.08, { paint: (x, y, z) => [...mixc(0xffc23c, 0xffe48c, step(0.25, 0.3, Math.abs(y - 0.72) < 0.07 ? 1 : 0)), 1, 0.02, 0] }]; },
  gift: () => { const b = box([0, 0.42, 0], [0.5, 0.42, 0.5], 0.05), l = box([0, 0.86, 0], [0.56, 0.11, 0.56], 0.04), bow = both(placed(ring([0, 0, 0], 0.15, 0.055, [1, 0.62]), [0.17, 1.1, 0], qeuler(90, 0, 28)), placed(ring([0, 0, 0], 0.15, 0.055, [1, 0.62]), [-0.17, 1.1, 0], qeuler(90, 0, -28)), ball([0, 1.02, 0], 0.085)); return [both(b, l, bow), [-0.65, -0.05, -0.65], [0.65, 1.4, 0.65], 0.045, { paint: (x, y, z) => { const r = Math.abs(x) < 0.1 || Math.abs(z) < 0.1 || y > 0.985; return [...rgb(r ? 0xffd24a : y > 0.76 ? 0xff6a78 : 0xe03c54), r ? 0.7 : 0.35, r ? 0.05 : 0, 0.2]; } }]; },
  tent: () => { const f = (x, y, z) => { const a = Math.atan2(x, z), r = 1.5 * (1 - y / 2.5) * (1 - 0.035 * Math.cos(a * 8)); return (Math.hypot(x, z) - r) * 0.82; }, door = (x, y, z) => Math.max(Math.abs(x) - 0.5 * (1 - y / 1.7), y - 1.6, -z); return [both(carve(0.03, common(0.03, f, wall([0, 0, 0], [0, -1, 0]), wall([0, 2.42, 0], [0, 1, 0])), (x, y, z) => Math.max(door(x, y, z), 0.5 - z)), ball([0, 2.5, 0], 0.14)), [-1.7, -0.05, -1.7], [1.7, 2.75, 1.7], 0.08, { paint: (x, y, z) => { const a = Math.atan2(x, z); return [...rgb(y > 2.38 ? 0xffd24a : Math.hypot(x, z) < 0.95 * (1 - y / 2.7) && z > 0.3 ? 0x40242c : Math.floor((a / TAU) * 12 + 12) % 2 ? 0xf6f0ea : 0xd83848), 0.08, 0, 0.35]; } }]; },
  star: () => [(x, y, z) => { const a = Math.atan2(x, y), r = Math.hypot(x, y), q = ((a / (TAU / 5)) % 1 + 1) % 1, u = Math.abs(q - 0.5) * 2, R = 0.5 - 0.27 * (1 - u) ** 0.85; return Math.max((r - R) * 0.62, Math.abs(z) - 0.02 - 0.17 * clamp(1 - r / R)) * 0.8; }, [-0.56, -0.56, -0.24], [0.56, 0.56, 0.24], 0.03, { paint: () => [...rgb(0xffe08a), 1, 0.9, 0] }],
  cookie: () => [melt(0.01, drum([0, 0, 0], 0.035, 0.2, 0.2, 0.03), ...[[0.07, 0.06], [-0.09, 0.03], [0.01, -0.1], [-0.05, 0.13], [0.12, -0.05], [-0.12, -0.08]].map(([a, b]) => ball([a, 0.035, b], 0.026))), [-0.26, -0.08, -0.26], [0.26, 0.1, 0.26], 0.014, { paint: (x, y, z) => { const c = [[0.07, 0.06], [-0.09, 0.03], [0.01, -0.1], [-0.05, 0.13], [0.12, -0.05], [-0.12, -0.08]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.03 && y > 0.02); return [...(c ? rgb(0x4a2410) : mixc(0xd89848, 0xf0c078, noise3(x * 30, y * 30, z * 30))), c ? 0.6 : 0.1, 0.12, 0.1]; } }],
  hilt: () => [both(drum([0, 0, 0], 0.085, 0.021, 0.021, 0.004), ring([0, 0.07, 0], 0.021, 0.008), ring([0, -0.07, 0], 0.021, 0.008), ring([0, 0.02, 0], 0.021, 0.0055), ring([0, -0.005, 0], 0.021, 0.0055), ring([0, -0.03, 0], 0.021, 0.0055), drum([0, 0.095, 0], 0.014, 0.019, 0.026, 0.003), box([0.0, 0.045, 0.022], [0.007, 0.014, 0.007], 0.002)), [-0.045, -0.11, -0.045], [0.045, 0.125, 0.045], 0.0068, { paint: (x, y, z) => [...rgb(z > 0.024 && y > 0.03 && y < 0.06 ? 0xff4a5a : Math.abs(y - 0.07) < 0.01 || Math.abs(y + 0.07) < 0.01 ? 0xffc63e : Math.abs(y) < 0.045 ? 0x3a4058 : 0xc4ccdc), 0.95, 0, 0] }],
  log: () => [worn(placed(drum([0, 0, 0], 0.72, 0.24, 0.22, 0.03), [0, 0.2, 0], qeuler(0, 0, 90)), 0.015, 6), [-0.9, -0.1, -0.4], [0.9, 0.55, 0.4], 0.055, { paint: (x, y, z, n) => (Math.abs(n[0]) > 0.7 ? [...mixc(0xe0b880, 0xb8864c, step(0.3, 0.7, Math.sin(Math.hypot(y - 0.2, z) * 70) * 0.5 + 0.5)), 0.05, 0, 0.1] : [...mixc(0x6a4632, 0x8c6448, noise3(x * 3, y * 12, z * 12)), 0.02, 0, 0.2]) }],
  fire: () => { const L = []; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; L.push(egg([Math.cos(a) * 0.62, 0.05, Math.sin(a) * 0.62], [0.17, 0.13, 0.15])); } const logs = both(...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + 0.4; return limb([Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42], [-Math.cos(a) * 0.06, 0.42, -Math.sin(a) * 0.06], 0.075, 0.06); })); const st = both(...L); return [both(st, logs), [-0.9, -0.1, -0.9], [0.9, 0.6, 0.9], 0.05, { paint: (x, y, z, n) => (st(x, y, z) < logs(x, y, z) ? stony(2, 0)(x, y, z, n) : [...mixc(0x3a2420, 0x6e4630, step(0.1, 0.4, Math.hypot(x, z))), 0, 0.25 * step(0.35, 0.1, Math.hypot(x, z)), 0]) }]; },
  sign: () => [both(box([0, 0.55, 0], [0.06, 0.62, 0.06], 0.02), box([0.06, 0.98, 0.07], [0.42, 0.17, 0.035], 0.02), placed(box([0, 0, 0], [0.12, 0.12, 0.034], 0.01), [0.48, 0.98, 0.07], qeuler(0, 0, 45))), [-0.5, -0.1, -0.15], [0.75, 1.3, 0.2], 0.045, { paint: (x, y, z) => [...mixc(0x9a6c44, 0xc89860, noise3(x * 3, y * 16, z * 9)), 0.05, 0, 0.15] }],
  crate: () => [both(box([0, 0.4, 0], [0.36, 0.36, 0.36], 0.02), ...[-0.34, 0.34].flatMap((a) => [-0.34, 0.34].map((b) => box([a, 0.4, b], [0.06, 0.42, 0.06], 0.02)))), [-0.5, -0.1, -0.5], [0.5, 0.95, 0.5], 0.05, { paint: (x, y, z) => [...mixc(0xa87448, 0xd8a870, noise3(x * 3, y * 14, z * 3)), 0.05, 0, 0.15] }],
};
export const shapes = Object.keys(SHAPES);
/** Near by, and seen from afar. */
export function stone(name) { const [f, lo, hi, h, o] = SHAPES[name](); return { near: pack(net(f, lo, hi, h, { look: [0.02, 0, 0.1], ...o })), far: pack(net(f, lo, hi, h * 2.3, { look: [0.02, 0, 0.1], ...o })) }; }

// --- Flowers ---------------------------------------------------------------------------------------------------------------
export function flower(petals, wide, cup, bell = 0) {
  const H = new Heap(), leafy = rgb(0x5c9a40), quad = (a, b, c, d, n, col, m) => { const k = H.n; [a, b, c, d].forEach((p, i) => H.put(p, n, [...col[i % col.length]], m)); H.idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2); };
  quad([-0.007, 0, 0], [0.007, 0, 0], [0.007, 0.32, 0.02], [-0.007, 0.32, 0.02], [0, 1, 0], [[...leafy, 0.4], [...leafy, 0.4], [...leafy, 1], [...leafy, 1]], [0, 0, 0, 0]);
  quad([0, 0.02, 0], [0.03, 0.1, 0.05], [0.02, 0.2, 0.11], [-0.01, 0.1, 0.06], [0, 1, 0], [[...leafy, 0.5]], [0, 0, 0, 0]);
  const c = [0, 0.33, 0.02], tilt = qeuler(24, 0, 0), T = (p) => add(c, qrot(tilt, p));
  for (let i = 0; i < petals; i++) { const a = (i / petals) * TAU, d = [Math.sin(a), 0, Math.cos(a)], s = [Math.cos(a), 0, -Math.sin(a)], r = 0.075; quad(T(mul(d, 0.008)), T([d[0] * r * 0.6 + s[0] * wide, cup * 0.5, d[2] * r * 0.6 + s[2] * wide]), T([d[0] * r, cup + bell, d[2] * r]), T([d[0] * r * 0.6 - s[0] * wide, cup * 0.5, d[2] * r * 0.6 - s[2] * wide]), norm(qrot(tilt, [d[0] * 0.3, 1, d[2] * 0.3])), [[235, 235, 235, 0.75], [255, 255, 255, 0.95], [255, 255, 255, 1], [255, 255, 255, 0.95]], [1, 0, 0, 0]); }
  const q = 0.018; quad(T([-q, 0.012, -q]), T([-q, 0.012, q]), T([q, 0.012, q]), T([q, 0.012, -q]), norm(qrot(tilt, [0, 1, 0])), [[255, 190, 40, 1]], [0, 0, 0, 0]);
  return H.done();
}

// --- Far away -----------------------------------------------------------------------------------------------------------------
/** Everything beyond the valley, drawn as one skin. */
export function horizon(beyond) {
  const A = 300, R = 56, r0 = 252, r1 = 3700, n = (A + 1) * (R + 1), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), idx = new Uint32Array(A * R * 6), rad = (j) => r0 * (r1 / r0) ** ((j / R) ** 1.06);
  const H = (i, j) => pos[(j * (A + 1) + ((i + A) % A)) * 3 + 1];
  for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = ((i % A) / A) * TAU, q = rad(j), x = Math.sin(a) * q, z = -Math.cos(a) * q, sq = j === 0 ? Math.max(Math.abs(x), Math.abs(z)) : 1, k = j === 0 ? 250 / sq : 1, K = (j * (A + 1) + i) * 3; pos[K] = x * k; pos[K + 2] = z * k; pos[K + 1] = beyond(x * k, z * k) - (j === 0 ? 1.5 : 0); }
  for (let j = 0, k = 0; j <= R; j++) for (let i = 0; i <= A; i++, k++) {
    const q = rad(j), d = (TAU * q) / A, e = rad(Math.min(R, j + 1)) - rad(Math.max(0, j - 1)), ga = (H(i + 1, j) - H(i - 1 + A, j)) / (2 * d), gr = (H(i, Math.min(R, j + 1)) - H(i, Math.max(0, j - 1))) / e, a = ((i % A) / A) * TAU, out = [Math.sin(a), -Math.cos(a)], tan = [Math.cos(a), Math.sin(a)], nn = norm([-(out[0] * gr + tan[0] * ga), 1, -(out[1] * gr + tan[1] * ga)]); nrm.set(nn, k * 3);
    const x = pos[k * 3], h = pos[k * 3 + 1], z = pos[k * 3 + 2], s = 1 - nn[1], f = fbm(x / 130, z / 130, 3, 88), snow = step(150, 250, h + (f - 0.5) * 190) * step(0.62, 0.3, s), c = mix3(mix3(mixc(0x4c7a3c, 0x7c9c48, f * 1.6 - 0.3), rgb(0x2c5840), step(0.52, 0.64, fbm(x / 60, z / 60, 3, 89))), mixc(0x74707c, 0x8c8890, f), step(0.16, 0.34, s + h / 2400)), v = mix3(c, rgb(0xf0f5ff), snow); col.set([v[0], v[1], v[2], 255], k * 4); mat.set([0, 0, 40, 0], k * 4);
  }
  let t = 0; for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1; idx.set([a, b, c, b, d, c], t); t += 6; }
  return pack({ pos, nrm, col, mat, idx });
}
/** The tree that can be seen from everywhere: as high as a mountain, with lights in it. Returns also where the lights are. */
export function wonder() {
  const H = new Heap(), L = [], r = dice(12), tiers = 9, top = 430, green = (t, f) => mixc(0x164a3a, 0x3c8a58, t * 0.6 + f * 0.5);
  tube(H, [[0, -60, 0, 34], [0, 10, 0, 22], [0, 70, 0, 16]], 10, (q) => [...rgb(0x5a4038), 0.8]);
  for (let j = 0; j < tiers; j++) {
    const y0 = lerp(34, 352, (j / (tiers - 1)) ** 0.94), y1 = y0 + lerp(112, 78, j / (tiers - 1)), R = lerp(146, 24, (j / (tiers - 1)) ** 0.88), S = 46, k = H.n; H.put([0, y1, 0], [0, 1, 0], [...green(0.4, 0.4), 0.75], [0, 0, 0.5, 0]);
    for (const [u, v] of [[0.42, 0.42], [0.78, 0.84], [1, 1]]) for (let i = 0; i < S; i++) { const a = (i / S) * TAU + j, w = 1 + 0.085 * Math.cos(a * 11 + j * 2) * u + 0.04 * (r() - 0.5), q = R * u * w, y = lerp(y1, y0, v) - (u === 1 ? 7 * (1 - Math.cos(a * 11 + j * 2)) * (R / 146) : 0), sn = step(0.6, 0.95, u + 0.25 * r()); H.put([Math.cos(a) * q, y, Math.sin(a) * q], norm([Math.cos(a), 0.55 + 0.25 * Math.cos(a * 11 + j * 2), Math.sin(a)]), [...mix3(green(u, r()), rgb(0xe8f4ff), sn * 0.55), 0.55 + 0.45 * u], [0, 0, 0.5, 0]); }
    for (let i = 0; i < S; i++) { const b = (i + 1) % S; H.idx.push(k, k + 1 + b, k + 1 + i); for (let q = 0; q < 2; q++) { const a = k + 1 + q * S; H.idx.push(a + i, a + b, a + S + i, a + b, a + S + b, a + S + i); } }
    for (let i = 0, n = Math.round(lerp(40, 9, j / (tiers - 1))); i < n; i++) { const a = (i / n) * TAU + j * 0.7 + r() * 0.1, sag = Math.abs(Math.sin(a * 5.5 + j)) * 10 * (R / 146); L.push(Math.cos(a) * R * 0.97, y0 + 9 - sag, Math.sin(a) * R * 0.97, i % 5); }
  }
  L.push(0, top + 18, 0, 9); return { mesh: H.done(), lights: new Float32Array(L) };
}
