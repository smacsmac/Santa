// Close-up of Santa for the character select screen.
import { Pix, Mask, curve, ramp, rng, lerp } from '../core/pix.js';
import { INK, RED, SKIN, NOSE, FUR, BEARD, BEARD_LINE, STEEL, BRASS, LEATHER } from './palette.js';

export const PORTRAIT_W = 132, PORTRAIT_H = 210;

const KEY = [-0.62, -0.5, 0.6]; // main light: high, from the left
const FIRE = { dir: [0.95, 0.15], color: 0xffa850, w: 3, k: 0.6, a: 0.6 }; // warm jet glow from the right

export function santaPortrait() {
  const W = PORTRAIT_W, H = PORTRAIT_H, p = new Pix(W, H), M = () => new Mask(W, H);
  const shape = (pts, seg) => M().poly(curve(pts, true, seg));
  /** A tapered lock of hair along a path. */
  const lock = (pts, r, { colors = BEARD, bias = 0, tip = 0.1, root = 0.7 } = {}) => {
    const m = M().stroke(curve(pts, false, 6), (t) => r * (t < 0.35 ? lerp(root, 1, t / 0.35) : lerp(1, tip, ((t - 0.35) / 0.65) ** 1.3)));
    p.shade(m, colors, { R: r * 1.1, light: KEY, bias: bias - 0.06, dither: 0.4, outline: BEARD_LINE });
  };

  // --- Jetpack tanks behind the shoulders -----------------------------------
  for (const [x, y] of [[13, 150], [119, 146]]) {
    const tank = M().ellipse(x, y, 14, 16).rect(x - 14, y, 28, 70);
    p.shade(tank, STEEL, { R: 13, light: KEY, rim: FIRE, outline: INK });
    p.shade(M().rect(x - 14, y + 14, 28, 7), RED, { R: 9, light: KEY, outline: INK });
    p.shade(M().rect(x - 4, y - 23, 8, 9), BRASS, { R: 4, light: KEY, outline: INK });
  }

  // --- Coat, collar and harness ---------------------------------------------
  p.shade(shape([[-6, 216, 1], [-4, 184], [14, 168], [40, 160], [92, 160], [118, 168], [136, 184], [138, 216, 1]]), RED,
    { R: 22, light: KEY, bias: -0.14, rim: FIRE, outline: INK });
  for (const s of [-1, 1]) {
    const strap = M().poly([[66 + s * 50, 164], [66 + s * 39, 160], [66 + s * 34, 212], [66 + s * 47, 212]]);
    p.shade(strap, LEATHER, { R: 5, light: KEY, outline: INK });
    p.shade(M().rect(s < 0 ? 18 : 98, 184, 16, 12), BRASS, { R: 4, light: KEY, outline: INK });
    p.fill(M().rect(s < 0 ? 22 : 102, 188, 8, 4), INK);
  }

  // --- Hat --------------------------------------------------------------------
  p.shade(shape([[88, 10], [108, 20], [121, 42], [127, 70], [121, 92], [112, 88], [110, 66], [102, 46], [84, 34]]), RED,
    { R: 11, light: KEY, bias: -0.2, rim: FIRE, outline: INK });
  p.shade(shape([[20, 66], [22, 42], [34, 20], [54, 8], [78, 5], [100, 14], [111, 36], [112, 66]]), RED,
    { R: 26, light: KEY, bias: -0.1, rim: FIRE, outline: INK });
  // Cloth folds
  for (const f of [[[92, 13], [99, 26], [104, 44]], [[82, 8], [92, 20], [97, 34]], [[30, 30], [27, 42], [27, 54]]]) {
    p.fill(M().stroke(curve(f, false), (t) => 1.7 * Math.sin(Math.PI * t) + 0.3), RED[1]);
  }
  // Pompom
  const pom = M(), r1 = rng(4);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; pom.ellipse(117 + Math.cos(a) * 9, 97 + Math.sin(a) * 9, 3 + r1() * 2); }
  pom.ellipse(117, 97, 10);
  p.shade(pom, FUR, { R: 12, light: KEY, rim: FIRE, outline: INK, tex: (x, y) => ((x * 7 + y * 5) % 6 === 0 ? -0.12 : 0) });

  // --- Hair at the temples ------------------------------------------------------
  for (let i = 0; i < 6; i++) {
    lock([[25, 68 + i * 7], [16, 78 + i * 8], [15 - (i % 2) * 3, 90 + i * 8], [20, 96 + i * 8]], 6.4, { tip: 0.45 });
    lock([[107, 68 + i * 7], [116, 78 + i * 8], [117 + (i % 2) * 3, 90 + i * 8], [112, 96 + i * 8]], 6.4, { tip: 0.45, bias: -0.1 });
  }

  // --- Face: round and rosy -------------------------------------------------------
  const face = shape([[23, 56], [66, 50], [109, 56], [112, 84], [110, 106], [98, 124], [66, 136], [34, 124], [22, 106], [20, 84]]);
  p.shade(face, SKIN, { R: 30, light: KEY, bias: 0.1, outline: INK, dither: 0.8, rim: { ...FIRE, k: 0.5, a: 0.35 } });
  const on = (m, c) => p.fill(m.and(face), c);
  // Soft shade under the hat and along the far cheek
  on(shape([[20, 56], [112, 56], [111, 74], [90, 71], [66, 73], [42, 71], [21, 74]]), SKIN[4]);
  on(shape([[103, 70], [114, 70], [114, 112], [100, 122], [105, 100]]), SKIN[4]);
  // Rosy cheeks, pushed up by the smile
  for (const s of [-1, 1]) {
    const cx = 66 + s * 27;
    p.shade(M().ellipse(cx, 107, 13, 9.5).and(face), ramp([0xd87858, 0xec8c70, 0xf8a488, 0xffc0a0, 0xffd8bc], 7), { R: 12, light: KEY, bias: s > 0 ? -0.04 : 0.06, dither: 1 });
    p.path(curve([[cx - 11, 102], [cx - 4, 98.5], [cx + 5, 98.5], [cx + 11, 102]], false).map(([x, y]) => [x, y]), SKIN[4]);
    p.rect(cx - 7, 102, 4, 2, 0xffe8d4).rect(cx - 6, 101, 2, 1, 0xffe8d4);
  }

  // --- Eyes: bright, kind, creased by years of laughing ------------------------------
  for (const s of [-1, 1]) {
    const X = (x) => 66 + s * x;
    const eye = M().poly(curve([[X(9), 92, 1], [X(12), 88], [X(18), 86.2], [X(24.5), 87.4], [X(29), 91.4, 1], [X(24), 94.4], [X(18), 95], [X(12), 94.4]], true));
    p.fill(eye.grow(1), 0x6c3830);
    p.fill(eye, (x, y) => (y < 88 ? 0xb4c2e0 : 0xfcfeff));
    const cx = X(18);
    p.fill(M().ellipse(cx, 90.5, 5.4, 5.6).and(eye), 0x1c4c90);
    p.fill(M().ellipse(cx, 91, 4.4, 4.6).and(eye), 0x3c90dc);
    p.fill(M().ellipse(cx, 93, 3.2, 2).and(eye), 0x8cd8fc);
    p.fill(M().ellipse(cx, 90.5, 2.5, 2.8).and(eye), 0x0a1430);
    p.rect(Math.round(cx) - 3, 88, 3, 2, 0xffffff).rect(Math.round(cx) + 2, 92, 1, 2, 0xe0f4ff);
    // Curved lash line, soft lid, laughter lines
    for (const d of [0, 1]) p.path(curve([[X(9), 90.5 - d], [X(12), 87 - d], [X(18), 85 - d], [X(25), 86.4 - d], [X(30), 90.6 - d]], false), 0x4a2430);
    p.path(curve([[X(11), 83.5], [X(18), 81.4], [X(26), 83]], false), SKIN[4]);
    p.path([[X(32), 88], [X(36), 85]], SKIN[3]).path([[X(33), 91], [X(38), 90]], SKIN[3]).path([[X(32), 94], [X(36), 96]], SKIN[3]);
  }

  // --- Nose: round as a cherry ----------------------------------------------------
  p.fill(shape([[62, 86], [70, 86], [73, 98], [66, 102], [59, 98]]), SKIN[6]);
  p.fill(M().poly([[69, 87], [72, 96], [73, 101], [69, 101]]), SKIN[5]);
  p.shade(M().ellipse(57, 106, 4.4, 4).ellipse(75, 106, 4.4, 4), NOSE, { R: 5, light: KEY, bias: 0.04, outline: SKIN[2] });
  p.shade(M().ellipse(66, 104, 10, 8.6), NOSE, { R: 10, light: KEY, bias: 0.12, outline: SKIN[2], rim: { ...FIRE, w: 2, a: 0.35 } });
  p.rect(60, 99, 4, 3, 0xfff0e0).rect(61, 98, 2, 1, 0xfff0e0);

  // --- Beard: plump rows of curls, from the lowest layer to the highest -----------------
  const r2 = rng(11);
  const rows = [[184, 34, 9, 34], [168, 42, 9.5, 36], [152, 47, 9.5, 36], [138, 49, 9, 34], [126, 50, 8, 28]];
  rows.forEach(([y, half, r, len], k) => {
    const n = 8 - (k === 0 ? 1 : 0) + (k % 2);
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) {
      const u = (i / (n - 1)) * 2 - 1, x = 66 + u * half, top = y - 14 * u * u;
      if (k > 3 && Math.abs(u) < 0.45) continue; // leave room for the smile
      const c = u < 0 ? 1 : -1; // each curl turns in towards the middle
      lock([[x, top], [x - c * 5, top + len * 0.4], [x - c * 2, top + len * 0.8], [x + c * 6, top + len], [x + c * 10, top + len * 0.86]], r + r2(),
        { bias: u > 0.35 ? -0.12 : u > 0 ? -0.04 : 0.04, tip: 0.4 });
    }
  });

  // --- A big warm smile ----------------------------------------------------------
  const mouth = shape([[46, 121, 1], [66, 124], [86, 121, 1], [82, 131], [74, 138], [66, 140], [58, 138], [50, 131]]);
  p.fill(mouth.grow(1.4), 0x5c2430);
  p.fill(mouth, 0x7c1c30);
  p.fill(M().ellipse(66, 138, 10, 5).and(mouth), 0xf07880);
  p.fill(M().ellipse(63, 136.5, 4, 1.4).and(mouth), 0xffa4a0);
  p.fill(shape([[48, 118, 1], [84, 118, 1], [82, 128], [66, 131], [50, 128]]).and(mouth), (x) => (x > 74 ? 0xe4e8f0 : 0xfffcf4));
  p.path(curve([[53, 142], [66, 145.5], [79, 142]], false), 0xd87c68).path(curve([[56, 143], [66, 146.5], [76, 143]], false), 0xec9c84);
  // Curls under the lip
  for (const i of [-11, 11, -4, 5]) lock([[66 + i, 149], [66 + i * 1.5, 157], [66 + i * 0.9, 166], [66 + i * 0.2, 166]], 5.6, { bias: i > 0 ? -0.05 : 0.05, tip: 0.4 });

  // --- Moustache: full, with the ends curling up ------------------------------------
  for (const s of [1, -1]) {
    const bias = s > 0 ? -0.07 : 0.07;
    for (let i = 2; i >= 0; i--) {
      const d = i * 3.4;
      lock([[66 + s * 3, 114 + d * 0.5], [66 + s * 16, 117 + d], [66 + s * 31, 119 + d], [66 + s * (43 - i), 113 + d], [66 + s * (45 - i), 105 + d * 1.4], [66 + s * (39 - i), 104 + d * 1.3]], 5.8, { bias, root: 0.85, tip: 0.3 });
    }
  }

  // --- Eyebrows: soft white arches ---------------------------------------------------
  for (const s of [1, -1]) {
    const X = (x) => 66 + s * x, bias = s > 0 ? 0 : 0.1;
    for (let i = 5; i >= 0; i--) {
      const x = 8 + i * 4.8, y = 80 - Math.sin(((i + 0.2) / 5.4) * Math.PI * 0.8) * 6;
      lock([[X(x - 1), y + 2], [X(x + 5), y - 2], [X(x + 11), y + (i > 3 ? 3 : 0)]], 4.2, { bias, root: 0.9, tip: 0.4 });
    }
  }

  // --- Fur brim ----------------------------------------------------------------------
  const browArea = M().rect(26, 68, 80, 14);
  const brim = M(), r3 = rng(8);
  const line = curve([[16, 61], [36, 57], [66, 55], [96, 56], [116, 60]], false, 10);
  for (let i = 0; i < line.length; i += 1) {
    const [x, y] = line[i];
    brim.ellipse(x, y - 1, 8, 8);
    if (i % 3 === 0) brim.ellipse(x + (r3() - 0.5) * 2, y + 5, 4.5 + r3(), 4.5).ellipse(x, y - 7, 4 + r3(), 4);
  }
  p.fill(brim.shift(0, 2).and(face).sub(browArea), SKIN[3]);
  p.shade(brim, FUR, { R: 10, light: KEY, rim: FIRE, outline: INK, bias: 0.02,
    tex: (x, y) => (Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) > 0.55 ? -0.13 : 0) - (x > 92 ? 0.12 : 0) });

  // --- Flight goggles pushed up on the hat ---------------------------------------
  p.shade(M().poly(curve([[20, 42], [40, 34], [66, 32], [94, 32], [112, 40], [113, 48], [94, 41], [66, 41], [40, 43], [19, 51]])), LEATHER, { R: 5, light: KEY, outline: INK });
  p.shade(M().rect(60, 31, 12, 7), BRASS, { R: 4, light: KEY, outline: INK });
  for (const [cx, dark] of [[46, 0], [86, 0.1]]) {
    p.shade(M().ellipse(cx, 35, 16, 14), BRASS, { R: 5, light: KEY, bias: -dark, outline: INK, rim: { ...FIRE, w: 2 } });
    p.fill(M().ellipse(cx, 35, 11.5, 9.8), INK);
    const glass = M().ellipse(cx, 35, 10.5, 8.8);
    p.shade(glass, [0x14305c, 0x1c4c84, 0x2c78b4, 0x50a8dc, 0x90d8f4, 0xd0f4ff], { R: 30, bias: 0, dither: 1, tex: (x, y) => (y - 36) * 0.04 - 0.02 });
    p.fill(M().poly([[cx - 8, 35], [cx - 1, 26], [cx + 3, 26], [cx - 6, 38]]).and(glass), 0xf4fdff);
    p.fill(M().poly([[cx + 1, 35], [cx + 7, 28], [cx + 8, 30], [cx + 2, 37]]).and(glass), 0xbcecff);
    for (const [ax, ay] of [[-13.5, 0], [13, 0], [0, 11.5], [0, -12.5]]) p.set(cx + ax, 35 + ay, BRASS[0]);
  }
  return p;
}
