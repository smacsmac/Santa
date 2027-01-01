// Everybody in the dream, modelled in clay. Only used by the background worker.
import { ball, egg, limb, rope, box, ring, drum, wall, both, melt, cut, carve, common, twins, rough, placed, smin, net, weld, pack, rgb } from './sdf.js';
import { noise3, qeuler, norm, mad, clamp, step, mix3, sub, len, TAU } from './math.js';
import { B } from './rig.js';
import { SANTA, PENGUIN, CRACKER, BIG } from './spec.js';

const C = { red: 0xe03842, deep: 0xb02036, fur: 0xeef0fa, mint: 0x8fe3c4, pale: 0xc8f6e4, gold: 0xffc63e, boot: 0x3a3d56, black: 0x241c2a, skin: 0xffdcc4, pink: 0xff9298, nose: 0xff8688, dark: 0x1a1020, white: 0xffffff, snow: 0xf6f7ff, steel: 0x9aa4bc, hide: 0x6a4030 };
const mixc = (a, b, t) => mix3(rgb(a), rgb(b), clamp(t));
const plain = (c) => { const v = rgb(c); return () => v; };
/** Wool: small soft lumps. */
const fluff = (f, a = 0.012, s = 22) => rough(f, (x, y, z) => a * (noise3(x * s, y * s, z * s) - 0.4) * 2);
const solid = (b) => () => [[b, 1]];
/** Bones along a string of beads, each one taking over from the last. */
const strung = (stops) => (x, y, z) => { // stops: [bone, point]
  let best = 0, d0 = 1e9, t0 = 0;
  for (let i = 0; i < stops.length - 1; i++) { const a = stops[i][1], b = stops[i + 1][1], u = sub(b, a), t = clamp(((x - a[0]) * u[0] + (y - a[1]) * u[1] + (z - a[2]) * u[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2)), d = len(sub([x, y, z], mad(a, u, t))); if (d < d0) { d0 = d; best = i; t0 = t; } }
  const k = step(0, 1, t0); return [[stops[best][0], 1 - k], [stops[best + 1][0], k]];
};
/** A five-pointed star, lying in the plane z = 0. */
const star = (r, t, e = 0.006) => (x, y, z) => { const a = Math.atan2(x, y), k = (Math.PI * 2) / 5, s = Math.abs(((a + 20 * Math.PI + k / 2) % k) - k / 2), q = Math.hypot(x, y), px = Math.sin(s) * q, py = Math.cos(s) * q, ix = Math.sin(k / 2) * r * 0.52, iy = Math.cos(k / 2) * r * 0.52, nx = r - iy, ny = ix, n = Math.hypot(nx, ny), d = (px * nx + (py - r) * ny) / n; return Math.max(d, Math.abs(z) - t * clamp(1.15 - q / r, 0.15, 1)) - e; };

/** Arms, legs, sleeves, boots: alike for everybody who wears a coat. */
function limbs(s, o) {
  const k = s.k, L = [], d = norm(s.out), a = s.arm, e = mad(a, d, s.upper), w = mad(e, d, s.fore), h = s.hip, n = [h[0], h[1] - s.thigh, h[2]], t = [h[0], n[1] - s.shin, h[2]], r = o.thick ?? 1;
  const sleeve = melt(0.03 * k, limb(a, e, 0.088 * k * r, 0.078 * k * r), limb(e, w, 0.078 * k * r, 0.07 * k * r)), cuff = limb(mad(w, d, -0.03 * k), mad(w, d, 0.008 * k), 0.074 * k * r), fist = mad(w, d, 0.062 * k), mitt = melt(0.03 * k, egg(fist, [0.072 * k, 0.076 * k, 0.072 * k]), limb(mad(fist, d, -0.02 * k), [fist[0] - 0.01 * k, fist[1] + 0.03 * k, fist[2] + 0.066 * k], 0.03 * k));
  const thigh = limb(h, n, 0.1 * k * r, 0.085 * k * r), shin = limb(n, t, 0.085 * k * r, 0.07 * k * r), boot = melt(0.04 * k, limb([t[0], t[1] + 0.12 * k, t[2]], t, 0.082 * k, 0.082 * k), egg([t[0], t[1] - 0.012 * k, t[2] + 0.05 * k], [0.083 * k, 0.062 * k, 0.13 * k])), top = ring([t[0], t[1] + 0.135 * k, t[2]], 0.062 * k, 0.034 * k);
  for (const [c, g] of [['L', (f) => f], ['R', (f) => (x, y, z) => f(-x, y, z)]]) {
    const m = c === 'L' ? 1 : -1, X = (b) => (m > 0 ? b : [-b[1], b[1], b[2]]), box6 = (p, q) => (m > 0 ? [p, q] : [[-q[0], p[1], p[2]], [-p[0], q[1], q[2]]]), A = B[`arm${c}`], F = B[`fore${c}`], H = B[`hand${c}`], T = B[`thigh${c}`], S = B[`shin${c}`], O = B[`foot${c}`];
    const reach = (x, y, z) => { const v = sub([x * m, y, z], a), u = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; return u; }, arm = (x, y, z) => { const u = reach(x, y, z), q = step(s.upper - 0.05 * k, s.upper + 0.05 * k, u), c0 = 1 - step(-0.06 * k, 0.05 * k, u); return [[B.chest, c0 * 0.8], [A, (1 - q) * (1 - c0 * 0.8)], [F, q * (1 - c0 * 0.8)]]; };
    const leg = (x, y) => { const q = step(n[1] + 0.05 * k, n[1] - 0.05 * k, y), c0 = step(h[1] - 0.02 * k, h[1] + 0.07 * k, y); return [[B.hips, c0], [T, (1 - q) * (1 - c0)], [S, q * (1 - c0)]]; };
    const lo = [0.02 * k, 0, -0.16 * k], hi = [0.62 * k, 1 * k, 0.24 * k];
    L.push({ f: g(sleeve), box: box6([a[0] - 0.12 * k, w[1] - 0.1 * k, -0.13 * k], [w[0] + 0.1 * k, a[1] + 0.12 * k, 0.14 * k]), paint: plain(o.coat), look: [0.08, 0, 0.5], bones: arm, deep: -0.05 * k });
    L.push({ f: fluff(g(cuff), 0.012 * k, 24 / k), box: box6([w[0] - 0.14 * k, w[1] - 0.12 * k, -0.12 * k], [w[0] + 0.12 * k, w[1] + 0.14 * k, 0.13 * k]), paint: plain(o.trim), look: [0, 0, 1], bones: solid(F) });
    L.push({ f: g(mitt), box: box6([w[0] - 0.08 * k, w[1] - 0.18 * k, -0.11 * k], [w[0] + 0.18 * k, w[1] + 0.1 * k, 0.17 * k]), paint: plain(o.glove), look: [0.1, 0, 0.5], bones: solid(H) });
    L.push({ f: g(melt(0.03 * k, thigh, shin)), box: box6([h[0] - 0.13 * k, t[1] - 0.02 * k, -0.13 * k], [h[0] + 0.13 * k, h[1] + 0.12 * k, 0.13 * k]), paint: plain(o.legs), look: [0.05, 0, 0.4], bones: leg, deep: -0.05 * k });
    L.push({ f: common(0.008 * k, g(boot), wall([0, t[1] - s.ankle + 0.004 * k, 0], [0, -1, 0])), box: box6([h[0] - 0.12 * k, t[1] - s.ankle - 0.02 * k, -0.13 * k], [h[0] + 0.12 * k, t[1] + 0.23 * k, 0.22 * k]), paint: plain(o.boot), look: [0.55, 0, 0.1], bones: (x, y) => { const q = step(t[1] + 0.02 * k, t[1] + 0.1 * k, y); return [[O, 1 - q], [S, q]]; }, deep: -0.04 * k });
    if (o.trim) L.push({ f: fluff(g(top), 0.01 * k, 24 / k), box: box6([h[0] - 0.13 * k, t[1] + 0.07 * k, -0.13 * k], [h[0] + 0.13 * k, t[1] + 0.2 * k, 0.13 * k]), paint: plain(o.trim), look: [0, 0, 1], bones: solid(S) });
  }
  return L;
}
/** Skins over clay. Every part casts its shade on the others, and whatever is buried inside another part is left out, except behind the eyes: they close. */
function fire(parts, h) {
  const clay = (skip) => (x, y, z) => { let d = 1e9; for (const p of parts) { if (p === skip || p.winks) continue; const [a, b] = p.box; if (x < a[0] - 0.1 || y < a[1] - 0.1 || z < a[2] - 0.1 || x > b[0] + 0.1 || y > b[1] + 0.1 || z > b[2] + 0.1) continue; const v = p.f(x, y, z); if (v < d) d = v; } return d > 1e8 ? 0.2 : d; }, near = clay(null);
  const all = parts.map((p) => {
    const m = net(p.f, p.box[0], p.box[1], p.h ?? h, { ...p, near: p.near ?? near }), n = m.pos.length / 3, f = clay(p), deep = p.deep ?? -0.014, lost = new Uint8Array(n), at = new Int32Array(n).fill(-1), I = [];
    for (let i = 0; i < n; i++) lost[i] = f(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]) < deep ? 1 : 0;
    let k = 0; for (let i = 0; i < m.idx.length; i += 3) { const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; if (t.every((v) => lost[v])) continue; for (const v of t) { if (at[v] < 0) at[v] = k++; I.push(at[v]); } }
    const o = { pos: new Float32Array(k * 3), nrm: new Float32Array(k * 3), idx: new Uint32Array(I) }; for (const c of ['col', 'mat', 'bone', 'load']) o[c] = m[c] && new Uint8Array(k * 4);
    for (let i = 0; i < n; i++) { const q = at[i]; if (q < 0) continue; for (let c = 0; c < 3; c++) { o.pos[q * 3 + c] = m.pos[i * 3 + c]; o.nrm[q * 3 + c] = m.nrm[i * 3 + c]; } for (const c of ['col', 'mat', 'bone', 'load']) if (m[c]) for (let j = 0; j < 4; j++) o[c][q * 4 + j] = m[c][i * 4 + j]; }
    return o;
  });
  return weld(all);
}

