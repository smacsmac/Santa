// A reindeer: its measures, its bones, and how it walks. Four legs, so it has a skeleton of its own;
// for the picture it looks like everybody else's. Used by the workshop and by the game.
import { along, bend, BONES } from './rig.js';
import { add, sub, mul, norm, clamp, lerp, step, mpose, mmul, mpoint, mdir, inverse, qeuler, TAU } from './math.js';

const { sin, cos, max, abs } = Math;
const NAMES = ['root', 'pelvis', 'chest', 'neck1', 'neck2', 'head', 'jaw', 'eyeL', 'eyeR', 'earL', 'earR', 'tail', 'topFL', 'lowFL', 'hoofFL', 'topFR', 'lowFR', 'hoofFR', 'topHL', 'lowHL', 'hoofHL', 'topHR', 'lowHR', 'hoofHR'];
export const D = Object.fromEntries(NAMES.map((n, i) => [n, i]));
/** Everything at rest, in metres; it looks along z, and x is its left. */
export const DEER = { pelvis: [0, 0.92, -0.32], chest: [0, 0.95, 0.26], neck1: [0, 1.1, 0.42], neck2: [0, 1.27, 0.55], head: [0, 1.45, 0.67], jaw: [0, 1.42, 0.84], eye: [0.132, 1.585, 0.885], ear: [0.165, 1.66, 0.62], tail: [0, 1.08, -0.6], front: [0.155, 0.78, 0.33], hind: [0.165, 0.8, -0.36], top: 0.345, low: 0.335, seat: [0, 1.19, 0.04] };
const S = DEER, LEGS = [['FL', 1, S.front, 'chest'], ['FR', -1, S.front, 'chest'], ['HL', 1, S.hind, 'pelvis'], ['HR', -1, S.hind, 'pelvis']], side = (v, k) => [v[0] * k, v[1], v[2]];
const REST = (() => {
  const o = []; o[0] = mpose([0, 0, 0], [0, 0, 0, 1]); for (const n of ['pelvis', 'chest', 'neck1', 'neck2', 'head', 'jaw', 'tail']) o[D[n]] = mpose(S[n], [0, 0, 0, 1]); for (const [c, k] of [['L', 1], ['R', -1]]) { o[D[`eye${c}`]] = mpose(side(S.eye, k), [0, 0, 0, 1]); o[D[`ear${c}`]] = mpose(side(S.ear, k), [0, 0, 0, 1]); }
  for (const [n, k, h] of LEGS) { const a = side(h, k), b = [a[0], a[1] - S.top, a[2]], c = [a[0], b[1] - S.low, a[2]]; o[D[`top${n}`]] = along(a, [0, -1, 0], [0, 0, 1]); o[D[`low${n}`]] = along(b, [0, -1, 0], [0, 0, 1]); o[D[`hoof${n}`]] = mpose(c, [0, 0, 0, 1]); } return o;
})(), BACK = REST.map(inverse);

