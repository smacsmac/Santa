// Villagers out for an evening stroll. Every sprite faces right.
import { Pix, Mask, ramp, mix } from '../core/pix.js';
import { INK, SKIN, FUR, BRASS, BLACK } from './palette.js';

const LIGHT = [-0.3, -0.8, 0.5];
export const FRAMES = 8;
export const LEVELS = 5; // brightness steps, darkest first

const cloth = (c) => ramp([mix(c, 0x0a0618, 0.7), c, mix(c, 0xffffff, 0.4)], 6);

function person({ coat, hat, scarf, tall = 1, skirt = false, top = 'beanie', carry }, f) {
  const p = new Pix(34, 40), M = () => new Mask(34, 40), a = (f / FRAMES) * Math.PI * 2;
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 4, light: LIGHT, dither: 0.2, outline: INK, ...o });
  const cx = 16, foot = 38, hip = foot - 9 * tall, bob = Math.round(Math.abs(Math.sin(a)) * -1), sh = hip - 9 * tall + bob, hy = sh - 5 * tall;
  // Legs
  for (const [ph, b] of [[Math.PI, -0.2], [0, 0]]) {
    const s = Math.sin(a + ph) * 4.2 * tall, lift = Math.max(0, Math.cos(a + ph)) * 2;
    S(M().capsule(cx, hip, 2, cx + s, foot - 2 - lift, 1.6), BLACK, { bias: b });
    S(M().ellipse(cx + s + 1.2, foot - 1 - lift, 2.6, 1.6), cloth(0x5a3420), { bias: b });
  }
  // Far arm, coat, near arm
  const swing = Math.sin(a) * 3.4;
  if (!carry) S(M().capsule(cx, sh + 3, 1.8, cx + swing, sh + 9 * tall, 1.6), cloth(coat), { bias: -0.2 });
  const w = skirt ? 6.4 : 4.8;
  S(M().poly([[cx - 3.6, sh], [cx + 3.6, sh], [cx + w - 0.4, hip + (skirt ? 5 : 2)], [cx - w, hip + (skirt ? 5 : 2)]]).ellipse(cx, sh + 1, 4, 2.6), cloth(coat));
  if (carry === 'gifts') {
    S(M().rect(cx + 2, sh + 2, 10, 8), cloth(0xd83040));
    p.rect(cx + 6, sh + 2, 2, 8, 0xffe070);
    S(M().rect(cx + 3, sh - 4, 8, 6), cloth(0x3878d8));
    p.rect(cx + 6, sh - 4, 2, 6, 0xf4f4f4);
    S(M().capsule(cx - 1, sh + 4, 1.8, cx + 5, sh + 9, 1.6), cloth(coat));
  } else if (carry === 'lantern') {
    S(M().capsule(cx, sh + 3, 1.8, cx + 7, sh + 6, 1.5), cloth(coat));
    p.line(cx + 9, sh + 5, cx + 9, sh + 8, BRASS[4]);
    S(M().rect(cx + 7, sh + 8, 5, 6), BRASS, { R: 2 });
    p.rect(cx + 8, sh + 9, 3, 4, 0xfff0a0);
  } else S(M().capsule(cx, sh + 3, 1.8, cx - swing, sh + 9 * tall, 1.6), cloth(coat));
  // Head
  S(M().ellipse(cx + 0.6, hy, 4.4, 4.4), SKIN, { R: 4 });
  p.rect(cx + 3, hy - 1, 1, 2, INK).set(cx + 5, hy + 1, SKIN[4]);
  S(M().rect(cx - 4, sh - 1, 8, 3), cloth(scarf), { R: 2 });
  S(M().capsule(cx - 4, sh + 1, 1.3, cx - 7, sh + 4 - swing * 0.4, 1), cloth(scarf), { R: 2 });
  if (top === 'tophat') {
    S(M().rect(cx - 5, hy - 5, 12, 2), BLACK, { R: 2 });
    S(M().rect(cx - 3, hy - 11, 8, 7), BLACK, { R: 4 });
    p.rect(cx - 3, hy - 6, 8, 1, hat);
  } else if (top === 'bonnet') {
    S(M().ellipse(cx - 1, hy - 1, 5, 5).sub(M().ellipse(cx + 4, hy + 1, 4, 4)), cloth(hat));
  } else {
    S(M().ellipse(cx, hy - 3, 5, 3.6), cloth(hat), { R: 4 });
    p.rect(cx - 5, hy - 2, 10, 2, FUR[5]);
    S(M().ellipse(cx - 1, hy - 7.5, 1.8), FUR, { R: 2 });
  }
  return p;
}

