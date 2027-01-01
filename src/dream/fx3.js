// Dust, sparks, flames and stars: small things with a short life.
import { add, mul, mad, sub, norm, clamp, lerp, mpoint, TAU } from './math.js';
import { B } from './rig.js';

const R = Math.random, rr = (a, b) => a + (b - a) * R(), around = (r) => { const a = R() * TAU, q = r * Math.sqrt(R()); return [Math.cos(a) * q, 0, Math.sin(a) * q]; }, ball = (v) => { const a = R() * TAU, y = 2 * R() - 1, s = Math.sqrt(1 - y * y); return [Math.cos(a) * s * v, y * v, Math.sin(a) * s * v]; };
export class Sparks {
  constructor(W) { this.W = W; this.list = []; this.glow = { data: new Float32Array(1400 * 12), n: 0 }; this.matte = { data: new Float32Array(900 * 12), n: 0 }; }
  /** k: 0 glow, 1 streak, 2 star, 3 puff, 4 petal, 5 ring on the ground, 6 flame; m: lies on the picture instead of shining */
  put(o) { if (this.list.length > 1900) this.list.shift(); this.list.push({ t: 0, life: 1, s: 0.1, grow: 0, c: [1, 1, 1], a: 1, k: 0, g: 0, drag: 0, r: R(), turn: 0, v: [0, 0, 0], long: 0, in: 0.05, ...o }); }
  step(dt) {
    const L = this.list, G = this.glow, M = this.matte; let n = 0; G.n = M.n = 0;
    for (const o of L) {
      o.t += dt; if (o.t >= o.life || o.t < 0) { if (o.t < 0) L[n++] = o; continue; } L[n++] = o; const q = Math.exp(-o.drag * dt); o.v[0] *= q; o.v[1] = o.v[1] * q - o.g * dt; o.v[2] *= q; if (o.to) { const k = 1 - Math.exp(-o.pull * o.t * dt); for (let c = 0; c < 3; c++) o.p[c] += (o.to()[c] - o.p[c]) * k; } o.p[0] += o.v[0] * dt; o.p[1] += o.v[1] * dt; o.p[2] += o.v[2] * dt; if (o.floor !== undefined && o.p[1] < o.floor) { o.p[1] = o.floor; o.v[1] *= -0.35; o.v[0] *= 0.7; o.v[2] *= 0.7; }
      const u = o.t / o.life, a = o.a * Math.min(1, u / o.in) * (1 - u) ** (o.fade ?? 1), T = o.m ? M : G, d = T.data, i = T.n * 12; if (i >= d.length) continue; T.n++; d[i] = o.p[0]; d[i + 1] = o.p[1]; d[i + 2] = o.p[2]; d[i + 3] = o.s * (1 + o.grow * u); d[i + 4] = o.c[0]; d[i + 5] = o.c[1]; d[i + 6] = o.c[2]; d[i + 7] = a; d[i + 8] = o.v[0] * o.long; d[i + 9] = o.v[1] * o.long; d[i + 10] = o.v[2] * o.long; d[i + 11] = o.k + (((o.r + o.turn * o.t) % 1) + 1) % 1 * 0.999;
    }
    L.length = n;
  }
  dust(p, n, v) { const grass = this.W.ground && this.W.soft(p); for (let i = 0; i < n; i++) { const a = around(0.25); if (grass && R() < 0.6) this.put({ p: add(p, [a[0], 0.1, a[2]]), v: add(v, [a[0] * 6, rr(1.2, 3), a[2] * 6]), life: rr(0.4, 0.8), s: rr(0.018, 0.04), c: R() < 0.5 ? [0.32, 0.52, 0.12] : [0.5, 0.66, 0.2], k: 4, g: 9, drag: 1.5, turn: rr(-3, 3), m: true }); else this.put({ p: add(p, [a[0], 0.08, a[2]]), v: add(v, [a[0] * 4, rr(0.2, 0.8), a[2] * 4]), life: rr(0.35, 0.7), s: rr(0.1, 0.2), grow: 1.6, c: grass ? [0.6, 0.62, 0.42] : [0.72, 0.62, 0.48], a: 0.34, k: 3, drag: 3, m: true }); } }
  clash(p, tint, n) { this.put({ p: [...p], life: 0.16, s: 0.75, c: [1, 1, 0.95], a: 1, k: 2, in: 0.01 }); this.put({ p: [...p], life: 0.22, s: 0.55, grow: 1.2, c: tint, a: 0.9, k: 0, in: 0.01 }); for (let i = 0; i < n; i++) this.put({ p: [...p], v: add(ball(rr(2, 7)), [0, 1.5, 0]), life: rr(0.2, 0.55), s: rr(0.012, 0.024), c: R() < 0.4 ? [1, 0.95, 0.8] : tint, k: 1, g: 10, drag: 2, long: 0.045, in: 0.01 }); }
  stars(p, n, c) { for (let i = 0; i < n; i++) this.put({ p: [...p], v: add(ball(rr(1.5, 3.4)), [0, 1.6, 0]), life: rr(0.5, 1), s: rr(0.07, 0.14), c: c ?? (R() < 0.5 ? [1, 0.9, 0.4] : [1, 1, 1]), k: 2, g: 5, drag: 1.5, turn: rr(-1, 1) }); }
  ring(p, tint, s) { this.put({ p: [...p], life: 0.35, s: s * 0.4, grow: 1.6, c: tint, k: 0, a: 0.8, in: 0.01 }); this.put({ p: [...p], life: 0.4, s: s * 0.8, grow: 0.3, c: [1, 1, 1], k: 2, in: 0.01 }); }
  wave(p, tint, s) { this.put({ p: add(p, [0, 0.06, 0]), life: 0.45, s: s * 0.25, grow: 3.6, c: tint, k: 5, a: 1, in: 0.01 }); for (let i = 0; i < 20; i++) { const a = R() * TAU; this.put({ p: add(p, [Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4]), v: [Math.cos(a) * rr(4, 8), rr(0.5, 3), Math.sin(a) * rr(4, 8)], life: rr(0.25, 0.5), s: 0.018, c: tint, k: 1, g: 6, drag: 3, long: 0.05, in: 0.01 }); } }
  gather(p, tint) { const o = ball(0.7), at = this.W.hero; this.put({ p: add(p, o), life: 0.35, s: 0.03, c: tint, k: 0, to: () => at.blade.to, pull: 30, fade: 0.3 }); }
  jet(body, v) { const p = mpoint(body.m[B.pack], [0, -0.28, -0.13]), d = mpoint(body.m[B.pack], [0, -0.7, -0.13]), q = sub(d, p); this.put({ p: [...p], v: add(mul(v, 0.55), mul(add(q, ball(0.07)), 9)), life: rr(0.16, 0.34), s: rr(0.07, 0.13), grow: 0.9, c: R() < 0.5 ? [1, 0.62, 0.2] : [1, 0.85, 0.5], k: 0, a: 0.85, drag: 3 }); if (R() < 0.3) this.put({ p: [...d], v: add(mul(v, 0.25), ball(0.5)), life: rr(0.5, 1), s: 0.12, grow: 2.2, c: [0.9, 0.92, 1], a: 0.22, k: 3, drag: 1, m: true }); }
  splash(p, n) { const y = Math.max(0.04, p[1]); for (let i = 0; i < n; i++) { const a = around(0.35); this.put({ p: [p[0] + a[0], y, p[2] + a[2]], v: [a[0] * 5, rr(1.4, 4), a[2] * 5], life: rr(0.3, 0.7), s: rr(0.025, 0.055), c: [0.8, 0.94, 1], k: 0, a: 0.7, g: 11, m: true }); } this.ripple([p[0], 0.03, p[2]]); }
  ripple(p) { this.put({ p: [...p], life: 1.1, s: 0.3, grow: 3, c: [0.85, 0.95, 1], a: 0.35, k: 5, m: true }); }
  /** Something has vanished in a cloud of snow. */
  poof(p, s = 1) { for (let i = 0; i < 16; i++) this.put({ p: add(p, mul(ball(0.25), s)), v: mul(ball(rr(0.8, 2.2)), s), life: rr(0.4, 0.9), s: rr(0.18, 0.34) * s, grow: 1, c: [0.96, 0.98, 1], a: 0.75, k: 3, drag: 3.5, m: true }); for (let i = 0; i < 18; i++) this.put({ p: [...p], v: add(mul(ball(rr(1, 4)), s), [0, 2, 0]), life: rr(0.6, 1.3), s: rr(0.04, 0.09), c: [0.85, 0.95, 1], k: 2, g: 4, drag: 1.6, turn: rr(-1, 1) }); }
  /** One flame after another. c: two colours, heart and tip. */
  flame(p, dt, size, hot, cool) { let n = dt * 26; while (n > 0) { if (R() < n) { const a = around(0.2 * size); this.put({ p: [p[0] + a[0], p[1] + rr(0, 0.06), p[2] + a[2]], v: [-a[0] * 0.9, rr(0.7, 1.5) * size, -a[2] * 0.9], life: rr(0.45, 0.85), s: rr(0.16, 0.3) * size, grow: -0.35, c: R() < 0.55 ? hot : cool, k: 0, a: 0.5, in: 0.2 }); } n--; } if (R() < dt * 7) this.put({ p: add(p, around(0.2)), v: [rr(-0.3, 0.3), rr(1.2, 2.6), rr(-0.3, 0.3)], life: rr(0.8, 1.9), s: rr(0.012, 0.025), c: hot, k: 0, a: 1, drag: 0.4 }); }
  petals(p, n, c) { for (let i = 0; i < n; i++) this.put({ p: add(p, ball(0.3)), v: add(ball(1.5), [0, 1.5, 0]), life: rr(1, 2.2), s: rr(0.03, 0.055), c, k: 4, g: 1.6, drag: 1.6, turn: rr(-1.5, 1.5), m: true }); }
  /** A little companion made of light leaves this behind. */
  trail(p, c) { this.put({ p: add(p, ball(0.05)), v: ball(0.15), life: rr(0.5, 1.1), s: rr(0.02, 0.05), c, k: R() < 0.3 ? 2 : 0, a: 0.8, g: 0.3 }); }
  rise(p, c, n = 1, r = 0.6) { for (let i = 0; i < n; i++) this.put({ p: add(p, around(r)), v: [0, rr(0.5, 1.6), 0], life: rr(0.8, 1.8), s: rr(0.03, 0.07), c, k: R() < 0.5 ? 2 : 0, a: 0.9 }); }
  confetti(p, n) { const C = [[1, 0.35, 0.4], [1, 0.85, 0.35], [0.4, 0.9, 0.6], [0.45, 0.7, 1], [0.9, 0.5, 1]]; for (let i = 0; i < n; i++) this.put({ p: add(p, ball(0.5)), v: add(ball(rr(2, 6)), [0, 5, 0]), life: rr(1.4, 2.8), s: rr(0.04, 0.08), c: C[Math.floor(R() * 5)], k: i % 3 ? 4 : 2, g: 4.5, drag: 1.4, turn: rr(-2, 2), m: i % 3 !== 0 }); }
}
