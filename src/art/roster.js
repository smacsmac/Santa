// Slanted portrait panels for the character select screen.
import { Pix, Mask, curve, ramp, mix, bayer, clamp } from '../core/pix.js';
import { santaPortrait, princessPortrait, knightPortrait, PORTRAIT_W, PORTRAIT_H } from './portrait.js';
import { DYES } from './outfits.js';
import { arms } from './knight.js';
import { INK } from './palette.js';

export const PANEL = { w: 97, h: 210, skew: 28 }; // horizontal pitch, height, lean
export const PANEL_BOX = { w: PANEL.w + PANEL.skew + 6, h: PANEL.h + 6 };

/** The three heroes still to come, as shapes in the dark. */
const SHADOWS = [
  // Reindeer: antlers and a long muzzle
  (m) => m.poly(curve([[42, 80], [66, 66], [90, 80], [88, 116], [82, 146], [66, 154], [50, 146], [44, 116]]))
    .poly(curve([[44, 84], [14, 82], [20, 98], [42, 102]])).poly(curve([[88, 84], [118, 82], [112, 98], [90, 102]]))
    .stroke(curve([[52, 74], [38, 50], [22, 38], [18, 10]], false), 4.4).stroke([[32, 45], [38, 18]], 3.6).stroke([[22, 36], [6, 26]], 3.2)
    .stroke(curve([[80, 74], [94, 50], [110, 38], [114, 10]], false), 4.4).stroke([[100, 45], [94, 18]], 3.6).stroke([[110, 36], [126, 26]], 3.2)
    .poly(curve([[14, 216, 1], [28, 176], [48, 138], [84, 138], [104, 176], [118, 216, 1]])),
  // Mrs Claus: high bun and broad collar
  (m) => m.ellipse(66, 36, 20, 17).ellipse(66, 82, 38, 38).poly(curve([[34, 80], [98, 80], [92, 122], [66, 136], [40, 122]]))
    .poly(curve([[6, 216, 1], [14, 164], [44, 138], [88, 138], [118, 164], [126, 216, 1]])).ellipse(32, 108, 5).ellipse(100, 108, 5),
  // Snowman: battered top hat
  (m) => m.ellipse(66, 100, 40, 38).ellipse(66, 196, 62, 62).poly([[22, 70], [108, 62], [110, 72], [24, 80]]).poly([[36, 72], [32, 18], [90, 12], [96, 66]])
    .poly([[66, 98], [22, 108], [66, 110]]),
];

export function panels() {
  const { w, h, skew } = PANEL, B = PANEL_BOX;
  const quad = (inset) => new Mask(B.w, B.h).poly([[3 + skew + inset * 0.9, 3 + inset], [3 + skew + w - inset * 1.1, 3 + inset], [3 + w - inset * 0.9, 3 + h - inset], [3 + inset * 1.1, 3 + h - inset]]);
  const inside = quad(3), frame = quad(0).sub(inside);
  const ox = Math.round((B.w - PORTRAIT_W) / 2), oy = B.h - PORTRAIT_H - 1;
  const paint = (figure, bg, lines) => {
    const p = new Pix(B.w, B.h);
    p.fill(inside, (x, y) => {
      const a = Math.atan2(y - 92, x - B.w / 2), d = Math.hypot(x - B.w / 2, y - 92);
      const ray = Math.sin(a * 22 + Math.sin(a * 5) * 3) > 0.35 && d > 34;
      const t = clamp(Math.floor((y / B.h) * 14 + bayer(x, y)) / 14);
      return ray ? mix(mix(bg[0], bg[1], t), lines, 0.4) : mix(bg[0], bg[1], t);
    });
    for (let y = 0; y < figure.h; y++) for (let x = 0; x < figure.w; x++)
      if (inside.get(x + ox, y + oy)) { const c = figure.get(x, y); if (c >= 0) p.set(x + ox, y + oy, c); }
    return p;
  };
  const border = (c, hi) => new Pix(B.w, B.h).fill(quad(0).grow(1).sub(inside), INK).fill(frame, (x, y) => (frame.get(x - 1, y) && frame.get(x, y - 1) ? c : hi)).canvas();
  // Every hero in their usual clothes, and dressed for when somebody else had the same idea
  const cast = [santaPortrait(), princessPortrait(), knightPortrait()], walls = [[[0x0c3440, 0x2c8060], 0xf8d878, [0x44102c, 0xb03c40], 0xffe0a0], [[0x281040, 0x9c3c8c], 0xffd0f0, [0x101c4c, 0x2c6cac], 0xc8f0ff], [[0x3c1c10, 0xb86c28], 0xffe890, [0x101840, 0x4858b8], 0xd0e0ff]];
  const faces = cast.map((p, i) => paint(p, walls[i][0], walls[i][1]).canvas()), others = cast.map((p, i) => paint(DYES[['santa', 'princess', 'knight'][i]](p.clone()), walls[i][2], walls[i][3]).canvas());
  const outline = (p) => (m) => { for (let i = 0; i < m.a.length; i++) m.a[i] = p.d[i * 4 + 3] ? 1 : 0; return m; }; // these two as well, until they are found
  const locked = [outline(cast[1]), outline(cast[2]), ...SHADOWS].map((draw) => {
    const f = new Pix(PORTRAIT_W, PORTRAIT_H), m = draw(new Mask(PORTRAIT_W, PORTRAIT_H));
    f.shade(m, ramp([0x05050e, 0x0a0a1a, 0x101228], 4), { R: 14, light: [-0.6, -0.6, 0.4], dither: 0.8, outline: 0x05040c, rim: { dir: [-0.8, -0.5], color: 0x4858a8, w: 2, k: 0.55, a: 0.8 } });
    return paint(f, [0x10102c, 0x1c1c48], 0x2c3068).canvas();
  });
  // Padlock
  const L = new Pix(20, 24), M = () => new Mask(20, 24);
  L.shade(M().stroke(curve([[5, 12], [5, 7], [10, 3], [15, 7], [15, 12]], false), 1.8), ramp([0x303858, 0x8090b8, 0xe0ecff], 6), { R: 2, outline: INK });
  L.shade(M().rect(2, 11, 16, 11), ramp([0x6c3810, 0xd08820, 0xffe070], 7), { R: 4, outline: INK });
  L.rect(9, 14, 2, 5, INK).rect(8, 14, 4, 2, INK);
  return {
    faces, others, arms: arms(), dark: [null, ...locked], lock: L.canvas(), shape: quad(0),
    borders: { idle: border(0x3c4478, 0x6c78b0), blink: [border(0xf02838, 0xff9080), border(0xffc020, 0xfff0a0), border(0xffffff, 0xffffff), border(0xffc020, 0xfff0a0)], cool: [border(0x2868f0, 0x90c0ff), border(0x30d8e8, 0xc0ffff), border(0xffffff, 0xffffff), border(0x30d8e8, 0xc0ffff)] },
    white: new Pix(B.w, B.h).fill(inside, 0xffffff).canvas(),
  };
}
