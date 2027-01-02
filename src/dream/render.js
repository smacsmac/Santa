// Draws the dream. Knows nothing about the story: it gets a camera, an hour of the
// day, some figures and some sparks, and makes a picture of them.
import { GL } from './gl.js';
import * as G from './glsl.js';
import { Ground, HALF, PLACE } from './land.js';
import { CAVES } from './hollow.js';
import { PATTERN, CLOTH } from './wings.js';
import { clamp, lerp, step, sub, add, mul, dot, cross, norm, len, mmul, perspective, lookAt, frustum, inside, ortho } from './math.js';

// --- Other clothes ---------------------------------------------------------------------------------------------------------
/** From one pair of colours to another: whatever lies between the first two ends up between the second two. */
const DYES = { jube2: [[0xf03c50, 0xff98a0, 0x3cb850, 0xa8f0a0]], jube3: [[0xf03c50, 0xff98a0, 0xff9a24, 0xffdc88]], jube4: [[0xf03c50, 0xff98a0, 0x9a4cf0, 0xd8a8ff]], deer2: [[0xa8683c, 0xf6e4c8, 0xd8d6e4, 0xffffff], [0xff2c3c, 0xff2c3c, 0xf08ca0, 0xf08ca0]], deer3: [[0xa8683c, 0xf6e4c8, 0x5a382c, 0xe6ccb0], [0xff2c3c, 0xff2c3c, 0x2a1c20, 0x2a1c20]], deer4: [[0xa8683c, 0xf6e4c8, 0xe2a24a, 0xfff2d0], [0xff2c3c, 0xff2c3c, 0x3a2420, 0x3a2420]], gear2: [[0xe03842, 0xe03842, 0x2f86dc, 0x2f86dc]], santa2: [[0xe03842, 0xb02036, 0x2f9c4c, 0x1f7038], [0x8fe3c4, 0xc8f6e4, 0xe06468, 0xf8a498], [0x5cb89c, 0x5cb89c, 0xb84860, 0xb84860]], princess2: [[0xc078e0, 0x8e4abc, 0x58b8ec, 0x2c7cc0], [0xf078b4, 0xb84c8c, 0xf0bc3c, 0xb87c1c], [0x8a4a9c, 0x8a4a9c, 0x2c6ca4, 0x2c6ca4]], plum2: [[0x8a58d0, 0x6a3ab0, 0xe8ac28, 0xb06c14], [0x728c40, 0x4c6430, 0x1c9088, 0x10585c]] };
function dye(mesh, list) {
  const m = mesh.verts, B = new Uint8Array((m.buffer ?? m).slice(m.byteOffset ?? 0, (m.byteOffset ?? 0) + m.byteLength)), c = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255], L = list.map((l) => l.map(c)), seen = new Map();
  for (let i = 16; i < B.length; i += 32) { const k = (B[i] << 16) | (B[i + 1] << 8) | B[i + 2]; let to = seen.get(k); if (to === undefined) { to = null; const p = [B[i], B[i + 1], B[i + 2]]; for (const [a, b, x, y] of L) { const d = sub(b, a), n = dot(d, d), t = n ? dot(sub(p, a), d) / n : 0, u = Math.max(-0.35, Math.min(1.35, t)); if (len(sub(p, add(a, mul(d, u)))) < 12) { to = add(x, mul(sub(y, x), u)).map((v) => Math.max(0, Math.min(255, Math.round(v)))); break; } } seen.set(k, to); } if (to) { B[i] = to[0]; B[i + 1] = to[1]; B[i + 2] = to[2]; } }
  return { ...mesh, verts: B };
}

// --- The hours ------------------------------------------------------------------------------------------------------------
// Where the sun stands (from north towards east, and how high), its colour, the light of the sky and of the ground, haze, glow, and the sky overhead.
const HOURS = [
  [6.6, 66, 9, [1.9, 1.2, 0.68], [0.36, 0.42, 0.6], [0.2, 0.18, 0.14], [0.8, 0.66, 0.62], 1.7, [1.5, 0.9, 0.5], [0.15, 0.3, 0.64], 1, 0],
  [8, 58, 24, [2.05, 1.7, 1.18], [0.4, 0.53, 0.74], [0.25, 0.25, 0.15], [0.62, 0.75, 0.86], 1.45, [1.15, 0.95, 0.66], [0.1, 0.31, 0.72], 1, 0],
  [11.5, 24, 56, [2.05, 1.95, 1.68], [0.42, 0.57, 0.84], [0.28, 0.3, 0.18], [0.5, 0.71, 0.93], 1.05, [0.95, 0.96, 0.88], [0.065, 0.26, 0.74], 1, 0],
  [16, -38, 32, [2.2, 1.66, 0.98], [0.42, 0.51, 0.7], [0.3, 0.25, 0.14], [0.72, 0.72, 0.72], 1.35, [1.35, 0.98, 0.52], [0.13, 0.32, 0.68], 1, 0],
  [18.4, -33, 9.5, [2.5, 1.12, 0.42], [0.46, 0.4, 0.56], [0.3, 0.19, 0.15], [0.92, 0.55, 0.42], 1.15, [2.0, 0.85, 0.3], [0.2, 0.22, 0.52], 1, 0],
  [19.4, -35, 3.5, [1.5, 0.5, 0.34], [0.36, 0.3, 0.52], [0.18, 0.13, 0.17], [0.6, 0.34, 0.46], 1.9, [1.5, 0.5, 0.36], [0.1, 0.11, 0.36], 1, 0.25],
  [20.2, 20, 14, [0.02, 0.03, 0.06], [0.2, 0.22, 0.42], [0.07, 0.08, 0.13], [0.2, 0.2, 0.38], 1.5, [0.34, 0.28, 0.44], [0.03, 0.05, 0.18], 1.1, 0.7],
  [22, 34, 40, [0.36, 0.5, 0.9], [0.13, 0.2, 0.42], [0.045, 0.075, 0.13], [0.075, 0.14, 0.3], 1.25, [0.18, 0.28, 0.52], [0.011, 0.026, 0.1], 1.18, 1],
];
export function daylight(h) {
  let i = 0; while (i < HOURS.length - 2 && h > HOURS[i + 1][0]) i++; const a = HOURS[i], b = HOURS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), m = (k) => (Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], t)) : lerp(a[k], b[k], t)), az = (m(1) * Math.PI) / 180, el = (m(2) * Math.PI) / 180;
  return { sun: [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], light: m(3), sky: m(4), earth: m(5), haze: m(6), thick: m(7) * 0.001, glow: m(8), zenith: m(9), bright: m(10), night: m(11) };
}

