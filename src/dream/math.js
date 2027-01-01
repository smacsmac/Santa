// Numbers in space: vectors are plain arrays, matrices are columns of four.
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Moves the same way whatever the frame rate: k is how much of the way is left after a second. */
export const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
/** The short way round, from -PI to PI. */
export const turn = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
export const dampAngle = (a, b, rate, dt) => a + turn(b - a) * (1 - Math.exp(-rate * dt));

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const n = len(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// --- Turns: quaternions x, y, z, w -------------------------------------------------------------------------
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qaxis = (x, y, z, a) => { const s = Math.sin(a / 2), n = Math.hypot(x, y, z) || 1; return [(x / n) * s, (y / n) * s, (z / n) * s, Math.cos(a / 2)]; };
/** Degrees around x, then y, then z, as the poses are written. */
export const qeuler = (x, y, z) => { const a = x * RAD * 0.5, b = y * RAD * 0.5, c = z * RAD * 0.5, sx = Math.sin(a), cx = Math.cos(a), sy = Math.sin(b), cy = Math.cos(b), sz = Math.sin(c), cz = Math.cos(c); return [sx * cy * cz + cx * sy * sz, cx * sy * cz - sx * cy * sz, cx * cy * sz + sx * sy * cz, cx * cy * cz - sx * sy * sz]; };
export const qconj = (q) => [-q[0], -q[1], -q[2], q[3]];
export const qnlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, r = [0, 1, 2, 3].map((i) => a[i] + (b[i] * s - a[i]) * t), n = Math.hypot(...r) || 1; return [r[0] / n, r[1] / n, r[2] / n, r[3] / n]; };
export const qrot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
/** The turn that takes one direction to another. */
export const qfrom = (a, b) => { const d = dot(a, b); if (d < -0.9999) { const c = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]), n = norm(c); return [n[0], n[1], n[2], 0]; } const c = cross(a, b), q = [c[0], c[1], c[2], 1 + d], n = Math.hypot(...q); return q.map((v) => v / n); };

