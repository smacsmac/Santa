// The prison's penguins, their Warden, beach creatures, and Santa's small friends.
// Everyone faces right; feet rest on y = foot.
import { mix } from '../core/pix.js';
import { studio, tone } from './kit.js';
import { INK, SKIN, FUR, BRASS, STEEL } from './palette.js';

const NAVY = tone(0x303c68), PLUM = tone(0x4c3468), ORANGE = tone(0xf09028), BEAK = tone(0xf8a830);
const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));

/**
 * One penguin. s: size, gear: guard | spike | thrower | flyer | beach | digger | warden,
 * mode: walk | sleep | throw | dizzy | fly | jump | cheer
 */
function penguin({ s = 1.5, gear = 'guard', mode = 'walk', a = 0, w = 64, h = 64 }) {
  const { p, M, S } = studio(w, h), foot = h - 4, cx = w / 2 - 1, back = gear === 'warden' ? PLUM : NAVY, pirate = gear === 'raider' || gear === 'bluer';
  const walking = mode === 'walk', sway = walking ? Math.sin(a) * 1.4 * s : mode === 'dizzy' ? Math.sin(a) * 1.6 * s : 0;
  const y = foot - (walking ? Math.abs(Math.sin(a)) * 1.2 * s : 0) + (mode === 'sleep' ? 1 : 0);
  const at = (u, v) => [cx + u * s + sway * Math.min(1, v / 18), y - v * s];
  const E = (u, v, rx, ry, c, o) => S(M().ellipse(...at(u, v), rx * s, ry * s), c, { R: Math.min(rx, ry) * s, ...o });
  const limb = (u0, v0, r0, u1, v1, r1, c, o) => S(M().capsule(...at(u0, v0), r0 * s, ...at(u1, v1), r1 * s), c, { R: r0 * s, ...o });
  // Feet
  for (const [dx, ph] of [[-2.8, 0], [3, Math.PI]]) {
    const up = walking ? Math.max(0, Math.sin(a + ph)) * 1.8 * s : 0, hang = mode === 'fly' || mode === 'jump' ? -1.6 : 0;
    S(M().ellipse(cx + dx * s + (hang ? -2 : 0), foot - 0.8 * s - up - hang, 3.4 * s, 1.5 * s), ORANGE, { R: 2 * s });
  }
  // Far flipper
  const wave = mode === 'throw' ? 9 : mode === 'cheer' ? 11 : mode === 'fly' ? 4 + Math.sin(a) * 3 : -3;
  limb(4, 12, 1.8, 9, 9 + wave, 1.2, back, { bias: -0.15 });
  // Egg-shaped body with a white front
  E(0, 9, 7.4, 8.8, back);
  E(1.8, 8, 5.2, 7.2, FUR, { outline: undefined, bias: 0.04 });
  if (gear === 'beach') { // striped swim ring
    const ring = M().ellipse(...at(0.6, 6.4), 9.4 * s, 3.2 * s);
    S(ring, tone(0xf4f0e8), { R: 3 * s });
    p.fill(ring, (i) => (Math.floor((i - cx) / (3.2 * s) + 40) % 2 ? mix(p.get(i, Math.round(y - 6 * s)) < 0 ? 0xe83858 : 0xe83858, 0xffffff, 0.08) : -1));
  } else if (pirate) { // striped jersey
    p.fill(M().ellipse(...at(1.8, 8.6), 5.2 * s, 6.4 * s), (i, j) => (Math.floor((y - j) / (2 * s) + 0.4) % 2 ? mix(p.get(i, j) < 0 ? 0xffffff : p.get(i, j), gear === 'raider' ? 0xd83048 : 0x3868c8, 0.88) : -1));
  } else if (gear === 'captain') { // a long red coat with gold on it
    S(M().poly([at(-5, 16), at(-7.8, 9), at(-9.4, 0.4), at(2.4, 0.2), at(3.4, 8), at(1.6, 15.6)]), tone(0xc02840, 8), { R: 5 * s });
    S(M().stroke([at(1.8, 15), at(3.2, 8), at(2.4, 1)], 0.8 * s), BRASS, { R: 2, outline: undefined });
    for (const v of [12, 8.4, 4.8]) E(0.4, v, 0.8, 0.8, BRASS, { R: 2, outline: undefined });
    E(-4.6, 14.6, 3, 1.5, BRASS, { R: 3 });
  } else if (gear === 'warden') { // medals and sash
    S(M().stroke([at(-5, 15), at(5.6, 5)], 1.5 * s), tone(0xc82840), { R: 2, outline: undefined });
    for (const [u, v, c] of [[4, 11, 0xffd040], [2.4, 9.4, 0xe0e8f8], [5.4, 8.6, 0xffd040]]) E(u, v, 0.9, 0.9, tone(c), { R: 2 });
  } else {
    S(M().stroke([at(-6, 5.4), at(0, 4), at(7, 5.4)], 1.1 * s), tone(0x3a2c2c), { R: 2, outline: undefined }); // guard's belt
    E(4.6, 4.9, 1.1, 1.1, BRASS, { R: 2, outline: undefined });
  }
  // Head
  E(0.6, 19, 6.2, 5.8, back);
  E(2.6, 18.4, 4.3, 4.2, FUR, { outline: undefined, bias: 0.06 });
  S(M().poly([at(5.8, 20.4), at(10.6, 18.2), at(5.8, 16.4)]), BEAK, { R: 2 });
  p.path([at(6, 18), at(9, 18)], 0xb86018);
  p.fill(M().ellipse(...at(1.4, 16.4), 1.2 * s, 0.8 * s), 0xf8a0b0);
  const [ex, ey] = at(3.4, 20).map(Math.round), k = Math.max(1, Math.round(s * 1.1));
  if (mode === 'sleep' || mode === 'cheer') p.rect(ex - 1, ey, k + 2, 1, INK);
  else if (mode === 'dizzy') p.path([[ex - 2, ey - 2], [ex + 1, ey + 1]], INK).path([[ex + 1, ey - 2], [ex - 2, ey + 1]], INK);
  else if (gear === 'beach') p.rect(ex - Math.round(3 * s), ey - 1, Math.round(5.6 * s), 1, INK).rect(ex - Math.round(1.4 * s), ey - 1, Math.round(2.6 * s), Math.round(2 * s), INK).rect(ex + Math.round(1.8 * s), ey - 1, Math.round(1.4 * s), Math.round(1.7 * s), INK).rect(ex, ey, 1, 1, 0x88c8f0);
  else {
    p.rect(ex - 1, ey - 1, k + 1, k + 2, 0xffffff).rect(ex + k - 1, ey, 1, k, INK);
    p.path([at(1.6, 22), at(5.2, 20.8)], INK).path([at(1.6, 22.5), at(5.2, 21.3)], INK); // scowl
    if (gear === 'captain') p.fill(M().ellipse(...at(3.6, 19.8), 1.9 * s, 1.8 * s).stroke([at(-3, 22.6), at(3.6, 20.4)], 0.4 * s), INK); // eye patch
  }
  // Hats
  if (gear === 'guard' || gear === 'warden') {
    const c = gear === 'warden' ? tone(0x8c2038) : tone(0x24305c);
    S(M().poly([at(-6, 22.4), at(-7, 27.4), at(1, 29.4), at(7.4, 26.4), at(6, 22.4)]), c, { R: 3 * s });
    S(M().poly([at(-5.6, 23.4), at(6, 23.4), at(9.4, 21.6), at(5, 21.6), at(-5.6, 21.8)]), tone(0x181c30), { R: 2 });
    E(2.4, 25.6, 1.5, 1.5, BRASS, { R: 2 });
  } else if (pirate) { // bandana, knotted at the back
    const c = gear === 'raider' ? tone(0xd83048, 8) : tone(0x3868c8, 8), f = Math.sin(a * 2);
    for (const [u, v] of [[-10.6, 21 + f], [-9.6, 17.6 - f]]) S(M().capsule(...at(-5, 22), 1.2 * s, ...at(u, v), 1.8 * s), c, { R: 2 * s });
    S(M().poly([at(-5.8, 20.8), at(-5.4, 25), at(-1, 27.2), at(4, 26), at(6.6, 22.6), at(1, 22.4)]), c, { R: 5 * s });
    for (const [u, v] of [[-3, 24], [0.6, 25.2], [3.4, 23.8]]) p.fill(M().ellipse(...at(u, v), 0.7 * s), 0xffffff);
  } else if (gear === 'captain') {
    const F = tone(0x342c48, 8);
    S(M().poly([at(-10, 22.6), at(-7, 28), at(-1.6, 28.6), at(1, 33), at(4, 28.6), at(8.6, 27), at(11, 22.4), at(5, 22), at(-4, 21.4)]), F, { R: 6 * s, bias: 0.04 });
    p.fill(M().stroke([at(-9.6, 23), at(-6.8, 27.4), at(-1.6, 28), at(1, 32.2), at(4, 28), at(8.4, 26.4), at(10.6, 22.8)], 0.5 * s), 0xf0b838);
    p.fill(M().ellipse(...at(-0.4, 25.2), 1.8 * s, 1.5 * s).capsule(...at(1, 25.2), 0.5 * s, ...at(4.6, 25), 0.5 * s).poly([at(4.2, 25), at(6.4, 26.8), at(6.4, 23.4)]), 0xf4f0f8).fill(M().ellipse(...at(-0.8, 25.6), 0.6 * s), INK);
  } else if (gear === 'spike') { // steel helmet crowned with icicles
    for (const [u, v, tu, tv, r] of [[-4.2, 25.6, -8.4, 31, 1.9], [4, 26, 7.4, 31.8, 1.9], [-0.2, 27, -0.4, 34.6, 2.4]]) S(M().poly([at(u - r, v), at(tu, tv), at(u + r, v)]), tone(0x9cdcf8), { R: 2 });
    E(-0.2, 24.8, 6.6, 3.8, STEEL);
    S(M().stroke([at(-6.4, 23.2), at(6.6, 23.4)], 1.1 * s), tone(0xc82840), { R: 2 });
  } else if (gear === 'thrower') {
    E(-0.4, 23.6, 5.8, 3.4, tone(0xc83048));
    S(M().stroke([at(-5.6, 22.4), at(5.6, 22.6)], 1.1 * s), tone(0xf0e8d8), { R: 2 });
    E(-1.4, 27.6, 1.8, 1.8, FUR);
  } else if (gear === 'digger') { // pith helmet: this one is after the temple's treasure
    E(-0.2, 22.8, 9, 1.9, tone(0xc8a870));
    E(-0.2, 25.2, 6, 4.4, tone(0xe0c48c));
    S(M().stroke([at(-5.8, 23.6), at(5.6, 23.6)], 0.9 * s), tone(0x8c4828), { R: 2, outline: undefined });
  } else if (gear === 'flyer') {
    E(0, 23.4, 5.8, 3, tone(0x38a0a0));
    p.path([at(0, 26), at(0, 29)], INK);
    const r = [9, 5, 1.5, 5][Math.round((a / Math.PI) * 2) % 4] * s;
    S(M().ellipse(...at(0, 29.4), Math.max(2, r), 1.1 * s), tone(0xf8d040), { R: 2 });
  }
  // Near flipper, sometimes holding a snowball
  if (mode === 'throw') { limb(-2, 13, 2, -7, 20, 1.5, back); E(-8, 22, 2.6, 2.6, FUR); } else if (mode === 'cheer') limb(-2, 13, 2, -7, 21, 1.5, back);
  else if (mode === 'fly' || mode === 'jump') limb(-3, 13, 2, -10, 13 + Math.sin(a) * 3.6, 1.4, back);
  else limb(-1.4, 13, 2, -4.4 - (walking ? Math.sin(a) * 1.4 : 0), 5.6, 1.4, back);
  return p.canvas();
}
/** On the belly, going fast. */
function slide(s, gear, f, w, h) {
  const { p, M, S } = studio(w, h), y = h - 4, cx = w / 2, back = gear === 'warden' ? PLUM : NAVY, k = f % 2;
  const E = (u, v, rx, ry, c, o) => S(M().ellipse(cx + u * s, y - v * s, rx * s, ry * s), c, { R: Math.min(rx, ry) * s, ...o });
  for (const v of [3, 6]) E(-13, v + k, 3, 1.5, ORANGE);
  E(-2, 5.4, 11.6, 5.4, back);
  E(-1, 3, 10, 2.8, FUR, { outline: undefined, bias: 0.04 });
  S(M().capsule(cx - 3 * s, y - 9 * s, 2 * s, cx - 11 * s, y - (13 + k * 2) * s, 1.3 * s), back);
  E(11, 8.6, 6, 5.6, back);
  E(12.6, 8, 4.2, 4, FUR, { outline: undefined, bias: 0.06 });
  S(M().poly([[cx + 16 * s, y - 10 * s], [cx + 21 * s, y - 7.6 * s], [cx + 16 * s, y - 6 * s]]), BEAK, { R: 2 });
  const ex = Math.round(cx + 13 * s), ey = Math.round(y - 10 * s);
  p.rect(ex - 1, ey, 3, 3, 0xffffff).rect(ex + 1, ey, 1, 2, INK).path([[ex - 2, ey - 2], [ex + 3, ey]], INK);
  if (gear === 'warden') { S(M().poly([[cx + 5 * s, y - 13 * s], [cx + 6 * s, y - 18 * s], [cx + 15 * s, y - 18 * s], [cx + 16 * s, y - 12.6 * s]]), tone(0x8c2038), { R: 4 }); E(12, 15, 1.4, 1.4, BRASS); } else E(9.4, 13, 5, 2.6, tone(0xd8a030));
  return p.canvas();
}

