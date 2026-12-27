// The Christmas village at night. The scenery is painted in daylight colours,
// then a lighting pass darkens it and adds every street lamp, window and candle.
import { Pix, Mask, ramp, mix, clamp, noise, fbm, bayer, rng, lerp, curve } from '../core/pix.js';
import { INK, RED, STEEL, BRASS } from './palette.js';

export const W = 640, H = 360, GROUND = 312;

const COOKIE = ramp([0x4a2414, 0x7c4420, 0xa8642c, 0xcc8840, 0xe4aa60], 9);
const COOKIE_DARK = ramp([0x341a14, 0x5c3020, 0x844a2a, 0xa86a3c, 0xc48c54], 9);
const PINK = ramp([0x5c2438, 0x984058, 0xcc6c80, 0xeca0a8, 0xffd0cc], 9);
const MINT = ramp([0x1c4844, 0x34786c, 0x5cac94, 0x98d8bc, 0xd0f4dc], 9);
const CHOCO = ramp([0x20100c, 0x3a2018, 0x5a3424, 0x7c4c34, 0xa06c4c], 9);
const SNOW = ramp([0x6878b0, 0x94a8d4, 0xc4d8f0, 0xe8f4ff, 0xffffff], 9);
const PINE = ramp([0x0a2420, 0x144034, 0x206044, 0x348454, 0x58a868], 8);
const WOOD = ramp([0x2c1810, 0x4c2c1c, 0x70442c, 0x946444], 6);
const CANDY_COLORS = [0xe83038, 0x38b850, 0xf8c030, 0x3890e8, 0xe860b0, 0xf07828];

const SUN = [-0.4, -0.8, 0.5];

/** Sky: storm-blue above, an ember glow on the horizon, a big cold moon. */
export function sky() {
  const p = new Pix(W, H), r = rng(77);
  const stops = [[0, 0x05061a], [0.3, 0x0c1034], [0.5, 0x1c1850], [0.64, 0x3c1c58], [0.74, 0x6c2050], [0.82, 0xa03440], [0.9, 0xc85034], [1, 0xc85034]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // The glow burns brightest behind the fortress
    let t = (y / 272) * (0.9 + 0.15 * Math.exp(-(((x - 178) / 150) ** 2)));
    t = clamp((Math.floor(t * 46 + bayer(x, y)) + 0.5) / 46);
    let i = 1;
    while (i < stops.length - 1 && stops[i][0] < t) i++;
    p.set(x, y, mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])));
  }
  for (let i = 0; i < 210; i++) {
    const x = r() * W, y = r() ** 1.5 * 200;
    p.set(x, y, [0x4c5494, 0x7c88c8, 0xb8c8f0][Math.floor(r() * 3)]);
  }
  // Moon
  const mx = 590, my = 66, R = 38;
  for (let y = my - 110; y < my + 110; y++) for (let x = mx - 110; x < mx + 110; x++) {
    const d = Math.hypot(x - mx, y - my);
    if (d < R || d > 110 || x >= W || y < 0) continue;
    const g = (1 - (d - R) / 72) ** 2 * 0.3, k = Math.floor(clamp(g) * 24 + bayer(x, y)) / 24;
    if (d < 110 && k > 0) p.set(x, y, mix(p.get(x, y), 0x8ca8e8, k));
  }
  p.shade(new Mask(W, H).ellipse(mx, my, R), ramp([0x5c70a8, 0x94a8d0, 0xccd8ec, 0xf0f4f8, 0xfffff4], 9), {
    R: 38, light: [-0.35, -0.3, 0.8], bias: 0.02, dither: 0.7,
    tex: (x, y) => -Math.max(0, fbm(x * 0.055, y * 0.055, 5) - 0.48) * 1.5,
  });
  for (const [cx, cy, cr] of [[574, 54, 6], [602, 80, 8], [608, 50, 4], [582, 86, 4], [592, 66, 3], [566, 74, 3]]) {
    const m = new Mask(W, H).ellipse(cx, cy, cr, cr * 0.9);
    p.fill(m, (x, y) => mix(p.get(x, y), 0x7488b8, 0.4));
    p.fill(m.shift(1, 1).sub(m), 0xffffff);
  }
  return p;
}

/** Ragged cloud bank, tileable horizontally so it can drift for ever. */
export function clouds(seed, tint, lit, density = 0.47) {
  const cw = 768, ch = 90, p = new Pix(cw, ch);
  const f = (x, y) => { const k = x / cw, e = clamp((k - 0.75) * 4); return lerp(fbm(x * 0.018, y * 0.045, seed), fbm((x - cw) * 0.018, y * 0.045, seed), e); };
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const fall = 1 - Math.abs(y / ch - 0.5) * 2, v = f(x, y) + fall * 0.22 - 0.2 + bayer(x, y) * 0.02;
    if (v < density) continue;
    const up = f(x, y - 5) + (1 - Math.abs((y - 5) / ch - 0.5) * 2) * 0.22 - 0.2;
    p.set(x, y, v - up > 0.015 ? lit : tint, v < density + 0.025 ? 120 : 205);
  }
  return p;
}

