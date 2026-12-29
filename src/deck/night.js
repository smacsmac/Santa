// The sky from sunset to deep night, and the sea cut open like an aquarium.
// `k` is the hour: 0 picks up where the first half of the crossing ended.
import { mix, bayer, rng } from '../core/pix.js';
import { glow } from '../core/fx.js';
import { stamp } from '../voyage/stamp.js';
import { VW, VH, WL, FLOOR, clamp, lerp, pick } from './view.js';

// hour: sky from top to horizon, the water at the top and far down, the light on everything
const HOURS = [
  [0, [0x20205c, 0x5c2c78, 0xc04478, 0xf87040, 0xffb450], 0x9868a8, 0x1c2c6c, 0xecbcc4],
  [0.35, [0x181c54, 0x3c2870, 0x84388c, 0xcc5c80, 0xf49878], 0x6078bc, 0x182c70, 0xd0b0d8],
  [0.7, [0x0c1440, 0x1c2464, 0x343488, 0x6050a4, 0x9c78b8], 0x4088c8, 0x143470, 0xb4b0e8],
  [1, [0x080c30, 0x0c184c, 0x142c6c, 0x245494, 0x4088b4], 0x3890cc, 0x103068, 0xa8b0ec],
];
const px = (c) => (255 << 24) | ((c & 255) << 16) | (c & 0xff00) | (c >> 16), css = (c) => `rgb(${c >> 16},${(c >> 8) & 255},${c & 255})`;
const SKY = 560, SEA = 360, TALL = 330;
const ISLES = [['lolly', 'palm', 'tower', 'cake', 'shelf'], ['reef', 'wreck', 'tower', 'reef', 'shelf'], ['pine', 'tower', 'shelf', 'pine', 'lolly'], ['reef', 'wreck', 'reef']];

