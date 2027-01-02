// Bones. A pose says where the hands and feet are, and how the back is bent; the
// elbows and knees follow by themselves. The same bones carry everybody here.
import { add, sub, mul, mad, dot, cross, len, norm, clamp, lerp, mpose, mmul, mpoint, mdir, inverse, qeuler, qmul, qrot, RAD } from './math.js';

const NAMES = ['root', 'hips', 'spine', 'chest', 'head', 'hat1', 'hat2', 'hat3', 'beard', 'eyeL', 'eyeR', 'browL', 'browR', 'mouth', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'pack', 'tail'];
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i])), BONES = NAMES.length;

/** A frame whose y runs along `dir` and whose z looks as much as possible towards `pole`. */
export function along(p, dir, pole, s = 1) {
  const y = norm(dir); let x = cross(y, pole); if (len(x) < 1e-4) x = cross(y, [0, 0.3, 1]); x = norm(x); const z = cross(x, y);
  return new Float32Array([x[0] * s, x[1] * s, x[2] * s, 0, y[0] * s, y[1] * s, y[2] * s, 0, z[0] * s, z[1] * s, z[2] * s, 0, p[0], p[1], p[2], 1]);
}
/** Where the middle joint goes so that two bones reach from a to b. */
export function bend(a, b, l0, l1, pole) {
  let d = sub(b, a), n = len(d); const far = (l0 + l1) * 0.999;
  if (n > far) { d = mul(d, far / n); n = far; } if (n < Math.abs(l0 - l1) + 0.004) { n = Math.abs(l0 - l1) + 0.004; d = len(d) < 1e-5 ? [0, -n, 0] : mul(norm(d), n); }
  const u = mul(d, 1 / n), k = (l0 * l0 - l1 * l1 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l0 * l0 - k * k)); let q = mad(pole, u, -dot(pole, u)); q = len(q) < 1e-4 ? norm(cross(u, [1, 0, 0.1])) : norm(q);
  return [mad(mad(a, u, k), q, h), add(a, d)];
}

/** Measures of a body. Everything that is not said is taken from Santa, times `k`. */
export const build = (o = {}) => {
  const k = o.k ?? 1, v = (a) => mul(a, k), s = { hips: v([0, 0.44, 0]), spine: v([0, 0.56, 0]), chest: v([0, 0.7, 0]), head: v([0, 0.9, 0.01]), hip: v([0.115, 0.4, 0]), thigh: 0.165 * k, shin: 0.165 * k, ankle: 0.07 * k, arm: v([0.215, 0.79, 0]), upper: 0.165 * k, fore: 0.15 * k, out: [0.74, -0.67, 0.06], hat: [v([0.05, 1.45, -0.05]), v([0.19, 1.5, -0.09]), v([0.31, 1.38, -0.12])], beard: v([0, 1.02, 0.16]), eye: v([0.103, 1.112, 0.242]), brow: v([0.105, 1.2, 0.24]), mouth: v([0, 0.985, 0.285]), pack: v([0, 0.72, -0.2]), tail: v([0, 0.4, -0.2]), ...o };
  s.k = k; s.rest = rest(s); s.back = s.rest.map(inverse);
  return s;
};
const side = (v, s) => [v[0] * s, v[1], v[2]];
function rest(s) {
  const o = [], at = (n, p) => { o[B[n]] = mpose(p, [0, 0, 0, 1]); };
  at('root', [0, 0, 0]); for (const n of ['hips', 'spine', 'chest', 'head', 'beard', 'mouth', 'pack', 'tail']) at(n, s[n]); s.hat.forEach((p, i) => at(`hat${i + 1}`, p));
  for (const [c, q] of [['L', 1], ['R', -1]]) {
    at(`eye${c}`, side(s.eye, q)); at(`brow${c}`, side(s.brow, q));
    const d = norm(side(s.out, q)), a = side(s.arm, q), e = mad(a, d, s.upper), w = mad(e, d, s.fore), f = [0, 0, 1];
    o[B[`arm${c}`]] = along(a, d, f); o[B[`fore${c}`]] = along(e, d, f); o[B[`hand${c}`]] = along(w, d, f);
    const h = side(s.hip, q), n = [h[0], h[1] - s.thigh, h[2]], t = [h[0], h[1] - s.thigh - s.shin, h[2]], u = [0, -1, 0];
    o[B[`thigh${c}`]] = along(h, u, f); o[B[`shin${c}`]] = along(n, u, f); at(`foot${c}`, t);
  }
  return o;
}