/** Mountains with the enemy fortress. Returns its window positions too. */
export function mountains() {
  const p = new Pix(W, H), lights = [];
  const ridge = (base, amp, f, s) => (x) => base - amp * (0.6 * noise(x * f, 1, s) + 0.28 * noise(x * f * 2.7, 2, s) + 0.12 * noise(x * f * 7, 3, s));
  const far = ridge(266, 74, 0.013, 31), near = ridge(284, 52, 0.02, 47);
  const paint = (line, body, snow, seed) => {
    for (let x = 0; x < W; x++) {
      const top = Math.round(line(x));
      for (let y = top; y < 320; y++) {
        const h = y - top, streak = noise(x * 0.22 + y * 0.12, y * 0.09, seed);
        const onSnow = h < 26 * streak + 3 && streak > 0.32;
        const q = x - h * 0.35 + (noise(x * 0.09, y * 0.06, seed + 1) - 0.5) * 16; // facets follow the slope
        const shade = line(q + 5) > line(q - 5) ? 0 : 1;
        p.set(x, y, onSnow ? snow[shade] : body[clamp(shade + (streak > 0.6 ? 1 : 0), 0, 2)]);
      }
    }
  };
  paint(far, [0x2a1a48, 0x3a2154, 0x4a2858], [0x5c4c88, 0x8c6c9c], 3);
  // Fortress: a jagged toy factory on its crag
  const fx = 178, fy = 214, f = new Mask(W, H);
  f.poly([[fx - 62, 280], [fx - 44, fy + 18], [fx - 30, fy + 6], [fx + 30, fy + 4], [fx + 46, fy + 20], [fx + 66, 280]]);
  const tower = (x, w, h, spike) => f.rect(fx + x, fy - h, w, h + 14).rect(fx + x - 2, fy - h, w + 4, 4)
    .poly([[fx + x - 3, fy - h], [fx + x + w / 2, fy - h - spike], [fx + x + w + 3, fy - h]]);
  tower(-32, 12, 20, 14); tower(-16, 9, 34, 16); tower(-6, 17, 50, 26); tower(13, 10, 30, 17); tower(24, 13, 16, 12);
  f.rect(fx - 30, fy - 10, 60, 24);
  for (let i = 0; i < 8; i++) f.rect(fx - 30 + i * 8, fy - 13, 4, 4);
  f.rect(fx + 38, fy - 14, 5, 32).rect(fx + 46, fy - 8, 5, 30); // smokestacks
  p.fill(f, (x, y) => (f.get(x - 1, y) ? (f.get(x - 2, y) ? 0x170d28 : 0x24143a) : 0x6c2c50));
  for (const [x, y, w, h] of [[-2, -40, 3, 5], [4, -40, 3, 5], [1, -28, 5, 3], [-13, -25, 3, 4], [16, -21, 3, 4], [-28, -12, 3, 4], [28, -9, 3, 4], [-22, -2, 4, 3], [-12, -2, 4, 3], [10, -2, 4, 3], [19, -2, 4, 3], [-4, 2, 8, 8]]) {
    p.rect(fx + x, fy + y, w, h, 0xff3c1c).rect(fx + x, fy + y + h - 1, w, 1, 0xffb040);
    lights.push({ x: fx + x + w / 2, y: fy + y + h / 2 });
  }
  paint(near, [0x1a1236, 0x241640, 0x2e1a48], [0x443c74, 0x5c4c84], 9);
  // Pine forest at the foot of the mountains
  const r = rng(12);
  for (const [base, c, edge, n] of [[292, 0x120e2c, 0x2a2450, 90], [304, 0x0a0a20, 0x1c2040, 80]]) {
    for (let i = 0; i < n; i++) {
      const x = r() * W, h = 14 + r() * 22;
      for (let k = 0; k < 5; k++) {
        const y = base - h + (k * h) / 5, w = 2 + k * (1 + h * 0.03);
        for (let j = 0; j < h / 5 + 2; j++) { const q = (w * j) / (h / 5 + 2); p.rect(Math.round(x - q), Math.round(y + j), Math.round(q * 2) + 1, 1, c); p.set(Math.round(x - q), Math.round(y + j), edge); }
      }
    }
    p.rect(0, base - 3, W, H - base + 3, c);
  }
  return { pix: p, lights, stacks: [{ x: fx + 40, y: fy - 15 }, { x: fx + 48, y: fy - 9 }], beam: { x: fx + 2, y: fy - 74 } };
}