export class Night {
  constructor() {
    const box = (h) => { const c = Object.assign(document.createElement('canvas'), { width: VW, height: h }), g = c.getContext('2d'), im = g.createImageData(VW, h); return { c, g, im, d: new Uint32Array(im.data.buffer) }; };
    this.sky = box(SKY); this.sea = box(SEA);
    const r = rng(12);
    this.stars = Array.from({ length: 300 }, () => ({ x: r() * VW, y: 8 + r() ** 0.8 * 520, m: r(), p: r() * 6.3, c: ['#ffffff', '#ffffff', '#ffe8b8', '#b8dcff'][Math.floor(r() * 4)] }));
    // One strip of northern light for each colour; the curtain is made of many
    this.rays = [[0x50ffb0, 0x3080c0], [0x80ffd0, 0xa050f0]].map(([a, b]) => { const c = Object.assign(document.createElement('canvas'), { width: 4, height: 110 }), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 110); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.45, `rgba(${b >> 16},${(b >> 8) & 255},${b & 255},0.5)`); q.addColorStop(0.86, `rgba(${a >> 16},${(a >> 8) & 255},${a & 255},0.95)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 4, 110); return c; });
    this.k = -1;
    this.isles = new Map();
    this.fish = Array.from({ length: 14 }, (_, i) => ({ x: r() * (VW + 120), h: -34 - r() * 112, i: i % 4, v: 0.5 + r() * 0.7, p: r() * 6 }));
  }
  tint(k) {
    if (Math.abs(k - this.k) < 0.012) return;
    this.k = k;
    let i = 1;
    while (i < HOURS.length - 1 && HOURS[i][0] < k) i++;
    const [a, sa, ...ra] = HOURS[i - 1], [b, sb, ...rb] = HOURS[i], t = clamp((k - a) / (b - a), 0, 1), sky = sa.map((c, j) => mix(c, sb[j], t)), [top, deep, light] = ra.map((c, j) => mix(c, rb[j], t));
    this.now = { sky, top, deep }; this.light = css(light);
    const fill = (im, H, colors, at) => { for (let y = 0; y < H; y++) { const u = clamp(at(y), 0, 0.999) * (colors.length - 1), row = [0, 1, 2, 3].map((x) => { const v = clamp((Math.floor(u * 9 + bayer(x, y)) + 0.5) / 9, 0, colors.length - 1.001), n = Math.floor(v); return px(mix(colors[n], colors[n + 1], v - n)); }); for (let x = 0; x < VW; x++) im.d[y * VW + x] = row[x & 3]; } im.g.putImageData(im.im, 0, 0); };
    fill(this.sky, SKY, sky, (y) => (y - SKY + TALL) / TALL);
    fill(this.sea, SEA, [mix(top, 0xffffff, 0.12), top, mix(top, deep, 0.55), deep, mix(deep, 0x060c28, 0.4)], (y) => y / 220);
  }
  /** Everything behind the boat. */
  draw(g, S) {
    const { art, t, far, tilt, cam } = S, k = S.k, W = WL + cam, hor = Math.round(lerp(W - 26, 168, tilt)), front = lerp(W, 660, tilt);
    this.tint(k);
    g.drawImage(this.sky.c, 0, hor - SKY);
    if (hor < 0) { g.fillStyle = css(this.now.deep); g.fillRect(0, 0, VW, VH); }
    const lit = clamp((k - 0.12) * 1.5, 0, 1);
    for (const s of this.stars) {
      const a = clamp(lit * 1.7 - s.m * 0.8, 0, 1) * (0.72 + 0.28 * Math.sin(t * 0.05 + s.p)), y = Math.round(hor - 16 - s.y);
      if (a <= 0.03 || y < -2 || y > hor) continue;
      g.globalAlpha = a; g.fillStyle = s.c;
      const x = Math.round(s.x);
      if (s.m < 0.1) { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); g.fillRect(x - 1, y - 1, 3, 3); } else if (s.m < 0.34) g.fillRect(x, y, 2, 2); else g.fillRect(x, y, 1, 1);
    }
    g.globalAlpha = 1;
    // What the sunset leaves behind, then the moon
    const mx = 742, my = Math.round(hor + 60 - 286 * Math.min(1, k * 1.3) ** 0.7);
    if (k > 0.12) { glow(g, mx, my, 120, 0xb8c8ff, 0.5); g.drawImage(art.deep.moon, mx - 55, my - 55); }
    if (S.aurora > 0.02) this.curtain(g, t, hor, S.aurora);
    for (const s of S.falling) { const u = s.t / 46, x = s.x - s.t * 7, y = hor - s.y + s.t * 3.4; if (y > hor - 6) continue; for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * Math.sin(Math.PI * Math.min(1, u)); g.fillStyle = i < 3 ? '#ffffff' : '#ffe8a0'; g.fillRect(Math.round(x + i * 4), Math.round(y - i * 1.94), i < 3 ? 3 : 4, i < 2 ? 3 : 1); } g.globalAlpha = 1; }
    const strip = (img, y, dx, a) => { if (a <= 0.01) return; const w = img.width; g.globalAlpha = a; for (let x = -(((dx % w) + w) % w); x < VW; x += w) g.drawImage(img, Math.round(x), Math.round(y)); g.globalAlpha = 1; };
    strip(art.banks[1], hor - 50, far * 0.02 + t * 0.04, clamp(1 - k * 1.6, 0, 1));
    strip(art.stormy, hor - 52, far * 0.024 + t * 0.05 + 300, clamp(k * 1.4 - 0.4, 0, 0.75));
    strip(art.coast[1], hor - 33, far * 0.03 + 200, clamp(1 - k * 0.5, 0, 1));
    this.surface(g, S, hor, Math.min(VH + 2, front), mx);
    this.shore(g, S, hor);
    if (front < VH + 12) this.water(g, S, W);
  }
  /** Northern lights: two curtains that never stop moving. */
  curtain(g, t, hor, a) {
    g.globalCompositeOperation = 'lighter';
    for (const [n, ray] of this.rays.entries()) for (let x = 0; x < VW; x += 4) {
      const u = x * 0.0068 + n * 2.1, y = hor - 268 - n * 40 + Math.sin(u + t * 0.007) * 30 + Math.sin(u * 2.3 - t * 0.011) * 13, b = 0.5 + 0.5 * Math.sin(u * 5.1 + t * 0.021 + Math.sin(u * 1.7) * 3);
      g.globalAlpha = a * (0.1 + 0.4 * b) * Math.sin(Math.PI * (x + 60) / (VW + 120));
      g.drawImage(ray, x, Math.round(y));
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  /** The top of the sea, from the horizon to where it is cut open. */
  surface(g, S, hor, front, mx) {
    const { sky, top } = this.now, n = front - hor, { far, t } = S, line = mix(sky[4], 0xffffff, 0.5);
    for (let y = 0; y < n; y += 2) { const u = (y / n) ** 0.7; g.fillStyle = css(mix(mix(sky[4], top, 0.5), mix(top, 0x102050, 0.12), Math.round(u * 12) / 12)); g.fillRect(0, hor + y, VW, 2); }
    g.fillStyle = css(line);
    for (let i = 0; i < 68; i++) { const u = (i + 0.5) / 68, y = hor + u ** 1.6 * n, w = 4 + u * (14 + n * 0.12), v = 0.04 + u * (S.tilt > 0.02 ? 0.5 : 0.7), x = (((i * 173.3 - far * v) % (VW + 80)) + VW + 80) % (VW + 80) - 40; g.globalAlpha = 0.16 + u * 0.24; g.fillRect(Math.round(x), Math.round(y), Math.round(w), u > 0.6 && n > 60 ? 2 : 1); }
    g.fillStyle = '#e8ecff';
    if (S.k > 0.15) for (let i = 0; i < 16; i++) { const u = i / 16, w = 5 + u * 22 + 6 * Math.sin(i * 7.7 + t * 0.07); g.globalAlpha = 0.6 * (1 - u * 0.6) * clamp(S.k * 1.6 - 0.2, 0, 1); g.fillRect(Math.round(mx - w / 2 + Math.sin(i * 12.9 + t * 0.09) * 7), Math.round(hor + 1 + u * n), Math.round(w), 1); }
    g.globalAlpha = 1;
  }
  /** Islands on their way past. Each one is chosen when it comes into view and then stays what it is. */
  shore(g, S, hor) {
    const at = S.far * 0.15, gap = 236, first = Math.floor((at - 160) / gap), { isles } = S.art.deep;
    for (let n = first; n <= first + 6; n++) {
      if (!this.isles.has(n)) { const list = ISLES[S.section] ?? ISLES[2]; this.isles.set(n, { kind: list[Math.floor(pick(n) * list.length)], s: 0.36 + pick(n + 40) * 0.2, dx: pick(n + 9) * 110 }); }
      const q = this.isles.get(n), x = n * gap + q.dx - at, y = hor + 5 + q.s * 8;
      stamp(g, isles[q.kind], x, y + 16 * q.s, q.s);
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.5; g.fillRect(Math.round(x - 88 * q.s), Math.round(y), Math.round(176 * q.s), 1); g.globalAlpha = 1;
      if (q.kind === 'tower') this.lamps.push([x, y - 206 * q.s, 24, 0xffe080, 0.6 + 0.4 * Math.sin(S.t * 0.05)]);
    }
  }
  /** The waves as a flight of steps: fn(x, y, width) for each stretch at the same height. */
  steps(S, W, fn) {
    let from = 0, y = Math.round(W - S.wave(0));
    for (let x = 4; x <= VW; x += 4) { const v = x < VW ? Math.round(W - S.wave(x)) : null; if (v !== y) { fn(from, y, x - from); from = x; y = v; } }
  }
  water(g, S, W) {
    const { art, far, t } = S, c = this.sea.c, D = art.deep;
    this.steps(S, W, (x, y, w) => { if (y < VH) g.drawImage(c, x, 0, w, VH - y, x, y, w, VH - y); });
    // Moonbeams
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const x = ((i * 173 - far * 0.2) % 1200 + 1200) % 1200 - 80, w = 16 + pick(i) * 26; g.fillStyle = `rgba(150,200,255,${0.05 + 0.03 * Math.sin(t * 0.03 + i * 2)})`; g.beginPath(); g.moveTo(x, W + 4); g.lineTo(x + w, W + 4); g.lineTo(x + w * 1.7 - 90, W + 190); g.lineTo(x - 110, W + 190); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    for (const f of this.fish) { const x = (((f.x - far * 0.55 - t * f.v) % (VW + 120)) + VW + 120) % (VW + 120) - 60, y = W - f.h + Math.sin(t * 0.04 + f.p) * 5, list = D.fish[f.i]; if (y < VH + 6) g.drawImage(list[Math.floor(t / 7 + f.p) % 4], Math.round(x), Math.round(y)); }
    const bed = W - FLOOR - 16;
    if (bed > VH + 14) return;
    const row = (par, y, a, fn) => { g.globalAlpha = a; const at = far * par; fn(at, y); g.globalAlpha = 1; }, tile = (at, y) => { for (let x = -(((at % 640) + 640) % 640); x < VW; x += 640) g.drawImage(D.floor, Math.round(x), Math.round(y)); };
    row(0.5, bed - 14, 0.42, (at, y) => { const n0 = Math.floor((at - 100) / 130); for (let n = n0; n < n0 + 10; n++) { const w = D.weed[n & 1], x = n * 130 + pick(n) * 70 - at; g.drawImage(w[Math.floor(t / 9 + n + 600) % 6], Math.round(x), Math.round(y - 96)); } tile(at, y); });
    row(1, bed, 1, (at, y) => { const n0 = Math.floor((at - 100) / 210); for (let n = n0; n < n0 + 7; n++) { const w = D.weed[(n + 1) & 1], x = n * 210 + pick(n + 5) * 110 - at; g.drawImage(w[Math.floor(t / 9 + n * 2 + 600) % 6], Math.round(x), Math.round(y - 98)); } tile(at, y); });
  }
  /** The water in front of whatever floats or dives in it, and the crest of the waves. */
  front(g, S) {
    if (S.tilt > 0.7) return;
    const { t, far } = S, W = WL + S.cam + S.tilt * 200;
    g.fillStyle = 'rgba(28,86,170,0.3)';
    g.beginPath();
    this.steps(S, W, (x, y, w) => g.rect(x, y, w, VH - y));
    g.fill();
    g.fillStyle = '#f0fbff';
    this.steps(S, W, (x, y, w) => g.fillRect(x, y - 1, w, 2));
    for (let x = 0; x < VW; x += 4) { const y = Math.round(W - S.wave(x)), u = x + far, v = Math.sin(u * 0.043) + Math.sin(u * 0.017 + t * 0.02); if (v > 0.2) { g.globalAlpha = 0.55; g.fillRect(x, y + 4, 4, 1); g.globalAlpha = 1; } if (v < -0.5) { g.globalAlpha = 0.3; g.fillRect(x, y + 9, 4, 1); g.globalAlpha = 1; } }
  }
  lamps = [];
}