// --- Matrices ------------------------------------------------------------------------------------------------
export const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function mmul(a, b, o = new Float32Array(16)) {
  for (let c = 0; c < 4; c++) { const x = b[c * 4], y = b[c * 4 + 1], z = b[c * 4 + 2], w = b[c * 4 + 3]; for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * x + a[4 + r] * y + a[8 + r] * z + a[12 + r] * w; }
  return o;
}
/** Where, turned how, and how large: s is one number or three. */
export function mpose(p, q, s = 1, o = new Float32Array(16)) {
  const [x, y, z, w] = q, [a, b, c] = s.length ? s : [s, s, s];
  o[0] = (1 - 2 * (y * y + z * z)) * a; o[1] = 2 * (x * y + z * w) * a; o[2] = 2 * (x * z - y * w) * a; o[3] = 0;
  o[4] = 2 * (x * y - z * w) * b; o[5] = (1 - 2 * (x * x + z * z)) * b; o[6] = 2 * (y * z + x * w) * b; o[7] = 0;
  o[8] = 2 * (x * z + y * w) * c; o[9] = 2 * (y * z - x * w) * c; o[10] = (1 - 2 * (x * x + y * y)) * c; o[11] = 0;
  o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
  return o;
}
export const mpoint = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]];
export const mdir = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
export function perspective(fovy, aspect, near, far) { const f = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = (2 * far * near) / (near - far); return o; }
export function ortho(w, h, near, far) { const o = new Float32Array(16); o[0] = 2 / w; o[5] = 2 / h; o[10] = -2 / (far - near); o[14] = -(far + near) / (far - near); o[15] = 1; return o; }
export function lookAt(eye, to, up = [0, 1, 0]) {
  const z = norm(sub(eye, to)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
export function inverse(m) {
  const o = new Float32Array(16), b = new Float64Array(12), g = (i, j, k, l) => m[i] * m[j] - m[k] * m[l];
  b[0] = g(0, 5, 1, 4); b[1] = g(0, 6, 2, 4); b[2] = g(0, 7, 3, 4); b[3] = g(1, 6, 2, 5); b[4] = g(1, 7, 3, 5); b[5] = g(2, 7, 3, 6); b[6] = g(8, 13, 9, 12); b[7] = g(8, 14, 10, 12); b[8] = g(8, 15, 11, 12); b[9] = g(9, 14, 10, 13); b[10] = g(9, 15, 11, 13); b[11] = g(10, 15, 11, 14);
  const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
  o[0] = (m[5] * b[11] - m[6] * b[10] + m[7] * b[9]) * d; o[1] = (m[2] * b[10] - m[1] * b[11] - m[3] * b[9]) * d; o[2] = (m[13] * b[5] - m[14] * b[4] + m[15] * b[3]) * d; o[3] = (m[10] * b[4] - m[9] * b[5] - m[11] * b[3]) * d;
  o[4] = (m[6] * b[8] - m[4] * b[11] - m[7] * b[7]) * d; o[5] = (m[0] * b[11] - m[2] * b[8] + m[3] * b[7]) * d; o[6] = (m[14] * b[2] - m[12] * b[5] - m[15] * b[1]) * d; o[7] = (m[8] * b[5] - m[10] * b[2] + m[11] * b[1]) * d;
  o[8] = (m[4] * b[10] - m[5] * b[8] + m[7] * b[6]) * d; o[9] = (m[1] * b[8] - m[0] * b[10] - m[3] * b[6]) * d; o[10] = (m[12] * b[4] - m[13] * b[2] + m[15] * b[0]) * d; o[11] = (m[9] * b[2] - m[8] * b[4] - m[11] * b[0]) * d;
  o[12] = (m[5] * b[7] - m[4] * b[9] - m[6] * b[6]) * d; o[13] = (m[0] * b[9] - m[1] * b[7] + m[2] * b[6]) * d; o[14] = (m[13] * b[1] - m[12] * b[3] - m[14] * b[0]) * d; o[15] = (m[8] * b[3] - m[9] * b[1] + m[10] * b[0]) * d;
  return o;
}
/** Six planes of what a camera sees, and whether a ball is inside all of them. */
export function frustum(vp) { const P = []; for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const p = [0, 1, 2, 3].map((c) => vp[c * 4 + 3] + s * vp[c * 4 + i]), n = Math.hypot(p[0], p[1], p[2]); P.push(p.map((v) => v / n)); } return P; }
export const inside = (P, x, y, z, r) => { for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };

// --- Chance ----------------------------------------------------------------------------------------------------
export const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 92821); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const WAYS = Array.from({ length: 64 }, (_, i) => [Math.cos((i / 64) * Math.PI * 2), Math.sin((i / 64) * Math.PI * 2)]), slope = (a, b, s, x, y) => { const g = WAYS[(hash(a, b, s) * 64) & 63]; return g[0] * x + g[1] * y; };
export function noise2(x, y, s = 0) { const a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b, u = fade(p), v = fade(q), n = lerp(lerp(slope(a, b, s, p, q), slope(a + 1, b, s, p - 1, q), u), lerp(slope(a, b + 1, s, p, q - 1), slope(a + 1, b + 1, s, p - 1, q - 1), u), v); return clamp(0.5 + n * 0.82); }
export function noise3(x, y, z) { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = fade(x - a), v = fade(y - b), w = fade(z - c), q = (k) => lerp(lerp(hash(a, b, k), hash(a + 1, b, k), u), lerp(hash(a, b + 1, k), hash(a + 1, b + 1, k), u), v); return lerp(q(c), q(c + 1), w); }
/** Hills upon hills, from 0 to 1. */
export function fbm(x, y, n = 4, s = 0) { let a = 0.5, v = 0, t = 0; for (let i = 0; i < n; i++) { v += a * noise2(x, y, s + i); t += a; a *= 0.5; const X = x * 1.62 - y * 1.18; y = x * 1.18 + y * 1.62; x = X; } return v / t; }
/** Sharp crests instead of round ones. */
export function ridged(x, y, n = 4, s = 0) { let a = 0.5, v = 0, t = 0, w = 1; for (let i = 0; i < n; i++) { const r = (1 - Math.abs(noise2(x, y, s + i) * 2 - 1)) ** 2; v += a * r * w; t += a; w = clamp(r * 1.6); a *= 0.5; const X = x * 1.62 - y * 1.18; y = x * 1.18 + y * 1.62; x = X; } return v / t; }
/** A spring for everything that dangles, bounces or follows. */
export const spring = (s, to, k, c, dt) => { s.v += ((to - s.x) * k - s.v * c) * dt; s.x += s.v * dt; return s.x; };
