// The SANTA'S JETPACK title: chunky bevelled letters built from polygons.
import { Pix, Mask, ramp, mix, clamp, noise, bayer, lerp } from '../core/pix.js';

// Letters on a 100-unit tall grid: [advance width, outlines, holes].
const GLYPHS = {
  S: [74, [[[17, 0], [72, 0], [66, 25], [33, 25], [28, 29], [28, 35], [33, 39], [55, 39], [74, 55], [74, 83], [56, 100], [0, 100], [6, 75], [41, 75], [46, 71], [46, 66], [41, 62], [18, 62], [0, 46], [0, 16]]]],
  A: [80, [[[23, 0], [56, 0], [83, 100], [54, 100], [50, 83], [30, 83], [26, 100], [-3, 100]]], [[[40, 30], [45, 61], [34, 61]]]],
  N: [78, [[[0, 0], [27, 0], [51, 50], [51, 0], [78, 0], [78, 100], [52, 100], [27, 49], [27, 100], [0, 100]]]],
  T: [76, [[[0, 0], [80, 0], [74, 26], [53, 26], [53, 100], [25, 100], [25, 26], [-4, 26]]]],
  "'": [26, [[[4, 0], [30, 0], [26, 20], [11, 40], [-2, 40], [6, 20]]]],
  J: [72, [[[34, 0], [72, 0], [72, 80], [53, 100], [14, 100], [-5, 82], [-5, 60], [22, 60], [22, 70], [28, 76], [38, 76], [44, 70], [44, 26], [28, 26]]]],
  E: [68, [[[0, 0], [70, 0], [63, 25], [28, 25], [28, 38], [60, 38], [54, 61], [28, 61], [28, 75], [68, 75], [61, 100], [0, 100]]]],
  P: [74, [[[0, 0], [57, 0], [76, 17], [76, 49], [57, 66], [28, 66], [28, 100], [0, 100]]], [[[28, 24], [44, 24], [49, 28], [49, 39], [44, 43], [28, 43]]]],
  C: [70, [[[18, 0], [73, 0], [67, 26], [35, 26], [28, 33], [28, 67], [35, 74], [66, 74], [74, 100], [18, 100], [0, 82], [0, 18]]]],
  K: [78, [[[0, 0], [28, 0], [28, 35], [46, 0], [78, 0], [54, 46], [84, 100], [51, 100], [34, 66], [28, 76], [28, 100], [0, 100]]]],
};
const GAP = 9;
const wordWidth = (word) => [...word].reduce((s, ch) => s + GLYPHS[ch][0] + GAP, -GAP);

/** Lay a word out through a warp function (u, v in 0..1) => pixel. */
function wordMask(W, H, word, warp) {
  const total = wordWidth(word), m = new Mask(W, H);
  let pen = 0;
  for (const ch of word) {
    const [adv, outer, holes = []] = GLYPHS[ch];
    const place = (poly) => poly.flatMap(([x, y], i) => {
      const [nx, ny] = poly[(i + 1) % poly.length];
      return Array.from({ length: 6 }, (_, k) => warp((pen + lerp(x, nx, k / 6)) / total, lerp(y, ny, k / 6) / 100));
    });
    for (const o of outer) m.poly(place(o));
    for (const o of holes) m.poly(place(o), 0);
    pen += adv + GAP;
  }
  return m;
}

/** Snow settled on every upward-facing edge. */
function snowCap(m, seed, depth) {
  const cap = new Mask(m.w, m.h);
  for (let x = 0; x < m.w; x++) for (let y = 1; y < m.h; y++) {
    if (!m.get(x, y) || m.get(x, y - 1)) continue;
    // Skip undersides of holes that are too narrow to collect snow
    let air = 0;
    while (air < 9 && !m.get(x, y - 1 - air)) air++;
    if (air < 9) continue;
    const up = 1 + noise(x * 0.16, seed) * 3.4, down = noise(x * 0.23, seed + 5) * depth;
    for (let k = -Math.round(up); k <= down; k++) cap.a[clamp(y + k, 0, m.h - 1) * m.w + x] = 1;
  }
  return cap;
}

const HALO = 0x05030c;

