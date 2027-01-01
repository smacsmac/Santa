// The heroes in action. One jointed figure, posed by angles, gives every frame:
// hips, knees, shoulders and elbows bend, and the feet always find the floor.
// Big heads, short limbs. They face right. Angles are in degrees: 0 hangs
// straight down, + is forwards.
import { INK, FUR, BRASS, LEATHER, BLACK } from './palette.js';
import { pen, frame, santaHead, rocket, riding, flame, RIDE_JET, MINT, CRIMSON } from './chibi.js';

export const SANTA = { w: 124, h: 118, cx: 62, foot: 108 };
const RAD = Math.PI / 180, THIGH = 6, SHIN = 6, UPPER = 6, FORE = 6;
export const HEAD = 0.86; // pixels per unit for the head

export const REST = { lean: 2, thigh: [8, -6], knee: [12, 8], arm: [10, -10], elbow: [30, 24], hat: 0, breath: 0, face: 'calm', air: null, reach: 1, blade: 28, tilt: 0 };

/** Santa's clothes; the princess has her own. */
export const SUIT = {
  coat: CRIMSON, trim: FUR, boot: BLACK, glove: LEATHER, leg: CRIMSON, body: MINT, tip: CRIMSON, head: santaHead, neck: 29, sack: false,
  dress(q, along, o) {
    const { p, M, S } = q, a = along(0, 2), b = along(0, 13 + o.breath), belly = along(2.4, 5 + o.breath * 0.5), body = M().capsule(...a, 9.6, ...b, 7.6).ellipse(...belly, 11, 9.4);
    S(body, CRIMSON, { R: 10, bias: -0.02 });
    p.shade(M().stroke([along(-13, 5), along(3, 3.6), along(15, 5.6)], 1.7).and(body), LEATHER, { R: 3 });
    S(M().rect(...along(7, 6.6).map(Math.round), 6, 5), BRASS, { R: 3 });
    p.rect(...along(9, 4.8).map(Math.round), 2, 2, INK);
    S(M().stroke([along(-9, -4.4), along(2, -6), along(11.4, -4)], 2.6), FUR, { R: 4 });
  },
};

