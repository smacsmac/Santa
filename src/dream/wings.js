// Plum's wings: a piece of dream cloth between her hands and her boots. It is sewn anew for every picture, from wherever her bones are.
import { B, BONES } from './rig.js';
import { add, sub, mul, mad, mix3, norm, cross, mdir, clamp, lerp, step } from './math.js';
import { rgb } from './sdf.js';

const NU = 19, NV = 11, TU = 9, TV = 7, SIDE = NU * NV, COUNT = SIDE * 2 + TU * TV;
const DYE = { plum: [0x5a2ea8, 0xa276f4, 0x6cf0fc], plum2: [0xb4780c, 0xfcd054, 0x8cf4d8] }, { sin, abs, PI } = Math;
/** Which corners belong together; the same for every pair of wings. */
const weave = () => { const I = [], net = (o, w, h) => { for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = o + j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }; net(0, NU, NV); net(SIDE, NU, NV); net(SIDE * 2, TU, TV); return new Uint16Array(I); };
export const PATTERN = weave(), CLOTH = COUNT * 32;
const STILL = new Float32Array(BONES * 12); STILL[0] = STILL[5] = STILL[10] = 1;
const at = (m) => [m[12], m[13], m[14]], along = (pts, t) => { const k = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)); return mix3(pts[i], pts[i + 1], k - i); };

export class Cloth {
  constructor(name) {
    this.buf = new ArrayBuffer(CLOTH); this.F = new Float32Array(this.buf); this.N = new Int8Array(this.buf); this.B = new Uint8Array(this.buf); this.P = new Float32Array(COUNT * 3); this.skin = STILL; this.corners = null;
    const [deep, pale, edge] = (DYE[name] ?? DYE.plum).map(rgb), dot = (k, c, glow) => { const b = k * 32; this.B.set([...c.map(Math.round), 255, 40, glow * 255, 110, 0, 0, 0, 0, 0, 255, 0, 0, 0], b + 16); };
    for (let k = 0, s = 0; s < 2; s++) for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++, k++) { const u = i / (NU - 1), v = j / (NV - 1), line = j === NV - 1 || i === NU - 1 || ((i === 6 || i === 12) && j > 0); dot(k, line ? edge : mix3(deep, pale, clamp(u * 0.75 + v * 0.35)), line ? 0.55 : 0.04); }
    for (let j = 0, k = SIDE * 2; j < TV; j++) for (let i = 0; i < TU; i++, k++) { const line = j === TV - 1 || (i === 4 && j > 0); dot(k, line ? edge : mix3(deep, pale, j / TV), line ? 0.55 : 0.04); }
  }
  /** open: from 0, folded away, to 1. */
  sew(body, open, t, wind) {
    const { m } = body, k = body.size, P = this.P, w = 1 - (1 - clamp(open)) ** 3, back = norm(mdir(m[B.chest], [0, 0, -1])), puff = (0.1 + 0.05 * clamp(wind / 16)) * w * k, shake = (0.01 + 0.012 * clamp(wind / 18)) * k, put = (n, p) => { P[n * 3] = p[0]; P[n * 3 + 1] = p[1]; P[n * 3 + 2] = p[2]; }; let n = 0; this.corners = [];
    for (const c of ['L', 'R']) {
      const S = at(m[B[`arm${c}`]]), E = at(m[B[`fore${c}`]]), H = at(m[B[`hand${c}`]]), Q = at(m[B[`thigh${c}`]]), A = at(m[B[`foot${c}`]]), tip = mad(H, norm(sub(H, E)), 0.34 * k), down = norm(sub(A, S)), end = mad(tip, down, 0.3 * k), low = mad(A, down, 0.06 * k), arm = [S, E, H, tip], rib = [S, Q, low]; this.corners.push(mix3(H, mix3(tip, end, 0.5), w));
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++, n++) {
        const u = i / (NU - 1), v = j / (NV - 1), L = along(arm, u), I = along(rib, v), T = mad(mix3(low, end, u), down, (0.16 * sin(PI * u) - 0.075 * abs(sin(3 * PI * u))) * k), O = mad(mix3(tip, end, v), sub(tip, H), 0.16 * sin(PI * v)), q = [0, 1, 2].map((a) => (1 - v) * L[a] + v * T[a] + (1 - u) * I[a] + u * O[a] - ((1 - u) * (1 - v) * S[a] + u * (1 - v) * tip[a] + (1 - u) * v * low[a] + u * v * end[a]));
        const b = puff * sin(PI * u ** 0.8) * sin(PI * v ** 0.75) + shake * sin(t * 23 - v * 7 + u * 5) * v * (0.3 + u); put(n, mad(mix3(I, q, w), back, b));
      }
    }
    const a = at(m[B.thighL]), b = at(m[B.thighR]), x = at(m[B.footL]), y = at(m[B.footR]), down = norm(sub(mix3(x, y, 0.5), mix3(a, b, 0.5)));
    for (let j = 0; j < TV; j++) for (let i = 0; i < TU; i++, n++) { const u = i / (TU - 1), v = j / (TV - 1), s = sin(PI * u), p = mad(mix3(mix3(a, b, u), mix3(x, y, u), v), down, v * (0.07 + 0.2 * s * w) * k); put(n, mad(p, back, (0.07 * s * sin(PI * v ** 0.8) * w + shake / k * sin(t * 25 - v * 8) * v * s) * k)); }
    const { F, N } = this, get = (q) => [P[q * 3], P[q * 3 + 1], P[q * 3 + 2]], face = (o, W, H2, flip) => { for (let j = 0; j < H2; j++) for (let i = 0; i < W; i++) { const q = o + j * W + i, U = sub(get(q + (i < W - 1 ? 1 : 0)), get(q - (i ? 1 : 0))), V = sub(get(q + (j < H2 - 1 ? W : 0)), get(q - (j ? W : 0))), g = norm(cross(U, V)), s = flip ? -127 : 127; F[q * 8] = P[q * 3]; F[q * 8 + 1] = P[q * 3 + 1]; F[q * 8 + 2] = P[q * 3 + 2]; N[q * 32 + 12] = g[0] * s; N[q * 32 + 13] = g[1] * s; N[q * 32 + 14] = g[2] * s; } };
    face(0, NU, NV, false); face(SIDE, NU, NV, true); face(SIDE * 2, TU, TV, true);
  }
}