// --- How much of everything --------------------------------------------------------------------------------------------
// The first one is for a machine that has to paint every dot itself, without a graphics card: see `plain` in glsl.js.
export const LEVELS = [
  { name: 'light', plain: true, scale: 1, samples: 0, far: 512, wide: 512, near: 256, blades: 220, full: 5, reach: 15, flowers: 0, cards: 7, view: 0.45, dome: 512, puff: 24, motes: 0, bloom: 2, near1: 15 },
  { name: 'low', scale: 0.62, samples: 0, far: 1024, wide: 1024, near: 512, blades: 1500, full: 6, reach: 46, flowers: 30, cards: 16, view: 0.7, dome: 768, puff: 20, motes: 60, bloom: 3, near1: 45 },
  { name: 'medium', scale: 0.8, samples: 2, far: 2048, wide: 1024, near: 1024, blades: 2600, full: 7.5, reach: 62, flowers: 42, cards: 24, view: 0.85, dome: 1024, puff: 14, motes: 120, bloom: 4, near1: 60 },
  { name: 'high', scale: 1, samples: 4, far: 2048, wide: 2048, near: 1024, blades: 4096, full: 9, reach: 84, flowers: 60, cards: 34, view: 1, dome: 1536, puff: 14, motes: 200, bloom: 4, near1: 80 },
  { name: 'ultra', scale: 1, samples: 4, far: 4096, wide: 2048, near: 2048, blades: 5200, full: 14, reach: 110, flowers: 85, cards: 50, view: 1.3, dome: 2048, puff: 12, motes: 260, bloom: 5, near1: 110 },
];
const CH = 32, TUFT = 8, COPY = 12, FIELD = [-HALF, -HALF, 2 * HALF, 1];
/** From the world to what the sun sees: a box around `at`, `half` wide, in steps of whole dots so that edges stand still. */
function cast(sun, at, half, deep, dots) {
  const up = Math.abs(sun[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], x = norm(cross(up, sun)), y = cross(sun, x), q = (2 * half) / dots, a = Math.round(dot(at, x) / q) * q, b = Math.round(dot(at, y) / q) * q, c = dot(at, sun), eye = add(add(mul(x, a), mul(y, b)), mul(sun, c));
  const view = new Float32Array([x[0], y[0], sun[0], 0, x[1], y[1], sun[1], 0, x[2], y[2], sun[2], 0, -dot(x, eye), -dot(y, eye), -dot(sun, eye), 1]), clip = mmul(ortho(2 * half, 2 * half, -deep, deep), view);
  return { clip, pic: mmul(new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]), clip), right: x, top: y };
}

export class View {
  constructor(canvas, pick = () => 3) { this.gl = new GL(canvas); const level = pick(this.gl); this.canvas = canvas; this.q = { ...LEVELS[level] }; this.level = level; this.frameNo = 0; this.time = 0; this.data = new Float32Array(G.FRAME); this.gl.share(this.data); this.people = {}; this.programs(); }
  programs() {
    this.sets = {}; this.P = this.compile(['personShadow', 'groundShadow', 'stonesShadow', 'cardsShadow', 'puff', 'blade', 'ribbon', 'motes', 'fluff', 'lights', 'beam', 'bright', 'down', 'up', 'rays', 'finish']); this.dress(); Object.assign(this.P, this.next); this.next = null;
  }
  compile(list, plain) { const o = {}; for (const k of list) { const s = (plain && G[`plain${k[0].toUpperCase()}${k.slice(1)}`]) || G[k], say = (t) => (plain ? t.replace('\n', '\n#define PLAIN\n') : t); o[k] = this.gl.program(k, say(s.vs), say(s.fs), s.attribs, ['person', 'ground', 'stones', 'finish'].includes(k)); } return o; }
  /** Whatever has light falling on it comes in two kinds, a fine one and a plain one. Nobody waits for the one that is not worn. */
  dress() { const k = this.q.plain ? 'plain' : 'fine'; this.next = this.sets[k] ??= this.compile(['person', 'ground', 'range', 'grass', 'flowers', 'stones', 'cards', 'sky', 'water'], k === 'plain'); }
  /** Changes clothes as soon as the new ones are ready; until then the old ones will do. */
  change() { if (!this.next) return true; try { if (!this.gl.ready()) return false; Object.assign(this.P, this.next); this.gl.strict = 3; } catch (e) { console.warn(e.message); } this.next = null; return true; }
  ready() { return this.gl.ready(); }