export function drawHero(look, pose, jet) {
  const o = { ...REST, ...pose }, q = pen(SANTA.w, SANTA.h), { p, M, S } = q;
  const legs = [0, 1].map((i) => {
    const a = o.thigh[i] * RAD, b = a - o.knee[i] * RAD, kx = THIGH * Math.sin(a), ky = THIGH * Math.cos(a);
    return { kx, ky, ax: kx + SHIN * Math.sin(b), ay: ky + SHIN * Math.cos(b), b };
  });
  const low = Math.max(legs[0].ay, legs[1].ay), L = o.lean * RAD, hx = SANTA.cx - 3, hy = SANTA.foot - (o.air ?? 4.6 + low);
  const along = (f, u) => [hx + Math.cos(L) * f + Math.sin(L) * u, hy + Math.sin(L) * f - Math.cos(L) * u]; // f forward, u up the spine
  const leg = (i) => {
    const l = legs[i], opt = i ? { bias: -0.18 } : {}, x = hx + (i ? 4 : -3), ax = x + l.ax, ay = hy + l.ay;
    S(M().capsule(x, hy, 4.8, x + l.kx, hy + l.ky, 4.4).capsule(x + l.kx, hy + l.ky, 4.4, ax, ay - 1, 4), look.leg, { R: 5, ...opt });
    const planted = o.air === null && low - l.ay < 2, t = planted ? 0 : Math.max(-0.9, Math.min(0.9, l.b * -0.75)), at = frame(ax, ay, 1, t);
    S(q.shape([at(-4.4, -2.4), at(2, -3), at(6.6, -0.6), at(8.2, 2.6), at(7.4, 4.6, 1), at(-4.6, 4.6, 1)]), look.boot, { R: 5, bias: i ? -0.12 : 0.08 });
    S(M().stroke([at(-4, -3.4), at(3.4, -3.8)], 1.9), look.trim, { R: 3, ...opt });
  };
  const limb = (i) => {
    const [sx, sy] = along(i ? 5 : -4, 12 + o.breath), a = o.arm[i] * RAD, b = a + o.elbow[i] * RAD, ex = sx + UPPER * o.reach * Math.sin(a), ey = sy + UPPER * o.reach * Math.cos(a);
    return { sx, sy, ex, ey, wx: ex + FORE * o.reach * Math.sin(b), wy: ey + FORE * o.reach * Math.cos(b), b };
  };
  const arm = (i) => {
    const { sx, sy, ex, ey, wx, wy, b } = limb(i), opt = i ? { bias: -0.18 } : { bias: 0.04 }, c = Math.cos(b), s = Math.sin(b);
    S(M().capsule(sx, sy, 4.4, ex, ey, 4.2).capsule(ex, ey, 4.2, wx, wy, 3.8), look.sleeve ?? look.coat, { R: 5, ...opt }); look.marks?.(q, [sx, sy], [ex, ey], [wx, wy], i > 0);
    S(M().ellipse(wx + 4 * s, wy + 4 * c, 3.6), look.glove, { R: 4, bias: i ? -0.1 : 0.1 });
    S(M().stroke([[wx - 2.6 * c, wy + 2.6 * s], [wx + 2.6 * c, wy - 2.6 * s]], 2), look.trim, { R: 3, ...opt });
    if (i && !o.guard) { const n = 1 / o.reach; look.shield?.(q, sx + (wx - sx) * n + 4 * s, sy + (wy - sy) * n + 4 * c, false); }
  };
  arm(1);
  if (jet) rocket(q, along(-16.6, -6), along(-18.6, 20), 7.6, look);
  leg(1);
  if (o.thigh[0] < 50) leg(0);
  look.dress(q, along, o, legs);
  if (o.thigh[0] >= 50) leg(0);
  const [X, Y] = along(1 + (o.nod ?? 0), look.neck + o.breath - (o.duck ?? 0));
  if (o.behind) arm(0); // big heads: a raised arm goes up behind them
  look.head(q, X, Y, { ...o, tilt: (o.tilt + o.lean * 0.35) * RAD }, 1);
  if (!o.behind) arm(0);
  if (o.guard) { const l = limb(1); look.shield?.(q, l.wx, l.wy, true); }
  const n = limb(0);
  p.hand = [Math.round(n.wx + 4 * Math.sin(n.b)), Math.round(n.wy + 4 * Math.cos(n.b)), o.blade];
  p.tail = [...along(-17.2, -6.4).map(Math.round), o.lean];
  return p;
}
/** Heads are drawn a little smaller than the bodies' own scale. */
export const small = (head) => (q, X, Y, o) => head({ ...q, k: HEAD, line: 1 }, X, Y, o);
SUIT.head = small(santaHead);

export const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));
/** Leg angles for a stride: straight while planted, knee lifted while swinging through. */
export const stride = (a, reach, lift) => ({
  thigh: [reach * Math.sin(a) + 5, reach * Math.sin(a + Math.PI) + 5],
  knee: [a, a + Math.PI].map((r) => 9 + lift * Math.max(0, Math.cos(r + 0.3)) ** 1.3),
});