function dog(f) {
  const p = new Pix(34, 40), M = () => new Mask(34, 40), a = (f / FRAMES) * Math.PI * 2, C = cloth(0xb07038);
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 4, light: LIGHT, dither: 0.2, outline: INK, ...o });
  for (const [x, ph] of [[11, 0], [20, 1.6], [13, 3.1], [22, 4.7]]) S(M().capsule(x, 32, 1.4, x + Math.sin(a + ph) * 2.6, 37, 1.1), C, { bias: ph > 2 ? -0.2 : 0 });
  S(M().capsule(9, 29, 1.2, 5, 24 + Math.sin(a * 2) * 2, 1), C);
  S(M().capsule(12, 30, 3.6, 21, 30, 3.8), C);
  S(M().ellipse(25, 25, 3.8, 3.4).capsule(26, 26, 2, 30, 27, 1.6), C);
  S(M().ellipse(23, 25, 1.6, 3), cloth(0x70401c), { R: 2 });
  p.rect(26, 24, 1, 2, INK).rect(30, 26, 2, 1, INK).rect(20, 27, 3, 3, 0xe83038);
  return p;
}

/** One penguin; s = 1 for a grown-up, about 0.6 for a chick. Drawn onto p with its feet at (cx, foot). */
function penguin(p, cx, foot, s, f, { scarf, chick = false, hat }) {
  const M = () => new Mask(p.w, p.h), a = (f / FRAMES) * Math.PI * 2, sway = Math.sin(a) * 1.3 * s, up = Math.abs(Math.sin(a)) * -1;
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 5 * s, light: LIGHT, dither: 0.2, outline: INK, ...o });
  const back = chick ? cloth(0x8c98b8) : cloth(0x2c3458), y = foot + up;
  for (const [dx, ph] of [[-2.6, 0], [2.8, Math.PI]]) S(M().ellipse(cx + dx * s, foot - 0.6 - Math.max(0, Math.sin(a + ph)) * 1.6, 3 * s, 1.5), cloth(0xf09028), { R: 2 });
  S(M().capsule(cx - 5 * s + sway, y - 12 * s, 1.8 * s, cx - 9 * s + sway, y - 6 * s + Math.sin(a) * 1.5, 1.2 * s), back);
  S(M().ellipse(cx + sway * 0.4, y - 9 * s, 7 * s, 8.4 * s), back);
  S(M().ellipse(cx + 1.6 * s + sway * 0.4, y - 8 * s, 5 * s, 7 * s), FUR, { R: 5 * s, bias: 0.05, outline: undefined });
  S(M().ellipse(cx + sway, y - 19 * s, 5.8 * s, 5.4 * s), back);
  S(M().ellipse(cx + 2 * s + sway, y - 18.4 * s, 4 * s, 3.9 * s), FUR, { R: 4 * s, bias: 0.08, outline: undefined });
  S(M().poly([[cx + 5 * s + sway, y - 20 * s], [cx + 9.6 * s + sway, y - 18 * s], [cx + 5 * s + sway, y - 16.6 * s]]), cloth(0xf8a030), { R: 2 });
  const ex = Math.round(cx + 2.6 * s + sway), ey = Math.round(y - 20.4 * s);
  p.rect(ex, ey, s > 0.8 ? 2 : 1, 2, INK);
  p.rect(ex - 1, ey + 3, 2, 1, 0xf8a0b0);
  S(M().ellipse(cx + sway * 0.7, y - 14 * s, 6 * s, 1.9 * s), cloth(scarf), { R: 2 });
  S(M().capsule(cx - 4 * s, y - 13 * s, 1.5 * s, cx - 7 * s, y - 9 * s - sway, 1.2 * s), cloth(scarf), { R: 2 });
  S(M().capsule(cx + 1 * s + sway, y - 11 * s, 1.7 * s, cx - 1 * s + sway, y - 5.6 * s - Math.sin(a) * 1.5, 1.2 * s), back);
  if (hat) {
    S(M().ellipse(cx - 0.6 * s + sway, y - 22.6 * s, 4.8 * s, 2.8 * s), cloth(hat), { R: 3 });
    S(M().ellipse(cx - 1.4 * s + sway, y - 26 * s, 1.8 * s), FUR, { R: 2 });
  }
}
/** A parent leading two chicks. */
function penguins(f) {
  const p = new Pix(66, 40);
  penguin(p, 10, 38, 0.62, (f + 5) % FRAMES, { scarf: 0xf0c040, chick: true });
  penguin(p, 26, 38, 0.62, (f + 2) % FRAMES, { scarf: 0x48b0d8, chick: true, hat: 0xe85090 });
  penguin(p, 48, 38, 1, f, { scarf: 0xe04038 });
  return p;
}
/** Wheee! A penguin sliding by on its tummy. */
function slider(f) {
  const p = new Pix(44, 40), M = () => new Mask(44, 40), back = cloth(0x2c3458), lift = f % 4 < 2 ? 0 : 1;
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 5, light: LIGHT, dither: 0.2, outline: INK, ...o });
  for (const y of [30, 34]) S(M().ellipse(7, y - lift, 3, 1.5), cloth(0xf09028), { R: 2 });
  S(M().ellipse(19, 32, 11, 5.6), back);
  S(M().ellipse(20, 34.4, 10, 3), FUR, { R: 4, outline: undefined, bias: 0.05 });
  S(M().capsule(17, 28, 1.8, 9, 23 - lift * 2, 1.2), back);
  S(M().ellipse(32, 28, 5.6, 5.4), back);
  S(M().ellipse(33.6, 28.8, 3.8, 3.8), FUR, { R: 4, bias: 0.08, outline: undefined });
  S(M().poly([[36.6, 27], [41.6, 28.6], [36.6, 31]]), cloth(0xf8a030), { R: 2 });
  p.rect(33, 26, 3, 1, INK).rect(33, 30, 2, 1, 0xf8a0b0); // eyes squeezed shut with joy
  S(M().capsule(27, 28, 2, 27, 34, 2), cloth(0x48a868), { R: 2 });
  S(M().capsule(25, 27, 1.5, 17, 22 + lift, 1.2), cloth(0x48a868), { R: 2 });
  return p;
}
/** A gingerbread child, freshly baked and out for a run. */
function gingerbread(f) {
  const p = new Pix(34, 40), M = () => new Mask(34, 40), a = (f / FRAMES) * Math.PI * 2, C = cloth(0xb86c30), ice = 0xfff4e4;
  const S = (m, colors, o = {}) => p.shade(m, colors, { R: 4, light: LIGHT, dither: 0.2, outline: INK, ...o });
  const s = Math.sin(a) * 3.6, y = -Math.abs(Math.sin(a)) * 1.6;
  const body = M().capsule(16, 28 + y, 3, 16 - s, 35.4, 2.6).capsule(16, 28 + y, 3, 16 + s, 35.4, 2.6)
    .capsule(16, 23 + y, 2.6, 8, 20 + y - s * 0.7, 2.3).capsule(16, 23 + y, 2.6, 24, 20 + y + s * 0.7, 2.3).ellipse(16, 25 + y, 4.8, 5.4).ellipse(16, 13.5 + y, 6.6, 6.2);
  S(body, C);
  const Y = Math.round(y);
  p.rect(13, 12 + Y, 2, 2, INK).rect(18, 12 + Y, 2, 2, INK).rect(12, 15 + Y, 1, 1, 0xf890a0).rect(20, 15 + Y, 1, 1, 0xf890a0);
  p.path([[13, 16 + Y], [15, 17 + Y], [18, 17 + Y], [20, 16 + Y]], ice);
  p.path([[12, 9 + Y], [14, 8 + Y], [16, 9 + Y], [18, 8 + Y], [20, 9 + Y]], ice);
  p.rect(12, 20 + Y, 9, 2, 0xe03848).rect(15, 24 + Y, 2, 2, 0x48b868).rect(15, 28 + Y, 2, 2, 0xe03848);
  return p;
}

