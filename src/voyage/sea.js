// The sky and the sea, painted afresh for every frame. `k` is the hour: 0 is a
// bright afternoon, 1 is the moment the sun sits halfway below the horizon.
import { mix, bayer, noise, rng } from '../core/pix.js';
import { glow } from '../core/fx.js';
import { HOR, LIFT, DEEP } from './view.js';

// hour: sky from top to horizon, then the sea far, near, its lines, and the light on everything
const HOURS = [
  [0, [0x2484d4, 0x54b0e8, 0x98d8f4, 0xe4f6ec, 0xfff4cc], 0x9ce0e8, 0x1888c0, 0xe8fffc, 0xffffff],
  [0.34, [0x2c6cc4, 0x74a4dc, 0xd4ccd4, 0xffe0a8, 0xffd880], 0xf4d4a0, 0x1c78b4, 0xfff4d8, 0xfff4e0],
  [0.62, [0x34489c, 0x9068b0, 0xe88c94, 0xffb468, 0xffd070], 0xffb470, 0x2c5ca0, 0xffe4b0, 0xffdcc0],
  [0.84, [0x28286c, 0x743c88, 0xd85478, 0xff8850, 0xffc058], 0xf88c60, 0x343c84, 0xffc88c, 0xf8ccc0],
  [1, [0x20205c, 0x5c2c78, 0xc04478, 0xf87040, 0xffb450], 0xec7458, 0x34306c, 0xffb880, 0xecbcc4],
];
// Weather lies over the hour like a coloured sheet: how much of it, then the same colours as above
const WEATHER = {
  mist: [0.84, [0x84a8cc, 0x9cc0dc, 0xb8d8e8, 0xd4ecf4, 0xe8f8fc], 0xc4e4f0, 0x2c6c9c, 0xf4ffff, 0xdceefc],
  storm: [0.9, [0x181c38, 0x2c3054, 0x444870, 0x646488, 0x8c8098], 0x605c84, 0x18305c, 0xb4c8e4, 0xb8bcdc],
};
/** Everything the painter needs to know about an hour, blended from the two nearest in the list. */
export function hour(k) {
  let i = 1;
  while (i < HOURS.length - 1 && HOURS[i][0] < k) i++;
  const [a, sa, ...ra] = HOURS[i - 1], [b, sb, ...rb] = HOURS[i], t = Math.max(0, Math.min(1, (k - a) / (b - a)));
  const [far, close, line, light] = ra.map((c, j) => mix(c, rb[j], t));
  return { sky: sa.map((c, j) => mix(c, sb[j], t)), far, close, line, light };
}
/** Colour as the 32-bit number a canvas stores. */
const px = (c) => (255 << 24) | ((c & 255) << 16) | (c & 0xff00) | (c >> 16);

const T = 256, SKY = HOR + 10, SEA = 360 - HOR + 8;
/** Cartoon water: light lines between rounded cells, as shades 0 (dark) to 7 (light). Tiles in both directions. */
function cells(seed, n, squash) {
  const r = rng(seed), pts = Array.from({ length: n }, () => [r() * T, r() * T]), out = new Uint8Array(T * T);
  const W = (Math.PI * 2) / T, wrap = (v) => ((v % T) + T) % T;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    let a = 1e9, b = 1e9;
    // Bending the cells makes them look poured rather than cut
    const X = wrap(x + Math.sin(y * W * 9 + Math.sin(x * W * 4) * 1.4) * 3.4 + Math.sin(y * W * 21) * 1.2), Y = wrap(y + Math.sin(x * W * 7 + Math.sin(y * W * 5)) * 2.2 + Math.sin(x * W * 17) * 0.9);
    for (const [u, v] of pts) { let dx = Math.abs(X - u), dy = Math.abs(Y - v); if (dx > T / 2) dx = T - dx; if (dy > T / 2) dy = T - dy; const d = dx * dx + dy * dy * squash; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    const e = Math.sqrt(b) - Math.sqrt(a), thick = 0.9 + 1.5 * noise(x / 32, y / 32, seed + 3), soft = 0.5 + 0.5 * Math.sin(x * W * 3 + Math.sin(y * W * 4) * 2);
    out[y * T + x] = e < thick ? (soft > 0.4 ? 7 : 5) : e < thick + 1.4 ? 4 : soft > 0.62 ? 2 : 3;
  }
  return out;
}
const BAY = Float32Array.from({ length: 16 }, (_, i) => bayer(i & 3, i >> 2) + 0.5);