export const POSES = {
  idle: cycle(8, (a, i) => ({ breath: Math.sin(a) * 0.9, arm: [12 + Math.sin(a) * 3, -8], hat: Math.sin(a) * 0.05, face: i === 6 ? 'blink' : 'calm' })),
  walk: cycle(8, (a) => ({ ...stride(a, 30, 46), lean: 3, arm: [-28 * Math.sin(a), 28 * Math.sin(a)], elbow: [28, 32], breath: Math.abs(Math.sin(a)) * 1.2, tilt: Math.sin(a) * 3, hat: Math.sin(a * 2) * 0.08 })),
  run: cycle(10, (a) => ({ ...stride(a, 52, 84), lean: 11, arm: [-54 * Math.sin(a) - 4, 54 * Math.sin(a) - 4], elbow: [62, 66], blade: 188, breath: Math.abs(Math.sin(a)) * 2, hat: 0.45 + Math.sin(a * 2) * 0.14, face: 'open' })),
  // Knees sink before a jump and again on landing
  crouch: [
    { lean: 10, thigh: [52, 34], knee: [92, 78], arm: [-34, -44], elbow: [26, 24], hat: 0.1, duck: 2, blade: 196 },
    { lean: 16, thigh: [78, 56], knee: [134, 116], arm: [-52, -60], elbow: [20, 18], hat: 0.3, duck: 5, blade: 184 },
  ],
  rise: [
    { air: 20, lean: 6, thigh: [40, -24], knee: [52, 12], arm: [-34, 128], elbow: [40, 26], hat: -0.5, face: 'open', reach: 1.2, blade: 196 },
    { air: 20, lean: 4, thigh: [70, -4], knee: [96, 42], arm: [-10, 108], elbow: [56, 30], hat: -0.32, face: 'open', reach: 1.2 },
  ],
  apex: [{ air: 20, lean: 5, thigh: [82, 48], knee: [112, 98], arm: [30, 80], elbow: [48, 44], hat: 0.25, face: 'open' }],
  fall: [
    { air: 20, lean: 2, thigh: [56, 18], knee: [70, 52], arm: [-62, 100], elbow: [10, 14], hat: 0.7, face: 'open', reach: 1.2, blade: 160 },
    { air: 20, lean: 0, thigh: [34, -10], knee: [32, 22], arm: [-84, 118], elbow: [6, 10], hat: 1, face: 'open', reach: 1.25, blade: 150 },
  ],
  // On the jetpack: hanging upright, leaning into it, and leaning right over
  jet: cycle(4, (a) => ({ air: 20 + Math.round(Math.sin(a)), lean: 5, thigh: [18 + 6 * Math.sin(a), -20], knee: [44, 52 + 8 * Math.sin(a)], arm: [-34, 74], elbow: [60, 40], blade: 14, hat: -0.3 + Math.sin(a) * 0.1, face: 'open' })),
  dash: cycle(4, (a) => ({ air: 20 + Math.round(Math.sin(a)), lean: 24, thigh: [-14 + 6 * Math.sin(a), -40], knee: [30, 40 + 8 * Math.sin(a)], arm: [-50, 104], elbow: [40, 14], hat: 0.4 + Math.sin(a) * 0.12, face: 'open', reach: 1.15, tilt: -8 })),
  hurt: [{ air: 20, lean: -18, thigh: [48, 14], knee: [30, 46], arm: [-62, 128], elbow: [-20, 24], hat: 0.8, face: 'ouch', reach: 1.2, blade: 170 }],
  sit: cycle(4, (a) => ({ lean: 4, thigh: [86, 78], knee: [82, 76], arm: [34, 30], elbow: [30, 34], breath: Math.sin(a) * 0.7, hat: 0 })),
  // Sabre: a stroke down, a stroke up, and held high for all to see
  cut: [[132, 20, 112, -3, 2.7], [112, 8, 40, 8, 2.3], [72, 4, -14, 13, 1.4], [48, 6, -46, 12, 1.3]].map(([a, e, blade, lean, reach], i) => ({ lean, behind: i < 2, reach, thigh: [40, -34], knee: [34, 14], arm: [a, -40], elbow: [e, 30], blade, hat: 0.3, face: 'open' })),
  lift: [[34, 6, -52, 12], [74, 4, 0, 9], [118, 6, 56, 4], [156, 14, 108, -3]].map(([a, e, blade, lean]) => ({ lean, thigh: [38, -34], knee: [28, 16], arm: [a, -30], elbow: [e, 26], blade, hat: 0.2, face: 'open', reach: 1.3 })),
  raise: cycle(4, (a) => ({ lean: -3, thigh: [12, -12], knee: [8, 6], arm: [126, -30], elbow: [20, 30], blade: 84 + 2 * Math.sin(a), breath: Math.sin(a) * 0.6, hat: 0.3 + 0.1 * Math.sin(a), face: 'open', reach: 2.8, behind: true })),
  cheer: cycle(2, (a) => ({ arm: [228, 146], elbow: [-14, 8], thigh: [10, -12], knee: [8, 6], face: 'joy', hat: 0.15 * Math.cos(a), breath: Math.cos(a) * 1.2, reach: 2 })),
  // Behind the shield: only for whoever has one
  guard: cycle(2, (a) => ({ lean: 4, thigh: [34, -30], knee: [38, 14], arm: [-30, 78], elbow: [40, 14], blade: 150, guard: true, duck: 2, breath: Math.sin(a) * 0.4, hat: 0.05, reach: 1.1 })),
  down: [{ lean: -8, thigh: [84, 74], knee: [12, 20], arm: [-24, -34], elbow: [10, 8], face: 'ouch', hat: 0.3 }],
};