export function santa(h = 0.027) {
  const s = SANTA, L = limbs(s, { coat: C.red, trim: C.fur, glove: C.mint, legs: C.deep, boot: C.boot });
  const add = (f, lo, hi, paint, look, bones, o = {}) => L.push({ f, box: [lo, hi], paint, look, bones, ...o }), head = solid(B.head);
  // --- The coat: a round belly, a white hem, a belt with a buckle -----------------------------------------------
  const skirt = drum([0, 0.47, 0], 0.11, 0.3, 0.27, 0.04), coat = melt(0.09, egg([0, 0.575, 0.025], [0.288, 0.222, 0.268]), egg([0, 0.755, -0.005], [0.212, 0.15, 0.178]), skirt);
  const torso = (x, y, z) => { // the hem follows the legs, a little
    const up = step(0.52, 0.64, y), top = step(0.64, 0.76, y), low = step(0.5, 0.36, y) * 0.5, l = step(-0.12, 0.12, x); return [[B.chest, top], [B.spine, up - top], [B.hips, (1 - up) * (1 - low)], [B.thighL, (1 - up) * low * l], [B.thighR, (1 - up) * low * (1 - l)]]; };
  add(carve(0.02, coat, egg([0, 0.33, 0], [0.25, 0.09, 0.23])), [-0.36, 0.33, -0.36], [0.36, 0.95, 0.36], (x, y, z) => mixc(C.red, C.deep, 0.35 * step(0.55, 0.36, y)), [0.06, 0, 0.55], torso);
  add(fluff(ring([0, 0.372, 0], 0.29, 0.045), 0.015, 20), [-0.38, 0.3, -0.38], [0.38, 0.45, 0.38], plain(C.fur), [0, 0, 1], torso, { h: 0.022 });
  add(fluff(common(0.014, (x, y, z) => coat(x, y, z) - 0.02, (x, y, z) => Math.abs(x) - 0.034, wall([0, 0.4, 0.05], [0, 0, -1])), 0.01, 24), [-0.07, 0.38, 0.04], [0.07, 0.86, 0.36], plain(C.fur), [0, 0, 1], torso, { h: 0.0185 });
  add(common(0.012, (x, y, z) => coat(x, y, z) - 0.018, (x, y) => Math.abs(y - 0.53) - 0.037), [-0.34, 0.47, -0.32], [0.34, 0.59, 0.35], plain(C.black), [0.5, 0, 0], torso, { h: 0.0165 });
  add(carve(0.006, box([0, 0.53, 0.308], [0.07, 0.058, 0.024], 0.016), box([0, 0.53, 0.33], [0.038, 0.028, 0.05], 0.008)), [-0.09, 0.45, 0.26], [0.09, 0.61, 0.36], plain(C.gold), [1, 0.04, 0], torso, { h: 0.0125 });
  add(fluff(ring([0, 0.865, 0.005], 0.135, 0.062, [1.1, 1]), 0.014, 20), [-0.25, 0.78, -0.24], [0.25, 0.96, 0.24], plain(C.fur), [0, 0, 1], solid(B.chest));
  // --- The head --------------------------------------------------------------------------------------------------------
  const skull = melt(0.04, egg([0, 1.1, 0.015], [0.268, 0.235, 0.25]), twins(egg([0.262, 1.1, 0.0], [0.045, 0.055, 0.035])));
  add(common(0, skull, wall([0, 1.27, 0], [0, 1, 0]), wall([0, 1.1, -0.06], [0, 0, -1])), [-0.34, 0.9, -0.1], [0.34, 1.3, 0.3], (x, y, z) => { const a = Math.hypot((Math.abs(x) - 0.172) / 0.062, (y - 1.045) / 0.046); return mixc(C.skin, C.pink, z > 0 ? 0.8 * step(1.25, 0.35, a) : 0); }, [0.05, 0, 0.45], head, { h: 0.016 });
  add(ball([0, 1.066, 0.272], 0.046), [-0.07, 1, 0.2], [0.07, 1.13, 0.34], (x, y, z, n) => mixc(C.nose, C.skin, 0.25 * step(0.3, -0.6, n[1])), [0.45, 0, 0.35], head, { h: 0.0125 });
  // Eyes: large and dark, with two lights in each
  for (const [c, m] of [['L', 1], ['R', -1]]) {
    const E = B[`eye${c}`]; add(egg([m * 0.103, 1.112, 0.238], [0.046, 0.06, 0.024]), [m * 0.103 - 0.06, 1.04, 0.2], [m * 0.103 + 0.06, 1.185, 0.275], plain(C.dark), [1, 0, 0], solid(E), { h: 0.0105, near: () => 1, winks: true });
    add(both(egg([m * 0.103 + 0.014, 1.136, 0.2535], [0.0175, 0.0195, 0.011]), egg([m * 0.103 - 0.016, 1.088, 0.2535], [0.0095, 0.0105, 0.008])), [m * 0.103 - 0.04, 1.07, 0.235], [m * 0.103 + 0.045, 1.165, 0.275], plain(C.white), [0, 0.5, 0], solid(E), { h: 0.0065, near: () => 1, winks: true });
    add(fluff(rope([[m * 0.052, 1.19, 0.258, 0.014], [m * 0.1, 1.214, 0.248, 0.022], [m * 0.16, 1.208, 0.212, 0.013]]), 0.005, 40), [Math.min(m * 0.02, m * 0.2), 1.15, 0.16], [Math.max(m * 0.02, m * 0.2), 1.25, 0.3], plain(C.fur), [0, 0, 1], solid(B[`brow${c}`]), { h: 0.0105 });
  }
  // The beard: one big cloud in tufts, side-whiskers, and a moustache on top
  const wool = (x, y, z) => { const a = Math.atan2(x, z + 0.12) * 7.5, t = (1.12 - y) * 15; return 0.021 * (1 - 1.9 * Math.abs(Math.sin(a * 0.5 + Math.sin(t) * 0.35))) * step(1.16, 0.97, y) + 0.012 * (noise3(x * 15, y * 9, z * 15) - 0.5); };
  const beard = carve(0.02, rough(melt(0.06, egg([0, 0.98, 0.1], [0.245, 0.14, 0.17]), egg([0, 0.895, 0.15], [0.185, 0.125, 0.14]), ball([0, 0.8, 0.185], 0.055), twins(rope([[0.262, 1.2, 0.03, 0.045], [0.258, 1.09, 0.055, 0.06], [0.21, 1.0, 0.1, 0.085]], 0.05))), wool), egg([0, 0.972, 0.3], [0.05, 0.03, 0.05]));
  const chin = (x, y, z) => { const w = step(1.03, 0.88, y) * 0.85; return [[B.head, 1 - w], [B.beard, w]]; };
  add(beard, [-0.37, 0.7, -0.1], [0.37, 1.29, 0.35], (x, y, z, n) => mixc(C.snow, 0xb9c0e0, 0.75 * step(0.004, -0.018, wool(x, y, z))), [0, 0, 0.9], chin, { h: 0.0175 });
  const locks = (x, y, z) => 0.018 * (1 - 1.9 * Math.abs(Math.sin(Math.atan2(x, -z) * 4.2 + 0.4 * Math.sin(y * 22)))) * step(1.24, 1.08, y);
  add(rough(common(0.03, melt(0.05, egg([0, 1.1, -0.012], [0.287, 0.25, 0.262]), egg([0, 0.97, -0.07], [0.225, 0.12, 0.185])), wall([0, 1.1, 0.02], [0, 0.18, 1]), wall([0, 1.24, 0], [0, 1, 0])), locks), [-0.34, 0.82, -0.31], [0.34, 1.27, 0.09], (x, y, z) => mixc(C.snow, 0xb9c0e0, 0.75 * step(0.004, -0.016, locks(x, y, z))), [0, 0, 0.9], head, { h: 0.0195 });
  add(common(0.006, egg([0, 0.99, 0.262], [0.048, 0.046, 0.03]), wall([0, 0.992, 0], [0, 1, 0])), [-0.07, 0.92, 0.21], [0.07, 1.02, 0.32], (x, y) => mixc(0x8c2030, 0xff8088, step(0.968, 0.956, y)), [0.3, 0, 0], solid(B.mouth), { h: 0.0095, near: () => 1 });
  add(rough(twins(rope([[0.014, 1.036, 0.288, 0.029], [0.062, 1.022, 0.288, 0.04], [0.126, 1.022, 0.262, 0.035], [0.19, 1.06, 0.215, 0.013]], 0.035)), (x, y, z) => 0.005 * Math.sin(Math.abs(x) * 95 + y * 60)), [-0.23, 0.95, 0.17], [0.23, 1.09, 0.35], plain(C.snow), [0, 0, 1], head, { h: 0.0125 });
  // --- The hat -----------------------------------------------------------------------------------------------------------
  const tilt = qeuler(-9, 0, 3), band = placed(ring([0, 0, 0], 0.252, 0.066, [1.04, 1]), [0, 1.258, -0.008], tilt), tail = [[0, 1.33, -0.02, 0.215], [0.05, 1.45, -0.05, 0.17], [0.19, 1.5, -0.09, 0.115], [0.31, 1.38, -0.12, 0.072], [0.345, 1.27, -0.12, 0.052]];
  const fold = (x, y, z) => 0.006 * Math.sin(x * 26 + y * 9) * step(1.36, 1.46, y), crown = rough(common(0.02, melt(0.06, egg([0, 1.3, -0.01], [0.262, 0.2, 0.25]), rope(tail, 0.07)), wall([0, 1.2, 0], [0, -1, 0])), fold), chain = strung([[B.head, [0, 1.32, 0]], [B.hat1, [0.07, 1.46, -0.05]], [B.hat2, [0.2, 1.49, -0.09]], [B.hat3, [0.32, 1.36, -0.12]]]);
  add(crown, [-0.31, 1.18, -0.33], [0.46, 1.66, 0.29], (x, y, z, n) => mixc(C.red, C.deep, 0.25 * step(0.2, -0.7, n[1])), [0.06, 0, 0.55], chain);
  add(fluff(band, 0.016, 19), [-0.37, 1.13, -0.37], [0.37, 1.4, 0.36], plain(C.fur), [0, 0, 1], head, { h: 0.0205 });
  add(fluff(ball([0.358, 1.2, -0.12], 0.078), 0.017, 21), [0.25, 1.09, -0.23], [0.47, 1.31, -0.01], plain(C.fur), [0, 0, 1], solid(B.hat3), { h: 0.0185 });
  add(placed(star(0.075, 0.03), [-0.02, 1.402, 0.226], qeuler(-24, -3, 8)), [-0.13, 1.3, 0.14], [0.09, 1.5, 0.3], plain(C.gold), [1, 0.12, 0], head, { h: 0.0085 });
  // --- The jetpack: a little rocket ------------------------------------------------------------------------------------------
  const P = solid(B.pack), z0 = -0.335, hull = melt(0.02, egg([0, 0.7, z0], [0.142, 0.27, 0.142]), drum([0, 0.66, z0], 0.15, 0.12, 0.138, 0.03)), low = wall([0, 0.535, 0], [0, -1, 0]), seam = (x, y, z) => hull(x, y, z);
  add(common(0.008, hull, low, wall([0, 0.845, 0], [0, 1, 0])), [-0.18, 0.5, z0 - 0.18], [0.18, 0.88, z0 + 0.18], (x, y, z) => (Math.abs(y - 0.6) < 0.007 || Math.abs(y - 0.79) < 0.007 ? rgb(0x5cb89c) : mixc(C.mint, C.pale, step(0.62, 0.84, y))), [0.75, 0, 0.1], P, { h: 0.0155 });
  add(common(0.006, (x, y, z) => hull(x, y, z) - 0.004, wall([0, 0.86, 0], [0, -1, 0])), [-0.15, 0.84, z0 - 0.15], [0.15, 1.0, z0 + 0.15], plain(C.red), [0.8, 0, 0], P, { h: 0.0155 });
  add(both(ring([0, 0.852, z0], 0.122, 0.013), ring([0, 0.54, z0], 0.108, 0.018), ball([0, 0.985, z0], 0.026)), [-0.16, 0.5, z0 - 0.16], [0.16, 1.03, z0 + 0.16], plain(C.gold), [1, 0.03, 0], P, { h: 0.0115 });
  add(placed(carve(0.004, drum([0, 0, 0], 0.016, 0.062, 0.056, 0.01), drum([0, 0.02, 0], 0.016, 0.04, 0.04, 0.004)), [0, 0.715, z0 - 0.143], qeuler(-90, 0, 0)), [-0.08, 0.63, z0 - 0.19], [0.08, 0.8, z0 - 0.1], plain(C.gold), [1, 0.03, 0], P, { h: 0.0095 });
  add(egg([0, 0.715, z0 - 0.138], [0.045, 0.045, 0.014]), [-0.06, 0.65, z0 - 0.17], [0.06, 0.78, z0 - 0.11], plain(0x58c8ff), [1, 0.55, 0], P, { h: 0.0095, near: () => 1 });
  const fin = (x, y, z) => { const u = Math.abs(x) - 0.1, v = y - 0.57, d = Math.max(-u, v * 0.8 + u * 0.75 - 0.075, -v - 0.11 + u * 0.1, u - 0.12); return Math.max(d, Math.abs(z - z0 + 0.02) - 0.014) - 0.01; };
  add(fin, [-0.27, 0.42, z0 - 0.07], [0.27, 0.72, z0 + 0.04], plain(C.red), [0.7, 0, 0], P, { h: 0.0125 });
  add(carve(0.006, drum([0, 0.495, z0], 0.045, 0.098, 0.07, 0.01), drum([0, 0.46, z0], 0.03, 0.08, 0.06, 0.004)), [-0.12, 0.43, z0 - 0.12], [0.12, 0.56, z0 + 0.12], plain(0x444a68), [0.8, 0, 0], P, { h: 0.0115 });
  add(box([0, 0.7, -0.19], [0.085, 0.09, 0.05], 0.02), [-0.11, 0.58, -0.27], [0.11, 0.82, -0.12], plain(0x444a68), [0.5, 0, 0], P);
  // Straps over the shoulders
  add(common(0.008, (x, y, z) => coat(x, y, z) - 0.02, (x) => Math.abs(Math.abs(x) - 0.125) - 0.024, wall([0, 0.58, 0], [0, -1, 0])), [-0.18, 0.56, -0.24], [0.18, 0.95, 0.31], plain(C.hide), [0.3, 0, 0], torso, { h: 0.0125 });
  return fire(L, h);
}

