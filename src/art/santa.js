// Santa in action. One jointed figure, posed by angles, gives every frame:
// hips, knees, shoulders and elbows bend, and the feet always find the floor.
// He faces right. Angles are in degrees: 0 hangs straight down, + is forwards.
import { mix } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { INK, RED, SKIN, NOSE, FUR, BEARD, BEARD_LINE, STEEL, BRASS, LEATHER, BLACK } from './palette.js';

export const SANTA = { w: 100, h: 108, cx: 48, foot: 100 };
const RAD = Math.PI / 180, THIGH = 12, SHIN = 11.5, UPPER = 8.5, FORE = 8;
const CREASE = 0x5c0a1c, GRIME = 0x4a3a38;

export const REST = { lean: 2, thigh: [8, -6], knee: [12, 8], arm: [6, -8], elbow: [24, 20], hat: 0, breath: 0, face: 'calm', air: null };

function drawSanta(pose, jet) {
  const o = { ...REST, ...pose }, { p, M, S, shape, path } = studio(SANTA.w, SANTA.h);
  const legs = [0, 1].map((i) => {
    const a = o.thigh[i] * RAD, b = a - o.knee[i] * RAD, kx = THIGH * Math.sin(a), ky = THIGH * Math.cos(a);
    return { kx, ky, ax: kx + SHIN * Math.sin(b), ay: ky + SHIN * Math.cos(b), b };
  });
  const low = Math.max(legs[0].ay, legs[1].ay), L = o.lean * RAD, hx = SANTA.cx, hy = o.air ?? SANTA.foot - 5 - low;
  const along = (f, u) => [hx + Math.cos(L) * f + Math.sin(L) * u, hy + Math.sin(L) * f - Math.cos(L) * u]; // f forward, u up the spine
  const [cx, cy] = along(0, 17 + o.breath);
  const far = { bias: -0.2 };

  const leg = (i) => {
    const l = legs[i], opt = i ? far : {}, x = hx + (i ? 2 : -1);
    S(M().capsule(x, hy, 6, x + l.kx, hy + l.ky, 5.2).capsule(x + l.kx, hy + l.ky, 5.2, x + l.ax, hy + l.ay - 1, 4.4), RED, { R: 5, ...opt });
    // Boot turns with the shin
    const planted = o.air === null && low - l.ay < 2.5;
    const ax = x + l.ax, ay = hy + l.ay, t = planted ? 0 : Math.max(-0.9, Math.min(0.9, l.b * -0.75)), c = Math.cos(t), s = Math.sin(t);
    const at = (u, v) => [ax + u * c - v * s, ay + u * s + v * c];
    S(shape([at(-4, -4), at(3.6, -4), at(4.4, 0), at(9, 1.6), at(10, 5, 1), at(-4.4, 5, 1)]), BLACK, { R: 4, bias: (i ? -0.14 : 0.04) });
    S(M().stroke([at(-4, -4.6), at(4, -4.6)], 2.2), FUR, { R: 3, ...opt });
  };
  const arm = (i) => {
    const [sx, sy] = along(i ? 3 : -2, 14 + o.breath), a = o.arm[i] * RAD, b = a + o.elbow[i] * RAD, opt = i ? far : {};
    const ex = sx + UPPER * Math.sin(a), ey = sy + UPPER * Math.cos(a), wx = ex + FORE * Math.sin(b), wy = ey + FORE * Math.cos(b);
    S(M().capsule(sx, sy, 5.2, ex, ey, 4.6).capsule(ex, ey, 4.6, wx, wy, 4), RED, { R: 5, ...opt });
    S(M().ellipse(wx + 3.4 * Math.sin(b), wy + 3.4 * Math.cos(b), 4, 4), LEATHER, { bias: i ? -0.12 : 0.1 });
    S(M().stroke([[wx - 3.4 * Math.cos(b), wy + 3.4 * Math.sin(b)], [wx + 3.4 * Math.cos(b), wy - 3.4 * Math.sin(b)]], 2), FUR, { R: 3, ...opt });
  };

  arm(1);
  if (jet) for (const [f, u, b] of [[-15, 1, -0.16], [-11, 0, 0]]) {
    const top = along(f, 19 + u), bot = along(f - 1, 3 + u), noz = along(f - 1.4, -4 + u);
    S(M().capsule(bot[0], bot[1], 3, noz[0], noz[1], 4.6), BLACK, { bias: b + 0.06 });
    S(M().capsule(top[0], top[1], 5, bot[0], bot[1], 5), STEEL, { R: 5, bias: b });
    const tip = along(f, 28 + u), l = along(f - 5, 20 + u), r = along(f + 5, 20 + u);
    S(M().poly([l, tip, r]), RED, { R: 3, bias: b });
    const m0 = along(f - 5, 11 + u), m1 = along(f + 5, 11 + u);
    S(M().stroke([m0, m1], 1.5), BRASS, { R: 2, bias: b, outline: undefined });
  }
  leg(1);
  if (o.thigh[0] < 50) leg(0);

  // --- Coat ---------------------------------------------------------------------------
  const b0 = along(0, 5), b1 = along(0, 13 + o.breath), belly = along(4, 8.5 + o.breath * 0.5);
  const body = M().capsule(b0[0], b0[1], 11.5, b1[0], b1[1], 9).ellipse(belly[0], belly[1], 13, 11.5);
  S(body, RED, { R: 12, bias: -0.04 });
  const band = M().stroke([along(-14, 3.5), along(4, 1.8), along(19, 4.5)], 2.5).and(body);
  p.shade(band, LEATHER, { R: 3, bias: -0.14 });
  const bk = along(11, 3.2);
  S(M().ellipse(bk[0], bk[1], 3.6, 3.4), BRASS, { R: 3 });
  p.rect(Math.round(bk[0]) - 1, Math.round(bk[1]) - 1, 2, 2, INK);
  S(M().stroke([along(-10, -3), along(2, -4.6), along(13, -2.4)], 2.7), FUR, { R: 4 });
  // Button line, a stitched patch and prison grime
  p.path(path([along(9, 18), along(13.5, 11), along(14, 6)]).map(([x, y]) => [x, y]), CREASE);
  for (const [f, u, r] of [[-5, 13, 3], [3, 6, 2.2], [-7, 5, 2], [8, 13, 1.8]]) {
    const [x, y] = along(f, u);
    p.fill(M().ellipse(x, y, r * 1.4, r).and(body), (i, j) => ((i * 3 + j * 5) % 4 ? mix(p.get(i, j), GRIME, 0.5) : -1));
  }
  const [qx, qy] = along(-2, 9).map(Math.round);
  p.rect(qx - 2, qy - 2, 5, 5, 0xb4483c).rect(qx - 3, qy, 1, 1, 0xf0c8a0).rect(qx + 3, qy, 1, 1, 0xf0c8a0).rect(qx, qy - 3, 1, 1, 0xf0c8a0).rect(qx, qy + 3, 1, 1, 0xf0c8a0);
  if (jet) p.path(path([along(-7, 21), along(3, 15), along(-8, 4)]), LEATHER[1]).path(path([along(-6, 21), along(4, 15), along(-7, 4)]), LEATHER[4]);
  if (o.thigh[0] >= 50) leg(0);

  // --- Head ----------------------------------------------------------------------------
  const X = Math.round(cx + 3 + Math.sin(L) * 6 + (o.nod ?? 0)), Y = Math.round(cy - 11 + (o.duck ?? 0)), sw = o.hat;
  // Hat tail and pompom swing behind him
  const tail = [[X - 2, Y - 15], [X - 11, Y - 16 - sw * 3], [X - 17, Y - 9 - sw * 9]];
  S(M().stroke(path(tail), (t) => 5.4 - t * 2.6), RED, { R: 5, bias: -0.14 });
  S(M().ellipse(X - 18, Y - 7 - sw * 10, 3.8), FUR, { R: 4 });
  S(M().ellipse(X - 6, Y + 1, 5, 7), BEARD, { R: 5, outline: BEARD_LINE, bias: -0.08 });
  S(M().ellipse(X + 1.5, Y, 9, 9.4), SKIN, { R: 9, bias: 0.1 });
  p.shade(M().ellipse(X + 2, Y + 3.6, 3, 2.2), NOSE, { R: 3, bias: 0.2 });
  // Beard: soft overlapping curls that lift a little with the wind
  const lift = Math.max(0, sw) * 2.4;
  for (const [x, y, rx, ry, b] of [[-5, 8, 5, 5, -0.1], [-2, 13, 5.6, 5, -0.06], [3, 15, 5.4, 5, 0], [-1, 8, 6, 5, 0], [6, 10, 5, 5, 0.06]])
    S(M().ellipse(X + x - lift * 0.8, Y + y - lift, rx, ry), BEARD, { R: 5, bias: b, outline: BEARD_LINE });
  if (o.face === 'smile') p.rect(X + 4, Y + 8, 6, 3, 0x7c1c30).rect(X + 4, Y + 8, 6, 1, 0xfffcf4);
  else if (o.face === 'ouch') p.fill(M().ellipse(X + 7, Y + 9.5, 2.4, 2.8), 0x7c1c30);
  else p.rect(X + 5, Y + 9, 5, 1, 0x9c5450);
  S(M().capsule(X + 7, Y + 5, 2.3, X - 1, Y + 6.4, 1.5).capsule(X + 7.6, Y + 5, 2.2, X + 12, Y + 6, 1.2), BEARD, { R: 3, bias: 0.1, outline: BEARD_LINE });
  // Eyes and brows
  if (o.face === 'ouch') for (const x of [3, 9]) p.path([[X + x - 1, Y - 3], [X + x + 1, Y - 1], [X + x - 1, Y + 1]], INK);
  else if (o.face === 'blink' || o.face === 'smile') p.rect(X + 2, Y - 1, 3, 1, INK).rect(X + 8, Y - 1, 2, 1, INK);
  else { p.rect(X + 2, Y - 3, 3, 4, 0xfcfeff).rect(X + 3, Y - 3, 2, 4, 0x2c70b8).rect(X + 4, Y - 2, 1, 2, 0x0a1430); p.rect(X + 8, Y - 3, 2, 4, 0xfcfeff).rect(X + 9, Y - 3, 1, 4, 0x1c4c84); }
  const br = o.face === 'ouch' ? -1 : 0;
  p.path([[X + 1, Y - 5 + br], [X + 3, Y - 6], [X + 6, Y - 5]], 0xffffff).path([[X + 8, Y - 5], [X + 11, Y - 5 + br]], 0xffffff);
  S(M().ellipse(X + 9.5, Y + 2, 3.1, 2.8), NOSE, { R: 3, bias: 0.16, outline: SKIN[2] });
  p.set(X + 9, Y, 0xfff0e0);
  // Hat and brim
  S(shape([[X - 9, Y - 6], [X - 8, Y - 14], [X - 1, Y - 19], [X + 7, Y - 15], [X + 9, Y - 7]]), RED, { R: 8, bias: -0.03 });
  p.fill(M().ellipse(X - 3, Y - 13, 2.6, 1.6), (i, j) => ((i + j) % 2 ? mix(p.get(i, j), GRIME, 0.45) : -1));
  S(M().stroke(path([[X - 9, Y - 6], [X, Y - 8.4], [X + 9.6, Y - 7.4]]), 3.3), FUR, { R: 4, tex: (x, y) => ((x * 3 + y * 5) % 7 === 0 ? -0.16 : 0) });
  if (jet) { // flight goggles come with the jetpack
    S(M().stroke([[X - 8, Y - 11], [X + 3, Y - 13]], 1.4), LEATHER, { R: 2 });
    for (const [x, r] of [[2, 3.6], [8, 3]]) { S(M().ellipse(X + x, Y - 12.4, r), BRASS, { R: 2 }); p.fill(M().ellipse(X + x, Y - 12.4, r - 1.5), 0x50a8dc).set(X + x - 1, Y - 14, 0xffffff); }
  }
  arm(0);
  p.hand = fist(o, along);
  return p;
}
/** Centre of the near fist and the angle a blade in it makes (0 forwards, 90 up). */
export function fist(o, along, upper = UPPER, fore = FORE) {
  const [sx, sy] = along(-2, 14 + o.breath), a = o.arm[0] * RAD, b = a + o.elbow[0] * RAD;
  return [Math.round(sx + upper * Math.sin(a) + (fore + 3.4) * Math.sin(b)), Math.round(sy + upper * Math.cos(a) + (fore + 3.4) * Math.cos(b)), o.blade ?? 58];
}