export function penguinSet(gear, s = 1.5) {
  const w = Math.round(44 * s), h = Math.round(38 * s), P = (mode, a = 0) => penguin({ s, gear, mode, a, w, h });
  return {
    w, h,
    walk: cycle(8, (a) => P('walk', a)), throw: [P('throw')], dizzy: cycle(4, (a) => P('dizzy', a)), jump: [P('jump')], cheer: [P('cheer'), P('walk')],
    ...(gear === 'guard' && { sleep: [P('sleep')] }),
    ...(gear === 'flyer' && { fly: cycle(4, (a) => P('fly', a)) }),
    slide: gear === 'flyer' || gear === 'thrower' ? null : [slide(s, gear, 0, w, h), slide(s, gear, 1, w, h)],
  };
}

/** Beach crab, scuttling sideways. */
export const crabSet = () => ({
  w: 48, h: 34, walk: cycle(4, (a) => {
    const { p, M, S } = studio(48, 34), C = tone(0xe85038), y = 20 - Math.abs(Math.sin(a));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S(M().stroke([[24 + s * 8, y + 2], [24 + s * (13 + i * 2), y - 1 + i * 2], [24 + s * (14 + i * 2) + Math.sin(a + i * 2) * 1.6, 30]], 1), C, { R: 2 });
    for (const s of [-1, 1]) { S(M().capsule(24 + s * 9, y, 1.6, 24 + s * 15, y - 7, 1.6), C, { R: 2 }); S(M().ellipse(24 + s * 16, y - 10 + Math.sin(a) * s, 4.6, 4).sub(M().poly([[24 + s * 16, y - 10], [24 + s * 13, y - 16], [24 + s * 19, y - 16]])), C); }
    S(M().ellipse(24, y + 1, 11, 7.4), C, { R: 7 });
    for (const x of [-4, 4]) { p.rect(23 + x, y - 10, 2, 5, INK); S(M().ellipse(24 + x, y - 10, 2.4), FUR, { R: 2 }); p.rect(24 + x, y - 11, 1, 2, INK); }
    p.path([[20, y + 3], [22, y + 5], [26, y + 5], [28, y + 3]], INK).rect(16, y + 1, 2, 1, 0xffb0a0).rect(30, y + 1, 2, 1, 0xffb0a0);
    return p.canvas();
  }),
});
/** Flying fish that leaps out of the water. */
export const fishSet = () => ({
  w: 34, h: 30, walk: cycle(2, (a, i) => {
    const { p, M, S } = studio(34, 30), C = tone(0x40a8d8);
    S(M().poly([[8, 15], [1, 8 + i * 2], [3, 15], [1, 22 - i * 2]]), tone(0xf8b030), { R: 3 });
    S(M().ellipse(17, 15, 11, 7), C, { R: 7 });
    S(M().poly([[14, 13], [6, 3 + i * 3], [19, 10]]), tone(0xf8b030), { R: 3 });
    p.fill(M().ellipse(19, 18, 8, 3), 0xd8f4ff);
    S(M().ellipse(23, 13, 2.6), FUR, { R: 2 });
    p.rect(24, 12, 1, 3, INK).rect(27, 17, 2, 1, INK);
    return p.canvas();
  }),
});