/** Standing about. feet: where each hoof is, seen from where it stands at rest: [to the side, up, forward, tilted]. */
export const CALM = { at: [0, 0, 0], tip: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], ears: [0, 0], tail: [0, 0], face: [1, 0], FL: [0, 0, 0, 0], FR: [0, 0, 0, 0], HL: [0, 0, 0, 0], HR: [0, 0, 0, 0] };
export class DeerBones {
  constructor() { this.m = REST.map((r) => new Float32Array(r)); this.skin = new Float32Array(BONES * 12); this.size = 1; this.solve(CALM, [0, -999, 0], [0, 0, 0, 1]); }
  solve(q, p, turned, size = 1) {
    const { m } = this, R = (a) => qeuler(a[0], a[1], a[2]), root = mmul(mpose(p, turned, size), mpose([0, 0.9, 0], R(q.tip))), rest = mpose([0, -0.9, 0], [0, 0, 0, 1]); m[0] = mmul(root, rest); const joint = (n, up, from, a, s = 1) => { m[D[n]] = mmul(m[D[up]], mpose(sub(S[n] ?? n, from), R(a), s)); };
    m[D.pelvis] = mmul(m[0], mpose(add(S.pelvis, q.at), R([0, -q.spine[1] * 0.5, 0]))); joint('chest', 'pelvis', S.pelvis, q.spine); joint('neck1', 'chest', S.chest, mul(q.neck, 0.55)); joint('neck2', 'neck1', S.neck1, mul(q.neck, 0.45)); joint('head', 'neck2', S.neck2, q.head, 1.13); joint('jaw', 'head', S.head, [q.face[1] * 16, 0, 0]); joint('tail', 'pelvis', S.pelvis, [q.tail[0], q.tail[1], 0]);
    for (const [c, k] of [['L', 1], ['R', -1]]) { m[D[`eye${c}`]] = mmul(m[D.head], mpose(sub(side(S.eye, k), S.head), [0, 0, 0, 1], [1, clamp(q.face[0], 0.08, 1.2), 1])); m[D[`ear${c}`]] = mmul(m[D.head], mpose(sub(side(S.ear, k), S.head), R([q.ears[k > 0 ? 0 : 1] * 0.5, 0, q.ears[k > 0 ? 0 : 1] * k]))); }
    const z = norm(mdir(m[0], [0, 0, 1])), up = norm(mdir(m[0], [0, 1, 0]));
    for (const [n, k, h, from] of LEGS) { const f = q[n], a = mpoint(m[D[from]], sub(side(h, k), S[from])), b = mpoint(m[0], [h[0] * k + f[0], h[1] - S.top - S.low + f[1], h[2] + f[2]]), pole = norm(add(mul(z, from === 'chest' ? 1 : -1), mul(up, 0.15))), [knee, sole] = bend(a, b, S.top * size, S.low * size, pole); m[D[`top${n}`]] = along(a, sub(knee, a), z, size); m[D[`low${n}`]] = along(knee, sub(sole, knee), z, size); m[D[`hoof${n}`]] = mmul(m[0], mpose([0, 0, 0], R([f[3], 0, 0]))); m[D[`hoof${n}`]].set(sole, 12); }
    for (let i = 0; i < NAMES.length; i++) { const a = mmul(m[i], BACK[i]), o = i * 12; for (let r = 0; r < 3; r++) { this.skin[o + r * 4] = a[r]; this.skin[o + r * 4 + 1] = a[4 + r]; this.skin[o + r * 4 + 2] = a[8 + r]; this.skin[o + r * 4 + 3] = a[12 + r]; } }
    this.size = size; this.core = mpoint(m[D.pelvis], sub([0, 1.05, 0], S.pelvis)); this.top = mpoint(m[D.head], sub([0, 1.95, 0.7], S.head)); this.nose = mpoint(m[D.head], sub([0, 1.5, 1.14], S.head)); this.neck = mpoint(m[D.neck1], [0, 0, 0.14]);
  }
  /** Where somebody sits: in front, or behind. */
  seat(behind = 0) { return mpoint(this.m[D.pelvis], sub(add(S.seat, [0, 0, -0.44 * behind]), S.pelvis)); }
}