  // --- From the workshop to the card ---------------------------------------------------------------------------------
  land(L) {
    const { gl } = this, { g } = gl, n = 513; this.ground = new Ground(L.H, L.whole, L.caves.map((c) => c.roof.h));
    const half = (f) => { const o = new Uint16Array(f.length), fb = new Float32Array(1), ib = new Uint32Array(fb.buffer); for (let i = 0; i < f.length; i++) { fb[0] = f[i]; const x = ib[0], s = (x >> 16) & 0x8000, e = ((x >> 23) & 255) - 112, m = x & 0x7fffff; o[i] = e <= 0 ? (e < -10 ? s : s | ((m | 0x800000) >> (14 - e))) : s | (e << 10) | (m >> 13); } return o; };
    const field = (H, n) => (gl.smooth ? gl.tex({ w: n, h: n, inner: g.R32F, format: g.RED, type: g.FLOAT, data: H }) : gl.tex({ w: n, h: n, inner: g.R16F, format: g.RED, type: g.HALF_FLOAT, data: half(H) })); this.T = { height: field(L.H, n), land: gl.tex({ w: 1024, h: 1024, data: L.land, mips: true, sharp: 4 }), info: gl.tex({ w: 512, h: 512, data: L.info }), noise: gl.tex({ w: L.W, h: L.W, data: L.noise, mips: true, wrap: true, sharp: 4 }), ripple: gl.tex({ w: L.W, h: L.W, data: L.ripple, mips: true, wrap: true, sharp: 4 }), rim: gl.tex({ w: 256, h: 1, data: L.rim, wrap: true }), cut: gl.tex({ w: 512, h: 512, inner: g.R32F, format: g.RED, type: g.FLOAT, data: new Float32Array(512 * 512).fill(-100), near: true, wrap: true }) };
    // Squares of land, in four finenesses, with a skirt around each so that no light shows through
    const V = [], I = [], at = new Map(), corner = (x, z, s) => { const k = `${x},${z},${s}`; if (!at.has(k)) { at.set(k, V.length / 3); V.push(x, s, z); } return at.get(k); }; this.lods = [];
    for (const s of [1, 2, 4, 8]) { const first = I.length; for (let z = 0; z < CH; z += s) for (let x = 0; x < CH; x += s) { const a = corner(x, z, 0), b = corner(x + s, z, 0), c = corner(x, z + s, 0), d = corner(x + s, z + s, 0); if (((x + z) / s) % 2) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
      for (let k = 0; k < CH; k += s) for (const [x0, z0, x1, z1] of [[k + s, 0, k, 0], [k, CH, k + s, CH], [0, k, 0, k + s], [CH, k + s, CH, k]]) { const a = corner(x0, z0, 0), b = corner(x1, z1, 0), c = corner(x0, z0, 1), d = corner(x1, z1, 1); I.push(a, c, b, b, c, d); } this.lods.push([first, I.length - first]); }
    const vb = gl.buffer(new Float32Array(V)), ib = gl.buffer(new Uint16Array(I), g.ELEMENT_ARRAY_BUFFER); this.square = { vao: gl.vao([{ buf: vb, stride: 12, list: [[0, 3, g.FLOAT, false, 0]] }], ib), n: 0, type: g.UNSIGNED_SHORT };
    this.chunks = []; for (let z = -HALF; z < HALF; z += CH) for (let x = -HALF; x < HALF; x += CH) { let lo = 1e9, hi = -1e9; for (let j = 0; j <= CH; j += 2) for (let i = 0; i <= CH; i += 2) { const h = L.H[(z + HALF + j) * n + x + HALF + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); } let cave = false; for (let j = 0; j <= CH && !cave; j++) for (let i = 0; i <= CH && !cave; i++) { const k = (z + HALF + j) * n + x + HALF + i; cave = L.H[k] !== L.whole[k]; } this.chunks.push({ x, z, lo, hi, cave, cx: x + CH / 2, cz: z + CH / 2, cy: (lo + hi) / 2, r: Math.hypot(CH * 0.71, (hi - lo) / 2) + 1, d: 0, lod: 0 }); }
    // The mountain over the cave, and the ceiling: two more pieces of land, with pictures of their own
    this.caves = CAVES.map(({ x: X, z: Z, n: N }, c) => {
      const { lid, roof } = L.caves[c], m = N + 1, grid = new Float32Array(m * m * 3); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < m; i++, k += 3) { grid[k] = i; grid[k + 2] = j; } const buf = gl.buffer(grid), b = { lo: 1e9, hi: -1e9, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (const k of lid.cells) { const x = X + (k % m), z = Z + Math.floor(k / m); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.lo = Math.min(b.lo, roof.h[k]); b.hi = Math.max(b.hi, lid.h[k]); }
      return { at: [(b.x0 + b.x1) / 2, (b.lo + b.hi) / 2, (b.z0 + b.z1) / 2], r: Math.hypot(b.x1 - b.x0, b.z1 - b.z0, b.hi - b.lo) / 2, skins: [[lid, 1], [roof, -1]].map(([o, face]) => ({ n: o.cells.length, mesh: { vao: gl.vao([{ buf, stride: 12, list: [[0, 3, g.FLOAT, false, 0]] }], gl.buffer(o.cells, g.ELEMENT_ARRAY_BUFFER)), n: 0, type: g.UNSIGNED_SHORT }, field: [X, Z, N, face], height: field(o.h, m), land: gl.tex({ w: N * 2, h: N * 2, data: o.land, mips: true, sharp: 4 }), info: gl.tex({ w: N, h: N, data: o.info }) })) };
    });
    // Where there is any grass at all
    this.patches = []; for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { let m = 0; for (let b = 0; b < 16; b += 3) for (let a = 0; a < 16; a += 3) m = Math.max(m, L.land[((j * 16 + b) * 1024 + i * 16 + a) * 4 + 3]); if (m < 16) continue; const x = i * TUFT - HALF, z = j * TUFT - HALF; this.patches.push([x, z, this.ground.height(x + 4, z + 4)]); }
    const S = new Uint16Array(6000 * 4); let s = 77; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; for (let i = 0; i < 6000; i++) { S[i * 4] = ((0.5 + i * 0.7548776662) % 1) * 65535; S[i * 4 + 1] = ((0.5 + i * 0.5698402910) % 1) * 65535; S[i * 4 + 2] = rnd() * 65535; S[i * 4 + 3] = rnd() * 65535; }
    this.seeds = gl.vao([{ buf: gl.buffer(S), stride: 8, each: 1, list: [[0, 4, g.UNSIGNED_SHORT, true, 0]] }]); this.none = gl.vao([]);
    this.copies = L.copies; this.fl = { all: L.flowers, cells: L.cells, pick: new Float32Array(L.flowers.length) }; this.far = gl.mesh(L.far);
    const q = gl.buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); this.pool = gl.vao([{ buf: q, stride: 8, list: [[0, 2, g.FLOAT, false, 0]] }]);
  }
  props(O) {
    const { gl } = this, { g } = gl; Object.assign(this.T, { leaf: gl.tex({ levels: O.leaves, wrap: false, sharp: 2 }), vapour: gl.tex({ w: O.vapour.S, h: O.vapour.S, d: O.vapour.S, inner: g.RG8, format: g.RG, data: O.vapour.data, wrap: true }) });
    const room = (n) => { const buf = gl.buffer(n * COPY * 4, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); return { buf, data: new Float32Array(n * COPY), n: 0 }; }, stream = (b) => ({ buf: b.buf, stride: COPY * 4, each: 1, list: [[6, 4, g.FLOAT, false, 0], [7, 4, g.FLOAT, false, 16], [8, 4, g.FLOAT, false, 32]] });
    // Trees: one pool of copies for each of four distances
    this.trees = []; for (const k in O.trees) { const t = O.trees[k], list = this.copies[k]; if (!list) continue; const n = list.length / COPY, rings = [0, 1, 2, 3].map(() => { const b = room(n); return { b, cards: gl.mesh(t.cards, [stream(b)]), wood: t.wood && gl.mesh(t.wood, [stream(b)]) }; }); this.trees.push({ k, list, n, rings, count: t.n, leaf: t.leaf, high: t.high, mid: k === 'bush' ? 0.5 : t.high * 0.55, r: k === 'bush' ? 1.3 : t.high * 0.62 }); }
    this.rocks = []; for (const k in O.stones) { const t = O.stones[k], list = this.copies[k] ?? new Float32Array(0), n = list.length / COPY + (k === 'heart' ? 48 : 16), sides = [t.near, t.far].map((m) => { const b = room(n); return { b, mesh: gl.mesh(m, [stream(b)]) }; }); this.rocks.push({ k, list, sides, r: { arch: 6, pillar: 4.7, cane: 5.6, rampart: 2.9, rainbow: 4.2, balloon: 5, banner: 6.5, wafer: 4, cherry: 2.4, cornet: 2.6, house: 8, front: 8, roof: 8.5 }[k] ?? 2, small: k.startsWith('rock') }); }
    const fb = gl.buffer(this.fl.all.length * 4, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); this.fl.buf = fb; this.fl.mesh = gl.mesh(O.flower, [{ buf: fb, stride: 32, each: 1, list: [[6, 4, g.FLOAT, false, 0], [7, 4, g.FLOAT, false, 16]] }]);
    this.wonder = gl.mesh(O.wonder.mesh); this.lamps = { n: O.wonder.lights.length / 4, vao: gl.vao([{ buf: gl.buffer(O.wonder.lights), stride: 16, each: 1, list: [[0, 4, g.FLOAT, false, 0]] }]) };
    for (const k in O.people) this.people[k] = gl.mesh(O.people[k]);
    { const buf = gl.buffer(CLOTH, g.ARRAY_BUFFER, g.DYNAMIC_DRAW), idx = gl.buffer(PATTERN, g.ELEMENT_ARRAY_BUFFER); this.loom = { buf, n: PATTERN.length, type: g.UNSIGNED_SHORT, vao: gl.vao([{ buf, stride: 32, list: [[0, 3, g.FLOAT, false, 0], [1, 3, g.BYTE, true, 12], [2, 4, g.UNSIGNED_BYTE, true, 16], [3, 4, g.UNSIGNED_BYTE, true, 20], [4, 4, g.UNSIGNED_BYTE, false, 24, true], [5, 4, g.UNSIGNED_BYTE, true, 28]] }], idx) }; }
    const spark = (n) => { const buf = gl.buffer(n * 48, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); return { buf, max: n, vao: gl.vao([{ buf, stride: 48, each: 1, list: [[0, 4, g.FLOAT, false, 0], [1, 4, g.FLOAT, false, 16], [2, 4, g.FLOAT, false, 32]] }]) }; }; this.sparks = [spark(1400), spark(900)];
    const rb = gl.buffer(24 * 260, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); this.tail = { buf: rb, vao: gl.vao([{ buf: rb, stride: 24, list: [[0, 3, g.FLOAT, false, 0], [1, 3, g.FLOAT, false, 12]] }]) };
    this.outfit();
  }
  /** The same person in other clothes, for when two want to be the same. */
  twin(name, mesh) { this.people[name] = this.gl.mesh(dye(mesh, DYES[name] ?? [])); }
  /** Everything whose size depends on how good the picture should be. */
  outfit() {
    const { gl, q } = this, { g } = gl; this.dress(); for (const k of ['farA', 'farB', 'mateA', 'mateB', 'wideA', 'wideB', 'nearT', 'dome0', 'dome1', 'dome2']) { this[k]?.free(); this[k] = null; }
    const sh = (this.shade = (n) => gl.target({ w: n, h: n, color: false, depth: true, shadow: true })); this.farA = sh(q.far); this.farB = sh(q.far); this.wideA = sh(q.wide); this.wideB = sh(q.wide); this.nearT = sh(q.near); for (const k of [0, 1, 2]) { this[`dome${k}`] = gl.target({ w: q.dome, h: q.dome }); gl.into(this[`dome${k}`]); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
    this.bake = { far: null, wide: null, mate: null }; this.cloud = { a: 0, b: 1, c: 2, tile: 0, mix: 1 }; this.size = null;
  }
  /** The picture itself, as large as the window and the speed of the machine allow. */
  resize(w, h, split = false) {
    const { gl, q } = this, W = Math.max(64, Math.round(w * q.scale)), H = Math.max(36, Math.round(h * q.scale)); if (this.size && this.size[0] === W && this.size[1] === H && this.size[2] === w && this.size[3] === h && this.split === split) return;
    this.split = split; if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } for (const r of this.rooms ?? []) for (const t of [r.main, r.scene, ...r.mist, r.shaft]) t?.free();
    const most = gl.g.getParameter(gl.g.MAX_SAMPLES); const room = (W) => { const main = q.samples > 1 ? gl.target({ w: W, h: H, samples: Math.min(q.samples, most), depth: true }) : null, scene = gl.target({ w: W, h: H, depth: !main }), mist = []; let a = Math.max(8, W >> 2), b = Math.max(8, H >> 2); for (let i = 0; i < q.bloom; i++) { mist.push(gl.target({ w: a, h: b })); a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); } return { main, scene, mist, shaft: gl.target({ w: Math.max(8, W >> 2), h: Math.max(8, H >> 2) }), dots: [W, H] }; };
    this.size = [W, H, w, h]; this.rooms = [room(W)]; if (split) this.rooms.push(room(Math.max(32, W >> 1)));
  }
  /** From here to there, in dots of the screen: the whole of it, or one half. */
  share({ x, w }) { const W = this.canvas.width, a = Math.round(x * W); return [a, 0, Math.round((x + w) * W) - a, this.canvas.height]; }
  aspect(w) { const [, , a, b] = this.share({ x: 0, w }); return a / b; }

  // --- Shadows ------------------------------------------------------------------------------------------------------------
  /** Shadows of all that stands still. They are made in the background, a few pieces at a time, and change places when done. */
  shadows(sun, at, now, mate) {
    for (const [k, half, deep, fine] of [['far', 66, 190, 1], ['wide', 262, 420, 2]]) {
      if (mate && k === 'wide') continue; const key = mate ? 'mate' : k; for (const s of ['A', 'B']) this[key + s] ??= this.shade(this.q.far); const b = (this.bake[key] ??= { at: null, sun: null, job: null }), moved = !b.at || (k === 'far' && Math.hypot(b.at[0] - at[0], b.at[2] - at[2]) > 14) || dot(b.sun, sun) < (k === 'far' ? 0.99999 : 0.99995);
      if (!b.job && moved) b.job = { i: 0, at: k === 'far' ? [...at] : [0, 10, 0], sun: [...sun], n: 0 }; if (!b.job) continue;
      const { gl } = this, { g } = gl, j = b.job, T = this[`${key}B`]; j.C ??= cast(j.sun, j.at, half, deep, T.w); const steps = [() => this.castLand(j.C, j.at, half, fine), () => this.castRocks(j.C, j.at, half, k), ...this.trees.map((t) => () => this.castTrees(j.C, j.at, half, t, k))];
      do { gl.into(T); g.enable(g.DEPTH_TEST); g.depthMask(true); if (j.i === 0) g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.6, 3); steps[j.i++](); g.disable(g.POLYGON_OFFSET_FILL); } while (now && j.i < steps.length);
      if (j.i >= steps.length) { [this[`${key}A`], this[`${key}B`]] = [this[`${key}B`], this[`${key}A`]]; b.at = j.at; b.sun = j.sun; b.m = j.C.pic; b.job = null; } else if (!now) break;
    }
  }
  castLand(C, at, half, fine) { const { gl, T } = this; gl.use(this.P.groundShadow, { uHeight: T.height, uCast: C.clip, uField: FIELD }); gl.g.disable(gl.g.CULL_FACE); for (const c of this.chunks) if (Math.hypot(c.cx - at[0], c.cz - at[2]) < half * 1.42 + 190 * (half < 100 ? 1 : 0) + 23) { const [f, n] = this.lods[c.cave ? 0 : fine]; gl.set({ uChunk: [c.x, c.z, 9] }); gl.draw(this.square, 0, f, n); } for (const c of this.caves) for (const o of c.skins) { gl.use(this.P.groundShadow, { uHeight: o.height, uCast: C.clip, uField: o.field, uChunk: [o.field[0], o.field[1], 0] }); gl.draw(o.mesh, 0, 0, o.n); } }
  castRocks(C, at, half, k) { const { gl } = this, { g } = gl; gl.use(this.P.stonesShadow, { uCast: C.clip }); g.disable(g.CULL_FACE); for (const o of this.rocks) { if (o.k === 'roof' || o.k === 'front') continue; const { b, mesh } = o.sides[o.k === 'house' ? 0 : 1], n = this.gather(o.list, b.data, (x, z, s) => Math.hypot(x - at[0], z - at[2]) < half * 1.5 + 8 && (k === 'far' || s * o.r > 1.6)); if (n) { this.send(b, n); gl.draw(mesh, n); } } }
  castTrees(C, at, half, t, k) {
    const { gl } = this, { g } = gl, wide = k === 'wide'; if (wide && t.k === 'bush') return; const R = t.rings[3], n = this.gather(t.list, R.b.data, (x, z) => Math.hypot(x - at[0], z - at[2]) < half * 1.5 + 8); if (!n) return; this.send(R.b, n); g.disable(g.CULL_FACE); const want = wide ? 0.16 : 0.5;
    gl.use(this.P.cardsShadow, { uCast: C.clip, uLeaf: this.T.leaf, uCard: [t.leaf, t.count, want, 0], uRight: C.right, uTop: C.top }); gl.draw(R.cards, n, 0, Math.ceil(t.count * want * 1.08) * 6); if (R.wood) { gl.use(this.P.stonesShadow, { uCast: C.clip }); gl.draw(R.wood, n); }
  }
  gather(list, to, keep) { let n = 0; for (let i = 0; i < list.length; i += COPY) { if (!keep(list[i], list[i + 2], list[i + 3])) continue; for (let k = 0; k < COPY; k++) to[n + k] = list[i + k]; n += COPY; } return n / COPY; }
  send(b, n) { const { g } = this.gl; g.bindBuffer(g.ARRAY_BUFFER, b.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, b.data, 0, n * COPY); b.n = n; }

  // --- Clouds -------------------------------------------------------------------------------------------------------------
  clouds(dt, all) {
    const { gl, q, T } = this, { g } = gl, c = this.cloud, n = q.puff, one = () => { const D = this[`dome${c.c}`], w = D.w / n, x = Math.floor(c.tile % n) * w, y = Math.floor(c.tile / n) * w; gl.into(D); g.enable(g.SCISSOR_TEST); g.scissor(Math.floor(x), Math.floor(y), Math.ceil(w) + 1, Math.ceil(w) + 1); if (c.tile === 0) c.drift = [this.time * 9 + 5200, this.time * 5 + 900]; gl.g.bindVertexArray(this.none); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE); gl.use(this.P.puff, { uVapour: T.vapour, uNoise: T.noise, uCloud: [c.drift[0], c.drift[1], this.sky ?? 0.84, 0] }); g.drawArrays(g.TRIANGLES, 0, 3); g.disable(g.SCISSOR_TEST); c.tile++; };
    if (all) { c.tile = 0; while (c.tile < n * n) one(); [c.a, c.b, c.c] = [c.c, c.c, c.a === c.c ? c.b : c.a]; const free = [0, 1, 2].filter((k) => k !== c.b); c.a = c.b; c.c = free[0]; c.mix = 1; c.tile = 0; return; }
    c.mix = Math.min(1, c.mix + dt / 3.2); if (c.tile < n * n) one(); else if (c.mix >= 1) { const old = c.a; c.a = c.b; c.b = c.c; c.c = old === c.a || old === c.b ? [0, 1, 2].find((k) => k !== c.a && k !== c.b) : old; c.mix = 0; c.tile = 0; }
  }

  // --- One picture -----------------------------------------------------------------------------------------------------------
  /** s: { eye, to, fov, roll, hour, focus, wind, lamps, push, people, blades, trails, sparks: [glow, matte], beams, bloom, veil, bars, dream, burn, lit } */
  draw(s, dt, { now = false, pane = { i: 0, x: 0, w: 1 } } = {}) {
    this.change(); const { gl, q, T, P } = this, { g } = gl; if (gl.lost) return; this.time = s.time; this.frameNo++; const clock = performance.now(), slow = clock - (this.drawn ?? clock) > 150; this.drawn = clock; if (gl.strict || slow || this.frameNo % 90 === 0) { gl.current = null; if (g.getError() && !gl.strict) gl.strict = 2; } if (!pane.i) gl.calls = gl.tris = 0; Object.assign(this, this.rooms[pane.w < 1 && this.rooms[1] ? 1 : 0]); this.at = this.share(pane); const [W, H] = this.dots, far = pane.i ? 'mate' : 'far', D = daylight(s.hour), F = this.data;
    const aspect = this.at[2] / this.at[3], tan = Math.tan(s.fov / 2), up = s.roll ? [Math.sin(s.roll), Math.cos(s.roll), 0] : [0, 1, 0], view = lookAt(s.eye, s.to, up), vp = mmul(perspective(s.fov, aspect, 0.12, 5200), view), planes = frustum(vp), right = [view[0], view[4], view[8]], top = [view[1], view[5], view[9]], eye = s.eye;
    this.shadows(D.sun, s.focus, now || !this.bake.wide?.m || !this.bake[far]?.m, !!pane.i); const N = cast(D.sun, add(s.focus, [0, 0.6, 0]), 9.5, 24, q.near);
    F.set(vp, 0); F.set(this.bake[far].m, 16); F.set(N.pic, 32); F.set([...eye, s.time], 48); F.set([...D.sun, 1], 52); F.set([...D.light, 0.62 * (1 - D.night * 0.5)], 56); F.set([...D.sky, D.bright * (s.bright ?? 1)], 60); F.set([...D.earth, 0], 64); F.set([...D.haze, D.thick * (s.thick ?? 1)], 68); F.set([...D.glow, 0.011], 72); F.set([...s.wind, 0], 76);
    F.fill(0, 80, 128); s.lamps.slice(0, 4).forEach((l, i) => { F.set([...l.p, l.r], 80 + i * 8); F.set([...l.c, 0], 84 + i * 8); }); s.push.slice(0, 4).forEach((l, i) => F.set([...l.p, l.r], 112 + i * 4)); F.set([W, H, tan / (H / 2), 1 / H], 128); F.set([...D.zenith, 0], 132); F.set([...right, tan * aspect], 136); F.set([...top, tan], 140); F.set([D.night, q.flowers, 0, step(0, 1, this.cloud.mix)], 144); F.set(this.bake.wide.m, 148);
    gl.share(F); if (!pane.i) this.clouds(dt, now); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.enable(g.CULL_FACE);
    // Shadows of those who move
    gl.into(this.nearT); g.clear(g.DEPTH_BUFFER_BIT); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 2); for (const p of s.people) if (Math.hypot(p.body.core[0] - s.focus[0], p.body.core[2] - s.focus[2]) < 13) { gl.use(P.personShadow, { uBones: p.body.skin }); gl.draw(this.people[p.mesh]); if (p.cloth) this.hang(p.cloth, P.personShadow, {}); } g.disable(g.POLYGON_OFFSET_FILL);
    const light = { uFarMap: this[`${far}A`].depth, uWideMap: this.wideA.depth, uNearMap: this.nearT.depth, uNoise: T.noise }, dome = { uDomeA: this[`dome${this.cloud.a}`].color, uDomeB: this[`dome${this.cloud.b}`].color };
    gl.into(this.main ?? this.scene); if (P.sky.off) g.clearColor(...D.haze.map(Math.sqrt), 0); else g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); const sees = (x, y, z, r) => inside(planes, x, y, z, r);
    for (const p of s.people) { const c = p.body.core; if (p.hide || !sees(c[0], c[1], c[2], 2.5 * p.body.size)) continue; gl.use(P.person, { ...light, uBones: p.body.skin, uTint: p.tint ?? [0, 0, 0, 0], uFlash: p.flash ?? [0, 0], uThin: p.thin ?? 0 }); gl.draw(this.people[p.mesh]); if (p.cloth) this.hang(p.cloth, P.person, { ...light, uTint: [0, 0, 0, 0], uFlash: [0, 0], uThin: p.thin ?? 0 }); }
    this.drawRocks(light, sees, eye, s); this.drawLand(light, sees, eye); this.drawTrees(light, sees, eye, right, top); this.drawGrass(light, sees, eye, s);
    if (!s.noFar) { gl.use(P.range, { ...light, uAt: [0, 0, 0, 1] }); gl.draw(this.far); const f = PLACE.far; gl.set({ uAt: [f[0], 20, f[1], 1] }); gl.draw(this.wonder); }
    g.bindVertexArray(this.none); g.disable(g.CULL_FACE); g.depthMask(false); gl.use(P.sky, { uNoise: T.noise, ...dome }); g.drawArrays(g.TRIANGLES, 0, 3); g.depthMask(true);
    const [lx, lz] = PLACE.lake; if (sees(lx, 0, lz, 84)) { gl.use(P.water, { ...light, ...dome, uHeight: T.height, uLand: T.land, uRipple: T.ripple, uRim: T.rim, uPool: [lx, lz, 92, 76] }); g.bindVertexArray(this.pool); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    // Things made of light; they add to what is behind them
    g.enable(g.BLEND); g.depthMask(false); const Fp = PLACE.far; g.blendFunc(g.ONE, g.ONE); gl.use(P.lights, { uAt: [Fp[0], 20, Fp[1], 1], uLit: s.lit ?? 1 }); g.bindVertexArray(this.lamps.vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.lamps.n);
    g.bindVertexArray(this.none); for (const b of s.beams) { gl.use(P.beam, { uAt: [...b.p, b.w], uTint: b.c }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    const [glow, matte] = s.sparks; if (matte.n) { g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); this.drawSparks(this.sparks[1], matte, 1); }
    g.blendFunc(g.ONE, g.ONE); if (glow.n) this.drawSparks(this.sparks[0], glow, 0); gl.use(P.fluff, { uHeight: T.height }); g.bindVertexArray(this.none); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, q.motes);
    g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); for (const t of s.trails) if (t.n > 3) { g.bindBuffer(g.ARRAY_BUFFER, this.tail.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, t.data, 0, t.n * 6); gl.use(P.ribbon, { uTint: t.c }); g.bindVertexArray(this.tail.vao); g.drawArrays(g.TRIANGLE_STRIP, 0, t.n); }
    g.bindVertexArray(this.none); for (const b of s.blades) if (b.power > 0.01) { gl.use(P.blade, { uFrom: [...b.from, b.w], uTo: [...b.to, b.power], uTint: b.c }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    g.disable(g.BLEND); g.depthMask(true); this.develop(s, D, vp);
  }
  /** Cloth has two sides, and a new shape every time. */
  hang(c, prog, more) { const { gl } = this, { g } = gl; g.bindBuffer(g.ARRAY_BUFFER, this.loom.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, c.buf); gl.use(prog, { ...more, uBones: c.skin }); g.disable(g.CULL_FACE); gl.draw(this.loom); g.enable(g.CULL_FACE); }
  drawLand(light, sees, eye) {
    const { gl, T, q } = this, seen = this.chunks.filter((c) => sees(c.cx, c.cy, c.cz, c.r)); for (const c of seen) c.d = Math.hypot(Math.max(0, Math.abs(c.cx - eye[0]) - 16), Math.max(0, c.lo - eye[1], eye[1] - c.hi), Math.max(0, Math.abs(c.cz - eye[2]) - 16)); seen.sort((a, b) => a.d - b.d); gl.use(this.P.ground, { ...light, uHeight: T.height, uLand: T.land, uInfo: T.info, uRipple: T.ripple, uField: FIELD });
    for (const c of seen) { const l = c.cave || c.d < q.near1 ? 0 : c.d < q.near1 * 2.2 ? 1 : c.d < q.near1 * 4.5 ? 2 : 3, [f, n] = this.lods[l]; gl.set({ uChunk: [c.x, c.z, 9 + 1.5 * 2 ** l] }); gl.draw(this.square, 0, f, n); }
    for (const { at, r, skins } of this.caves) if (sees(...at, r)) for (const o of skins) { if (o.field[3] < 0 && Math.hypot(at[0] - eye[0], at[2] - eye[2]) > r + 60) continue; gl.use(this.P.ground, { ...light, uHeight: o.height, uLand: o.land, uInfo: o.info, uRipple: T.ripple, uField: o.field, uChunk: [o.field[0], o.field[1], 0] }); gl.draw(o.mesh, 0, 0, o.n); }
  }
  drawRocks(light, sees, eye, s) {
    const { gl, q } = this, d2 = (x, y, z) => (x - eye[0]) ** 2 + (y - eye[1]) ** 2 + (z - eye[2]) ** 2; gl.use(this.P.stones, light);
    for (const o of this.rocks) {
      if (s.open && (o.k === 'roof' || o.k === 'front')) continue; // a doll's house
      const A = o.sides[0].b.data, B2 = o.sides[1].b.data, reach = o.small ? 150 * q.view : 420; let a = 0, b = 0; const list = o.list, put = (L, i) => { const x = L[i], y = L[i + 1], z = L[i + 2], S = L[i + 3], R = o.r * S, d = d2(x, y, z); if (d > (reach * S) ** 2 || !sees(x, y + R * 0.4, z, R)) return; const near = d < ((o.small ? 16 : 34) * S * q.view) ** 2, to = near ? A : B2, n = near ? a : b; if (n >= to.length) return; for (let k = 0; k < COPY; k++) to[n + k] = L[i + k]; if (near) a += COPY; else b += COPY; };
      for (let i = 0; i < list.length; i += COPY) put(list, i); const more = s.things?.[o.k]; if (more) for (let i = 0; i < more.length; i += COPY) put(more, i); if (a) { this.send(o.sides[0].b, a / COPY); gl.draw(o.sides[0].mesh, a / COPY); } if (b) { this.send(o.sides[1].b, b / COPY); gl.draw(o.sides[1].mesh, b / COPY); }
    }
  }
  drawTrees(light, sees, eye, right, top) {
    const { gl, q, T } = this, { g } = gl, full = q.cards, cuts = [full * 1.3, full * 2.6, q.plain ? 90 : full * 5.5, 1e9], fade = this.main ? 1 : 0, few = q.plain ? 0.028 : 0.085;
    for (const t of this.trees) {
      const n = [0, 0, 0, 0], list = t.list, far = t.k === 'bush' ? 95 * q.view : 560; t.near = [1e9, 1e9, 1e9, 1e9];
      for (let i = 0; i < list.length; i += COPY) { const x = list[i], y = list[i + 1], z = list[i + 2], S = list[i + 3], d = Math.hypot(x - eye[0], y + t.mid * S - eye[1], z - eye[2]); if (d > far || !sees(x, y + t.mid * S, z, t.r * S)) continue; const k = d < cuts[0] ? 0 : d < cuts[1] ? 1 : d < cuts[2] ? 2 : 3, to = t.rings[k].b.data; for (let c = 0; c < COPY; c++) to[n[k] + c] = list[i + c]; n[k] += COPY; const e = Math.hypot(x - eye[0], y - eye[1], z - eye[2]); if (e < t.near[k]) t.near[k] = e; }
      t.seen = n.map((v, k) => { if (v) this.send(t.rings[k].b, v / COPY); return v / COPY; });
    }
    gl.use(this.P.stones, light); for (const t of this.trees) t.rings.forEach((r, k) => { if (r.wood && t.seen[k] && k < 3) gl.draw(r.wood, t.seen[k]); });
    g.disable(g.CULL_FACE); if (fade) { g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); g.colorMask(true, true, true, false); } gl.use(this.P.cards, { ...light, uLeaf: T.leaf, uHard: fade ? 0 : 1, uRight: right, uTop: top });
    for (const t of this.trees) for (let k = 0; k < 4; k++) if (t.seen[k]) { const want = clamp((full / Math.max(1, t.near[k])) ** 1.15, few, 1); gl.set({ uCard: [t.leaf, t.count, full, few] }); gl.draw(t.rings[k].cards, t.seen[k], 0, Math.min(t.count, Math.ceil(t.count * (want + 0.01))) * 6); }
    g.colorMask(true, true, true, true); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE); g.enable(g.CULL_FACE);
  }
  drawGrass(light, sees, eye, s) {
    const { gl, q, T } = this, { g } = gl; g.disable(g.CULL_FACE); gl.use(this.P.grass, { ...light, uHeight: T.height, uCut: T.cut, uLand: T.land, uInfo: T.info, uDens: [q.full, q.reach, q.blades, 0.46], uBurn: s.burn ?? [0.4, 1, 0.5] }); g.bindVertexArray(this.seeds); this.bladesDrawn = 0;
    for (const [x, z, h] of this.patches) {
      const dx = Math.max(0, Math.abs(x + 4 - eye[0]) - 4), dz = Math.max(0, Math.abs(z + 4 - eye[2]) - 4), d = Math.hypot(dx, dz); if (d > q.reach || !sees(x + 4, h + 0.3, z + 4, 6.4)) continue;
      const want = Math.min(1, (q.full / Math.max(d, 0.1)) ** 1.35) * step(q.reach, q.reach * 0.72, d), n = Math.min(q.blades, Math.ceil(q.blades * want)), seg = d < q.full * 1.1 ? 4 : d < q.full * 2.9 ? 2 : 1; if (n < 1) continue; gl.set({ uPatch: [x, z, TUFT, seg] }); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, seg * 2 + 1, n); gl.calls++; gl.tris += n * (seg * 2 - 1); this.bladesDrawn += n;
    }
    const f = this.fl; let n = 0; for (let i = 0; i < f.cells.length; i += 4) { const x = f.cells[i], z = f.cells[i + 1]; if (Math.hypot(x - eye[0], z - eye[2]) > q.flowers + 11 || !sees(x, this.ground.height(x, z), z, 13)) continue; const a = f.cells[i + 2] * 8, b = f.cells[i + 3] * 8; f.pick.set(f.all.subarray(a, a + b), n); n += b; }
    if (n) { g.bindBuffer(g.ARRAY_BUFFER, f.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, f.pick, 0, n); gl.use(this.P.flowers, { ...light, uCut: T.cut }); gl.draw(f.mesh, n / 8); } g.enable(g.CULL_FACE);
  }
  drawSparks(b, list, matte) { const { gl } = this, { g } = gl, n = Math.min(b.max, list.n); g.bindBuffer(g.ARRAY_BUFFER, b.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, list.data, 0, n * 12); gl.use(this.P.motes, { uNoise: this.T.noise, uMatte: matte }); g.bindVertexArray(b.vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); }
  /** The sabre has been through here: the grass remembers it for a while. */
  mow(x, z, r) { const { g } = this.gl, R = Math.ceil(r * 8), cx = Math.floor(x * 8), cz = Math.floor(z * 8), one = new Float32Array([this.time]); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.T.cut.t); for (let j = -R; j <= R; j++) { const half = Math.floor(Math.sqrt(Math.max(0, R * R - j * j))); if (!half) continue; const row = (((cz + j) % 512) + 512) % 512; let a = cx - half, n = half * 2 + 1; while (n > 0) { const c = ((a % 512) + 512) % 512, k = Math.min(n, 512 - c); this.row ??= new Float32Array(512); this.row.fill(one[0], 0, k); g.texSubImage2D(g.TEXTURE_2D, 0, c, row, k, 1, g.RED, g.FLOAT, this.row, 0); a += k; n -= k; } } }

  /** Glow, sunbeams, colours, and on to the screen. */
  develop(s, D, vp) {
    const { gl, P, scene, mist, shaft } = this, { g } = gl; if (this.main) { g.bindFramebuffer(g.READ_FRAMEBUFFER, this.main.f); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, scene.f); g.blitFramebuffer(0, 0, scene.w, scene.h, 0, 0, scene.w, scene.h, g.COLOR_BUFFER_BIT, g.NEAREST); }
    g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.bindVertexArray(this.none); const page = (o, prog, v) => { gl.into(o); gl.use(prog, v); g.drawArrays(g.TRIANGLES, 0, 3); }, dot1 = (t, k = 0.5) => [k / t.w, k / t.h, 1, 1];
    page(mist[0], P.bright, { uPic: scene.color, uDot: dot1(scene, 1) }); const S = D.sun, e = s.eye, far = [e[0] + S[0] * 1000, e[1] + S[1] * 1000, e[2] + S[2] * 1000], w = vp[3] * far[0] + vp[7] * far[1] + vp[11] * far[2] + vp[15], sx = (vp[0] * far[0] + vp[4] * far[1] + vp[8] * far[2] + vp[12]) / w, sy = (vp[1] * far[0] + vp[5] * far[1] + vp[9] * far[2] + vp[13]) / w, seen = w > 0 ? step(1.9, 1.05, Math.max(Math.abs(sx), Math.abs(sy))) : 0, beam = seen * lerp(0.75, 0.22, D.night);
    if (beam > 0.01) page(shaft, P.rays, { uPic: mist[0].color, uDot: dot1(mist[0]), uSunAt: [sx * 0.5 + 0.5, sy * 0.5 + 0.5, 1, scene.w / scene.h] }); else { gl.into(shaft); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); }
    for (let i = 1; i < mist.length; i++) page(mist[i], P.down, { uPic: mist[i - 1].color, uDot: dot1(mist[i - 1], 1) }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let i = mist.length - 1; i > 0; i--) page(mist[i - 1], P.up, { uPic: mist[i].color, uDot: [0.5 / mist[i].w, 0.5 / mist[i].h, 0.85, 1] }); g.disable(g.BLEND);
    gl.into(null, ...this.at); gl.use(P.finish, { uPic: scene.color, uBloom: mist[0].color, uRays: shaft.color, uDot: [1 / scene.w, 1 / scene.h, this.q.scale < 1 ? 0.34 : 0.16, 1], uGrade: [s.bloom ?? 0.62, s.vivid ?? 1.1, 0.24, 0.34], uBars: [(s.bars ?? 0) * 0.085, 0.9, s.dream ?? 0, 0], uVeil: s.veil ?? [0, 0, 0, 0], uBeam: mul(D.glow, beam * 0.5) }); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.DEPTH_TEST); if (gl.strict) { gl.trust(); gl.strict--; }
  }
  free() { this.gl.free(); }
}
