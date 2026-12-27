// Close-up of Santa for the character select screen.
import { Pix, Mask, curve, rng, lerp } from '../core/pix.js';
import { INK, RED, SKIN, NOSE, FUR, STEEL, BRASS, LEATHER, BLACK } from './palette.js';

export const PORTRAIT_W = 132, PORTRAIT_H = 210;

const KEY = [-0.62, -0.5, 0.6]; // main light: high, from the left
const FIRE = { dir: [0.95, 0.15], color: 0xff7a2a, w: 3, k: 0.6, a: 0.75 }; // jet glow from the right

export function santaPortrait() {
  const W = PORTRAIT_W, H = PORTRAIT_H, p = new Pix(W, H), M = () => new Mask(W, H);
  const shape = (pts, seg) => M().poly(curve(pts, true, seg));
  /** A tapered lock of hair along a path. */
  const lock = (pts, r, { colors = FUR, bias = 0, tip = 0.1, root = 0.7 } = {}) => {
    const m = M().stroke(curve(pts, false, 6), (t) => r * (t < 0.35 ? lerp(root, 1, t / 0.35) : lerp(1, tip, ((t - 0.35) / 0.65) ** 1.3)));
    p.shade(m, colors, { R: r * 1.1, light: KEY, bias, dither: 0.3, outline: 0x4a5488 });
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
  for (let i = 0; i < 7; i++) {
    lock([[26, 70 + i * 7], [17, 80 + i * 8], [13 - (i % 2) * 3, 94 + i * 8]], 6);
    lock([[106, 70 + i * 7], [114, 80 + i * 8], [118 + (i % 2) * 3, 94 + i * 8]], 6, { bias: -0.18 });
  }

  // --- Face ---------------------------------------------------------------------
  const face = shape([[25, 60], [66, 54], [107, 60], [109, 84], [106, 104], [98, 122], [66, 134], [34, 122], [26, 104], [23, 84]]);
  p.shade(face, SKIN, { R: 26, light: KEY, bias: 0.0, outline: INK, rim: { ...FIRE, k: 0.5, a: 0.5 } });
  const on = (m, c) => p.fill(m.and(face), c);
  // Hard shadow on the far side, comic-book style
  on(shape([[92, 58], [108, 58], [110, 90], [104, 118], [90, 126], [94, 108], [88, 96], [94, 84]]), (x, y) => (x > 104 ? SKIN[4] : SKIN[(x + y) & 1 ? 2 : 1]));
  // Shadow thrown by the hat and brow
  on(shape([[24, 58], [108, 58], [106, 84], [92, 95], [76, 94], [66, 88], [56, 94], [40, 95], [27, 84]]), SKIN[2]);
  on(shape([[30, 70], [102, 70], [100, 86], [88, 92], [74, 91], [66, 84], [58, 91], [44, 92], [32, 86]]), SKIN[1]);
  // Cheekbones
  on(shape([[29, 98], [42, 99], [54, 104], [50, 112], [36, 112], [29, 106]]), SKIN[7]);
  on(shape([[31, 104], [42, 104], [50, 108], [46, 113], [36, 113]]), NOSE[5]);
  on(shape([[78, 104], [90, 100], [98, 101], [94, 110], [82, 113]]), SKIN[4]);

  // --- Eyes: narrowed, locked on you ----------------------------------------------
  for (const s of [-1, 1]) {
    const X = (x) => 66 + s * x;
    const eye = M().poly(curve([[X(8), 93, 1], [X(12), 88], [X(19), 85.5], [X(29), 85, 1], [X(26), 92], [X(18), 95.5], [X(12), 95.5]], true));
    p.fill(eye.grow(1), INK);
    p.fill(eye, (x, y) => (y < 88 ? 0x9cb0d4 : s > 0 ? 0xc8d4e8 : 0xf4faff));
    const cx = X(17) - 1;
    p.fill(M().ellipse(cx, 90, 4.6, 5).and(eye), 0x123a78);
    p.fill(M().ellipse(cx, 91, 3.6, 3.8).and(eye), 0x38a0e8);
    p.fill(M().ellipse(cx, 92.6, 2.4, 1.6).and(eye), 0x9ce8ff);
    p.fill(M().ellipse(cx, 90, 1.9, 2.4).and(eye), 0x040814);
    p.rect(cx - 3, 87, 2, 2, 0xffffff);
    // Heavy upper lid, bags and crow's feet
    p.path([[X(7), 93], [X(12), 87], [X(20), 84], [X(31), 83]], INK);
    p.path([[X(7), 92], [X(12), 86], [X(20), 83], [X(31), 82]], INK);
    p.path([[X(9), 98], [X(16), 99], [X(25), 96], [X(29), 92]], SKIN[s < 0 ? 3 : 1]);
    p.path([[X(12), 101], [X(19), 102], [X(27), 99]], SKIN[s < 0 ? 3 : 1]);
    p.path([[X(33), 88], [X(37), 86]], SKIN[1]);
    p.path([[X(33), 91], [X(37), 92]], SKIN[1]);
  }

  // --- Nose ----------------------------------------------------------------------
  p.fill(shape([[60, 84], [72, 84], [75, 100], [66, 106], [57, 100]]), SKIN[4]);
  p.fill(M().poly([[61, 84], [65, 84], [65, 104], [58, 102]]), SKIN[6]);
  p.fill(M().poly([[70, 86], [74, 94], [76, 104], [70, 104]]), SKIN[2]);
  p.shade(M().ellipse(56, 106, 5, 4.6).ellipse(76, 106, 5, 4.6), NOSE, { R: 5, light: KEY, bias: -0.08, outline: SKIN[0] });
  p.shade(M().ellipse(66, 104, 9.5, 8.5), NOSE, { R: 9, light: KEY, bias: 0.08, outline: SKIN[0], rim: { ...FIRE, w: 2, a: 0.5 } });
  p.rect(60, 99, 4, 2, 0xfff0d8).rect(61, 98, 2, 1, 0xfff0d8);
  // Frown lines between the brows
  p.path([[63, 77], [62, 85]], INK).path([[69, 77], [70, 85]], INK).path([[66, 74], [66, 80]], SKIN[0]);

  // --- Battle marks: a scratch and a smear of soot -----------------------------
  p.path([[35, 97], [45, 109]], 0x8c1c28).path([[36, 97], [46, 109]], 0xffd8b0).path([[37, 104], [42, 100]], 0x8c1c28).path([[41, 109], [46, 105]], 0x8c1c28);
  for (let i = 0; i < 26; i++) { const a = r1() * 6.28, d = r1() * 7; p.set(92 + Math.cos(a) * d, 107 + Math.sin(a) * d * 0.6, 0x3a2028); }

  // --- Beard: rows of locks, from the lowest layer to the highest --------------
  const r2 = rng(11);
  const rows = [[178, 40, 7, 46], [160, 46, 8, 50], [144, 47, 7.5, 44], [132, 48, 7, 38], [124, 49, 6, 28]];
  rows.forEach(([y, half, r, len], k) => {
    const n = 9 - (k > 2 ? 1 : 0);
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) {
      const u = (i / (n - 1)) * 2 - 1, x = 66 + u * half, top = y - 12 * u * u;
      if (k > 2 && Math.abs(u) < 0.2) continue; // leave room for the mouth
      const sway = (r2() - 0.5) * 8;
      lock([[x, top], [x + u * 7 + sway * 0.3, top + len * 0.4], [x + u * 5 + sway, top + len * 0.75], [x - u * 6 + sway * 1.4, top + len]], r + r2() * 1.5,
        { bias: u > 0.35 ? -0.2 : u > 0 ? -0.08 : 0.02 });
    }
  });

  // --- Clenched teeth ----------------------------------------------------------
  const mouth = shape([[50, 122], [58, 118], [66, 117], [74, 118], [82, 122], [80, 130], [72, 134], [60, 134], [52, 130]]);
  p.fill(mouth.grow(1.5), INK);
  p.fill(mouth, 0x4a1020);
  const teeth = shape([[53, 122], [66, 119], [79, 122], [77, 129], [66, 131], [55, 129]]);
  p.fill(teeth, (x, y) => (y < 121 ? 0xa8b4c8 : x > 70 ? 0xccd4dc : 0xf8f4e8));
  for (let x = 56; x < 80; x += 5) p.line(x, 119, x, 131, 0x7c809c);
  p.path([[53, 126], [60, 125], [66, 126], [73, 125], [79, 126]], 0x3a3a58);
  // Lower lip tuft
  for (const i of [-9, 9, -4.5, 4.5, 0]) lock([[66 + i, 135], [66 + i * 1.2, 144], [66 + i * 0.6, 156]], 5, { bias: i > 0 ? -0.12 : 0.04 });

  // --- Moustache --------------------------------------------------------------
  for (const s of [1, -1]) {
    const bias = s > 0 ? -0.14 : 0.06;
    for (let i = 4; i >= 0; i--) {
      const dy = i * 3.2;
      lock([[66 + s * 4, 111 + dy * 0.5], [66 + s * 17, 113 + dy], [66 + s * 32, 121 + dy * 1.25], [66 + s * (46 - i * 3), 121 + dy * 2]], 5.4, { bias, root: 0.8 });
    }
  }

  // --- Eyebrows: thick, white and furious ----------------------------------------
  for (const s of [1, -1]) {
    const X = (x) => 66 + s * x, bias = s > 0 ? -0.06 : 0.1;
    p.fill(M().stroke([[X(5), 88], [X(20), 81], [X(38), 74]], (t) => 6 - t * 2), INK);
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 5.2, y = 85 - i * 2.7;
      lock([[X(x - 2), y + 2], [X(x + 5), y - 4], [X(x + 13), y - 9 + (i > 3 ? 3 : 0)]], 4.6 - i * 0.2, { bias, root: 0.9 });
    }
  }

  // --- Fur brim, low over the brow --------------------------------------------------
  const brim = M(), r3 = rng(8);
  const line = curve([[17, 64], [36, 62], [66, 64], [96, 60], [115, 60]], false, 10);
  for (let i = 0; i < line.length; i += 1) {
    const [x, y] = line[i];
    brim.ellipse(x, y - 1, 8, 8);
    if (i % 3 === 0) brim.ellipse(x + (r3() - 0.5) * 2, y + 5, 4.5 + r3(), 4.5).ellipse(x, y - 7, 4 + r3(), 4);
  }
  p.fill(brim.shift(0, 4).and(face), SKIN[0]);
  p.shade(brim, FUR, { R: 10, light: KEY, rim: FIRE, outline: INK, bias: 0.02,
    tex: (x, y) => (Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) > 0.55 ? -0.13 : 0) - (x > 92 ? 0.12 : 0) });

  // --- Flight goggles pushed up on the hat ---------------------------------------
  p.shade(M().poly(curve([[19, 46], [40, 38], [66, 37], [94, 36], [113, 42], [113, 50], [94, 45], [66, 46], [40, 47], [19, 55]])), LEATHER, { R: 5, light: KEY, outline: INK });
  p.shade(M().rect(60, 36, 12, 7), BRASS, { R: 4, light: KEY, outline: INK });
  for (const [cx, dark] of [[46, 0], [86, 0.1]]) {
    p.shade(M().ellipse(cx, 40, 16, 14), BRASS, { R: 5, light: KEY, bias: -dark, outline: INK, rim: { ...FIRE, w: 2 } });
    p.fill(M().ellipse(cx, 40, 11.5, 9.8), INK);
    const glass = M().ellipse(cx, 40, 10.5, 8.8);
    p.shade(glass, [0x1a0c2c, 0x3a1238, 0x7a1c38, 0xc83a2c, 0xf47c2c, 0xffc850], { R: 30, bias: 0, dither: 1, tex: (x, y) => (y - 41) * 0.045 - 0.12 });
    p.fill(M().poly([[cx - 8, 40], [cx - 1, 31], [cx + 3, 31], [cx - 6, 43]]).and(glass), 0xffe8c8);
    p.fill(M().poly([[cx + 1, 40], [cx + 7, 33], [cx + 8, 35], [cx + 2, 42]]).and(glass), 0xffb068);
    for (const [ax, ay] of [[-13.5, 0], [13, 0], [0, 11.5], [0, -12.5]]) p.set(cx + ax, 40 + ay, BRASS[0]);
  }
  return p;
}
