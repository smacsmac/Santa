// What a reindeer leaves behind in the air: nothing much, or a rainbow, stars,
// snowflakes or hearts. Whoever owns it chooses, on the page with its coat.
import { css, mix } from '../core/pix.js';

export const TRAILS = ['STARDUST', 'RAINBOW', 'STARS', 'SNOWFLAKES', 'HEARTS'];
const HUES = [0xff4860, 0xff9838, 0xffe048, 0x58e868, 0x48b0ff, 0xb878ff], LIFE = 52;
const COLOURS = { 1: HUES, 2: [0xffe060, 0xfff4b0, 0xffb838], 3: [0xffffff, 0xb8e8ff, 0x88c8ff], 4: [0xff5878, 0xff90b0, 0xffc0d8] };
const SHAPES = {
  1: ['..x..', '..x..', 'xxxxx', '..x..', '..x..'],
  2: ['....x....', '....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xxxxx..', '.xxx.xxx.', '.x.....x.'],
  3: ['...x...', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', '...x...'],
  4: ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'],
};
const stamps = {};
/** One little picture for every shape and colour, with a dark edge so that it shows on snow. */
function stamp(kind, c) {
  return (stamps[`${kind}/${c}`] ??= (() => {
    const rows = SHAPES[kind], w = rows[0].length, h = rows.length, o = Object.assign(document.createElement('canvas'), { width: w + 2, height: h + 2 }), g = o.getContext('2d'), put = (d, col) => { g.fillStyle = col; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'x') g.fillRect(i + 1 - d, j + 1 - d, 1 + d * 2, 1 + d * 2); })); };
    put(1, css(mix(c, 0x201040, 0.72))); put(0, css(c)); g.fillStyle = css(mix(c, 0xffffff, 0.75)); g.fillRect(Math.floor(w / 2), 2, 1, 2); return o;
  })());
}
/** One tick in the air on the back of this one. */
export function stream(R, p) {
  const k = p.ride.trail, { tick } = p, [vx, vy] = p.slip, v = Math.hypot(vx, vy), any = (a) => (Math.random() - 0.5) * a;
  if (k === 1 && v > 0.5) R.rays.push({ x: p.x - vx * 2, y: p.y - vy * 2, z: p.z + 9, a: Math.atan2(vy, vx), len: v + 2, t: 0 });
  if (tick % (k === 1 ? 3 : 2)) return;
  const list = COLOURS[k]; for (let i = 0; i < (v > 0.5 ? 1 : 2); i++) R.sparks.push({ kind: k, c: list[Math.floor(Math.random() * list.length)], x: p.x - vx * 5 + any(26), y: p.y + any(8), z: p.z + 4 + any(6), vx: -vx * 0.12 + any(0.7), vy: any(0.3), vz: 0.3 - Math.random() * 0.5, t: 0, life: 34 + Math.random() * 26, spin: Math.random() * 9 });
}
/** They sink and fade. */
export function settle(R) {
  if (R.rays.length) { for (const q of R.rays) q.t++; R.rays = R.rays.filter((q) => q.t < LIFE); }
  if (R.sparks.length) { for (const q of R.sparks) { q.t++; q.x += q.vx; q.y += q.vy; q.z += q.vz; q.vz -= 0.018; if (q.z < 0) { q.z = 0; q.vx *= 0.8; q.vz = 0; } } R.sparks = R.sparks.filter((q) => q.t < q.life); }
}
/** A slice of rainbow, len long, that points along a. age: from 0, new, to 1, gone. big: twice as large in the preview. */
export function drawRay(g, x, y, a, len, age, big = 1) {
  const h = 3 * big; g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha *= Math.min(1, (1 - age) * 1.6);
  // Whichever way it goes, red stays on top
  const turn = Math.cos(a) < -0.01 ? -1 : 1, thin = 1 - age * 0.45; HUES.forEach((c, i) => { g.fillStyle = css(c); g.fillRect(-len / 2 - 0.5, (i - 3) * h * thin * turn - (turn < 0 ? h * thin : 0), len + 1, h * thin + 0.4); });
  g.restore();
}
export function drawSpark(g, q, x, y, big = 1) {
  const img = stamp(q.kind, q.c), k = q.t / q.life, s = big * (k < 0.15 ? 0.6 + k * 2.7 : 1), w = img.width * s, a = g.globalAlpha; if ((q.t + q.spin) % 13 < 2) return; // twinkle
  g.globalAlpha = a * Math.min(1, (1 - k) * 2.4); g.drawImage(img, Math.round(x - w / 2), Math.round(y - w / 2), Math.round(w), Math.round(img.height * s)); g.globalAlpha = a;
}
export const ageOf = (q) => q.t / LIFE;
/** The light of it, for the dark. */
export const shineOf = (q) => q.c ?? HUES[Math.floor(q.t / 4) % HUES.length];
/** A small example, for the page where it is chosen: the animal is at x, y and leaps to the right. */
export function sample(g, kind, x, y, t, wide) {
  const wave = (n) => Math.sin((t - n) * 0.06) * 6;
  if (kind === 1) for (let i = 40; i >= 0; i--) { const X = x - 26 - i * 5; if (X > x - wide) drawRay(g, X, y - 24 - wave(i * 1.7), Math.atan2(-(wave(i * 1.7) - wave(i * 1.7 + 1.7)) , 5), 6, Math.min(0.98, i / 40), 1.6); }
  const list = COLOURS[kind]; for (let i = 0; i < 26; i++) { const n = (t + i * 23) % 60, r = (i * 47 + Math.floor((t + i * 23) / 60) * 31) % 60; drawSpark(g, { kind, c: list[(i * 7) % list.length], t: n, life: 60, spin: i * 5 }, x - 14 + (r - 30) * 1.4 - n * 1.7, y - 8 + ((r * 13) % 22) - 8 + n * 0.35, 1.6); }
}
/** The button for it: x, y, w and h of a square. */
export function swatch(g, kind, x, y, w, h) {
  g.fillStyle = '#2c3468'; g.fillRect(x, y, w, h); const cx = x + w / 2, cy = y + h / 2;
  if (!kind) { for (const [i, j, c] of [[-7, 2, '#ffe070'], [0, -3, '#ffffff'], [7, 3, '#ffb0d0']]) { g.fillStyle = c; g.fillRect(cx + i - 1, cy + j - 1, 2, 2); } return; }
  if (kind === 1) { HUES.forEach((c, i) => { g.fillStyle = css(c); g.fillRect(x + 3, y + 3 + (i * (h - 6)) / 6, w - 6, (h - 6) / 6 + 0.5); }); return; }
  const img = stamp(kind, COLOURS[kind][0]), s = kind === 2 ? 1.5 : 2; g.drawImage(img, Math.round(cx - (img.width * s) / 2), Math.round(cy - (img.height * s) / 2), img.width * s, img.height * s);
}