/** Cast of passers-by: { speed, frames[level][frame] } with foot at y = 38. */
export function villagers() {
  const cast = [
    { speed: 0.32, draw: (f) => person({ coat: 0x384878, hat: 0xc83040, scarf: 0xd8a030, top: 'tophat', carry: 'gifts' }, f) },
    { speed: 0.26, draw: (f) => person({ coat: 0x8c3458, hat: 0xb85878, scarf: 0xe8e0d0, skirt: true, top: 'bonnet', carry: 'lantern' }, f), lantern: true },
    { speed: 0.62, draw: (f) => person({ coat: 0x3c8858, hat: 0xe04038, scarf: 0xf0c040, tall: 0.74 }, f) },
    { speed: 0.66, draw: dog },
    { speed: 0.24, draw: penguins, half: 28 },
    { speed: 0.58, draw: gingerbread },
    { speed: 1.9, draw: slider, half: 14, slides: true },
    { speed: 0.36, draw: (f) => person({ coat: 0x9c5828, hat: 0x3868a8, scarf: 0x48a068, tall: 0.95 }, f) },
  ];
  return cast.map((c) => {
    const base = Array.from({ length: FRAMES }, (_, f) => c.draw(f));
    const frames = Array.from({ length: LEVELS }, (_, l) => base.map((b) => {
      const k = l / (LEVELS - 1);
      return b.clone().map((col) => (Math.min(255, (col >> 16) * (0.24 + k * 0.8)) << 16) | (Math.min(255, ((col >> 8) & 255) * (0.27 + k * 0.62)) << 8) | Math.min(255, (col & 255) * (0.48 + k * 0.2))).canvas();
    }));
    return { speed: c.speed, lantern: !!c.lantern, slides: !!c.slides, half: c.half ?? 7, frames };
  });
}