function letters(p, m, { depth, side, face, edge, light, snow, bevel }) {
  // Extruded block towards the bottom right, then a heavy dark contour
  const block = m.clone();
  for (let k = 1; k <= depth; k++) block.or(m.shift(Math.round(k * 0.35), k));
  p.fill(block.grow(3), HALO);
  for (let k = depth; k >= 1; k--) p.fill(m.shift(Math.round(k * 0.35), k), side(k / depth));
  p.outline(m, edge, 1);
  // Bevel: distance steps in from the border, lit from the top left
  p.fill(m, light);
  const inner = [m];
  for (let k = 1; k <= bevel; k++) {
    const prev = inner[k - 1], e = new Mask(m.w, m.h);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++)
      if (prev.get(x, y) && prev.get(x - 1, y) && prev.get(x + 1, y) && prev.get(x, y - 1) && prev.get(x, y + 1)) e.a[y * m.w + x] = 1;
    inner.push(e);
  }
  const core = inner[bevel];
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (!m.get(x, y)) continue;
    const base = face(x, y);
    if (core.get(x, y)) { p.set(x, y, base); continue; }
    const g = (m.get(x + bevel, y) - m.get(x - bevel, y)) + 1.4 * (m.get(x, y + bevel) - m.get(x, y - bevel));
    p.set(x, y, g > 0.3 ? mix(base, 0xffffff, 0.72) : g < -0.3 ? mix(base, 0x10061c, 0.6) : mix(base, 0xffffff, 0.15));
  }
  const cap = snowCap(m, snow, 4.5);
  p.fill(cap.grow(1).sub(m), HALO);
  p.shade(cap, ramp([0x7c90c8, 0xb4cbea, 0xe8f4ff, 0xffffff], 6), { R: 4, light: [-0.3, -0.8, 0.5], bias: 0.14, dither: 0.3 });
}

const CHROME = [[0, 0xf4fcff], [0.2, 0xa8d8ff], [0.4, 0x4a86dc], [0.52, 0x1c2c78], [0.56, 0x3a0c28], [0.64, 0x9c1c1c], [0.78, 0xf0641c], [0.92, 0xffc83c], [1, 0xfff4a8]];
const CANDY = [[0, 0xff9478], [0.3, 0xf03c30], [0.65, 0xc01424], [1, 0x780a20]];
function gradient(stops, t) {
  t = clamp(t);
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
}
const banded = (stops, t, x, y, n = 22) => gradient(stops, (Math.floor(t * n + bayer(x, y) * 0.9) + 0.5) / n);

export const LOGO_W = 470, LOGO_H = 156;

/** Two layers, so the words can fly in separately, plus masks for the shine. */
export function logo() {
  const W = LOGO_W, H = LOGO_H;
  // JETPACK: taller at both ends, leaning forward
  const jw = 424, jx = 26;
  const top = (u) => 60 - 14 * (2 * u - 1) ** 2, bottom = (u) => 133 + 5 * (2 * u - 1) ** 2;
  const jet = wordMask(W, H, 'JETPACK', (u, v) => { const y = lerp(top(u), bottom(u), v); return [jx + u * jw + (100 - y) * 0.2, y]; });
  const sw = 246, sx = 112;
  const santa = wordMask(W, H, "SANTA'S", (u, v) => { const y = lerp(9 + 4 * (2 * u - 1) ** 2, 53 - 5 * (2 * u - 1) ** 2, v); return [sx + u * sw + (40 - y) * 0.2, y]; });

  const jp = new Pix(W, H), sp = new Pix(W, H);
  letters(jp, jet, { depth: 9, bevel: 2, snow: 3, edge: 0xfff0c0, light: 0xffffff,
    side: (t) => mix(0xb03018, 0x2a0818, t),
    face: (x, y) => { const u = (x - jx) / jw; return banded(CHROME, (y - top(u)) / (bottom(u) - top(u)) + Math.sin(x * 0.045) * 0.035, x, y); } });
  letters(sp, santa, { depth: 6, bevel: 2, snow: 21, edge: 0xffe4d0, light: 0xffffff,
    side: (t) => mix(0x7a1428, 0x1c0618, t),
    face: (x, y) => banded(CANDY, (y - 9) / 44, x, y, 14) });
  return { santa: sp, jetpack: jp, santaMask: santa, jetpackMask: jet };
}
