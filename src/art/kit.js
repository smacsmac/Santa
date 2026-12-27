// A small drawing table: a buffer plus shorthand for shaded, outlined shapes.
import { Pix, Mask, curve, ramp, mix } from '../core/pix.js';
import { INK } from './palette.js';

export function studio(w, h, light = [-0.4, -0.75, 0.55]) {
  const p = new Pix(w, h), M = () => new Mask(w, h);
  return {
    p, M,
    /** Shade a mask as a rounded, outlined volume. */
    S: (m, colors, o = {}) => p.shade(m, colors, { R: 4, light, dither: 0.3, outline: INK, ...o }),
    shape: (pts, seg) => M().poly(curve(pts, true, seg)),
    path: (pts) => curve(pts, false, 8),
  };
}
/** Three-tone ramp around one colour: cold shadow, warm light. */
export const tone = (c, n = 6) => ramp([mix(c, 0x0a0618, 0.68), c, mix(c, 0xffffff, 0.45)], n);
