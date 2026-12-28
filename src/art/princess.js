// The princess: same skeleton as Santa, so every pose he knows, she knows.
// Winter dress, long braid, tiara, and a slimmer jetpack of her own.
import { ramp } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { SANTA, REST, POSES, cycle, fist } from './santa.js';
import { PORTRAIT_W, PORTRAIT_H } from './portrait.js';
import { INK, SKIN, FUR, BRASS, BLACK } from './palette.js';

const RAD = Math.PI / 180, THIGH = 12.5, SHIN = 12, UPPER = 8.5, FORE = 8;
const DRESS = ramp([0x2a0c40, 0x541c74, 0x8c34a4, 0xc458c8, 0xf090e0, 0xffd0f4], 9), HEM = ramp([0x3c1454, 0x7c2c94, 0xb850bc], 6);
const HAIR = ramp([0x24100c, 0x4c2414, 0x7c4420, 0xac6c34, 0xdca054, 0xffd890], 9), HAIR_LINE = 0x2c140e;
const PEARL = ramp([0x4c4468, 0x8c84ac, 0xc8c0dc, 0xf4ecf8, 0xffffff], 8), ROSE = ramp([0x5c2430, 0xb05868, 0xf09c9c, 0xffd8c8], 7), BOOT = ramp([0x1c0c28, 0x3c1c4c, 0x643470, 0x9860a0, 0xd0a0d0], 7);
const LIP = 0xc84860, EYE = 0x3c9c70;

