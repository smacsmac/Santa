// Santa in flight: jetpack on his back, snowball cannon in his hands. Faces left.
import { Pix, Mask, curve, lerp, ramp, rng } from '../core/pix.js';
import { INK, RED, SKIN, NOSE, FUR, BEARD, BEARD_LINE, STEEL, BRASS, LEATHER, BLACK } from './palette.js';

export const HERO_W = 150, HERO_H = 140;
/** Where flames leave the jetpack, and their direction, for the particle effects. */
export const HERO_NOZZLES = [{ x: 124, y: 76 }, { x: 113, y: 82 }];
export const HERO_JET_DIR = { x: 0.86, y: 0.51 };
export const HERO_MUZZLE = { x: 8, y: 73 };

const KEY = [-0.45, -0.75, 0.55]; // moonlight from above
const FIRE = { dir: [0.6, 0.75], color: 0xffa040, w: 2, k: 0.5, a: 0.8 };

export function santaHero() {
  const W = HERO_W, H = HERO_H, p = new Pix(W, H), M = () => new Mask(W, H);
  const shape = (pts, seg) => M().poly(curve(pts, true, seg));
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 8, light: KEY, dither: 0.5, outline: INK, rim: FIRE, ...o });
  const r = rng(3);
  const fluff = (x0, y0, x1, y1, w, o = {}) => {
    const m = M(), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let i = 0; i <= n; i++) m.ellipse(lerp(x0, x1, i / n), lerp(y0, y1, i / n), w + r() * 0.9, w + r() * 0.9);
    S(m, FUR, { R: w + 1, ...o });
  };
  const lock = (pts, w, bias = 0) => S(M().stroke(curve(pts, false, 6), (t) => w * lerp(1, 0.25, t ** 1.5)), BEARD, { R: w, bias, outline: BEARD_LINE, rim: undefined });

  // --- Far leg, trailing ------------------------------------------------------
  S(M().capsule(86, 94, 11, 104, 108, 9).capsule(104, 108, 9, 122, 104, 7), RED, { bias: -0.28, R: 9 });
  fluff(121, 98, 125, 110, 4, { bias: -0.2 });
  S(shape([[124, 97], [134, 98], [142, 104], [146, 112], [141, 115], [132, 112], [125, 111]]), BLACK, { bias: -0.05 });

  // --- Jetpack ------------------------------------------------------------------
  for (const [ox, oy, b] of [[9, -5, -0.16], [0, 0, 0]]) {
    // Nozzle, tank, nose cone, along the axis of his back
    S(M().poly([[101 + ox, 72 + oy], [113 + ox, 66 + oy], [122 + ox, 80 + oy], [105 + ox, 89 + oy]]), BLACK, { R: 5, bias: b + 0.05 });
    S(M().capsule(88 + ox, 42 + oy, 10, 104 + ox, 68 + oy, 10), STEEL, { R: 10, bias: b });
    S(M().poly([[79 + ox, 47 + oy], [72 + ox, 26 + oy], [76 + ox, 24 + oy], [97 + ox, 37 + oy]]), RED, { R: 7, bias: b });
    const band = M().poly([[86 + ox, 57 + oy], [103 + ox, 46 + oy], [106 + ox, 51 + oy], [89 + ox, 62 + oy]]);
    S(band, BRASS, { R: 5, bias: b });
  }
  S(shape([[108, 42], [124, 40], [134, 50], [128, 54], [116, 56]]), RED, { R: 4, bias: -0.1 }); // stabiliser fin

  // --- Body --------------------------------------------------------------------
  S(shape([[58, 48], [76, 42], [92, 54], [102, 74], [104, 92], [90, 104], [72, 103], [57, 92], [50, 76], [51, 60]]), RED, { R: 18, bias: -0.06 });
  p.fill(M().stroke(curve([[78, 52], [92, 66], [98, 82]], false), (t) => 1.4 * Math.sin(Math.PI * t) + 0.3), RED[1]);
  // Belt
  S(shape([[53, 84, 1], [68, 91], [86, 89], [103, 76, 1], [105, 85, 1], [90, 98], [70, 101], [57, 93, 1]]), LEATHER, { R: 5, bias: -0.08 });
  S(M().poly([[64, 88], [77, 90], [77, 102], [65, 100]]), BRASS, { R: 3 });
  p.fill(M().poly([[68, 92], [74, 93], [74, 98], [68, 97]]), INK);
  fluff(60, 100, 82, 108, 4);
  fluff(84, 107, 104, 94, 4);
  // Harness strap
  S(M().stroke(curve([[80, 45], [72, 60], [64, 82]], false), 3), LEATHER, { R: 3, rim: undefined });
  S(M().rect(68, 62, 8, 8), BRASS, { R: 3 });

  // --- Near leg, bent forward ---------------------------------------------------
  S(M().capsule(82, 104, 12, 78, 118, 10).capsule(78, 118, 10, 95, 125, 8), RED, { R: 11, bias: -0.04 });
  fluff(95, 117, 97, 132, 4.4);
  S(shape([[97, 117], [106, 117], [115, 120], [124, 127], [123, 134], [112, 135], [99, 133]]), BLACK, { R: 7, bias: 0.06 });
  p.path([[100, 134], [112, 136], [124, 135]], LEATHER[3]);

  // --- Far arm, steadying the barrel -----------------------------------------------
  S(M().capsule(60, 60, 8, 42, 68, 7), RED, { bias: -0.25 });

  // --- Snowball cannon -----------------------------------------------------------
  S(M().poly([[18, 65], [60, 68], [60, 82], [18, 80]]), STEEL, { R: 8 });
  for (let i = 0; i < 4; i++) S(M().poly([[22 + i * 8, 65], [26 + i * 8, 65.5], [29 + i * 8, 81], [25 + i * 8, 81]]), RED, { R: 7, outline: undefined });
  S(M().poly([[6, 62], [19, 64], [19, 82], [6, 84]]), BRASS, { R: 7 });
  p.fill(M().ellipse(7, 73, 3, 9), INK).fill(M().ellipse(7.5, 74, 1.6, 6), 0x3868b0);
  S(M().ellipse(56, 63, 9, 8), [0x1c3c74, 0x2c68a8, 0x58a4dc, 0x9cdcf8, 0xe4faff, 0xffffff], { R: 9 }); // snow hopper
  for (const [x, y] of [[53, 65], [58, 62], [60, 67], [55, 60]]) S(M().ellipse(x, y, 2.6), FUR, { R: 3, outline: undefined, rim: undefined });
  S(M().rect(52, 70, 16, 4), BRASS, { R: 2 });
  S(M().ellipse(41, 80, 6.4, 5.6), LEATHER, { R: 6, bias: 0.05 }); // far glove
  p.path([[38, 77], [38, 82]], INK).path([[42, 77], [42, 83]], INK);

  // --- Near arm -------------------------------------------------------------------
  S(M().capsule(78, 58, 10, 80, 76, 9).capsule(80, 76, 9, 69, 82, 7), RED, { R: 10 });
  fluff(69, 75, 67, 88, 3.6);
  S(M().ellipse(61, 82, 7, 6.4), LEATHER, { R: 6, bias: 0.08 });
  p.path([[57, 79], [57, 85]], INK).path([[61, 78], [61, 86]], INK);
  S(M().poly([[56, 88], [61, 88], [64, 96], [58, 96]]), BLACK, { R: 3 });

  // --- Knitted scarf, streaming behind him ---------------------------------------------
  const knit = ramp([0x0c3c34, 0x1c6c50, 0x34a06c, 0x7cd498], 7);
  const wool = (pts, w) => {
    const m = M().stroke(curve(pts, false, 8), w);
    S(m, knit, { R: 4, rim: undefined, tex: (x, y) => ((x + y) % 3 === 0 ? -0.1 : 0) });
    p.fill(m, (x) => (Math.floor(x / 5) % 3 === 0 ? ((x) & 1 ? 0xf4ecd8 : 0xd8d0c4) : -1));
  };
  wool([[72, 48], [88, 40], [102, 42], [114, 34], [128, 34]], (t) => 3.6 + t * 1.2);
  for (const y of [31, 34, 37]) p.line(131, y, 135, y - 1, 0xf4ecd8);
  wool([[50, 60], [62, 60], [74, 52]], 4.6);

  // --- Head ---------------------------------------------------------------------
  // Hat tail streaming behind
  S(shape([[58, 8], [74, 10], [88, 18], [98, 17], [104, 22], [95, 28], [82, 28], [70, 26]]), RED, { R: 7, bias: -0.12 });
  const pom = M().ellipse(107, 21, 5);
  for (let i = 0; i < 9; i++) pom.ellipse(107 + Math.cos(i * 0.7) * 4, 21 + Math.sin(i * 0.7) * 4, 3);
  S(pom, FUR, { R: 7 });
  S(shape([[36, 26], [38, 13], [48, 5], [62, 5], [74, 13], [76, 28]]), RED, { R: 13, bias: -0.06 });
  // Beard behind the jaw, blown back by the wind
  for (let i = 0; i < 6; i++) lock([[64 - i * 2, 40 + i], [70 - i * 2, 50 + i * 2], [80 - i * 4, 57 + i * 3]], 6, -0.12);
  const face = shape([[36, 24], [66, 26], [68, 44], [54, 52], [41, 49], [35, 40]]);
  S(face, SKIN, { R: 13, bias: 0.1, rim: undefined });
  p.fill(M().poly([[34, 27], [68, 29], [67, 34], [36, 33]]).and(face), SKIN[4]);
  // Rosy cheeks
  p.shade(M().ellipse(57.5, 43, 5.4, 3.6).ellipse(36.5, 43, 2.6, 3).and(face), NOSE, { R: 5, light: KEY, bias: 0.16 });
  // Friendly eyes under soft white brows
  for (const [x, w] of [[40, 3], [50, 4]]) {
    p.rect(x - 1, 35, w + 2, 1, 0x4a2430).rect(x, 36, w, 4, 0xfcfeff).rect(x, 36, 3, 4, 0x2c70b8).rect(x, 37, 2, 2, 0x0a1430).rect(x, 36, 1, 1, 0xffffff);
    S(M().stroke(curve([[x - 2, 33], [x + 1, 31.4], [x + w + 2, 33]], false), 1.5), BEARD, { R: 2, bias: 0.1, rim: undefined, outline: undefined });
  }
  for (const [x, y] of [[57, 37], [58, 36], [58, 39]]) p.set(x, y, SKIN[3]);
  S(M().ellipse(43, 43, 4.6, 4.2), NOSE, { R: 5, bias: 0.14, rim: undefined, outline: SKIN[2] });
  p.rect(41, 40, 2, 2, 0xfff0e0);
  // Beard, smile and a moustache with curled ends
  for (let i = 5; i >= 0; i--) lock([[42 + i * 4, 49], [43 + i * 4.8, 57], [49 + i * 6, 65 - i * 0.8], [54 + i * 6, 65 - i]], 6, i > 3 ? -0.08 : 0.04);
  p.fill(shape([[40, 50, 1], [47, 51], [55, 50, 1], [52, 56], [47, 57.5], [42, 55]]), 0x7c1c30).rect(43, 51, 9, 2, 0xfffcf4).rect(45, 55, 5, 2, 0xf07880);
  lock([[45, 47], [53, 49.5], [60, 49], [64, 45]], 3.6, 0.08);
  lock([[43, 47], [38, 49.5], [34, 48], [33, 45]], 3.2, 0.12);
  // Temple hair, brim and goggles
  lock([[67, 31], [70, 38], [74, 46]], 5, -0.05);
  fluff(37, 26, 75, 29, 4.8);
  S(M().poly([[36, 17], [76, 19], [76, 24], [36, 22]]), LEATHER, { R: 3, rim: undefined });
  for (const [x, w] of [[42, 6], [56, 7.5]]) {
    S(M().ellipse(x, 18, w, 6.5), BRASS, { R: 4, rim: undefined });
    p.fill(M().ellipse(x, 18, w - 2.5, 4), (a, b) => (b < 17 ? 0x1c4c84 : b < 20 ? 0x3c90cc : 0x90d8f4));
    p.line(x - 2, 18, x + 1, 15, 0xf4fdff);
  }
  return p;
}