/** From one pose to another. */
export function blend(a, b, t) { const o = {}; for (const k in a) o[k] = a[k].map((v, i) => v + ((b[k]?.[i] ?? v) - v) * t); return o; }
/** Walking, trotting, running. ph: how many steps so far, v: metres a second. */
export function gait(ph, v, t) {
  const trot = step(1.6, 3.2, v), run = step(5.5, 8, v), go = step(0, 0.5, v), stay = lerp(lerp(0.66, 0.5, trot), 0.34, run), f = pace(v), A = clamp((v / max(f, 0.01)) * stay * 0.5, 0, 0.46), H = lerp(lerp(0.09, 0.16, trot), 0.24, run) * go, off = { HL: 0, HR: lerp(0.5, 0.12, run), FL: lerp(lerp(0.25, 0.5, trot), 0.52, run), FR: lerp(lerp(0.75, 1, trot), 0.64, run) }, o = {};
  for (const n in off) { const u = (((ph + off[n]) % 1) + 1) % 1, k = u < stay ? u / stay : (u - stay) / (1 - stay); o[n] = u < stay ? [0, 0, lerp(A, -A, k), 0] : [0, H * sin(Math.PI * k) ** 0.8, lerp(-A, A, k * k * (3 - 2 * k)), sin(Math.PI * k) * (k < 0.5 ? 46 : 20) * go]; }
  const w = TAU * ph, b = lerp(0.016, 0.03, trot) * (1 - run); return { ...CALM, ...o, at: [0.012 * sin(w) * (1 - trot) * go, go * (b * cos(w * 2) - 0.015 - 0.03 * run + run * 0.075 * sin(w + 0.9)), 0], tip: [run * 9 * cos(w + 0.7), 0, 0], spine: [-run * 7 * cos(w + 0.7), 0, 0], neck: [lerp(1.5 * sin(t * 1.3), 4 + 3 * sin(w * 2), go) + run * (14 - 8 * cos(w + 0.7)), 0, 0], head: [lerp(1.5 * sin(t * 1.1), -2 - 2 * sin(w * 2), go) - run * (8 - 5 * cos(w + 0.7)), 0, 0], ears: [lerp(6 * max(0, sin(t * 1.7)) ** 8, 0, go) - run * 26, lerp(6 * max(0, sin(t * 1.9 + 2)) ** 8, 0, go) - run * 26], tail: [run * 30 + 6 * sin(w * 2) * go, 14 * sin(t * 9) * step(0.8, 1, sin(t * 0.9))] };
}
/** Steps a second at this speed. */
export const pace = (v) => (v < 0.05 ? 0 : lerp(lerp(0.75 + v * 0.22, 1.5 + v * 0.07, step(1.6, 3.2, v)), 1.7 + v * 0.055, step(5.5, 8, v)));
/** Nose in the grass, and now and then it chews. */
export const graze = (t) => ({ ...CALM, at: [0, -0.03, 0], spine: [5, 0, 0], neck: [88, 9 * sin(t * 0.6), 0], head: [6 + 4 * sin(t * 5), 0, 0], ears: [12 * max(0, sin(t * 2.1)) ** 6, 12 * max(0, sin(t * 1.7 + 1)) ** 6], face: [0.72, 0.3 + 0.3 * sin(t * 7)], tail: [0, 18 * sin(t * 10) * step(0.7, 1, sin(t * 0.8))], FL: [0.02, 0, 0.1, 0], FR: [-0.02, 0, -0.08, 0] });
/** Who is there? Head up, and both ears. a: where it looks. */
export const alert = (t, a = 0) => ({ ...CALM, at: [0, 0.02, 0], neck: [-14, a * 0.5, 0], head: [6, a * 0.5, 0], ears: [22, 22], face: [1.15, 0], tail: [22, 0] });
/** It does not want anybody on its back, not yet. */
export const buck = (t) => { const k = sin(t * 9.5), u = max(0, k), d = max(0, -k); return { ...CALM, at: [0, 0.1 * abs(k), 0], tip: [lerp(0, -24, u) + 20 * d, 0, 5 * sin(t * 4.3)], spine: [10 * k, 9 * sin(t * 3.1), 0], neck: [-12 * u + 34 * d, 16 * sin(t * 5), 0], head: [14 * u - 10 * d, 0, 10 * sin(t * 6.1)], ears: [-30, -30], face: [1.2, 0.5], tail: [40, 20 * sin(t * 12)], FL: [0, 0.42 * u, 0.16 * u, 30 * u], FR: [0, 0.34 * u, 0.22 * u, 40 * u], HL: [0, 0.34 * d, -0.3 * d, 50 * d], HR: [0, 0.3 * d, -0.34 * d, 50 * d] }; };
/** Between two stars. u: up 1, down -1. */
export const leap = (t, u) => ({ ...CALM, tip: [-16 * u, 0, 0], spine: [-5, 0, 0], neck: [6 + 8 * u, 0, 0], head: [-4 - 6 * u, 0, 0], ears: [-22, -22], face: [1.1, 0.5], tail: [34, 0], FL: [0, 0.3 + 0.08 * sin(t * 7), 0.3 + 0.1 * cos(t * 7), 34], FR: [0, 0.3 + 0.08 * sin(t * 7 + 2.4), 0.26 + 0.1 * cos(t * 7 + 2.4), 34], HL: [0, 0.2 + 0.08 * sin(t * 7 + 1), -0.34 + 0.1 * cos(t * 7 + 1), 44], HR: [0, 0.2 + 0.08 * sin(t * 7 + 3.6), -0.38 + 0.1 * cos(t * 7 + 3.6), 44] });
export const nuzzle = (t) => ({ ...CALM, neck: [22 + 5 * sin(t * 4), 0, 0], head: [-14, 10 * sin(t * 4), 12 * sin(t * 2)], ears: [14, 14], face: [0.1, 0], tail: [10, 30 * sin(t * 13)] });