export class Sea {
  constructor() {
    const box = (h) => { const c = Object.assign(document.createElement('canvas'), { width: 640, height: h }), g = c.getContext('2d'), im = g.createImageData(640, h); return { c, g, im, d: new Uint32Array(im.data.buffer) }; };
    this.sky = box(SKY);
    this.sea = box(SEA);
    this.tex = cells(4, 90, 3.2);
    this.pal = new Uint32Array(SEA * 24);
    this.k = -1;
    this.air = { mist: 0, storm: 0 };
  }
  /** New colours, a little at a time as the hours go by. */
  tint(k, air) {
    if (Math.abs(k - this.k) < 0.004 && Object.keys(air).every((n) => Math.abs(air[n] - this.air[n]) < 0.02)) return;
    this.k = k;
    this.air = { ...air };
    const h = this.now = hour(k), { d, g, im } = this.sky;
    for (const [n, w] of Object.entries(air)) if (w > 0) { const [most, sky, ...rest] = WEATHER[n], a = most * w; h.sky = h.sky.map((c, i) => mix(c, sky[i], a)); ['far', 'close', 'line', 'light'].forEach((q, i) => { h[q] = mix(h[q], rest[i], a); }); }
    this.light = `rgb(${h.light >> 16},${(h.light >> 8) & 255},${h.light & 255})`;
    for (let y = 0; y < SKY; y++) {
      const t = Math.min(0.999, Math.max(0, y / HOR)) * 4, row = [0, 1, 2, 3].map((x) => { const u = Math.min(3.999, Math.max(0, (Math.floor(t * 9 + bayer(x, y)) + 0.5) / 9)), i = Math.floor(u); return px(mix(h.sky[i], h.sky[i + 1], u - i)); });
      for (let x = 0; x < 640; x++) d[y * 640 + x] = row[x & 3];
    }
    g.putImageData(im, 0, 0);
    for (let y = 0; y < SEA; y++) {
      const s = Math.max(0.012, (y + 0.5) / LIFT), t = Math.min(1, s * 1.25) ** 0.62, base = mix(h.far, h.close, t), fade = Math.min(1, s * 3.2);
      for (let b = 0; b < 3; b++) for (let i = 0; i < 8; i++) {
        const v = (i - 3) + (b - 1) * 0.75;
        this.pal[y * 24 + b * 8 + i] = px(v > 0 ? mix(base, h.line, Math.min(1, v * 0.125 * (0.4 + fade * 0.6))) : mix(base, mix(h.close, 0x081440, 0.35), Math.min(1, -v * 0.24 * fade)));
      }
    }
  }
  /** far: distance sailed. */
  draw(g, view, art, far, t, k, air = { mist: 0, storm: 0 }) {
    this.tint(k, air);
    const veil = Math.max(air.mist, air.storm);
    const H = HOR + view.bob, sway = view.turn;
    g.drawImage(this.sky.c, 0, view.bob - 2);
    // The sun goes down to the right of the course
    const sx = Math.round(404 - sway * 0.5), sy = Math.round(H - 62 + 62 * Math.min(1, k) ** 1.15), R = Math.round(15 + k * 15), hot = mix(0xfffce0, 0xffd860, k);
    this.sun = [sx, sy, R];
    if (veil < 0.95) glow(g, sx, sy, 90 + Math.round(k * 5) * 8, mix(0xfff0c0, 0xff8040, Math.round(k * 5) / 5), 0.75 * (1 - veil));
    // Clouds and coasts: one picture by day, one at sundown
    const strip = (pair, y, dx) => { const w = pair[0].width, o = -((((dx % w) + w) % w)); pair.forEach((c, i) => { const a = i ? Math.min(1, k * 1.5) : 1; if (a <= 0.01) return; g.globalAlpha = a; for (let x = o; x < 640; x += w) g.drawImage(c, Math.round(x), Math.round(y)); }); g.globalAlpha = 1; };
    if (veil < 0.95) { strip(art.banks, H - 50, sway * 0.4 + t * 0.06); strip(art.coast, H - 33, sway + 200); }
    if (air.storm > 0.02) { g.globalAlpha = air.storm; for (const [y, dx, v] of [[-26, 300, 0.5], [6, 0, 0.9], [H - 52, 520, 0.3]]) { const w = art.stormy.width; for (let x = -((((sway * 0.4 + dx + t * v) % w) + w) % w); x < 640; x += w) g.drawImage(art.stormy, Math.round(x), Math.round(y)); } g.globalAlpha = 1; }
    g.globalAlpha = 1 - veil * 0.92;
    for (let y = -R; y <= R && sy + y < H + 1; y++) { const w = Math.floor(Math.sqrt(R * R - y * y)); const c = mix(hot, 0xff8838, k * 0.8 * (Math.round((y / R + 1) * 4) / 8)); g.fillStyle = `rgb(${c >> 16},${(c >> 8) & 255},${c & 255})`; g.fillRect(sx - w, sy + y, w * 2 + 1, 1); }
    g.globalAlpha = 1;
    this.water(view, far);
    g.drawImage(this.sea.c, 0, Math.round(H));
    if (veil < 0.95) this.glitter(g, sx, H, t, k, hot, 1 - veil);
  }
  /** A sheet of mist standing on the water at distance z: what is behind it fades. */
  veil(g, view, z, a) {
    const H = HOR + view.bob, y = H + LIFT * DEEP / (z + DEEP), top = H - 74;
    if (!this.haze) { // thickest a little above the water, and without an edge anywhere
      const c = (this.haze = Object.assign(document.createElement('canvas'), { width: 2, height: 64 })), q = c.getContext('2d'), f = q.createLinearGradient(0, 0, 0, 64);
      for (let i = 0; i <= 16; i++) { const u = i / 16, e = Math.sin(Math.PI * Math.min(1, u * 0.72 + 0.12)) * Math.min(1, u * 6) * Math.min(1, (1 - u) * 3.4); f.addColorStop(u, `rgba(226,244,252,${e})`); }
      q.fillStyle = f; q.fillRect(0, 0, 2, 64);
    }
    g.globalAlpha = a; g.imageSmoothingEnabled = true; g.drawImage(this.haze, 0, 0, 2, 64, 0, top, 640, y - top); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
  }
  water(view, far) {
    const { d, g, im } = this.sea, { tex, pal } = this;
    for (let y = 0; y < SEA; y++) {
      const s = Math.max(0.012, (y + 0.5) / LIFT), z = DEEP / s - DEEP, v = z + far, lv = Math.max(0, Math.log2(0.95 / s)), L = Math.floor(lv), f = lv - L, o = y * 640, p = y * 24;
      const stepA = 1 / (s * (1 << L)), stepB = stepA / 2, x0 = view.x * s - 320 - view.curve(z);
      // Lines keep their size on the screen: every halving of the scale uses the next larger waves
      const va = (Math.floor(v / (1.6 * (1 << L) * (1 << Math.max(0, L - 1)))) & 255) << 8, vb = (Math.floor(v / (1.6 * (2 << L) * (1 << L)) + 77) & 255) << 8, big = (Math.floor(v / 26) & 255) << 8, stepC = 1 / (s * 22), by = (y & 3) << 2;
      for (let x = 0; x < 640; x++) {
        const q = x + x0, i = BAY[by | (x & 3)] < f ? tex[vb | ((q * stepB) & 255)] : tex[va | ((q * stepA) & 255)], c = tex[big | ((q * stepC) & 255)];
        d[o + x] = pal[p + (c > 3 ? 16 : c < 3 ? 0 : 8) + i];
      }
    }
    g.putImageData(im, 0, 0);
  }
  /** The road of light under the sun. */
  glitter(g, sx, H, t, k, hot, much = 1) {
    g.fillStyle = `rgb(${hot >> 16},${(hot >> 8) & 255},${hot & 255})`;
    for (let i = 0; i < 74; i++) {
      const y = i * 2 + (i * i) * 0.036, w = (4 + y * 0.24) * (0.5 + 0.5 * k), n = Math.sin(i * 12.9 + t * 0.09) + Math.sin(i * 4.1 - t * 0.055), l = w * (0.7 + 0.5 * Math.sin(i * 7.7 + t * 0.07));
      if (l < 1.5) continue;
      g.globalAlpha = (1 - i / 78) * (0.45 + 0.55 * k) * much;
      g.fillRect(Math.round(sx + n * w * 0.7 - l), Math.round(H + 1 + y), Math.round(l * 2), 1 + (i > 26 ? 1 : 0));
    }
    g.globalAlpha = 1;
  }
}
