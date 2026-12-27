// Moving things shared by the scenes: snow, jet flames, smoke, soft light.
import { css } from './pix.js';

/** Soft round light, for additive drawing. */
const glows = new Map();
export function glow(g, x, y, r, color, a = 1) {
  const key = `${r}|${color}`;
  let c = glows.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const q = c.getContext('2d'), k = q.createRadialGradient(r, r, 0, r, r, r);
    k.addColorStop(0, css(color, 0.9));
    k.addColorStop(0.35, css(color, 0.32));
    k.addColorStop(1, css(color, 0));
    q.fillStyle = k;
    q.fillRect(0, 0, r * 2, r * 2);
    glows.set(key, c);
  }
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = a;
  g.drawImage(c, Math.round(x - r), Math.round(y - r));
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/** Falling snow. depth 0 = far and fine, 1 = close and large. */
export class Snow {
  constructor(count, depth, w, h) {
    Object.assign(this, { w, h, depth });
    this.flakes = Array.from({ length: count }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random(), p: Math.random() * 6.3 }));
    this.speed = 0.25 + depth * 0.95;
  }
  update(t, wind = 0) {
    const gust = -0.25 - 0.35 * Math.sin(t * 0.0041) * Math.sin(t * 0.0013) + wind;
    for (const f of this.flakes) {
      f.y += this.speed * (0.7 + f.z * 0.6);
      f.x += gust * (0.4 + this.depth) + Math.sin(t * 0.025 + f.p) * 0.22;
      if (f.y > this.h) { f.y = -4; f.x = Math.random() * this.w; }
      if (f.x < -4) f.x += this.w + 8;
      if (f.x > this.w + 4) f.x -= this.w + 8;
    }
  }
  draw(g) {
    for (const f of this.flakes) {
      const s = this.depth > 0.8 ? 2 + Math.round(f.z) : this.depth > 0.4 ? 1 + Math.round(f.z) : 1;
      g.globalAlpha = this.depth > 0.8 ? 0.5 : 0.4 + f.z * 0.5;
      g.fillStyle = this.depth < 0.3 ? '#8c9cd0' : '#e8f2ff';
      if (s < 3) g.fillRect(f.x | 0, f.y | 0, s, s);
      else { g.fillRect((f.x | 0) + 1, f.y | 0, 1, 3); g.fillRect(f.x | 0, (f.y | 0) + 1, 3, 1); }
    }
    g.globalAlpha = 1;
  }
}

const FLAME = ['#ffffff', '#fff8b8', '#ffe050', '#ffb020', '#f87018', '#d83018', '#801828', '#40183c'];

/** Pixel particles: flames, sparks and smoke. */
export class Particles {
  constructor() { this.list = []; }
  add(p) { if (this.list.length < 500) this.list.push({ vx: 0, vy: 0, age: 0, life: 30, r: 3, kind: 'fire', ...p }); }
  /** Jet exhaust from a nozzle, blowing along (dx, dy). */
  jet(x, y, dx, dy, power = 1) {
    for (let i = 0; i < 3; i++) {
      const s = (2.4 + Math.random() * 2.2) * power, j = (Math.random() - 0.5) * 0.7;
      this.add({ x: x + (Math.random() - 0.5) * 5, y: y + (Math.random() - 0.5) * 4, vx: dx * s + j * dy, vy: dy * s - j * dx, r: 5.2 * power + Math.random() * 1.6, life: 11 + Math.random() * 9 });
    }
    if (Math.random() < 0.3) this.add({ x, y, vx: dx * 3.4 + (Math.random() - 0.5) * 1.6, vy: dy * 3.4 + (Math.random() - 0.5) * 1.6, r: 0.8, life: 22 + Math.random() * 22, kind: 'spark' });
  }
  update() {
    for (const p of this.list) {
      p.age++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.03;
      if (p.kind === 'smoke') { p.vx += (p.wind ?? -0.004); p.vy *= 0.995; }
      if (p.kind === 'snow') p.vy += 0.09;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }
  draw(g, kinds) {
    for (const p of this.list) {
      if (kinds && !kinds.includes(p.kind)) continue;
      const t = p.age / p.life;
      if (p.kind === 'smoke') {
        g.globalAlpha = (p.a ?? 0.3) * (1 - t);
        g.fillStyle = p.color ?? '#8890b8';
        disc(g, p.x, p.y, p.r * (0.6 + t * 1.5));
      } else if (p.kind === 'snow') {
        g.globalAlpha = 1 - t * t;
        g.fillStyle = '#f0f8ff';
        g.fillRect(p.x | 0, p.y | 0, p.r, p.r);
      } else {
        g.globalAlpha = p.kind === 'fire' ? Math.min(1, 1.7 - t * 1.4) : 1;
        g.fillStyle = FLAME[Math.min(FLAME.length - 1, Math.floor(t * (p.kind === 'fire' ? 8 : 6)))];
        disc(g, p.x, p.y, p.r * (1 - t * 0.75));
      }
    }
    g.globalAlpha = 1;
  }
}
/** Hard-edged pixel disc. */
function disc(g, x, y, r) {
  if (r < 1) { g.fillRect(x | 0, y | 0, 1, 1); return; }
  for (let j = -Math.floor(r); j <= r; j++) {
    const w = Math.floor(Math.sqrt(r * r - j * j));
    g.fillRect((x | 0) - w, (y | 0) + j, w * 2 + 1, 1);
  }
}