export const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));
/** Leg angles for a stride: straight while planted, knee lifted while swinging through. */
export const stride = (a, reach, lift) => ({
  thigh: [reach * Math.sin(a) + 5, reach * Math.sin(a + Math.PI) + 5],
  knee: [a, a + Math.PI].map((q) => 9 + lift * Math.max(0, Math.cos(q + 0.3)) ** 1.3),
});

export const POSES = {
  idle: cycle(8, (a, i) => ({ breath: Math.sin(a) * 0.9, arm: [8 + Math.sin(a) * 2, -6], hat: Math.sin(a) * 0.05, face: i === 6 ? 'blink' : 'calm' })),
  walk: cycle(8, (a) => ({ ...stride(a, 21, 34), lean: 3, arm: [-20 * Math.sin(a), 20 * Math.sin(a)], elbow: [22, 26], hat: Math.sin(a * 2) * 0.08 })),
  run: cycle(10, (a) => ({ ...stride(a, 36, 62), lean: 9, arm: [-42 * Math.sin(a) - 4, 42 * Math.sin(a) - 4], elbow: [66, 70], blade: 150, hat: 0.45 + Math.sin(a * 2) * 0.14 })),
  // Knees sink before a jump and again on landing
  crouch: [
    { lean: 14, thigh: [48, 30], knee: [82, 72], arm: [-34, -44], elbow: [26, 24], hat: 0.1 },
    { lean: 22, thigh: [72, 50], knee: [122, 108], arm: [-52, -60], elbow: [20, 18], hat: 0.3 },
  ],
  rise: [
    { air: 70, lean: 7, thigh: [38, -22], knee: [52, 12], arm: [-34, 128], elbow: [40, 26], hat: -0.55 },
    { air: 69, lean: 5, thigh: [70, -4], knee: [96, 42], arm: [-10, 108], elbow: [56, 30], hat: -0.35 },
  ],
  apex: [{ air: 68, lean: 8, thigh: [82, 48], knee: [112, 98], arm: [30, 70], elbow: [48, 44], hat: 0.25 }],
  fall: [
    { air: 69, lean: 4, thigh: [52, 16], knee: [70, 52], arm: [-52, 96], elbow: [30, 24], hat: 0.8 },
    { air: 70, lean: 2, thigh: [30, -6], knee: [32, 22], arm: [-72, 112], elbow: [26, 20], hat: 1.1 },
  ],
  jet: cycle(4, (a) => ({ air: 70 + Math.round(Math.sin(a)), lean: 10, thigh: [4 + 4 * Math.sin(a), -14], knee: [34, 46 + 6 * Math.sin(a)], arm: [-22, 34], elbow: [86, 60], hat: -0.35 + Math.sin(a) * 0.1 })),
  fly: cycle(4, (a) => ({ air: 64, lean: 58, thigh: [-52 + 5 * Math.sin(a), -66], knee: [8, 24 + 8 * Math.sin(a)], arm: [64, 98], elbow: [14, 8], hat: 0.55 + Math.sin(a) * 0.12, duck: 6, nod: 2 })),
  hurt: [{ air: 70, lean: -20, thigh: [44, 12], knee: [30, 46], arm: [-62, 128], elbow: [-20, 24], hat: 0.8, face: 'ouch' }],
  sit: cycle(4, (a) => ({ lean: 7, thigh: [86, 78], knee: [82, 76], arm: [30, 26], elbow: [34, 38], breath: Math.sin(a) * 0.7, duck: 1, hat: 0 })),
  // Sabre: a stroke down, a stroke up, and held high for all to see
  cut: [[172, 16, 124, -3], [116, 10, 40, 8], [72, 4, -14, 15], [48, 6, -46, 14]].map(([a, e, blade, lean]) => ({ lean, thigh: [36, -28], knee: [34, 14], arm: [a, -40], elbow: [e, 30], blade, hat: 0.3, face: 'calm' })),
  lift: [[34, 6, -52, 14], [74, 4, 0, 10], [118, 6, 56, 4], [156, 14, 108, -3]].map(([a, e, blade, lean]) => ({ lean, thigh: [34, -30], knee: [28, 16], arm: [a, -30], elbow: [e, 26], blade, hat: 0.2, face: 'calm' })),
  raise: cycle(4, (a) => ({ lean: -3, thigh: [12, -12], knee: [8, 6], arm: [176, -24], elbow: [4, 30], blade: 88 + 2 * Math.sin(a), breath: Math.sin(a) * 0.6, hat: 0.35 + 0.1 * Math.sin(a), face: 'smile' })),
  cheer: cycle(2, (a) => ({ arm: [198, 164], elbow: [-14, 8], thigh: [10, -12], knee: [8, 6], face: 'smile', hat: 0.15 * Math.cos(a), breath: Math.cos(a) * 0.6 })),
  down: [{ lean: -8, thigh: [84, 74], knee: [12, 20], arm: [-20, -30], elbow: [10, 8], face: 'ouch', hat: 0.3 }],
};

