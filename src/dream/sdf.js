// Modelling clay: shapes are distances, so they melt into one another, and a net
// laid over the surface turns them into triangles.
const { hypot, abs, max, min, sqrt, floor } = Math;

// --- Shapes. Each one is a function (x, y, z) => how far away it is, negative inside --------------------------
export const ball = ([a, b, c], r) => (x, y, z) => hypot(x - a, y - b, z - c) - r;
export const egg = ([a, b, c], [p, q, r]) => (x, y, z) => { const X = x - a, Y = y - b, Z = z - c, k = hypot(X / p, Y / q, Z / r), g = hypot(X / (p * p), Y / (q * q), Z / (r * r)); return g < 1e-9 ? -min(p, q, r) : (k * (k - 1)) / g; };
/** From one point to another, as thick as you like at either end. */
export const limb = ([ax, ay, az], [bx, by, bz], r0, r1 = r0) => {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-9;
  return (x, y, z) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L)); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r0 - (r1 - r0) * t; };
};
/** A string of beads, for tails, scarves and roots: [x, y, z, r] each. */
export const rope = (pts, k = 0.02) => { const list = pts.slice(1).map((p, i) => limb(pts[i], p, pts[i][3], p[3])); return list.length === 1 ? list[0] : melt(k, ...list); };
export const box = ([a, b, c], [p, q, r], e = 0) => (x, y, z) => { const X = abs(x - a) - p + e, Y = abs(y - b) - q + e, Z = abs(z - c) - r + e; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - e; };
/** Lying flat, like a wreath on a table. */
export const ring = ([a, b, c], R, r, [sx, sz] = [1, 1]) => (x, y, z) => { const X = (x - a) / sx, Z = (z - c) / sz; return hypot(hypot(X, Z) - R, y - b) - r; };
/** Standing up; r1 is how wide it is at the top. */
export const drum = ([a, b, c], h, r0, r1 = r0, e = 0.01) => (x, y, z) => { const t = max(0, min(1, (y - b + h) / (2 * h))), X = hypot(x - a, z - c) - (r0 + (r1 - r0) * t) + e, Y = abs(y - b) - h + e; return hypot(max(X, 0), max(Y, 0)) + min(max(X, Y), 0) - e; };
/** Everything on one side of a wall. */
export const wall = ([a, b, c], n) => { const k = hypot(...n); return (x, y, z) => ((x - a) * n[0] + (y - b) * n[1] + (z - c) * n[2]) / k; };

// --- Putting them together --------------------------------------------------------------------------------------
export const both = (...f) => (x, y, z) => { let d = Infinity; for (const q of f) { const v = q(x, y, z); if (v < d) d = v; } return d; };
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
/** Like both, but where they meet they flow together. */
export const melt = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const cut = (f, ...g) => (x, y, z) => { let d = f(x, y, z); for (const q of g) d = max(d, -q(x, y, z)); return d; };
export const carve = (k, f, ...g) => (x, y, z) => { let d = f(x, y, z); for (const q of g) d = smax(d, -q(x, y, z), k); return d; };
export const common = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = k ? smax(d, f[i](x, y, z), k) : max(d, f[i](x, y, z)); return d; };
export const twins = (f) => (x, y, z) => f(abs(x), y, z);
export const flip = (f) => (x, y, z) => f(-x, y, z);
export const shell = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
/** bumps: (x, y, z) => how much further out the surface is there. */
export const rough = (f, bumps) => (x, y, z) => { const d = f(x, y, z); return abs(d) > 0.25 ? d : d - bumps(x, y, z); };
/** Moved by p after a turn q (a quaternion). */
export const placed = (f, p, q = [0, 0, 0, 1]) => {
  const [X, Y, Z, W] = [-q[0], -q[1], -q[2], q[3]];
  return (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; const a = 2 * (Y * z - Z * y), b = 2 * (Z * x - X * z), c = 2 * (X * y - Y * x); return f(x + W * a + Y * c - Z * b, y + W * b + Z * a - X * c, z + W * c + X * b - Y * a); };
};

// --- The net ------------------------------------------------------------------------------------------------------
/**
 * One skin: box from `lo` to `hi`, mesh width h. paint(x, y, z, n) gives
 * [r, g, b] from 0 to 255; look: [gloss, glow, fuzz] from 0 to 1; near: everything
 * that may stand in the light; bones(x, y, z) gives [[bone, weight], ...].
 */