/** Standing at ease. Hands: from the chest, turned as it is turned. Feet: from where they stand at rest. Angles in degrees. */
export const EASE = { at: [0, 0, 0], tip: [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handL: [0.3, -0.24, 0.1], handR: [-0.3, -0.24, 0.1], elbowL: [0.5, -0.2, -1], elbowR: [-0.5, -0.2, -1], footL: [0, 0, 0, 0], footR: [0, 0, 0, 0], kneeL: [0.25, 0, 1], kneeR: [-0.25, 0, 1], blade: [-0.15, 0.55, 0.8], face: [1, 0, 0], squash: [1] };
/** From one pose to another; whatever b does not mention stays as it is. */
export function blend(a, b, t) { if (t <= 0) return a; const o = {}; for (const k in a) { const p = a[k], q = b[k]; o[k] = q === undefined ? p : t >= 1 && q.length === p.length ? q : p.map((v, i) => (q[i] === undefined ? v : v + (q[i] - v) * t)); } return o; }
/** One on top of the other. */
export function plus(a, b, t = 1) { const o = { ...a }; for (const k in b) o[k] = o[k].map((v, i) => v + (b[k][i] ?? 0) * t); return o; }

/** Turns a pose into a matrix for every bone. who: { p, yaw, size }; `ride`: one more turn around the middle of the body, for somersaults. */
export class Bones {
  constructor(spec) { this.spec = spec; this.m = spec.rest.map((r) => new Float32Array(r)); this.skin = new Float32Array(BONES * 12); this.drop = 0; this.hat = spec.hat.map(() => ({ q: [0, 0], v: [0, 0] })); this.sway = { x: [0, 0], v: [0, 0], was: null, vel: [0, 0, 0] }; this.solve(EASE, { p: [0, -999, 0], yaw: 0 }); } // from the start it is somewhere, even if nobody can see it
  solve(pose, { p, yaw, size = 1, lean = null }) {
    const { spec: s, m } = this, R = (a) => qeuler(a[0], a[1], a[2]), sq = pose.squash[0], wide = 1 / Math.sqrt(Math.max(0.2, sq));
    // The whole figure: turned about its waist, then put in its place
    const waist = s.hips, spin = R(pose.tip), q0 = lean ? qmul(lean, qmul(qeuler(0, yaw / RAD, 0), spin)) : qmul(qeuler(0, yaw / RAD, 0), spin), off = qrot(q0, mul(waist, -size)), base = add(add(p, [0, waist[1] * size, 0]), off), root = mpose(base, q0, [size * wide, size * sq, size * wide]);
    m[0] = root;
    const joint = (n, parent, rest, from, a, scale = 1) => { m[B[n]] = mmul(m[B[parent]], mpose(sub(rest, from), R(a), scale)); };
    m[B.hips] = mmul(root, mpose(add(s.hips, pose.at), R(pose.hips)));
    joint('spine', 'hips', s.spine, s.hips, pose.spine); joint('chest', 'spine', s.chest, s.spine, pose.chest); joint('head', 'chest', s.head, s.chest, pose.head);
    joint('pack', 'chest', s.pack, s.chest, [0, 0, 0]); joint('tail', 'hips', s.tail, s.hips, [0, 0, 0]);
    const [open, mood, mouth] = pose.face, w = this.sway.x;
    for (const [c, k] of [['L', 1], ['R', -1]]) { joint(`eye${c}`, 'head', side(s.eye, k), s.head, [0, 0, 0], [1, clamp(open, 0.08, 1.15), 1]); joint(`brow${c}`, 'head', add(side(s.brow, k), [0, mood < 0 ? mood * 0.016 * s.k : mood * 0.03 * s.k, 0]), s.head, [0, 0, mood * 20 * k * (mood < 0 ? 1 : -0.5)]); }
    if (s.jaw) joint('mouth', 'head', add(s.mouth, [0, -0.085 * mouth, 0]), s.head, [6 * mouth, 0, 0]); else joint('mouth', 'head', s.mouth, s.head, [0, 0, 0], [0.5 + mouth * 0.5, Math.max(0.12, mouth), 1]);
    joint('beard', 'head', s.beard, s.head, s.braid ? [clamp(-w[1] * 1.1 - this.drop * 0.8, -8, 62), 0, clamp(-w[0] * 0.7, -24, 24)] : [clamp(w[1] * 0.8, -26, 12), 0, clamp(w[0] * 0.7, -24, 24)]);
    let up = 'head', from = s.head; this.hat.forEach((h, i) => { joint(`hat${i + 1}`, up, s.hat[i], from, [h.q[1], 0, h.q[0]]); up = `hat${i + 1}`; from = s.hat[i]; });
    // Arms, in the space of the whole figure, with the chest carrying them
    const k = s.k, chest = m[B.chest], hips = m[B.hips];
    for (const [c, e] of [['L', 1], ['R', -1]]) {
      const a = mpoint(chest, sub(side(s.arm, e), s.chest)), t = mpoint(chest, mul(pose[`hand${c}`], k)), l = size, [mid, end] = bend(a, t, s.upper * l, s.fore * l, norm(mdir(chest, pose[`elbow${c}`]))), f = norm(mdir(chest, [0, 0, 1]));
      m[B[`arm${c}`]] = along(a, sub(mid, a), f, l); m[B[`fore${c}`]] = along(mid, sub(end, mid), f, l); m[B[`hand${c}`]] = along(end, sub(end, mid), f, l);
      if (s.holds && e < 0) { const d = norm(mdir(chest, pose.blade)), v = norm(sub(end, mid)), y = norm(mad(v, d, -dot(v, d))), x = cross(y, d); m[B.handR] = new Float32Array([x[0] * l, x[1] * l, x[2] * l, 0, y[0] * l, y[1] * l, y[2] * l, 0, d[0] * l, d[1] * l, d[2] * l, 0, end[0], end[1], end[2], 1]); } // what he carries points where the pose says
      const h = mpoint(hips, sub(side(s.hip, e), s.hips)), foot = pose[`foot${c}`], g = mpoint(root, [s.hip[0] * e + foot[0] * k, s.hip[1] - s.thigh - s.shin + foot[1] * k, s.hip[2] + foot[2] * k]), [knee, sole] = bend(h, g, s.thigh * l, s.shin * l, norm(mdir(root, pose[`knee${c}`]))), z = norm(mdir(root, [0, 0, 1]));
      m[B[`thigh${c}`]] = along(h, sub(knee, h), z, l); m[B[`shin${c}`]] = along(knee, sub(sole, knee), z, l); m[B[`foot${c}`]] = mmul(root, mpose([0, 0, 0], R([foot[3], foot[4] ?? 0, 0]))); m[B[`foot${c}`]].set(sole, 12);
    }
    for (let i = 0; i < BONES; i++) { const a = mmul(m[i], s.back[i]), o = i * 12; for (let r = 0; r < 3; r++) { this.skin[o + r * 4] = a[r]; this.skin[o + r * 4 + 1] = a[4 + r]; this.skin[o + r * 4 + 2] = a[8 + r]; this.skin[o + r * 4 + 3] = a[12 + r]; } }
    this.size = size; this.grip = mpoint(m[B.handR], [0, 0.055 * k, 0]); this.edge = norm(mdir(chest, pose.blade)); this.palm = mpoint(m[B.handL], [0, 0.055 * k, 0]); this.eyes = mpoint(m[B.head], [0, 0.22 * k, 0.2 * k]); this.core = mpoint(m[B.chest], [0, 0, 0]);
  }
  /** What hangs on the head lags behind it: the tail of the hat, and the beard. */
  dangle(dt) {
    const s = this.sway, h = m4(this.m[B.head]), p = h.p, d = Math.max(dt, 1e-3);
    if (!s.was || len(sub(p, s.was)) > 2) { s.was = p; s.vel = [0, 0, 0]; }
    const vel = mul(sub(p, s.was), 1 / d); s.was = p; const acc = mul(sub(vel, s.vel), 1 / d); s.vel = vel.map((v, i) => lerp(s.vel[i], v, clamp(dt * 20)));
    // Seen from the head: pushed back by the wind of moving, and pulled down by weight when the head leans
    const loc = (v) => [dot(v, h.x), dot(v, h.y), dot(v, h.z)], [vx, vy, vz] = loc(s.vel), [ax, , az] = loc(acc.map((v) => clamp(v, -60, 60))), [gx, , gz] = loc([0, -1, 0]), pull = [clamp(vx * 5 + ax * 0.25 - gx * 34, -52, 52), clamp(-vz * 5 - az * 0.25 + gz * 34, -52, 52)];
    for (let i = 0; i < 2; i++) { s.v[i] += ((pull[i] - s.x[i]) * 130 - s.v[i] * 13) * dt; s.x[i] += s.v[i] * dt; }
    this.drop += (clamp(vy * 5, -50, 8) - this.drop) * clamp(dt * 6); // what hangs flies up behind whoever falls
    if (this.spec.hangs) { this.hat.forEach((q, j) => { for (let i = 0; i < 2; i++) { const to = -pull[i] * [0.5, 0.42, 0.36][j] - (i ? this.drop * [0.5, 0.45, 0.4][j] : 0); q.v[i] += ((to - q.q[i]) * [110, 84, 60][j] - q.v[i] * [11, 8, 6.5][j]) * dt; q.q[i] = clamp(q.q[i] + q.v[i] * dt, i ? -6 : -34, i ? 64 : 34); } }); return; }
    this.hat.forEach((q, j) => { for (let i = 0; i < 2; i++) { const to = pull[i] * [0.34, 0.6, 0.7][j] + (i === 0 ? clamp(vy * 7, -50, 34) * [0.3, 0.5, 0.6][j] : 0); q.v[i] += ((to - q.q[i]) * [120, 84, 60][j] - q.v[i] * [11, 8, 6.5][j]) * dt; q.q[i] = clamp(q.q[i] + q.v[i] * dt, -80, 80); } });
  }
}
const m4 = (m) => ({ p: [m[12], m[13], m[14]], x: norm([m[0], m[1], m[2]]), y: norm([m[4], m[5], m[6]]), z: norm([m[8], m[9], m[10]]) });