// --- The little thieves ------------------------------------------------------------------------------------------------------
export function penguin(o = {}, h = 0.026) {
  const s = PENGUIN, L = [], add = (f, lo, hi, paint, look, bones, e = {}) => L.push({ f, box: [lo, hi], paint, look, bones, ...e }), head = solid(B.head), INK = o.ink ?? 0x2b3358, DEEP = o.deep ?? 0x1c2240, SNOW = 0xf4f5fc, ORANGE = 0xffa030, RED = o.cloth ?? 0xe03c4c;
  const body = melt(0.08, egg([0, 0.42, 0], [0.275, 0.32, 0.255]), egg([0, 0.9, 0], [0.235, 0.215, 0.215])), trunk = (x, y, z) => { const a = step(0.28, 0.42, y), b = step(0.62, 0.78, y); return [[B.hips, 1 - a], [B.chest, a - b], [B.head, b]]; };
  const face = (x, y, z) => { const e = Math.min(Math.hypot((Math.abs(x) - 0.085) / 0.1, (y - 0.945) / 0.115), Math.hypot(x / 0.13, (y - 0.865) / 0.1)), b = Math.hypot(x / 0.21, (y - 0.38) / 0.29); return z > 0.02 ? Math.max(step(1.03, 0.97, e), step(1.03, 0.97, b)) : 0; };
  add(body, [-0.33, 0.06, -0.31], [0.33, 1.15, 0.31], (x, y, z) => { const w = face(x, y, z), c = Math.hypot((Math.abs(x) - 0.155) / 0.045, (y - 0.875) / 0.035); return mix3(mixc(INK, DEEP, step(0.5, -0.4, z * 3)), mixc(SNOW, 0xffa0b0, 0.75 * step(1.2, 0.4, c)), w); }, [0.35, 0, 0.35], trunk, { h: 0.022 });
  add(placed(egg([0, 0, 0], [0.055, 0.032, 0.075]), [0, 0.875, 0.235], qeuler(8, 0, 0)), [-0.08, 0.82, 0.14], [0.08, 0.93, 0.34], plain(ORANGE), [0.5, 0, 0.1], head, { h: 0.0125 }); add(egg([0, 0.848, 0.22], [0.038, 0.016, 0.045]), [-0.06, 0.82, 0.15], [0.06, 0.875, 0.29], plain(0xe07818), [0.4, 0, 0.1], solid(B.mouth), { h: 0.0105 });
  for (const [c, m] of [['L', 1], ['R', -1]]) {
    const E = solid(B[`eye${c}`]); add(egg([m * 0.088, 0.945, 0.198], [0.032, 0.045, 0.02]), [m * 0.088 - 0.045, 0.88, 0.165], [m * 0.088 + 0.045, 1.01, 0.235], plain(C.dark), [1, 0, 0], E, { h: 0.0095, near: () => 1, winks: true }); add(both(egg([m * 0.088 + 0.011, 0.963, 0.213], [0.0125, 0.0135, 0.008]), egg([m * 0.088 - 0.012, 0.926, 0.212], [0.007, 0.0075, 0.006])), [m * 0.088 - 0.03, 0.91, 0.195], [m * 0.088 + 0.035, 0.985, 0.235], plain(C.white), [0, 0.5, 0], E, { h: 0.0055, near: () => 1, winks: true });
    add(rope([[m * 0.045, 1.02, 0.208, 0.009], [m * 0.088, 1.035, 0.2, 0.013], [m * 0.13, 1.025, 0.178, 0.008]]), [Math.min(m * 0.02, m * 0.16), 0.99, 0.13], [Math.max(m * 0.02, m * 0.16), 1.06, 0.24], plain(DEEP), [0.1, 0, 0.3], solid(B[`brow${c}`]), { h: 0.0085 });
    // Flippers and feet
    const d = norm([s.out[0] * m, s.out[1], s.out[2]]), a = [s.arm[0] * m, s.arm[1], s.arm[2]], e = mad(a, d, s.upper), w = mad(e, d, s.fore), tip = mad(w, d, 0.06), A = B[`arm${c}`], Fo = B[`fore${c}`], H = B[`hand${c}`], arm = strung([[B.chest, mad(a, d, -0.05)], [A, mad(a, d, 0.04)], [Fo, mad(e, d, 0.02)], [H, w]]); add((x, y, z) => limbFlat(x, y, z, a, tip), [Math.min(a[0], tip[0]) - 0.1, tip[1] - 0.09, -0.1], [Math.max(a[0], tip[0]) + 0.1, a[1] + 0.1, 0.1], plain(INK), [0.35, 0, 0.35], arm, { deep: -0.05 });
    const t = [m * 0.1, 0.05, 0], toe = (q) => limb([t[0], 0.035, 0], [t[0] + q * 0.055, 0.028, 0.115], 0.036, 0.032); add(common(0.01, melt(0.03, egg([t[0], 0.05, 0.03], [0.07, 0.045, 0.09]), toe(-1), toe(0), toe(1)), wall([0, 0.004, 0], [0, -1, 0])), [t[0] - 0.13, -0.01, -0.09], [t[0] + 0.13, 0.11, 0.18], plain(ORANGE), [0.4, 0, 0.1], solid(B[`foot${c}`]), { h: 0.016, deep: -0.03 }); add(limb([t[0], 0.06, 0], [t[0], 0.24, 0], 0.04, 0.05), [t[0] - 0.07, 0.03, -0.07], [t[0] + 0.07, 0.3, 0.07], plain(0xe08820), [0.3, 0, 0.2], (x, y) => { const q = step(0.1, 0.19, y); return [[B[`shin${c}`], 1 - q], [B[`thigh${c}`], q]]; }, { deep: -0.03 });
  }
  add(egg([0, 0.24, -0.245], [0.07, 0.04, 0.09]), [-0.1, 0.17, -0.37], [0.1, 0.31, -0.13], plain(DEEP), [0.3, 0, 0.3], solid(B.tail));
  // A scarf round the head, tied at the back
  const cloth = common(0.01, (x, y, z) => body(x, y, z) - 0.02, wall([0, 1.0, 0.02], norm([0.05, -1, 0.28]))), dots = (x, y, z) => { const u = Math.atan2(x, z) * 3.1, v = y * 15 + (Math.floor(u) % 2 ? 0.5 : 0); return Math.hypot(u - Math.floor(u) - 0.5, v - Math.floor(v) - 0.5) < 0.24; };
  add(cloth, [-0.3, 0.95, -0.28], [0.3, 1.2, 0.27], (x, y, z) => rgb(dots(x, y, z) ? 0xfff4e8 : RED), [0.08, 0, 0.45], head, { h: 0.0185 }); add(melt(0.02, ball([0.13, 1.06, -0.185], 0.042), rope([[0.14, 1.07, -0.19, 0.03], [0.2, 1.05, -0.25, 0.04], [0.25, 0.94, -0.28, 0.022]]), rope([[0.13, 1.05, -0.2, 0.028], [0.13, 0.98, -0.27, 0.036], [0.14, 0.88, -0.28, 0.02]])), [0.06, 0.84, -0.34], [0.31, 1.13, -0.12], plain(RED), [0.08, 0, 0.45], strung([[B.head, [0.13, 1.08, -0.18]], [B.hat1, [0.16, 1.03, -0.22]], [B.hat2, [0.2, 0.96, -0.26]], [B.hat3, [0.22, 0.88, -0.28]]]));
  // A stick of candy to fight with
  const d = norm([-s.out[0], s.out[1], s.out[2]]), w = mad(mad([-s.arm[0], s.arm[1], s.arm[2]], d, s.upper + s.fore), d, 0.05), z = norm([0, 0, 1]), g = (u, v) => [w[0] + z[0] * v, w[1] + u, w[2] + z[2] * v], path = [g(0, -0.16), g(0, 0.4), g(0.05, 0.53), g(0.14, 0.58), g(0.22, 0.53), g(0.24, 0.42)].map((p) => [...p, 0.033]);
  if (o.stick !== false) add(rope(path, 0.01), [w[0] - 0.06, w[1] - 0.06, w[2] - 0.22], [w[0] + 0.06, w[1] + 0.3, w[2] + 0.66], (x, y, q) => { const u = q - w[2] + (y - w[1]) * 0.7 + Math.atan2(x - w[0], y - w[1]) * 0.016; return rgb((((u * 9) % 1) + 1) % 1 < 0.5 ? 0xf03048 : 0xfff8f4); }, [0.85, 0, 0.1], solid(B.handR), { h: 0.0155 });
  return fire(L, h);
}
const limbFlat = (x, y, z, a, b) => { const ax = b[0] - a[0], ay = b[1] - a[1], t = clamp(((x - a[0]) * ax + (y - a[1]) * ay) / (ax * ax + ay * ay)), w = 0.075 * Math.sin(0.5 + t * 2.1) + 0.012, px = x - a[0] - ax * t, py = y - a[1] - ay * t; return (Math.hypot(px / 0.034, py / 0.034, z / w) - 1) * 0.03; };