function drawPrincess(pose, jet) {
  const o = { ...REST, ...pose }, { p, M, S, shape, path } = studio(SANTA.w, SANTA.h);
  const legs = [0, 1].map((i) => {
    const a = o.thigh[i] * RAD, b = a - o.knee[i] * RAD, kx = THIGH * Math.sin(a), ky = THIGH * Math.cos(a);
    return { kx, ky, ax: kx + SHIN * Math.sin(b), ay: ky + SHIN * Math.cos(b), b };
  });
  const low = Math.max(legs[0].ay, legs[1].ay), L = o.lean * RAD, hx = SANTA.cx, hy = o.air ?? SANTA.foot - 5 - low;
  const along = (f, u) => [hx + Math.cos(L) * f + Math.sin(L) * u, hy + Math.sin(L) * f - Math.cos(L) * u];
  const [cx, cy] = along(0, 17 + o.breath), far = { bias: -0.2 }, sw = o.hat;

  const leg = (i) => {
    const l = legs[i], x = hx + (i ? 2 : -1), opt = i ? far : {};
    S(M().capsule(x, hy, 4.8, x + l.kx, hy + l.ky, 4).capsule(x + l.kx, hy + l.ky, 4, x + l.ax, hy + l.ay - 1, 3.2), PEARL, { R: 4, ...opt });
    const planted = o.air === null && low - l.ay < 2.5, ax = x + l.ax, ay = hy + l.ay, t = planted ? 0 : Math.max(-0.9, Math.min(0.9, l.b * -0.75)), c = Math.cos(t), s = Math.sin(t);
    const at = (u, v) => [ax + u * c - v * s, ay + u * s + v * c], mx = x + (l.kx + l.ax) / 2, my = hy + (l.ky + l.ay) / 2;
    S(M().capsule(mx, my, 4, ax, ay - 1, 3.6), BOOT, { R: 4, bias: i ? -0.16 : 0.02 });
    S(shape([at(-3.6, -4), at(3.2, -4), at(4, 0), at(8, 1.8), at(9, 5, 1), at(-4, 5, 1)]), BOOT, { R: 4, bias: i ? -0.14 : 0.04 });
    S(M().stroke([[mx - 3.6, my], [mx + 3.6, my]], 1.9), FUR, { R: 3, ...opt });
  };
  const arm = (i) => {
    const [sx, sy] = along(i ? 3 : -2, 14 + o.breath), a = o.arm[i] * RAD, b = a + o.elbow[i] * RAD, opt = i ? far : {};
    const ex = sx + UPPER * Math.sin(a), ey = sy + UPPER * Math.cos(a), wx = ex + FORE * Math.sin(b), wy = ey + FORE * Math.cos(b);
    S(M().capsule(sx, sy, 4.4, ex, ey, 3.7).capsule(ex, ey, 3.7, wx, wy, 3.2), DRESS, { R: 4, ...opt });
    S(M().ellipse(wx + 3 * Math.sin(b), wy + 3 * Math.cos(b), 3.3, 3.3), PEARL, { bias: i ? -0.2 : 0.02 });
    S(M().stroke([[wx - 3 * Math.cos(b), wy + 3 * Math.sin(b)], [wx + 3 * Math.cos(b), wy - 3 * Math.sin(b)]], 1.7), BRASS, { R: 2, ...opt });
  };

  arm(1);
  if (jet) for (const [f, u, b] of [[-13, 1, -0.14], [-9.6, 0, 0]]) {
    const top = along(f, 18 + u), bot = along(f - 1, 5 + u), noz = along(f - 1.4, -1 + u);
    S(M().capsule(bot[0], bot[1], 2.4, noz[0], noz[1], 3.8), BLACK, { bias: b + 0.06 });
    S(M().capsule(top[0], top[1], 4.2, bot[0], bot[1], 4.2), PEARL, { R: 4, bias: b });
    const tip = along(f, 26 + u), l = along(f - 4.2, 19 + u), r = along(f + 4.2, 19 + u);
    S(M().poly([l, tip, r]), ROSE, { R: 3, bias: b });
    S(M().stroke([along(f - 4.2, 11.5 + u), along(f + 4.2, 11.5 + u)], 1.3), ROSE, { R: 2, bias: b, outline: undefined });
  }
  leg(1);
  leg(0);

  // --- Dress: the skirt falls over the knees and swings with the stride ----------------
  const k = legs.map((l, i) => [hx + (i ? 2 : -1) + l.kx, hy + l.ky]), front = k[0][0] > k[1][0] ? k[0] : k[1], back = front === k[0] ? k[1] : k[0];
  const puff = o.air === null ? 0 : 3, hf = [front[0] + 7 + puff, front[1] + 3 - puff], hb = [Math.min(back[0] - 7, hx - 9) - puff - Math.max(0, sw) * 3, Math.max(back[1], hy + 7) + 2 - puff - Math.max(0, sw) * 2], mid = [(hf[0] + hb[0]) / 2, Math.max(hf[1], hb[1]) + 2.4];
  const skirt = shape([[...along(-6.4, 7), 1], [...along(6.4, 7), 1], [(along(8, 2)[0] + hf[0]) / 2, (along(8, 2)[1] + hf[1]) / 2 - 2], [...hf, 1], mid, [...hb, 1], [(along(-9, 1)[0] + hb[0]) / 2, (along(-9, 1)[1] + hb[1]) / 2 - 1]]);
  S(skirt, DRESS, { R: 9, bias: -0.03, tex: (x, y) => (y > hy ? Math.sin((x - hx) * 0.8) * 0.09 : 0) });
  S(M().stroke(path([hb, mid, hf]), 2.3), FUR, { R: 3 });
  p.path(path([[hb[0] + 1, hb[1] - 3.6], [mid[0], mid[1] - 3.6], [hf[0] - 1, hf[1] - 3.6]]), 0xf0c050);
  const w0 = along(0, 7), w1 = along(0, 15 + o.breath);
  S(M().capsule(w0[0], w0[1], 6.6, w1[0], w1[1], 7.4), DRESS, { R: 7, bias: 0.02 });
  p.path(path([along(3, 8), along(4.6, 12), along(4, 16)]), 0xf0c050); // laced front
  for (const u of [9, 12]) { const [x, y] = along(4.4, u).map(Math.round); p.rect(x - 1, y, 3, 1, 0xffe8a0); }
  S(M().stroke([along(-6.6, 6.4), along(0, 5.4), along(6.8, 6.4)], 1.7), BRASS, { R: 2 });
  const gem = along(4.4, 5.8).map(Math.round); p.rect(gem[0] - 1, gem[1] - 1, 3, 3, 0x40e0d0).set(gem[0] - 1, gem[1] - 1, 0xffffff);
  if (jet) p.path(path([along(-6, 19), along(2, 14), along(-7, 6)]), ROSE[1]).path(path([along(-5, 19), along(3, 14), along(-6, 6)]), ROSE[4]);
  S(M().stroke([along(-6, 18.6 + o.breath), along(1, 17.4 + o.breath), along(7, 18.4 + o.breath)], 2.7), FUR, { R: 3 });

  // --- Head --------------------------------------------------------------------------------
  const X = Math.round(cx + 2 + Math.sin(L) * 6 + (o.nod ?? 0)), Y = Math.round(cy - 13 + (o.duck ?? 0));
  // The braid: beads of hair, a gold ring and a loose end, trailing in the wind
  const braid = path([[X - 7, Y - 2], [X - 12 - sw * 3, Y + 6 - sw * 6], [X - 13 - sw * 8, Y + 15 - sw * 14], [X - 11 - sw * 13, Y + 23 - sw * 19]]);
  braid.forEach((q, i) => { if (i % 4 === 0) S(M().ellipse(q[0] + (i % 8 ? 1 : -1), q[1], 4 - i * 0.05, 3.4 - i * 0.04), HAIR, { R: 3, outline: HAIR_LINE, bias: i % 8 ? 0 : -0.06 }); });
  const end = braid[braid.length - 1], tail = braid[braid.length - 6];
  S(M().capsule(tail[0], tail[1], 2.4, end[0], end[1], 2.2), BRASS, { R: 2 });
  S(M().poly([[end[0] - 2.6, end[1]], [end[0] + 2.6, end[1]], [end[0] + (end[0] - tail[0]) * 0.8, end[1] + 6 - sw * 5]]), HAIR, { R: 2, outline: HAIR_LINE });
  S(M().ellipse(X - 2, Y - 1.6, 10, 10), HAIR, { R: 9, outline: HAIR_LINE, bias: -0.04 });
  S(M().ellipse(X + 2, Y + 0.6, 7.6, 8.4), SKIN, { R: 9, bias: 0.16 });
  p.shade(M().ellipse(X + 2, Y + 4, 2.4, 1.6), tone(0xf48c80), { R: 2, bias: 0.18 });
  // Face
  if (o.face === 'smile') p.rect(X + 5, Y + 5, 4, 2, 0x8c2038).rect(X + 5, Y + 5, 4, 1, 0xffffff); else if (o.face === 'ouch') p.fill(M().ellipse(X + 6.5, Y + 6, 1.6, 2), 0x8c2038); else p.rect(X + 5, Y + 6, 4, 1, LIP).set(X + 4, Y + 5, LIP);
  if (o.face === 'ouch') for (const x of [2, 7]) p.path([[X + x - 1, Y - 2], [X + x + 1, Y], [X + x - 1, Y + 2]], INK);
  else if (o.face === 'blink' || o.face === 'smile') p.rect(X + 1, Y, 3, 1, INK).rect(X + 7, Y, 2, 1, INK).rect(X, Y + 1, 1, 1, INK);
  else {
    p.rect(X + 1, Y - 2, 3, 4, 0xffffff).rect(X + 2, Y - 2, 2, 4, EYE).rect(X + 3, Y - 1, 1, 2, INK).rect(X, Y - 3, 5, 1, INK).set(X - 1, Y - 2, INK);
    p.rect(X + 7, Y - 2, 2, 4, 0xffffff).rect(X + 8, Y - 2, 1, 4, EYE).rect(X + 6, Y - 3, 4, 1, INK);
  }
  p.path([[X, Y - 5], [X + 3, Y - 6]], HAIR[2]).path([[X + 7, Y - 6], [X + 9, Y - 5]], HAIR[2]);
  p.rect(X + 8, Y + 3, 1, 1, SKIN[5]).set(X + 9, Y + 3, SKIN[4]);
  // Fringe swept to one side, a lock by the ear, pearl earring
  S(shape([[X - 10, Y - 2], [X - 8, Y - 10], [X, Y - 13], [X + 8, Y - 9], [X + 9.6, Y - 4], [X + 5, Y - 7], [X - 2, Y - 5.4], [X - 5, Y + 2], [X - 8, Y + 4]]), HAIR, { R: 5, outline: HAIR_LINE, tex: (x, y) => ((x + y * 2) % 7 === 0 ? 0.12 : 0) });
  p.rect(X - 4, Y + 4, 2, 2, 0xffffff).set(X - 3, Y + 5, 0xc0b8e0);
  // Tiara
  S(M().stroke([[X - 7, Y - 9.4], [X, Y - 11.4], [X + 7.4, Y - 9]], 1.2), BRASS, { R: 2 });
  for (const [x, y, h] of [[-4, -10.6, 4], [1, -11.6, 7], [6, -10, 4]]) S(M().poly([[X + x - 2, Y + y], [X + x, Y + y - h], [X + x + 2, Y + y]]), BRASS, { R: 2, bias: 0.1 });
  p.rect(X + 1, Y - 13, 1, 2, 0x40e0d0).set(X + 1, Y - 13, 0xffffff);
  arm(0);
  p.hand = fist(o, along);
  return p;
}
/** Tucked into a ball for a roll or a somersault. */
function drawRoll(a, jet) {
  const { p, M, S } = studio(SANTA.w, SANTA.h), X = SANTA.cx, Y = SANTA.foot - 15, c = Math.cos(a), s = Math.sin(a);
  const at = (u, v) => [X + u * c + v * s, Y + u * s - v * c];
  const E = (u, v, r, col, o) => S(M().ellipse(...at(u, v), r, r), col, { R: r, ...o }), line = (u0, v0, r0, u1, v1, r1, col, o) => S(M().capsule(...at(u0, v0), r0, ...at(u1, v1), r1), col, { R: Math.max(r0, r1), ...o });
  if (jet) { line(-12, 6, 3.8, -12, -4, 3.8, PEARL, { bias: -0.05 }); E(-12, 9, 3, ROSE); E(-12, -7, 3, BLACK); }
  line(4, -9, 3.8, 10, -9, 3.2, BOOT, { bias: -0.1 });
  E(-1, -1, 11.4, DRESS, { bias: -0.02 });
  S(M().stroke([at(-11, -5), at(-3, -11), at(5, -9)], 2.2), FUR, { R: 3 });
  line(-2, -7, 4.6, 9, -1, 4.4, DRESS, { bias: 0.04 });
  line(6, -10, 3.8, 12, -9, 3.2, BOOT, { bias: 0.06 });
  S(M().stroke([at(-3, 11), at(-11, 9), at(-15, 1), at(-13, -7)], (t) => 4 - t * 1.6), HAIR, { R: 3, outline: HAIR_LINE });
  E(1, 9, 8, HAIR, { outline: HAIR_LINE });
  E(5, 7.6, 6, SKIN, { bias: 0.14 });
  const [ex, ey] = at(7.6, 9).map(Math.round); p.rect(ex - 1, ey, 3, 1, INK);
  S(M().stroke([at(-1, 15.4), at(4, 14.6), at(8.6, 11.8)], 1.4), BRASS, { R: 2 });
  E(4.4, 16.4, 1.6, BRASS);
  line(-3, 3, 3.8, 6, -2, 3.2, DRESS, { bias: 0.08 });
  E(8, -3, 3, PEARL);
  return p;
}
export function princessFrames(jet) {
  const out = { hands: {} };
  for (const [name, list] of Object.entries(POSES)) {
    if (!jet && !['idle', 'walk', 'run', 'cheer', 'sit', 'down', 'hurt'].includes(name)) continue;
    if (jet && name === 'sit') continue;
    const drawn = list.map((pose) => drawPrincess(name === 'sit' ? { ...pose, face: 'calm', nod: 0 } : pose, jet));
    out.hands[name] = drawn.map((p) => p.hand);
    out[name] = drawn.map((p) => p.canvas());
  }
  if (jet) out.roll = cycle(8, (a) => drawRoll(a, jet).canvas());
  return out;
}