export function net(f, lo, hi, h, { paint = () => [255, 255, 255], look = [0, 0, 0], near = f, bones = null, reach = 0.16 } = {}) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, g = new Float32Array(nx * ny * nz);
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let a = 0; a < nx; a++, i++) g[i] = f(lo[0] + a * h, lo[1] + j * h, lo[2] + k * h);
  const at = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], SX = 1, SY = nx, SZ = nx * ny, C = [0, SX, SY, SX + SY, SZ, SX + SZ, SY + SZ, SX + SY + SZ];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let a = 0; a < nx - 1; a++) {
    const i = a + j * nx + k * SZ; let m = 0; for (let c = 0; c < 8; c++) if (g[i + C[c]] < 0) m |= 1 << c;
    if (m === 0 || m === 255) continue;
    let n = 0, x = 0, y = 0, z = 0;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) { if (c & b) continue; const u = g[i + C[c]], v = g[i + C[c | b]]; if (u < 0 === v < 0) continue; const t = u / (u - v); x += (c & 1) + (b === 1 ? t : 0); y += ((c >> 1) & 1) + (b === 2 ? t : 0); z += ((c >> 2) & 1) + (b === 4 ? t : 0); n++; }
    at[i] = P.length / 3; P.push(lo[0] + (a + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let a = 1; a < nx - 1; a++) {
    const i = a + j * nx + k * SZ, u = g[i] < 0;
    if (u !== g[i + SX] < 0) quad(at[i - SY - SZ], at[i - SZ], at[i], at[i - SY], u);
    if (u !== g[i + SY] < 0) quad(at[i - SX - SZ], at[i - SX], at[i], at[i - SZ], u);
    if (u !== g[i + SZ] < 0) quad(at[i - SX - SY], at[i - SY], at[i], at[i - SX], u);
  }
  const n = P.length / 3, pos = new Float32Array(P), nrm = new Float32Array(n * 3), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), bone = bones && new Uint8Array(n * 4), load = bones && new Uint8Array(n * 4), e = h * 0.35;
  const slope = (x, y, z) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (let r = 0; r < 2; r++) { const [a, b, c] = slope(x, y, z), d = max(-h, min(h, f(x, y, z))) * 0.9; x -= a * d; y -= b * d; z -= c * d; }
    const N = slope(x, y, z);
    pos.set([x, y, z], i * 3); nrm.set(N, i * 3);
    // How much of the sky a point sees: walk outwards and look how far everything else is
    let o = 0, w = 1; for (let s = 1; s < 6; s++) { const d = (reach * s) / 5; o += (d - min(d, max(-0.02, near(x + N[0] * d, y + N[1] * d, z + N[2] * d)))) * w; w *= 0.72; }
    const [r, gg, b, gl, lu, fu] = paint(x, y, z, N);
    col.set([r, gg, b, Math.round(255 * max(0.12, min(1, 1 - (o / reach) * 1.05)))], i * 4); mat.set([(gl ?? look[0]) * 255, (lu ?? look[1]) * 255, (fu ?? look[2]) * 255, 0], i * 4);
    if (bones) { const q = bones(x, y, z).filter((v) => v[1] > 0.004).sort((u, v) => v[1] - u[1]).slice(0, 4), t = q.reduce((s, v) => s + v[1], 0) || 1; let left = 255; q.forEach(([id, v], c) => { const u = c === q.length - 1 ? left : Math.round((v / t) * 255); bone[i * 4 + c] = id; load[i * 4 + c] = max(0, u); left -= u; }); }
  }
  return { pos, nrm, col, mat, bone, load, idx: new Uint32Array(I) };
}

/** Several skins in one. */
export function weld(list) {
  const n = list.reduce((s, m) => s + m.pos.length / 3, 0), t = list.reduce((s, m) => s + m.idx.length, 0), b = list.some((m) => m.bone), o = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), col: new Uint8Array(n * 4), mat: new Uint8Array(n * 4), bone: b ? new Uint8Array(n * 4) : null, load: b ? new Uint8Array(n * 4) : null, idx: new Uint32Array(t) };
  let v = 0, i = 0;
  for (const m of list) { o.pos.set(m.pos, v * 3); o.nrm.set(m.nrm, v * 3); o.col.set(m.col, v * 4); o.mat.set(m.mat, v * 4); if (b && m.bone) { o.bone.set(m.bone, v * 4); o.load.set(m.load, v * 4); } for (let k = 0; k < m.idx.length; k++) o.idx[i + k] = m.idx[k] + v; v += m.pos.length / 3; i += m.idx.length; }
  return o;
}
/** Ready for the graphics card: 24 bytes a corner, 32 with bones. */
export function pack(m) {
  const n = m.pos.length / 3, S = m.bone ? 32 : 24, buf = new ArrayBuffer(n * S), F = new Float32Array(buf), B = new Uint8Array(buf), N = new Int8Array(buf), q = (v) => Math.round(max(-1, min(1, v)) * 127);
  for (let i = 0; i < n; i++) {
    const f = (i * S) / 4, b = i * S; F[f] = m.pos[i * 3]; F[f + 1] = m.pos[i * 3 + 1]; F[f + 2] = m.pos[i * 3 + 2];
    N[b + 12] = q(m.nrm[i * 3]); N[b + 13] = q(m.nrm[i * 3 + 1]); N[b + 14] = q(m.nrm[i * 3 + 2]); N[b + 15] = 0;
    for (let c = 0; c < 4; c++) { B[b + 16 + c] = m.col[i * 4 + c]; B[b + 20 + c] = m.mat[i * 4 + c]; if (m.bone) { B[b + 24 + c] = m.bone[i * 4 + c]; B[b + 28 + c] = m.load[i * 4 + c]; } }
  }
  return { verts: buf, idx: n > 65535 ? m.idx : new Uint16Array(m.idx), stride: S, n, tris: m.idx.length / 3, wide: n > 65535 };
}
export const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