/** The village itself, plus everything that has to be animated on top of it. */
export function village() {
  const p = new Pix(W, H), glow = new Pix(W, H); // glow: things that shine by themselves
  const lamps = [], bulbs = [], chimneys = [], ground = new Mask(W, H), r = rng(2024);
  const M = () => new Mask(W, H);
  const grain = (s, a = 0.24) => (x, y) => (fbm(x * 0.13, y * 0.13, s) - 0.5) * a + (noise(x * 0.9, y * 0.9, s) > 0.82 ? -0.14 : 0);

  // --- Snowy ground with a trodden street ----------------------------------------
  for (let y = 292; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = 300 + 5 * noise(x * 0.03, 4, 1);
    if (y < edge) continue;
    ground.a[y * W + x] = 1;
    const path = Math.abs(y - (329 + Math.sin(x * 0.013) * 3)) / (12 + 3 * noise(x * 0.05, 8, 2));
    let v = 0.78 + (fbm(x * 0.05, y * 0.16, 3) - 0.5) * 0.4;
    if (path < 1) v = 0.52 + (noise(x * 0.3, y * 0.6, 4) - 0.5) * 0.3;
    else if (path < 1.25) v += 0.18;
    p.set(x, y, SNOW[clamp(Math.floor(v * 9 + bayer(x, y) * 0.8), 0, 8)]);
  }

  // --- Building parts ---------------------------------------------------------------
  const block = (m, colors, seed, o = {}) => p.shade(m, colors, { R: 4, light: SUN, dither: 0.5, tex: grain(seed), outline: INK, ...o });
  /** Icing or snow along a line, with drips hanging below it. */
  const icing = (pts, th, drip, seed, colors = SNOW) => {
    const m = M().stroke(pts, th);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.round(Math.hypot(x1 - x0, y1 - y0));
      for (let k = 0; k <= n; k += 5) {
        const l = noise(k * 0.4, i, seed) * drip;
        if (l > 1.5) m.capsule(lerp(x0, x1, k / n), lerp(y0, y1, k / n), 2, lerp(x0, x1, k / n), lerp(y0, y1, k / n) + th + l, 1.1);
      }
    }
    p.shade(m, colors, { R: th + 1, light: SUN, bias: 0.12, dither: 0.3, outline: INK });
  };
  const gumdrop = (x, y, c, s = 3) => {
    const m = M().ellipse(x, y, s, s).rect(Math.round(x - s), Math.round(y), s * 2, Math.round(s * 0.8));
    p.shade(m, ramp([mix(c, 0x100820, 0.6), c, mix(c, 0xffffff, 0.6)], 6), { R: s, light: SUN, outline: INK });
    p.set(x - 1, y - 2, 0xffffff);
  };
  const candyPole = (x, y0, y1, w = 5) => {
    p.shade(M().rect(x, y0, w, y1 - y0), SNOW, { R: 3, light: SUN, outline: INK });
    for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) if (((y + i) % 8) < 4) p.set(x + i, y, i === 0 ? RED[5] : i === w - 1 ? RED[2] : RED[4]);
  };
  const string = (x0, y0, x1, y1, sag, step = 8) => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lerp(x0, x1, t), lerp(y0, y1, t) + sag * 4 * t * (1 - t)]); }
    p.path(pts, 0x101820);
    for (let i = 0; i <= n; i++) bulbs.push({ x: Math.round(pts[i][0]), y: Math.round(pts[i][1]) + 1, c: CANDY_COLORS[bulbs.length % 6], i: bulbs.length });
  };
  const window_ = (x, y, w, h, { arch = false, warm = 1, frame = SNOW } = {}) => {
    const m = M().rect(x, y, w, h);
    if (arch) m.ellipse(x + w / 2, y, w / 2, w / 2);
    p.shade(m.grow(2), frame, { R: 3, light: SUN, bias: 0.05, outline: INK });
    glow.fill(m, (i, j) => {
      const d = Math.hypot((i - x - w / 2) / w, (j - y - h * 0.65) / h);
      return [0xfff0b0, 0xffd870, 0xffb444, 0xf08c30, 0xc86428][clamp(Math.floor(d * 6 + bayer(i, j) * 0.8), 0, 4)];
    });
    const top = arch ? y - Math.floor(w / 2) : y;
    for (let j = top; j < y + h; j++) if (m.get(x + (w >> 1), j)) glow.set(x + (w >> 1), j, 0x5c3018);
    glow.rect(x, y + Math.floor(h * 0.45), w, 1, 0x5c3018);
    // Little curtains
    for (let k = 0; k < 3; k++) { glow.rect(x, y + k, 3 - k, 1, 0xa83828); glow.rect(x + w - 3 + k, y + k, 3 - k, 1, 0xa83828); }
    p.shade(M().rect(x - 3, y + h + 1, w + 6, 3), SNOW, { R: 2, light: SUN, bias: 0.1, outline: INK });
    lamps.push({ x: x + w / 2, y: y + h / 2, r: 30 * warm, c: 0xffa040, k: 0.85 * warm }, { x: x + w / 2, y: 308, r: 26 * warm, c: 0xffa040, k: 0.6 * warm, floor: true, only: y > 250 });
  };
  const door = (x, base, w, h, c) => {
    const m = M().rect(x, base - h, w, h).ellipse(x + w / 2, base - h, w / 2, w / 2.4);
    p.shade(m.grow(2), SNOW, { R: 3, light: SUN, outline: INK });
    p.shade(m, ramp([mix(c, 0x080410, 0.75), c, mix(c, 0xffffff, 0.35)], 7), { R: 5, light: SUN, tex: (i) => ((i - x) % 4 === 0 ? -0.16 : 0) });
    p.set(x + w - 3, base - Math.floor(h * 0.45), 0xffe070);
    const cx = x + w / 2, cy = base - h + 3;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; p.rect(Math.round(cx + Math.cos(a) * 3.6 - 1), Math.round(cy + Math.sin(a) * 3.6 - 1), 2, 2, i % 3 ? 0x2c7c48 : 0xe83038); }
    p.rect(x - 4, base, w + 8, 3, SNOW[6]);
    lamps.push({ x: cx, y: base - h * 0.6, r: 30, c: 0xffa860, k: 0.7 });
  };
  const chimney = (x, y, h, w = 12) => {
    block(M().rect(x, y, w, h), CHOCO, x, { tex: (i, j) => ((j - y) % 5 === 0 || (i + ((((j - y) / 5) | 0) % 2) * 4) % 8 === 0 ? -0.16 : 0.04) });
    icing([[x, y - 1], [x + w - 1, y - 1]], 3, 4, x);
    chimneys.push({ x: x + w / 2, y: y - 4 });
  };
  const peppermint = (x, y, R) => {
    p.fill(M().ellipse(x, y, R + 1), INK);
    p.fill(M().ellipse(x, y, R), (i, j) => { const a = Math.atan2(j + 0.5 - y, i + 0.5 - x) + Math.hypot(i - x, j - y) * 0.16; return Math.floor((a / 6.283) * 12 + 60) % 2 ? 0xe83038 : 0xf8f4f0; });
    p.set(x - 2, y - 2, 0xffffff);
  };

  // --- Sweet things -----------------------------------------------------------------
  const candy = (c) => ramp([mix(c, 0x180a28, 0.55), c, mix(c, 0xffffff, 0.55)], 7);
  /** A small warm light, so sweets up on the roofs do not vanish in the dark. */
  const treat = (x, y) => lamps.push({ x, y, r: 24, c: 0xffd0b0, k: 0.75 });
  const sprinkle = (x, y, w, h, n, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) p.rect(Math.round(x + q() * w), Math.round(y + q() * h), 2, 1, CANDY_COLORS[Math.floor(q() * 6)]); };
  const donut = (x, y, R, c, seed) => {
    const ring = M().ellipse(x, y, R).sub(M().ellipse(x, y, R * 0.32));
    p.shade(ring, candy(0xd89048), { R: R * 0.5, light: SUN, outline: INK });
    const ice = M().ellipse(x, y - 0.6, R * 0.86).sub(M().ellipse(x, y, R * 0.42));
    p.shade(ice, candy(c), { R: R * 0.4, light: SUN, bias: 0.06 });
    const q = rng(seed);
    for (let i = 0; i < R * 1.6; i++) { const a = q() * 6.283, d = R * (0.52 + q() * 0.24); p.rect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), i % 2 ? 2 : 1, i % 2 ? 1 : 2, CANDY_COLORS[(i * 5) % 6]); }
  };
  const macaron = (x, y, w, c) => {
    p.shade(M().ellipse(x, y, w, 3.6).ellipse(x, y + 5, w, 3.4), candy(c), { R: 3, light: SUN, outline: INK });
    p.rect(Math.round(x - w + 1), y + 2, w * 2 - 2, 2, 0xfff4e4);
  };
  const cupcake = (x, base, w, c, seed) => {
    const h = w * 0.62;
    p.shade(M().poly([[x - w * 0.42, base - h], [x + w * 0.42, base - h], [x + w * 0.32, base], [x - w * 0.32, base]]), candy(0xf0c070), { R: 3, light: SUN, outline: INK, tex: (i) => ((i - Math.round(x)) % 3 === 0 ? -0.2 : 0) });
    const top = M().ellipse(x, base - h, w * 0.55, w * 0.26).ellipse(x, base - h - w * 0.26, w * 0.4, w * 0.24).ellipse(x, base - h - w * 0.48, w * 0.24, w * 0.2);
    p.shade(top, candy(c), { R: w * 0.24, light: SUN, bias: 0.08, outline: INK });
    p.path([[x - w * 0.4, base - h - w * 0.12], [x + w * 0.38, base - h - w * 0.2]], mix(c, 0x401030, 0.3));
    sprinkle(x - w * 0.34, base - h - w * 0.4, w * 0.6, w * 0.5, w * 0.5, seed);
    p.shade(M().ellipse(x, base - h - w * 0.76, Math.max(2, w * 0.13)), candy(0xe02840), { R: 3, light: SUN, outline: INK });
  };
  const lollipop = (x, base, h, R, c) => {
    p.shade(M().rect(x - 1, base - h, 3, h), SNOW, { R: 2, light: SUN, outline: INK });
    const cy = base - h - R + 3;
    p.fill(M().ellipse(x + 0.5, cy, R + 1.2), INK);
    p.fill(M().ellipse(x + 0.5, cy, R), (i, j) => { const d = Math.hypot(i - x, j - cy); return Math.floor(Math.atan2(j - cy, i - x) / 6.283 + d / (R * 0.52) + 9) % 2 ? c : 0xfff4ec; });
    p.rect(x - Math.round(R * 0.5), cy - Math.round(R * 0.55), 2, 2, 0xffffff);
    p.rect(x - 3, base - h + 5, 3, 3, c).rect(x + 2, base - h + 5, 3, 3, c).rect(x - 1, base - h + 6, 3, 2, 0xfff4ec);
  };

  /** Long side of a roof: rows of biscuit tiles under a coat of snow. */
  const roofSide = (x0, x1, top, bottom, inset, tiles, seed) => {
    const m = M().poly([[x0 + inset, top], [x1 - inset, top], [x1, bottom], [x0, bottom]]);
    p.outline(m, INK);
    p.fill(m, (x, y) => {
      const row = Math.floor((y - top) / 7), k = (y - top) % 7, off = (x + (row % 2) * 5) % 10;
      const arc = 6.4 - Math.abs(off - 4.5) ** 2 * 0.2;
      return tiles[clamp(Math.floor((k > arc ? 1 : 6 - k * 0.6) + (noise(row * 3, Math.floor((x + (row % 2) * 5) / 10), seed) - 0.5) * 3), 0, 8)];
    });
    const s = M();
    for (let x = x0; x < x1; x++) {
      const d = 5 + noise(x * 0.07, 1, seed) * (bottom - top) * 0.62;
      for (let y = top - 3; y < top + d; y++) if (m.get(x, Math.max(y, top + 1))) s.a[y * W + x] = 1;
    }
    p.shade(s, SNOW, { R: 5, light: SUN, bias: 0.1, dither: 0.4 });
    icing([[x0 - 1, bottom], [x1, bottom]], 2.6, 6, seed + 3);
  };
  /** Gable end facing the street. */
  const gable = (x, w, base, wallH, peak, wall, seed, candies = true) => {
    const eave = base - wallH, cx = x + w / 2;
    block(M().poly([[x, base], [x, eave], [cx, eave - peak], [x + w, eave], [x + w, base]]), wall, seed);
    const o = 6, k = (peak / (w / 2)) * o;
    icing([[x - o, eave + k], [cx, eave - peak - 2], [x + w + o, eave + k]], 4, 6, seed);
    if (candies) {
      const n = Math.round(w / 15);
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
        if (i === n && s > 0) continue;
        const t = i / n;
        gumdrop(cx + s * (1 - t) * (w / 2 + o - 2), eave - peak + (1 - t) * (peak + k) - 5, CANDY_COLORS[(i * 2 + (s > 0 ? 1 : 0) + seed) % 6]);
      }
    }
    return { eave, cx };
  };

  // --- Far row, small and dim, across the square ----------------------------------------
  const cottage = (x, w, h, peak, wall, seed) => {
    gable(x, w, 303, h, peak, wall, seed, false);
    window_(Math.round(x + w / 2 - 4), 303 - h - 2, 7, 8, { warm: 0.6 });
    p.shade(M().rect(Math.round(x + w / 2 - 4), 290, 8, 13), CHOCO, { R: 3, light: SUN, outline: INK });
  };
  cottage(254, 34, 22, 20, COOKIE_DARK, 1);
  cottage(394, 36, 24, 22, COOKIE_DARK, 4);
  // Clock tower of the chapel
  block(M().rect(349, 248, 24, 55), COOKIE, 15);
  p.shade(M().poly([[345, 249], [361, 205], [377, 249]]), CHOCO, { R: 6, light: SUN, outline: INK });
  icing([[345, 249], [361, 206], [377, 249]], 2.4, 4, 15);
  glow.fill(M().ellipse(361, 262, 7), 0xffe090).line(361, 262, 361, 257, 0x401808).line(361, 262, 364, 264, 0x401808);
  p.outline(M().ellipse(361, 262, 8), INK);
  lamps.push({ x: 361, y: 262, r: 26, c: 0xffc060, k: 0.7 });
  window_(357, 280, 8, 12, { arch: true, warm: 0.7 });
  p.line(361, 196, 361, 205, BRASS[5]).line(358, 199, 364, 199, BRASS[5]);

  // --- Left: gingerbread manor ----------------------------------------------------------
  chimney(28, 206, 40);
  block(M().rect(-4, 262, 128, 50), COOKIE, 21);
  roofSide(-14, 130, 226, 264, 14, CHOCO, 21);
  const g1 = gable(56, 60, 312, 62, 46, COOKIE, 23);
  peppermint(g1.cx, 226, 7);
  window_(77, 242, 18, 15, { arch: true });
  door(78, 312, 16, 26, 0xa81c28);
  candyPole(56, 266, 312);
  candyPole(111, 266, 312);
  window_(10, 278, 18, 16);
  window_(35, 278, 13, 16);
  string(-2, 270, 54, 270, 5);
  string(58, 262, 114, 262, 5);
  donut(48, 246, 10, 0xf078a8, 5);
  treat(46, 246);
  treat(14, 224);
  [0xf0a0b8, 0xa0dcb0, 0xf8d878].forEach((c, i) => macaron(5 + i * 10, 221, 5, c));
  lollipop(122, 312, 28, 6, 0xe83878);
  for (let x = 4; x < 52; x += 9) gumdrop(x, 308, CANDY_COLORS[(x * 3) % 6], 3);

  // --- Left of centre: toy shop, half timbered --------------------------------------------
  const g2 = gable(142, 62, 312, 56, 40, PINK, 31);
  window_(150, 280, 16, 17, { frame: MINT });
  window_(180, 280, 16, 17, { frame: MINT });
  window_(166, 244, 14, 10, { arch: true, frame: MINT });
  peppermint(g2.cx, 229, 5);
  // Candy-striped awning
  p.fill(M().poly([[144, 266], [202, 266], [207, 275], [139, 275]]).grow(1), INK);
  for (let x = 139; x < 207; x++) for (let y = 266; y < 276 + (((x - 139) % 9) < 7 ? 2 : 0); y++) {
    const u = 173 + (x - 173) * (1 - (275 - y) * 0.016);
    if (Math.abs(x - 173) <= 29 + (y - 266) * 0.55) p.set(x, y, Math.floor((u - 139) / 9) % 2 ? RED[4] : SNOW[7]);
  }
  string(142, 262, 204, 262, 4);
  cupcake(173, 312, 17, 0xf490b8, 3);
  cupcake(173, 217, 21, 0xf8a8c8, 8);
  treat(173, 203);

  // --- Right: bakery and tall house --------------------------------------------------------
  chimney(592, 212, 40, 13);
  block(M().rect(520, 264, 128, 48), COOKIE_DARK, 41);
  roofSide(512, 656, 228, 266, 14, CHOCO, 44);
  const g3 = gable(534, 56, 312, 60, 44, COOKIE, 45);
  peppermint(g3.cx, 224, 6);
  window_(553, 240, 17, 14, { arch: true });
  door(554, 312, 16, 26, 0x1c7048);
  candyPole(534, 268, 312);
  candyPole(585, 268, 312);
  window_(600, 280, 26, 16);
  string(536, 262, 590, 262, 5);
  string(592, 271, 644, 271, 5);
  donut(618, 246, 11, 0x9c5c40, 12);
  treat(618, 244);
  treat(623, 226);
  [0xc8a0e8, 0xf0a0b8, 0xa0dcb0].forEach((c, i) => macaron(613 + i * 10, 223, 5, c));
  for (let x = 598; x < 640; x += 9) gumdrop(x, 308, CANDY_COLORS[(x * 5) % 6], 3);

  const g4 = gable(448, 58, 312, 66, 48, MINT, 51);
  window_(456, 276, 14, 20);
  window_(484, 276, 14, 20);
  window_(468, 236, 18, 13, { arch: true });
  peppermint(g4.cx, 217, 5);
  p.shade(M().rect(446, 260, 62, 4), SNOW, { R: 2, light: SUN, outline: INK });
  string(448, 266, 506, 266, 4);
  lollipop(477, 312, 14, 5, 0x38a8e0);
  cupcake(477, 199, 21, 0xf8d0e0, 21);
  treat(477, 185);

  // --- Christmas tree on the square ---------------------------------------------------------
  const tx = 232, tb = 308;
  p.shade(M().rect(tx - 4, tb - 10, 8, 12), WOOD, { R: 3, light: SUN, outline: INK });
  for (let k = 5; k >= 0; k--) {
    const y = tb - 88 + k * 14, w = 10 + k * 6.2, m = M().poly([[tx, y - 14], [tx + w * 0.55, y + 2], [tx + w, y + 13], [tx - w, y + 13], [tx - w * 0.55, y + 2]]);
    for (let i = -3; i <= 3; i++) m.ellipse(tx + (i / 3) * w * 0.86, y + 12, w * 0.17 + 1, 3.4);
    p.shade(m, PINE, { R: 9, light: SUN, dither: 0.8, outline: INK, tex: (x, j) => (noise(x * 0.5, j * 0.5, 9) - 0.5) * 0.5 });
    for (let i = -3; i <= 3; i++) p.shade(M().ellipse(tx + (i / 3) * w * 0.74, y + 7 + Math.abs(i), w * 0.12 + 1, 1.8), SNOW, { R: 2, light: SUN });
    for (let i = 0; i <= k + 2; i++) { const u = (i / (k + 2)) * 2 - 1; bulbs.push({ x: Math.round(tx + u * w * 0.8), y: Math.round(y + 9 + (1 - u * u) * 3), c: CANDY_COLORS[(i + k * 2) % 6], i: bulbs.length }); }
  }
  const star = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571, q = i % 2 ? 3 : 7.5; star.push([tx + Math.cos(a) * q, tb - 105 + Math.sin(a) * q]); }
  p.outline(M().poly(star), INK);
  glow.fill(M().poly(star), 0xffe860).rect(tx - 1, tb - 107, 2, 3, 0xffffff);
  lamps.push({ x: tx, y: tb - 105, r: 34, c: 0xffd860, k: 1 }, { x: tx, y: tb - 45, r: 46, c: 0xd8a868, k: 0.62 }, { x: tx, y: tb + 2, r: 44, c: 0xffa858, k: 0.55, floor: true });
  // Presents at its foot
  for (const [x, w, h, c, b] of [[208, 13, 10, 0x3878d8, 0xf8d040], [252, 15, 11, 0xd83040, 0xf4f4f4], [246, 9, 7, 0x38a858, 0xe83038], [222, 9, 8, 0xc850a8, 0xf8f0e0]]) {
    p.shade(M().rect(x, 313 - h, w, h), ramp([mix(c, 0, 0.6), c, mix(c, 0xffffff, 0.4)], 6), { R: 4, light: SUN, outline: INK });
    p.rect(x + (w >> 1) - 1, 313 - h, 2, h, b).rect(x + (w >> 1) - 3, 311 - h, 2, 2, b).rect(x + (w >> 1) + 1, 311 - h, 2, 2, b);
  }

  // --- Dessert stand in the middle of the square -----------------------------------------------
  const kx = 289, kw = 60, kb = 311;
  p.shade(M().rect(kx + 2, kb - 40, 3, 40).rect(kx + kw - 5, kb - 40, 3, 40), WOOD, { R: 2, light: SUN, outline: INK });
  p.fill(M().rect(kx + 5, kb - 34, kw - 10, 20), 0x5c2c3c);
  [[8, 0xf490b8], [21, 0x98e0c8], [34, 0xf8d878], [47, 0xc8a0e8]].forEach(([dx, c], i) => cupcake(kx + dx + 3, kb - 15, 11, c, 40 + i));
  block(M().rect(kx, kb - 15, kw, 15), PINK, 61, { R: 5 });
  p.shade(M().rect(kx - 2, kb - 16, kw + 4, 3), SNOW, { R: 2, light: SUN, bias: 0.1, outline: INK });
  [[11, 0xf0a0b8], [30, 0xa0dcb0], [49, 0xf8d878]].forEach(([dx, c]) => { // hearts on the counter
    p.fill(M().ellipse(kx + dx - 1.6, kb - 8, 2.4).ellipse(kx + dx + 2, kb - 8, 2.4).poly([[kx + dx - 4, kb - 7], [kx + dx + 4.6, kb - 7], [kx + dx + 0.3, kb - 2.4]]), 0xfff4ec);
    p.fill(M().ellipse(kx + dx - 1.2, kb - 7.6, 1.5).ellipse(kx + dx + 1.6, kb - 7.6, 1.5).poly([[kx + dx - 2.6, kb - 7], [kx + dx + 3.2, kb - 7], [kx + dx + 0.3, kb - 3.8]]), RED[4]);
  });
  p.fill(M().poly([[kx + 1, kb - 48], [kx + kw - 1, kb - 48], [kx + kw + 5, kb - 36], [kx - 5, kb - 36]]).grow(1), INK);
  for (let y = kb - 48; y < kb - 33; y++) for (let x = kx - 5; x < kx + kw + 5; x++) {
    const k = Math.min(1, (y - kb + 48) / 12), half = 29 + k * 6, u = (x + 0.5 - kx - 30) / half;
    if (Math.abs(u) > 1) continue;
    const band = Math.floor((u + 1) * 4.5), edge = ((u + 1) * 4.5) % 1;
    if (y >= kb - 36 && (edge - 0.5) ** 2 * 12 > 3.2 - (y - kb + 36)) continue; // scalloped hem
    p.set(x, y, mix(band % 2 ? 0xf490b8 : 0xfff4ec, 0x502040, k * 0.18));
  }
  cupcake(kx + 30, kb - 47, 24, 0xf490b8, 77);
  lamps.push({ x: kx + 16, y: kb - 28, r: 30, c: 0xffc080, k: 0.9 }, { x: kx + 44, y: kb - 28, r: 30, c: 0xffc080, k: 0.9 }, { x: kx + 30, y: kb - 56, r: 24, c: 0xffc0a0, k: 0.7 }, { x: kx + 30, y: kb + 6, r: 40, c: 0xffb070, k: 0.5, floor: true });

  // --- Snowman by the square -------------------------------------------------------------------
  for (const [y, q] of [[306, 9], [294, 7], [284, 5.4]]) p.shade(M().ellipse(424, y, q, q * 0.95), SNOW, { R: q, light: SUN, bias: 0.05, outline: INK });
  p.rect(419, 275, 11, 2, INK).rect(421, 268, 7, 7, INK).rect(421, 273, 7, 2, RED[4]);
  p.rect(421, 283, 2, 2, INK).rect(426, 283, 2, 2, INK).line(424, 286, 418, 287, 0xf08030).line(424, 285, 420, 286, 0xf08030);
  p.rect(418, 286, 2, 2, 0xf8a0b0).rect(428, 286, 2, 2, 0xf8a0b0);
  p.rect(418, 288, 12, 3, RED[4]).rect(427, 291, 3, 6, RED[3]).set(424, 295, INK);
  p.line(417, 294, 409, 288, WOOD[3]).line(431, 294, 439, 287, WOOD[3]);

  // --- Street lamps: the pools of light ----------------------------------------------------------
  const lamp = (x, base) => {
    p.shade(M().rect(x - 3, base - 5, 7, 6), STEEL, { R: 3, light: SUN, bias: -0.25, outline: INK });
    p.shade(M().rect(x - 1, base - 58, 3, 54), STEEL, { R: 2, light: SUN, bias: -0.25, outline: INK });
    p.shade(M().poly([[x - 6, base - 71], [x + 7, base - 71], [x + 4, base - 58], [x - 3, base - 58]]), STEEL, { R: 2, bias: -0.2, light: SUN, outline: INK });
    p.shade(M().poly([[x - 8, base - 71], [x + 0.5, base - 79], [x + 9, base - 71]]), SNOW, { R: 3, light: SUN, bias: 0.1, outline: INK });
    glow.fill(M().poly([[x - 4, base - 70], [x + 5, base - 70], [x + 3, base - 59], [x - 2, base - 59]]), (i, j) => (Math.hypot(i - x, j - base + 64) < 3 ? 0xffffff : 0xffe080));
    // Wreath and ribbon
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; p.rect(Math.round(x + Math.cos(a) * 4), Math.round(base - 46 + Math.sin(a) * 4), 2, 2, i % 3 ? 0x2c7c48 : 0xe83038); }
    p.rect(x - 1, base - 42, 4, 2, RED[4]).rect(x - 2, base - 40, 2, 4, RED[4]).rect(x + 2, base - 40, 2, 4, RED[4]);
    lamps.push({ x: x + 0.5, y: base - 62, r: 50, c: 0xffc070, k: 0.95 }, { x: x + 0.5, y: base + 7, r: 62, c: 0xffb050, k: 1.0, floor: true });
  };
  lamp(131, 314);
  lamp(278, 316);
  lamp(382, 316);
  lamp(517, 314);
  // Garland of lights across the square
  string(282, 250, 319, 233, 5, 8);
  string(319, 233, 379, 250, 7, 8);

  // --- Lighting pass --------------------------------------------------------------------------------
  const ambient = [0.2, 0.235, 0.46]; // moonlight
  const L = lamps.map((l) => ({ ...l, rgb: [(l.c >> 16) / 255, ((l.c >> 8) & 255) / 255, (l.c & 255) / 255] }));
  const light = (x, y, floor) => {
    let a = 0, b = 0, c = 0;
    for (const l of L) {
      if (l.only === false) continue;
      const dx = x - l.x, dy = (y - l.y) * (floor && l.floor ? 3.1 : 1);
      if (l.floor && !floor && y < l.y - 40) continue;
      const d = (dx * dx + dy * dy) / (l.r * l.r);
      if (d >= 1) continue;
      const k = (1 - d) ** 2 * l.k * (l.floor && !floor ? 0.35 : 1);
      a += k * l.rgb[0];
      b += k * l.rgb[1];
      c += k * l.rgb[2];
    }
    return [a, b, c];
  };
  p.map((col, x, y) => {
    const g = ground.get(x, y), [a, b, c] = light(x, y, g), e = bayer(x, y) * 0.09;
    const q = (v) => Math.max(0, Math.round((v + e) * 11) / 11);
    const m = Math.max(a, b, c), s = m > 0 ? q(m) / m : 0;
    // The far edge of the ground sinks into the dark
    const blue = ambient[2] * (1 - 0.62 * clamp(m * s)); // lamplight washes the moonlight out
    return (Math.min(255, (col >> 16) * (ambient[0] + a * s)) << 16) | (Math.min(255, ((col >> 8) & 255) * (ambient[1] + b * s)) << 8) | Math.min(255, (col & 255) * (blue + c * s));
  });
  p.blit(glow);

  /** How bright the street is at x, 0..1: used to light the passers-by. */
  const streetLight = Array.from({ length: W }, (_, x) => clamp(light(x, 324, true)[0]));
  return { pix: p, lamps, bulbs, chimneys, streetLight };
}

