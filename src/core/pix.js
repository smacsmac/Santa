// Pixel-art toolkit. Everything in the game is drawn by code into small pixel
// buffers: hard-edged shapes, limited colour ramps and ordered dithering, the
// way 16-bit artwork was built, only at a higher resolution.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered-dither threshold for a pixel, in the range -0.5 .. 0.5. */
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

/** Small seeded random generator, so the art is identical on every load. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise, 0..1. */
export function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return lerp(
    lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u),
    lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
export const fbm = (x, y, s = 0) =>
  noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;

export const mix = (a, b, t) => {
  const r = lerp(a >> 16, b >> 16, t), g = lerp((a >> 8) & 255, (b >> 8) & 255, t), l = lerp(a & 255, b & 255, t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(l);
};
/** Spread a few key colours into a ramp of n steps. */
export function ramp(keys, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (keys.length - 1), k = Math.min(Math.floor(t), keys.length - 2);
    out.push(mix(keys[k], keys[k + 1], t - k));
  }
  return out;
}
export const css = (c, a = 1) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`;

/**
 * Smooth curve through points. A point written [x, y, 1] is a sharp corner.
 * Returns a dense polyline ready for Mask.poly() or Mask.stroke().
 */
export function curve(pts, closed = true, seg = 8) {
  const n = pts.length, out = [];
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const k1 = p1[2] ? 1 : 0.5, k2 = p2[2] ? 1 : 0.5;
    const a1 = p1[2] ? p1 : p0, a2 = p2[2] ? p2 : p3;
    const m1x = (p2[0] - a1[0]) * k1, m1y = (p2[1] - a1[1]) * k1;
    const m2x = (a2[0] - p1[0]) * k2, m2y = (a2[1] - p1[1]) * k2;
    for (let j = 0; j < seg; j++) {
      const t = j / seg, t2 = t * t, t3 = t2 * t;
      const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2;
      out.push([h1 * p1[0] + h2 * m1x + h3 * p2[0] + h4 * m2x, h1 * p1[1] + h2 * m1y + h3 * p2[1] + h4 * m2y]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** A one-bit shape. */
export class Mask {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.a = new Uint8Array(w * h);
  }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.a[y * this.w + x] : 0; }
  poly(pts, v = 1) {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    y0 = Math.max(0, Math.floor(y0));
    y1 = Math.min(this.h - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if (a[1] <= yc !== b[1] <= yc) xs.push([a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]);
      }
      xs.sort((p, q) => p[0] - q[0]);
      let wind = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        wind += xs[i][1];
        if (!wind) continue;
        const s = Math.max(0, Math.ceil(xs[i][0] - 0.5)), e = Math.min(this.w - 1, Math.ceil(xs[i + 1][0] - 0.5) - 1);
        for (let x = s; x <= e; x++) this.a[y * this.w + x] = v;
      }
    }
    return this;
  }
  ellipse(cx, cy, rx, ry = rx, rot = 0, v = 1) {
    const R = Math.max(rx, ry) + 1, c = Math.cos(rot), s = Math.sin(rot);
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(this.h - 1, cy + R); y++)
      for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(this.w - 1, cx + R); x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * c + dy * s) / rx, w = (-dx * s + dy * c) / ry;
        if (u * u + w * w <= 1) this.a[y * this.w + x] = v;
      }
    return this;
  }
  rect(x, y, w, h, v = 1) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.a[j * this.w + i] = v;
    return this;
  }
  /** Limb: a tube whose radius goes from r0 to r1. */
  capsule(x0, y0, r0, x1, y1, r1, v = 1) {
    return this.stroke([[x0, y0], [x1, y1]], (t) => lerp(r0, r1, t), v);
  }
  /** Brush stroke along a polyline; width(t) is the radius along the way. */
  stroke(pts, width, v = 1) {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[len.length - 1] || 1;
    for (let i = 1; i < pts.length; i++) {
      const n = Math.max(1, Math.ceil((len[i] - len[i - 1]) * 1.5));
      for (let j = 0; j <= n; j++) {
        const t = (len[i - 1] + ((len[i] - len[i - 1]) * j) / n) / total;
        const r = typeof width === 'number' ? width : width(t);
        if (r > 0.2) this.ellipse(lerp(pts[i - 1][0], pts[i][0], j / n), lerp(pts[i - 1][1], pts[i][1], j / n), Math.max(r, 0.6), Math.max(r, 0.6), 0, v);
      }
    }
    return this;
  }
  clone() { const m = new Mask(this.w, this.h); m.a.set(this.a); return m; }
  or(m) { for (let i = 0; i < this.a.length; i++) this.a[i] |= m.a[i]; return this; }
  and(m) { for (let i = 0; i < this.a.length; i++) this.a[i] &= m.a[i]; return this; }
  sub(m) { for (let i = 0; i < this.a.length; i++) if (m.a[i]) this.a[i] = 0; return this; }
  shift(dx, dy) {
    const m = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.get(x - dx, y - dy)) m.a[y * this.w + x] = 1;
    return m;
  }
  /** Grow the shape outwards by r pixels. */
  grow(r = 1) {
    const m = new Mask(this.w, this.h), k = Math.ceil(r);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (!this.a[y * this.w + x]) continue;
        for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) {
          if (i * i + j * j > r * r + 0.3) continue;
          const u = x + i, v = y + j;
          if (u >= 0 && v >= 0 && u < this.w && v < this.h) m.a[v * this.w + u] = 1;
        }
      }
    return m;
  }
  bbox() {
    let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.a[y * this.w + x]) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    return [x0, y0, x1, y1];
  }
}

/** Distance from each pixel of a region to the nearest pixel outside the mask. */
function distance(mask, x0, y0, w, h) {
  const INF = 1e6, f = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const mx = x + x0, my = y + y0;
    // Beyond the buffer counts as inside, so cropped shapes do not get a false edge.
    const out = mx >= 0 && my >= 0 && mx < mask.w && my < mask.h && !mask.a[my * mask.w + mx];
    f[y * w + x] = out ? 0 : INF;
  }
  const pass = (n, get, set) => {
    const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
    for (let i = 0; i < n; i++) g[i] = get(i);
    let k = 0;
    z[0] = -INF * INF;
    z[1] = INF * INF;
    for (let q = 1; q < n; q++) {
      let s;
      for (;;) {
        s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        if (s > z[k] || k === 0) break;
        k--;
      }
      if (s <= z[k]) { v[k] = q; z[k + 1] = INF * INF; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF * INF; }
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + g[v[k]]);
    }
  };
  for (let x = 0; x < w; x++) pass(h, (y) => f[y * w + x], (y, val) => { f[y * w + x] = val; });
  for (let y = 0; y < h; y++) pass(w, (x) => f[y * w + x], (x, val) => { f[y * w + x] = val; });
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
  return f;
}

/** A pixel buffer with colour and alpha. */
export class Pix {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  set(x, y, c, a = 255) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.d;
    if (a >= 255 || d[i + 3] === 0) {
      d[i] = c >> 16;
      d[i + 1] = (c >> 8) & 255;
      d[i + 2] = c & 255;
      d[i + 3] = a;
      return;
    }
    const t = a / 255;
    d[i] += ((c >> 16) - d[i]) * t;
    d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * t;
    d[i + 2] += ((c & 255) - d[i + 2]) * t;
    d[i + 3] = Math.max(d[i + 3], a);
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1;
    const i = (y * this.w + x) * 4;
    return this.d[i + 3] ? (this.d[i] << 16) | (this.d[i + 1] << 8) | this.d[i + 2] : -1;
  }
  rect(x, y, w, h, c, a = 255) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a);
    return this;
  }
  line(x0, y0, x1, y1, c, a = 255) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(Math.floor(lerp(x0, x1, i / n) + 0.5), Math.floor(lerp(y0, y1, i / n) + 0.5), c, a);
    return this;
  }
  path(pts, c, a = 255) {
    for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, a);
    return this;
  }
  /** Flat fill of a mask; colour may be a function of (x, y). */
  fill(mask, c, a = 255) {
    const f = typeof c === 'function';
    for (let y = 0; y < Math.min(this.h, mask.h); y++) for (let x = 0; x < Math.min(this.w, mask.w); x++)
      if (mask.a[y * mask.w + x]) { const v = f ? c(x, y) : c; if (v >= 0) this.set(x, y, v, a); }
    return this;
  }
  /** One-pixel (or thicker) contour drawn around a mask. */
  outline(mask, c, r = 1) { return this.fill(mask.grow(r).sub(mask), c); }
  /**
   * Fill a mask as a rounded volume lit from one side, quantised to a ramp.
   *  R       how far the rounding reaches in from the edge
   *  light   direction towards the light, [x, y, z]
   *  bias    lighter (+) or darker (-)
   *  dither  0 for clean bands, 1 for full ordered dithering
   *  rim     { dir:[x,y], color, w } coloured light catching one edge
   *  tex     (x, y) => extra brightness, for materials
   *  outline colour of the surrounding contour
   */
  shade(mask, colors, { R = 8, light = [-0.5, -0.65, 0.6], bias = 0, gain = 1, dither = 0.6, rim, tex, outline, clip } = {}) {
    const [bx0, by0, bx1, by1] = mask.bbox();
    if (bx1 < 0) return this;
    if (outline !== undefined) this.outline(clip ? mask.clone().and(clip) : mask, outline);
    const x0 = bx0 - 2, y0 = by0 - 2, w = bx1 - bx0 + 5, h = by1 - by0 + 5;
    const dist = distance(mask, x0, y0, w, h);
    let hgt = new Float64Array(w * h);
    for (let i = 0; i < hgt.length; i++) { const t = 1 - Math.min(dist[i], R) / R; hgt[i] = R * Math.sqrt(1 - t * t); }
    for (let k = 0; k < 2; k++) {
      const b = new Float64Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
          const u = x + i, v = y + j;
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          s += hgt[v * w + u];
          n++;
        }
        b[y * w + x] = s / n;
      }
      hgt = b;
    }
    const L = Math.hypot(...light), lx = light[0] / L, ly = light[1] / L, lz = light[2] / L, n = colors.length;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const mx = x + x0, my = y + y0;
      if (!mask.get(mx, my) || (clip && !clip.get(mx, my))) continue;
      const nx = (hgt[y * w + x - 1] - hgt[y * w + x + 1]) / 2, ny = (hgt[(y - 1) * w + x] - hgt[(y + 1) * w + x]) / 2;
      const N = Math.hypot(nx, ny, 1);
      let v = ((nx * lx + ny * ly + lz) / N) * 0.62 * gain + 0.3 + bias;
      if (tex) v += tex(mx, my);
      let c = colors[clamp(Math.floor(v * n + bayer(mx, my) * dither), 0, n - 1)];
      if (rim) {
        const k = (nx * rim.dir[0] + ny * rim.dir[1]) / N;
        if (k > (rim.k ?? 0.62) && dist[y * w + x] <= (rim.w ?? 3)) c = mix(c, rim.color, rim.a ?? 0.8);
      }
      this.set(mx, my, c);
    }
    return this;
  }
  /** Paste another buffer. */
  blit(p, dx = 0, dy = 0, flip = false) {
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const i = (y * p.w + (flip ? p.w - 1 - x : x)) * 4;
      if (p.d[i + 3]) this.set(x + dx, y + dy, (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2], p.d[i + 3]);
    }
    return this;
  }
  /** Recolour every visible pixel. */
  map(fn) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = (y * this.w + x) * 4;
      if (!this.d[i + 3]) continue;
      const c = fn((this.d[i] << 16) | (this.d[i + 1] << 8) | this.d[i + 2], x, y);
      this.d[i] = c >> 16;
      this.d[i + 1] = (c >> 8) & 255;
      this.d[i + 2] = c & 255;
    }
    return this;
  }
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); return p; }
  /** Mask of all visible pixels. */
  mask() { const m = new Mask(this.w, this.h); for (let i = 0; i < m.a.length; i++) m.a[i] = this.d[i * 4 + 3] ? 1 : 0; return m; }
  /** Turn the buffer into a canvas the game can draw. */
  canvas() {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
    return c;
  }
}