/** Hugging the rocket for the long flight. */
export const drawRide = (look, a) => {
  const q = pen(SANTA.w, SANTA.h, { k: HEAD, line: 1 }), X = SANTA.cx + 5, Y = SANTA.foot - 56;
  riding(q, X, Y, { ...look, head: look.face }, { face: 'open', hat: 0.32 + 0.12 * Math.sin(a), kick: Math.sin(a) * 1.2 });
  q.p.hand = [X, Y, 0];
  q.p.tail = [Math.round(X + RIDE_JET.x * HEAD), Math.round(Y + RIDE_JET.y * HEAD), 66];
  return q.p;
};
SUIT.face = santaHead;

/** Tucked into a ball, `a` radians into a forward roll. Light stays above while they turn. */
export function drawRoll(look, a, jet) {
  const q = pen(SANTA.w, SANTA.h), { M, S } = q, X = SANTA.cx, Y = SANTA.foot - 16, at = frame(X, Y, 1, a);
  if (jet) rocket(q, at(-13, 8), at(-12, -13), 5, look);
  S(M().capsule(...at(5, 11), 4, ...at(12, 9), 3.6), look.boot, { R: 4, bias: -0.1 });
  S(M().ellipse(...at(-2, 3), 12), look.coat, { R: 11, bias: -0.03 });
  S(M().stroke(q.path([at(-13, 5), at(-7, 13), at(3, 14)]), 2.4), look.trim, { R: 3 });
  look.face({ ...q, k: 0.56, line: 1 }, ...at(2, -4), { tilt: a, face: 'blink', hat: -0.7 });
  S(M().capsule(...at(3, 14), 4, ...at(10, 12), 3.6), look.boot, { R: 4, bias: 0.08 });
  S(M().capsule(...at(-6, 7), 3.8, ...at(4, 9), 3.4), look.sleeve ?? look.coat, { R: 4, bias: 0.06 });
  S(M().ellipse(...at(8, 8), 3.4), look.glove, { R: 3, bias: 0.1 });
  return q.p;
}

/**
 * All frames as { name: [canvas...], hands, tails: { name: [[x, y, angle]...] } }, with or without the jetpack.
 * only: names of the poses wanted. With a `dye` the answer is two sets: the usual clothes, and the other ones.
 */
export function heroFrames(look, jet, only = null, dye = null) {
  const out = { hands: {}, tails: {} }, twin = dye && { hands: out.hands, tails: out.tails };
  const put = (name, drawn) => {
    if (drawn[0].hand) { out.hands[name] = drawn.map((p) => p.hand); out.tails[name] = drawn.map((p) => p.tail); }
    if (dye) twin[name] = drawn.map((p) => dye(p.clone()).canvas());
    out[name] = drawn.map((p) => p.canvas());
  };
  for (const [name, list] of Object.entries(POSES)) {
    if (only ? !only.includes(name) : (!jet && ['jet', 'dash', 'cut', 'lift', 'raise'].includes(name)) || (jet && name === 'sit') || (name === 'guard' && !look.shield)) continue;
    put(name, list.map((pose) => drawHero(look, pose, jet)));
  }
  if (jet) put('fly', cycle(4, (a) => drawRide(look, a)));
  if (!only || only.includes('roll')) put('roll', cycle(8, (a) => drawRoll(look, a, jet)));
  return dye ? [out, twin] : out;
}
export const santaFrames = (jet, dye) => heroFrames(SUIT, jet, null, dye);

/** Every flame the level needs: [size][lean step][flicker]. Leaning turns them; 0 blows straight down. */
export const FLAMES = { sizes: [[14, 5], [26, 7.4], [38, 9.2], [50, 11]], step: 12, leans: 9 };
export const flameFrames = () => FLAMES.sizes.map(([len, wide]) => Array.from({ length: FLAMES.leans }, (_, i) => cycle(4, (a) => flame(len, wide, ((90 + (i - 2) * FLAMES.step) * Math.PI) / 180, a))));