/** Dark snowbank and pine boughs right in front of the camera, for depth. */
export function foreground() {
  const p = new Pix(W, H), m = new Mask(W, H);
  for (let x = 0; x < W; x++) {
    const side = Math.abs(x / W - 0.5) * 2, top = 352 - 13 * side ** 3 - 4 * noise(x * 0.03, 3, 6);
    for (let y = Math.round(top); y < H; y++) m.a[y * W + x] = 1;
  }
  p.shade(m, ramp([0x0c1030, 0x1c2454, 0x384888, 0x6078b4], 7), { R: 6, light: SUN, bias: -0.05, dither: 0.7 });
  // Lollipops and gumdrops along the fence
  for (const [x, R, c] of [[36, 8, 0xa83868], [605, 8, 0x3870a8]]) {
    p.rect(x - 2, 330, 4, 26, 0x05040e).rect(x - 1, 330, 2, 26, 0x9ca8d8);
    p.fill(new Mask(W, H).ellipse(x, 325, R + 1), 0x05040e);
    p.fill(new Mask(W, H).ellipse(x, 325, R), (i, j) => (Math.floor(Math.atan2(j - 325, i - x) / 6.283 + Math.hypot(i - x, j - 325) / 4.2 + 9) % 2 ? c : 0xa8a8d0));
  }
  for (const [x, c] of [[4, 0x388858], [70, 0xb08838], [82, 0xa83868], [560, 0x7848a0], [572, 0x388858], [636, 0xb08838]])
    p.shade(new Mask(W, H).ellipse(x, 351, 5, 5).rect(x - 5, 351, 10, 5), ramp([mix(c, 0x05040e, 0.6), c, mix(c, 0xffffff, 0.35)], 6), { R: 4, light: SUN, outline: 0x05040e });
  // Candy-cane fence posts
  for (const [x, h] of [[18, 26], [52, 23], [588, 23], [622, 26]]) {
    const y = 356, c = new Mask(W, H).stroke(curve([[x, y], [x, y - h], [x + 3, y - h - 6], [x + 9, y - h - 5], [x + 10, y - h + 1]], false), 2.6);
    p.outline(c, 0x05040e);
    p.fill(c, (i, j) => (((i + j) % 9) < 4.5 ? (i < x ? 0x9c2038 : 0x60142c) : i < x ? 0x9ca8d8 : 0x5c6498));
  }
  return p;
}