// --- The knight of the old stones ---------------------------------------------------------------------------------------------
export function cracker(h = 0.034, iris = 0xd01828) {
  const s = CRACKER, L = [], add = (f, lo, hi, paint, look, bones, e = {}) => L.push({ f, box: [lo, hi], paint, look, bones, ...e }), head = solid(B.head), GOLD = 0xf2b83c, COAT = 0xb8283c, NIGHT = 0x26283c, WOOD = 0xf0c49c, SNOW = 0xe9ebf4, gold = [0.95, 0.03, 0], lacquer = [0.6, 0, 0.1];
  const torso = (x, y) => { const a = step(1.02, 1.18, y), b = step(0.84, 0.98, y); return [[B.chest, a], [B.spine, b - a], [B.hips, 1 - b]]; };
  const coat = melt(0.05, drum([0, 1.28, 0], 0.24, 0.235, 0.315, 0.07), drum([0, 0.92, 0], 0.16, 0.33, 0.25, 0.03)); add(carve(0.02, coat, drum([0, 0.72, 0], 0.16, 0.28, 0.24, 0.02)), [-0.4, 0.74, -0.4], [0.4, 1.56, 0.4], (x, y, z) => mixc(COAT, 0x7c1830, step(1.05, 0.76, y)), lacquer, torso);
  add(common(0.01, (x, y, z) => coat(x, y, z) - 0.016, (x, y) => Math.abs(y - 1.05) - 0.042), [-0.36, 0.98, -0.36], [0.36, 1.12, 0.36], plain(NIGHT), [0.5, 0, 0.1], torso); add(carve(0.008, box([0, 1.05, 0.285], [0.075, 0.062, 0.03], 0.015), box([0, 1.05, 0.31], [0.042, 0.032, 0.04], 0.008)), [-0.1, 0.97, 0.23], [0.1, 1.13, 0.34], plain(GOLD), gold, torso, { h: 0.0165 });
  for (let i = 0; i < 4; i++) { const y = 1.17 + i * 0.085, R = 0.262 + i * 0.016; add(both(rope([[-0.13, y, Math.sqrt(R * R - 0.017) + 0.005, 0.014], [0, y, R + 0.008, 0.014], [0.13, y, Math.sqrt(R * R - 0.017) + 0.005, 0.014]]), ...[-0.14, 0, 0.14].map((x) => ball([x, y, Math.sqrt(R * R - x * x) + 0.012], 0.024))), [-0.18, y - 0.035, 0.19], [0.18, y + 0.035, 0.37], plain(GOLD), gold, torso, { h: 0.0145 }); }
  add(ring([0, 0.775, 0], 0.325, 0.022), [-0.37, 0.74, -0.37], [0.37, 0.81, 0.37], plain(GOLD), gold, torso, { h: 0.0165 });
  for (const [c, m] of [['L', 1], ['R', -1]]) {
    const d = norm([s.out[0] * m, s.out[1], s.out[2]]), a = [s.arm[0] * m, s.arm[1], s.arm[2]], e = mad(a, d, s.upper), w = mad(e, d, s.fore), A = B[`arm${c}`], Fo = B[`fore${c}`], H = B[`hand${c}`], x0 = Math.min(a[0], w[0]), x1 = Math.max(a[0], w[0]), arm = (x, y, z) => { const u = (x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2], q = step(s.upper - 0.03, s.upper + 0.03, u); return [[A, 1 - q], [Fo, q]]; };
    add(both(limb(mad(a, d, 0.02), mad(a, d, s.upper - 0.045), 0.082, 0.07), limb(mad(e, d, 0.045), mad(e, d, s.fore - 0.05), 0.07, 0.064)), [x0 - 0.12, w[1] - 0.05, -0.12], [x1 + 0.12, a[1] + 0.12, 0.14], plain(COAT), lacquer, arm); add(ball(e, 0.062), [e[0] - 0.08, e[1] - 0.08, e[2] - 0.08], [e[0] + 0.08, e[1] + 0.08, e[2] + 0.08], plain(WOOD), lacquer, solid(Fo)); add(both(limb(mad(w, d, -0.07), mad(w, d, -0.01), 0.08), limb(mad(w, d, -0.095), mad(w, d, -0.09), 0.083)), [w[0] - 0.13, w[1] - 0.08, w[2] - 0.12], [w[0] + 0.13, w[1] + 0.2, w[2] + 0.12], (x, y, z) => { const u = (x - w[0]) * d[0] + (y - w[1]) * d[1] + (z - w[2]) * d[2]; return rgb(u < -0.085 || u > 0.05 ? GOLD : SNOW); }, lacquer, solid(Fo), { h: 0.02 });
    const fist = mad(w, d, 0.085); add(melt(0.03, egg(fist, [0.07, 0.078, 0.078]), limb(mad(fist, d, -0.02), [fist[0], fist[1] + 0.02, fist[2] + 0.07], 0.034)), [fist[0] - 0.12, fist[1] - 0.12, fist[2] - 0.12], [fist[0] + 0.12, fist[1] + 0.12, fist[2] + 0.15], plain(SNOW), [0.3, 0, 0.2], solid(H)); // white gloves
    add(melt(0.02, egg([a[0] + m * 0.01, a[1] + 0.075, 0], [0.125, 0.045, 0.12]), ring([a[0] + m * 0.01, a[1] + 0.055, 0], 0.1, 0.024)), [a[0] - 0.16, a[1] - 0.03, -0.16], [a[0] + 0.16, a[1] + 0.15, 0.16], plain(GOLD), gold, (x, y, z) => [[B.chest, 0.6], [A, 0.4]], { h: 0.02 }); for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU, q = [a[0] + m * 0.01 + Math.cos(t) * 0.112, a[1] + 0.045, Math.sin(t) * 0.112]; add(limb(q, [q[0], q[1] - 0.055, q[2]], 0.014, 0.018), [q[0] - 0.03, q[1] - 0.085, q[2] - 0.03], [q[0] + 0.03, q[1] + 0.02, q[2] + 0.03], plain(0xd89a28), gold, () => [[B.chest, 0.6], [A, 0.4]], { h: 0.0165, near: () => 1 }); }
    const p = s.hip, n = [p[0] * m, p[1] - s.thigh, 0], t = [p[0] * m, n[1] - s.shin, 0], T = B[`thigh${c}`], S = B[`shin${c}`], O = B[`foot${c}`]; add(both(limb([p[0] * m, p[1] + 0.02, 0], [n[0], n[1] + 0.06, 0], 0.1, 0.082)), [n[0] - 0.14, n[1] - 0.05, -0.14], [n[0] + 0.14, p[1] + 0.14, 0.14], (x) => rgb(Math.abs(x - p[0] * m) > 0.082 ? GOLD : SNOW), lacquer, (x, y) => { const q = step(p[1] - 0.02, p[1] + 0.08, y); return [[T, 1 - q], [B.hips, q]]; }); add(ball(n, 0.078), [n[0] - 0.1, n[1] - 0.1, -0.1], [n[0] + 0.1, n[1] + 0.1, 0.1], plain(WOOD), lacquer, solid(S));
    add(common(0.012, melt(0.04, limb([t[0], n[1] - 0.06, 0], [t[0], t[1], 0], 0.108, 0.095), egg([t[0], t[1] - 0.045, 0.075], [0.1, 0.085, 0.18])), wall([0, 0.01, 0], [0, -1, 0]), wall([0, n[1] - 0.035, 0], [0, 1, 0])), [t[0] - 0.15, -0.02, -0.15], [t[0] + 0.15, n[1] + 0.02, 0.29], plain(NIGHT), [0.85, 0, 0], (x, y) => { const q = step(t[1] - 0.02, t[1] + 0.08, y); return [[O, 1 - q], [S, q]]; }); add(ring([t[0], n[1] - 0.045, 0], 0.1, 0.022), [t[0] - 0.14, n[1] - 0.08, -0.14], [t[0] + 0.14, n[1] - 0.01, 0.14], plain(GOLD), gold, solid(S), { h: 0.0165 });
    // Eyes: dark under a spell, blue again when it is broken (the game paints the light)
    const E = solid(B[`eye${c}`]), q = [m * 0.09, 1.845, 0.188]; add(egg(q, [0.05, 0.055, 0.03]), [q[0] - 0.07, q[1] - 0.075, q[2] - 0.05], [q[0] + 0.07, q[1] + 0.075, q[2] + 0.05], plain(0xffffff), [0.6, 0, 0], E, { h: 0.0125, near: () => 1, winks: true }); add(egg([q[0] - m * 0.008, q[1], q[2] + 0.02], [0.03, 0.034, 0.018]), [q[0] - 0.05, q[1] - 0.05, q[2] - 0.01], [q[0] + 0.05, q[1] + 0.05, q[2] + 0.055], plain(iris), [1, iris === 0xd01828 ? 1 : 0.1, 0], E, { h: 0.0095, near: () => 1, winks: true }); add(rope([[m * 0.035, 1.905, 0.222, 0.016], [m * 0.09, 1.935, 0.215, 0.022], [m * 0.15, 1.92, 0.175, 0.012]]), [Math.min(m * 0.01, m * 0.18), 1.87, 0.12], [Math.max(m * 0.01, m * 0.18), 1.98, 0.26], plain(0xd8dae8), [0.1, 0, 0.6], solid(B[`brow${c}`]), { h: 0.0125 });
  }
  // The head: a cylinder of wood, with the famous jaw
  add(carve(0.012, drum([0, 1.81, 0], 0.2, 0.2, 0.205, 0.05), box([0, 1.69, 0.16], [0.092, 0.075, 0.12], 0.01)), [-0.25, 1.57, -0.25], [0.25, 2.04, 0.25], (x, y, z) => { const a = Math.hypot((Math.abs(x) - 0.145) / 0.05, (y - 1.765) / 0.04); return mixc(WOOD, 0xf07868, z > 0.05 ? 0.7 * step(1.2, 0.5, a) : 0); }, lacquer, head, { h: 0.022, deep: -1 });
  const jaw = solid(B.mouth); add(common(0.01, drum([0, 1.655, 0], 0.066, 0.2, 0.203, 0.02), (x) => Math.abs(x) - 0.082, wall([0, 0, 0.02], [0, 0, -1])), [-0.1, 1.57, 0], [0.1, 1.74, 0.24], (x, y, z) => rgb(y > 1.702 ? 0xffffff : WOOD), lacquer, jaw, { h: 0.0165, near: () => 1 }); add((x, y, z) => Math.max(Math.abs(Math.hypot(x, z) - 0.187) - 0.018, Math.abs(x) - 0.088, Math.abs(y - 1.748) - 0.017, -z), [-0.1, 1.72, 0.12], [0.1, 1.78, 0.22], (x) => rgb(Math.abs(((x * 32) % 1 + 1) % 1 - 0.5) > 0.42 ? 0xb8a890 : 0xffffff), [0.6, 0, 0], head, { h: 0.0115, near: () => 1 });
  add(ball([0, 1.79, 0.222], 0.036), [-0.05, 1.74, 0.17], [0.05, 1.84, 0.27], plain(0xf09080), lacquer, head, { h: 0.0125 }); add(rope([[-0.13, 1.79, 0.2, 0.012], [-0.07, 1.768, 0.226, 0.024], [0, 1.776, 0.228, 0.02], [0.07, 1.768, 0.226, 0.024], [0.13, 1.79, 0.2, 0.012]]), [-0.16, 1.73, 0.15], [0.16, 1.82, 0.27], plain(0xd8dae8), [0, 0, 0.9], head, { h: 0.0135 });
  add(fluff(rope([[-0.07, 1.585, 0.2, 0.05], [0, 1.53, 0.235, 0.075], [0.07, 1.585, 0.2, 0.05]], 0.05), 0.012, 20), [-0.16, 1.42, 0.1], [0.16, 1.66, 0.34], plain(0xd8dae8), [0, 0, 1], jaw, { near: () => 1 }); add(fluff(carve(0.02, drum([0, 1.74, -0.01], 0.17, 0.245, 0.24, 0.06), box([0, 1.72, 0.2], [0.17, 0.4, 0.2], 0.05)), 0.014, 18), [-0.28, 1.52, -0.29], [0.28, 1.96, 0.16], plain(0xd8dae8), [0, 0, 1], head);
  // The tall hat
  add(melt(0.02, drum([0, 2.17, 0], 0.2, 0.21, 0.245, 0.03)), [-0.29, 1.94, -0.29], [0.29, 2.42, 0.29], plain(NIGHT), [0.55, 0, 0.25], head); add(both(ring([0, 1.985, 0], 0.213, 0.026), ring([0, 2.36, 0], 0.238, 0.022)), [-0.28, 1.94, -0.28], [0.28, 2.4, 0.28], plain(GOLD), gold, head, { h: 0.0165 }); add(common(0.01, (x, y, z) => Math.hypot(x / 0.24, (y - 2.0 + (z - 0.1) * 0.25) / 0.022, (z - 0.17) / 0.17) * 0.05 - 0.05, wall([0, 0, 0.12], [0, 0, -1])), [-0.27, 1.9, 0.1], [0.27, 2.05, 0.37], plain(0x14141e), [0.9, 0, 0], head, { h: 0.0165 });
  add(placed(star(0.095, 0.03), [0, 2.19, 0.235], qeuler(-5, 0, 0)), [-0.12, 2.07, 0.18], [0.12, 2.31, 0.3], plain(GOLD), [1, 0.08, 0], head, { h: 0.0105 }); add(fluff(rope([[0, 2.38, 0.14, 0.05], [0, 2.5, 0.16, 0.075], [0, 2.63, 0.12, 0.06], [0, 2.7, 0.06, 0.025]], 0.05), 0.016, 18), [-0.13, 2.32, -0.02], [0.13, 2.76, 0.28], plain(0xe04050), [0, 0, 1], strung([[B.head, [0, 2.36, 0.12]], [B.hat1, [0, 2.48, 0.14]], [B.hat2, [0, 2.6, 0.12]], [B.hat3, [0, 2.7, 0.06]]]));
  const big = L.filter((q) => q.box[0][1] > 1.41); for (const q of big) { const { f, box, paint, bones } = q, U = (x, y, z) => [x / BIG, (y - 1.49) / BIG + 1.57, z / BIG]; q.f = (x, y, z) => f(...U(x, y, z)) * BIG; q.box = box.map((v) => [v[0] * BIG, (v[1] - 1.57) * BIG + 1.49, v[2] * BIG]); q.paint = (x, y, z, n) => paint(...U(x, y, z), n); q.bones = (x, y, z) => bones(...U(x, y, z)); }
  add(both(limb([0, 1.4, 0], [0, 1.56, 0], 0.1), ring([0, 1.49, 0], 0.11, 0.03)), [-0.17, 1.36, -0.17], [0.17, 1.6, 0.17], (x, y) => rgb(y < 1.53 ? GOLD : WOOD), lacquer, () => [[B.chest, 0.6], [B.head, 0.4]], { h: 0.022 });
  return fire(L, h);
}

export const sculpt = { santa: () => pack(santa()), penguin: () => pack(penguin()), chief: () => pack(penguin({ cloth: 0x3c58c8, ink: 0x3a3048, deep: 0x282038 })), cracker: () => pack(cracker()), knight: () => pack(cracker(0.034, 0x3878e0)) };