/** Tucked into a ball, `a` radians into a forward roll. Light stays above while he turns. */
function drawRoll(a, jet) {
  const { p, M, S } = studio(SANTA.w, SANTA.h), X = SANTA.cx, Y = SANTA.foot - 16, c = Math.cos(a), s = Math.sin(a);
  const at = (u, v) => [X + u * c + v * s, Y + u * s - v * c]; // u forwards, v towards his head
  const E = (u, v, r, col, o) => S(M().ellipse(...at(u, v), r, r), col, { R: r, ...o }), line = (u0, v0, r0, u1, v1, r1, col, o) => S(M().capsule(...at(u0, v0), r0, ...at(u1, v1), r1), col, { R: Math.max(r0, r1), ...o });
  if (jet) { line(-13, 7, 4.4, -13, -4, 4.4, STEEL, { bias: -0.05 }); E(-13, 10, 3.4, RED); E(-13, -8, 3.4, BLACK); }
  line(4, -9, 4.4, 11, -9, 3.6, BLACK, { bias: -0.1 }); // far boot
  E(-1, 0, 12.5, RED, { bias: -0.04 });
  S(M().stroke([at(-12, -3), at(-2, -4.5), at(7, -3)], 2.2), LEATHER, { R: 3, bias: -0.1 });
  E(6, -3, 2.8, BRASS);
  line(-2, -8, 5, 10, -1, 5, RED, { bias: 0.02 }); // knees to the chest
  line(9, -3, 3.4, 6, -9, 3.2, FUR);
  line(6, -11, 4.4, 13, -10, 3.6, BLACK, { bias: 0.06 });
  // Head bowed over the knees
  S(M().stroke([at(-2, 14), at(-10, 13), at(-14, 6)], (t) => 5 - t * 2.4), RED, { R: 5, bias: -0.12 });
  E(-15, 3, 3.6, FUR);
  E(5, 9, 7.4, SKIN, { bias: 0.1 });
  for (const [u, v, r] of [[2, 4, 4.6], [7, 2.6, 4.8], [10.5, 5, 4]]) E(u, v, r, BEARD, { outline: BEARD_LINE });
  E(12, 9, 2.8, NOSE, { bias: 0.16, outline: SKIN[2] });
  const [ex, ey] = at(8.6, 11.4).map(Math.round);
  p.rect(ex - 1, ey, 3, 1, INK);
  E(2, 14, 6.6, RED);
  S(M().stroke([at(-4, 11), at(3, 13), at(10, 13)], 2.8), FUR, { R: 4 });
  line(-3, 4, 4.4, 7, -1, 3.8, RED, { bias: 0.08 }); // arm around the knees
  E(9, -2, 3.7, LEATHER, { bias: 0.1 });
  return p;
}

/** All frames as { name: [canvas...], hands: { name: [[x, y, angle]...] } }, with or without the jetpack. */
export function santaFrames(jet) {
  const out = { hands: {} };
  for (const [name, list] of Object.entries(POSES)) {
    if (!jet && ['jet', 'fly', 'cut', 'lift', 'raise'].includes(name)) continue;
    if (jet && name === 'sit') continue;
    const drawn = list.map((pose) => drawSanta(pose, jet));
    out.hands[name] = drawn.map((p) => p.hand);
    out[name] = drawn.map((p) => p.canvas());
  }
  out.roll = cycle(8, (a) => drawRoll(a, jet).canvas());
  return out;
}
