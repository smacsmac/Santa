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

/** Cast of passers-by: { speed, frames[level][frame] } with foot at y = 38. */
export function villagers() {
  const cast = [
    { speed: 0.32, draw: (f) => person({ coat: 0x384878, hat: 0xc83040, scarf: 0xd8a030, top: 'tophat', carry: 'gifts' }, f) },
    { speed: 0.26, draw: (f) => person({ coat: 0x8c3458, hat: 0xb85878, scarf: 0xe8e0d0, skirt: true, top: 'bonnet', carry: 'lantern' }, f), lantern: true },
    { speed: 0.62, draw: (f) => person({ coat: 0x3c8858, hat: 0xe04038, scarf: 0xf0c040, tall: 0.74 }, f) },
    { speed: 0.66, draw: dog },
    { speed: 0.36, draw: (f) => person({ coat: 0x9c5828, hat: 0x3868a8, scarf: 0x48a068, tall: 0.95 }, f) },
  ];
  return cast.map((c) => {
    const base = Array.from({ length: FRAMES }, (_, f) => c.draw(f));
    const frames = Array.from({ length: LEVELS }, (_, l) => base.map((b) => {
      const k = l / (LEVELS - 1);
      return b.clone().map((col) => (Math.min(255, (col >> 16) * (0.24 + k * 0.8)) << 16) | (Math.min(255, ((col >> 8) & 255) * (0.27 + k * 0.62)) << 8) | Math.min(255, (col & 255) * (0.48 + k * 0.2))).canvas();
    }));
    return { speed: c.speed, lantern: !!c.lantern, frames };
  });
}