/** Large portrait for the select screen, the same size as Santa's. */
export function princessPortrait() {
  const { p, M, S, shape, path } = studio(PORTRAIT_W, PORTRAIT_H, [-0.45, -0.7, 0.55]), rim = { dir: [0.8, 0.3], color: 0xff9cf0, w: 2, k: 0.55, a: 0.6 };
  const G = (m, c, o) => S(m, c, { R: 14, dither: 0.5, rim, ...o });
  // Jetpack over her shoulders
  for (const x of [24, 108]) { G(M().rect(x - 13, 122, 26, 90), PEARL, { R: 13 }); G(M().poly([[x - 13, 124], [x, 96], [x + 13, 124]]), ROSE, { R: 10 }); G(M().rect(x - 13, 142, 26, 7), ROSE, { R: 5 }); }
  // Long hair behind, braid over one shoulder
  G(shape([[30, 70], [38, 36], [66, 22], [94, 36], [103, 72], [100, 118], [84, 140], [48, 140], [33, 116]]), HAIR, { R: 20, bias: -0.14, outline: HAIR_LINE, tex: (x, y) => Math.sin(x * 0.7 + Math.sin(y * 0.06) * 3) * 0.07 });
  // Shoulders and dress
  G(shape([[4, 212, 1], [9, 166], [28, 142], [54, 134], [80, 134], [106, 142], [124, 166], [129, 212, 1]]), DRESS, { R: 26, tex: (x, y) => Math.sin(x * 0.2 + y * 0.03) * 0.04 });
  p.path(path([[54, 156], [60, 184], [62, 212]]), DRESS[1]).path(path([[82, 156], [76, 184], [74, 212]]), DRESS[1]);
  for (let y = 167; y < 210; y += 9) { p.line(60, y, 76, y + 5, 0xf0c050).line(76, y, 60, y + 5, 0xc08830); }
  // Neck, fur collar and a jewel
  G(M().capsule(67, 118, 10, 67, 142, 11), SKIN, { R: 11, bias: -0.08, rim: undefined });
  const fur = M(); path([[15, 152], [34, 138], [52, 144], [67, 151], [82, 144], [100, 138], [118, 152]]).forEach(([x, y], i) => fur.ellipse(x + (i % 3) - 1, y + (i % 2) * 2, 8.4, 7.6)); G(fur, FUR, { R: 8, tex: (x, y) => ((x * 5 + y * 3) % 11 === 0 ? -0.1 : 0) });
  G(M().ellipse(67, 157, 8, 9), BRASS, { R: 5 }); p.shade(M().ellipse(67, 157, 5, 6), ramp([0x085860, 0x20b0a8, 0x80fff0, 0xffffff], 7), { R: 5 }); p.rect(64, 153, 2, 2, 0xffffff);
  // Face
  const face = shape([[39, 76], [42, 54], [66, 42], [92, 54], [95, 76], [92, 98], [82, 114], [67, 122], [52, 114], [42, 98]]);
  G(face, SKIN, { R: 26, bias: 0.12, outline: 0x6c2c28 });
  p.shade(M().ellipse(49, 100, 7.4, 4.6).ellipse(85, 100, 7.4, 4.6).and(face), tone(0xf89080, 7), { R: 6, bias: 0.2, dither: 0.8 });
  // Eyes: green, bright and sure of themselves
  for (const [x, d] of [[53, -1], [81, 1]]) {
    const eye = M().ellipse(x, 85, 8.6, 8.2);
    p.fill(eye, 0xffffff).fill(M().ellipse(x, 79, 9, 3.4).and(eye), 0xc8d4ec);
    p.shade(M().ellipse(x + 0.4, 85.6, 6, 7).and(eye), ramp([0x0c4838, 0x208860, 0x60d890, 0xc0ffd0], 7), { R: 6, light: [0.2, 0.8, 0.4] }).fill(M().ellipse(x + 0.4, 85.6, 3, 3.7), 0x081c1c).rect(x - 3, 80, 4, 4, 0xffffff).rect(x + 3, 89, 2, 2, 0xe0fff0);
    S(M().stroke(path([[x - 9, 84], [x - 6, 78], [x, 76], [x + 6, 78], [x + 9, 84]]), 1.3), [0x3c1814, 0x3c1814], { outline: undefined });
    p.path([[x + d * 8, 81], [x + d * 11, 78]], 0x3c1814).path([[x + d * 9, 83], [x + d * 12, 81]], 0x3c1814);
    S(M().stroke(path([[x - d * 6, 71], [x + d, 68], [x + d * 9, 71]]), (t) => 1.7 - t * 0.7), HAIR, { R: 2, bias: -0.1, outline: undefined });
  }
  p.path([[65, 100], [67, 101], [70, 100]], SKIN[2]).rect(66, 96, 2, 3, 0xfff4e0); // a small nose
  // A warm, confident smile
  p.fill(shape([[56, 106, 1], [62, 107.4], [67, 108], [72, 107.4], [79, 105, 1], [74, 112], [67, 114.4], [60, 112]]), 0x8c2c40).fill(shape([[58, 107, 1], [67, 108.6], [77, 106.4, 1], [73, 110], [67, 111], [61, 110]]), 0xffffff);
  p.path([[55, 105], [54, 103]], SKIN[3]).path([[80, 104], [81, 102]], SKIN[3]).path([[63, 116], [70, 116]], SKIN[4]);
  // Swept fringe, side locks, earrings
  G(shape([[32, 88], [32, 56], [45, 33], [68, 25], [91, 35], [103, 58], [102, 88], [96, 70], [85, 55], [66, 57], [50, 63], [41, 76], [38, 96]]), HAIR, { R: 10, outline: HAIR_LINE, tex: (x, y) => Math.sin(x * 0.5 - y * 0.55) * 0.1 });
  for (const s of [[[36, 88], [33, 108], [38, 124]], [[99, 84], [103, 104], [99, 120]]]) G(M().stroke(path(s), (t) => 4.4 - t * 3), HAIR, { R: 4, outline: HAIR_LINE });
  for (const x of [40, 95]) { S(M().ellipse(x, 107, 3), PEARL, { R: 3 }); p.set(x - 1, 105, 0xffffff); }
  const braid = path([[99, 112], [107, 128], [106, 150], [99, 172], [96, 196]]); for (let i = 0; i < braid.length; i += 3) G(M().ellipse(braid[i][0] + (i % 2 ? 3 : -3), braid[i][1], 9.4 - i * 0.08, 7.6), HAIR, { R: 7, outline: HAIR_LINE, bias: i % 2 ? 0 : -0.05, tex: (x, y) => ((x + y * (i % 2 ? 1 : -1)) % 4 === 0 ? -0.12 : 0) });
  G(M().rect(88, 192, 17, 7), BRASS, { R: 4 }); G(shape([[90, 199, 1], [103, 199, 1], [106, 212, 1], [86, 212, 1]]), HAIR, { R: 5, outline: HAIR_LINE });
  // Tiara
  G(M().stroke(path([[38, 48], [52, 37], [68, 34], [84, 37], [97, 48]]), 3), BRASS, { R: 3 });
  for (const [x, y, h, w] of [[48, 38, 13, 5], [58, 35, 17, 5], [68, 34, 26, 7], [78, 35, 17, 5], [88, 38, 13, 5]]) { G(shape([[x - w, y, 1], [x, y - h, 1], [x + w, y, 1]]), BRASS, { R: 4, bias: 0.06 }); p.shade(M().ellipse(x, y - h * 0.34, w * 0.4, w * 0.52), x === 68 ? ramp([0x085860, 0x20b0a8, 0xa0fff4], 5) : tone(0xf070c8, 5), { R: 2 }); }
  p.rect(67, 22, 1, 2, 0xffffff); S(M().ellipse(68, 7, 2.6), PEARL, { R: 2 });
  return p;
}