/** A Christmas elf: one of the friends locked up with Santa. */
export function elfSet(color, skin = SKIN, hair = 0xc87030) {
  const E = (mode, a = 0) => {
    const { p, M, S } = studio(40, 52), run = mode === 'run', c = tone(color), b = run ? -Math.abs(Math.sin(a)) * 2 : mode === 'cheer' ? -Math.abs(Math.sin(a)) * 3 : 0, x = 20, y = 48;
    for (const ph of [Math.PI, 0]) { const s = run ? Math.sin(a + ph) * 5 : ph ? -2 : 2, l = run ? Math.max(0, Math.cos(a + ph)) * 3 : 0; S(M().capsule(x, y - 11 + b, 2, x + s, y - 3 - l, 1.8), tone(0xf0e8e0), { R: 2 }); S(M().ellipse(x + s + 1.5, y - 1.6 - l, 3.6, 2), tone(0x7c4828), { R: 2 }); }
    const up = mode === 'cheer', w = run ? Math.sin(a) * 4 : 0;
    S(M().capsule(x + 2, y - 20 + b, 1.9, x + (up ? 9 : 5 - w), y + (up ? -29 : -14) + b, 1.6), c, { bias: -0.15 });
    S(M().poly([[x - 4, y - 21 + b], [x + 4, y - 21 + b], [x + 6.6, y - 9 + b], [x - 6.6, y - 9 + b]]), c);
    p.rect(x - 5, y - 14 + b, 11, 2, 0x5c3420).rect(x, y - 14 + b, 2, 2, 0xffe070);
    S(M().poly([[x - 5, y - 28 + b], [x - 13, y - 31 + b], [x - 5, y - 24 + b]]), skin, { R: 2, bias: 0.05 });
    S(M().ellipse(x + 0.6, y - 27 + b, 6.8, 6.6), skin, { R: 6, bias: 0.1 });
    S(M().ellipse(x - 4, y - 28 + b, 2.6, 4.4), tone(hair), { R: 2 });
    const e = y - 28 + b;
    if (up) p.rect(x + 1, e, 2, 1, INK).rect(x + 5, e, 2, 1, INK).rect(x + 2, e + 4, 4, 2, 0x8c2030); else p.rect(x + 1, e - 1, 2, 3, INK).rect(x + 5, e - 1, 2, 3, INK).rect(x + 3, e + 4, 3, 1, mode === 'sad' ? 0x9c5450 : 0x8c2030);
    const c2 = skin === SKIN ? 0xf8909c : 0xf48c78; p.rect(x, e + 3, 2, 1, c2).rect(x + 6, e + 3, 1, 1, c2);
    S(M().poly([[x - 7, y - 31 + b], [x + 7, y - 32 + b], [x + 2, y - 40 + b], [x - 9, y - 45 + b], [x - 6, y - 38 + b]]), c, { R: 4 });
    S(M().stroke([[x - 7, y - 31 + b], [x + 7, y - 32 + b]], 1.7), FUR, { R: 2 });
    S(M().ellipse(x - 10, y - 45 + b, 2), BRASS, { R: 2 });
    S(M().capsule(x - 3, y - 20 + b, 2, x + (up ? -10 : -6 + w), y + (up ? -29 : -13) + b, 1.7), c);
    return p.canvas();
  };
  return { w: 40, h: 52, idle: [E('sad')], cheer: cycle(4, (a) => E('cheer', a)), run: cycle(6, (a) => E('run', a)) };
}
/** The little mouse who starts it all. */
export const mouseSet = () => ({
  w: 34, h: 24, walk: cycle(4, (a) => {
    const { p, M, S, path } = studio(34, 24), C = tone(0xa8a0b0), b = Math.abs(Math.sin(a));
    p.path(path([[9, 17], [4, 15], [2, 10 + Math.sin(a) * 2]]), 0xe8a0a8);
    for (const x of [11, 19]) S(M().ellipse(x + Math.sin(a + x) * 2, 20.4, 2, 1.2), tone(0xe8a0a8), { R: 2 });
    S(M().ellipse(14, 16 - b, 6.4, 4.6), C);
    S(M().ellipse(21, 13 - b, 4.8, 4.2), C);
    S(M().ellipse(18, 8.4 - b, 3.2), tone(0xe8a8b0), { R: 3 });
    p.rect(23, 11 - b, 1, 2, INK).rect(26, 13 - b, 1, 1, 0xe87080);
    S(M().stroke([[15, 13 - b], [18, 15 - b]], 1.4), tone(0xd03848), { R: 2 });
    return p.canvas();
  }),
});
