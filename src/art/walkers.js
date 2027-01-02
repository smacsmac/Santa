// Everybody seen from above and a little in front, the way old role-playing games
// did it: five directions (whatever looks left is a mirror image), a few steps, two
// poses for tools. Measured from the feet: x to the right, y up is negative.
// d: towards us, u: away from us, s: to the right, f: half way between d and s, b: half
// way between u and s.
import { Pix, Mask, curve, ramp } from '../core/pix.js';
import { INK, FUR, BEARD, STEEL, LEATHER, BLACK } from './palette.js';
import { CRIMSON, PEACH, MINT, ROSE, GOLD, HAIR, GOWN, pen, santaHead, princessHead } from './chibi.js';
import { TUNIC, BLOND, knightHead, shield } from './knight.js';
import { GRAPE, MOSS, HONEY, RAVEN, SILVER, WRAPS, DUSK, RUNE, elfHead } from './elf.js';
import { DYES } from './outfits.js';

export const WALKER = { w: 36, h: 46, cx: 18, foot: 43 };
const DARK = 0x1c1020, BLUSH = 0xf88c94, IVORY = ramp([0x5c5470, 0xa8a0ac, 0xe8e0d4, 0xffffff], 8), HIDE = ramp([0x24140c, 0x5c3418, 0x94582c, 0xc88848, 0xf0c080], 8);
const BEAR = ramp([0x6c6c98, 0xa8acd0, 0xdce0f0, 0xf6f6fc, 0xffffff, 0xffffff], 9), HELMET = ramp([0x8c4c10, 0xd88818, 0xf8c030, 0xffe878, 0xfffce0], 8);

/** A drawing table whose origin is between the feet. k: everything on it comes out larger or smaller. */
export function stand(w = WALKER.w, h = WALKER.h, cx = WALKER.cx, foot = WALKER.foot, k = 1) {
  const q = pen(w, h), at = ([x, y, z]) => (z ? [cx + x * k, foot + y * k, 1] : [cx + x * k, foot + y * k]), size = (n) => (k === 1 ? n : Math.max(1, Math.round(n * k)));
  return {
    p: q.p, q, at, cx, foot, k,
    blob: (x, y, rx, ry, col, o) => q.S(q.M().ellipse(cx + x * k, foot + y * k, rx * k, ry * k, o?.rot ?? 0), col, { ...o, R: (o?.R ?? Math.min(rx, ry)) * k }),
    form: (pts, col, o) => q.S(q.shape(pts.map(at), 6), col, { ...o, R: (o?.R ?? 5) * k }),
    limb: (a, b, r, col, o) => q.S(q.M().capsule(...at(a), r * k, ...at(b), (o?.r1 ?? r) * k), col, { ...o, R: (o?.R ?? r) * k }),
    band: (pts, r, col, o) => q.S(q.M().stroke(q.path(pts.map(at)), r * k), col, { ...o, R: (o?.R ?? 2.5) * k }),
    dot: (x, y, w2, h2, c) => { const a = size(w2), b = size(h2); q.p.rect(Math.round(cx + x * k - a / 2), Math.round(foot + y * k - b / 2), a, b, c); },
  };
}
/** Two bright eyes; `at` lists their middles. */
function look(d, spots, face, color) {
  for (const [x, y, w = 3, h = 5] of spots) {
    if (face === 'blink') { d.dot(x, y + 1, w + 1, 1, DARK); continue; }
    if (face === 'joy') { d.dot(x, y - 0.5, w, 1, DARK); d.dot(x - 1.5, y + 0.6, 1, 1, DARK); d.dot(x + 1.5, y + 0.6, 1, 1, DARK); continue; }
    const X = Math.round(d.cx + x * d.k - w / 2), Y = Math.round(d.foot + y * d.k - h / 2);
    d.q.p.rect(X, Y, w, h, DARK);
    if (color) d.q.p.rect(X, Y + h - 2, w, 1, color);
    d.q.p.rect(X + (w > 2 ? 1 : 0), Y + 1, 1, h > 5 ? 2 : 1, 0xffffff);
    if (w > 2) d.q.p.set(X + w - 1, Y + h - (color ? 3 : 2), color ? 0xffffff : 0x8890b8);
  }
}

/** A mouth: a small line, a smile that goes up at both ends, or laughing out loud. side: seen from there, it has only one end. */
function mouth(d, x, y, w, face, c, side = false) {
  const X = Math.round(d.cx + x - w / 2), Y = Math.round(d.foot + y - 0.5), { p } = d.q;
  if (face === 'joy' || face === 'laugh') { p.rect(X - 1, Y - 1, w + 2, 1, DARK).rect(X, Y, w, 2, 0xd83850).rect(X + 1, Y + 1, Math.max(1, w - 2), 1, 0xff98a0).rect(X, Y - 1, w, 1, 0xffffff); return; }
  if (face !== 'smile' && face !== 'blink') { p.rect(X, Y, w, 1, c); return; }
  const W = Math.max(3, w), x0 = Math.round(d.cx + x - W / 2), ink = 0x6c1430; // wide enough to be seen from the other side of a field
  p.rect(x0, Y - 1, W, 1, 0xf87888).rect(x0, Y, W, 1, ink).set(x0 - 1, Y - 1, ink); if (!side) p.set(x0 + W, Y - 1, ink);
}

// --- What each of them wears -----------------------------------------------------------------------------
const WEAR = {
  santa: { coat: CRIMSON, sleeve: CRIMSON, leg: CRIMSON, boot: BLACK, glove: MINT, body: MINT, tip: CRIMSON },
  princess: { coat: GOWN, sleeve: GOWN, leg: PEACH, boot: ROSE, glove: PEACH, body: ROSE, tip: GOWN, gown: true },
  knight: { coat: TUNIC, sleeve: IVORY, leg: IVORY, boot: HIDE, glove: LEATHER, body: IVORY, tip: TUNIC },
  elf: { coat: MOSS, sleeve: HONEY, leg: DUSK, boot: GRAPE, glove: WRAPS }, // nothing on her back: she jumps
};
const HEAD = {
  santa(d, dir, y, face, sway) {
    if (dir === 'f') {
      d.band([[-4, y - 12], [-10.4, y - 9.6 - sway], [-12.8, y - 2.4 - sway]], 2.8, CRIMSON, { bias: -0.08 }); d.blob(-12.8, y + 0.4 - sway, 2.9, 2.9, FUR);
      d.blob(1.6, y + 1, 9.2, 7.6, PEACH, { R: 7, bias: 0.12 });
      d.form([[-8.8, y - 1], [-9.2, y + 5], [-4.4, y + 9.4], [1.6, y + 11], [7.4, y + 9.6], [11.4, y + 4.4], [10.8, y - 1], [9, y + 3.4], [5.6, y + 4], [3.2, y + 3.2], [0.4, y + 4.2], [-5, y + 3.4]], BEARD, { R: 5, bias: 0.06 });
      mouth(d, 3.4, y + 7.4, 4, face, 0x9c2038); d.dot(-4.6, y + 3.6, 2, 1, BLUSH); d.dot(8.6, y + 3.6, 2, 1, BLUSH);
      d.dot(3.4, y + 3, 3, 2, 0xff8c94); d.dot(3.4, y + 4, 3, 1, 0xd86070);
      look(d, [[-1.4, y + 0.6], [6.8, y + 0.6]], face);
      d.form([[-9.2, y - 5], [-8.6, y - 10.4], [-2.6, y - 15], [4.8, y - 14], [10, y - 8.6], [11, y - 5]], CRIMSON, { R: 8 });
      d.band([[-9.2, y - 4.2], [1, y - 6.4], [11, y - 4.5]], 2.2, FUR); d.dot(0, y - 10.6, 3, 1, 0xffd848); d.dot(0, y - 10.6, 1, 3, 0xfff0a0);
      return;
    }
    if (dir === 'b') {
      d.blob(6.4, y + 1.6, 5, 5, PEACH, { R: 5, bias: 0.08 }); d.dot(9.4, y + 3.4, 2, 1, BLUSH);
      d.form([[-9.4, y - 1], [-9, y + 5], [-4, y + 8.6], [1.6, y + 9.6], [8, y + 8.8], [11.6, y + 4.4], [8.4, y + 4.6], [6, y + 3], [5.4, y - 1]], BEARD, { bias: -0.03 });
      d.form([[-10, y - 1], [-9.2, y - 9], [-2.4, y - 14], [5.6, y - 12.6], [10.4, y - 6], [10.8, y - 1.6]], CRIMSON, { R: 8 });
      d.band([[-10.4, y], [0, y + 1], [10.6, y - 1.8]], 2.3, FUR);
      d.band([[-1, y - 12], [-7.6, y - 8], [-10 + sway, y - 0.6]], 2.7, CRIMSON, { bias: 0.02 }); d.blob(-10 + sway, y + 2.2, 2.8, 2.8, FUR);
      return;
    }
    if (dir === 'u') {
      d.form([[-9.6, y - 1], [-9, y + 5], [-4, y + 8.6], [0, y + 9.4], [4, y + 8.6], [9, y + 5], [9.6, y - 1]], BEARD, { bias: -0.05 });
      d.form([[-10, y - 1], [-9, y - 9], [-2, y - 14], [6, y - 12], [10, y - 5], [10, y - 1]], CRIMSON, { R: 8 });
      d.band([[5, y - 11], [9, y - 5], [9.4 + sway, y + 1]], 2.6, CRIMSON); d.blob(9.4 + sway, y + 3.4, 2.8, 2.8, FUR);
      d.band([[-10.4, y], [0, y + 1.6], [10.4, y]], 2.3, FUR);
      return;
    }
    const s = dir === 's' ? 2.6 : 0;
    if (s) { d.band([[-3, y - 11], [-10, y - 9 - sway], [-13, y - 2 - sway]], 2.8, CRIMSON, { bias: -0.08 }); d.blob(-13, y + 0.6 - sway, 2.9, 2.9, FUR); }
    d.blob(s, y + 1, 9, 7.6, PEACH, { R: 7, bias: 0.12 });
    d.form(s ? [[-7, y - 1], [-7.6, y + 5], [-3, y + 9.6], [4, y + 11], [10, y + 8.6], [12.4, y + 3], [9, y + 4], [5, y + 3.4], [0, y + 5], [-4, y + 3]] : [[-9.6, y - 1], [-9.8, y + 5], [-5.4, y + 9.6], [0, y + 11], [5.4, y + 9.6], [9.8, y + 5], [9.6, y - 1], [6.8, y + 3.6], [2.6, y + 4], [0, y + 3.2], [-2.6, y + 4], [-6.8, y + 3.6]], BEARD, { R: 5, bias: 0.06 });
    mouth(d, s * 1.5 + (s ? 1.4 : 0), y + 7.4, s ? 3 : 4, face, 0x9c2038);
    d.dot(s - 6.8 + (s ? 1 : 0), y + 3.6, 2, 1, BLUSH); d.dot(s + 6.8, y + 3.6, 2, 1, BLUSH);
    d.dot(s ? 5.6 : 0, y + 3, 3, 2, 0xff8c94); d.dot(s ? 5.6 : 0, y + 4, 3, 1, 0xd86070);
    look(d, s ? [[1.8, y + 0.6], [9, y + 0.6, 2]] : [[-4, y + 0.6], [4, y + 0.6]], face);
    d.form(s ? [[-7.6, y - 5], [-7.4, y - 10], [-1, y - 15], [6, y - 13], [11, y - 6], [11.4, y - 5]] : [[-10, y - 5], [-9, y - 10.6], [-3, y - 15], [4, y - 14.4], [9, y - 10], [10, y - 5]], CRIMSON, { R: 8 });
    if (!s) { d.band([[5, y - 12], [10, y - 8], [12 + sway * 0.5, y - 1.6]], 2.6, CRIMSON); d.blob(12 + sway * 0.5, y + 1, 2.8, 2.8, FUR); }
    d.band(s ? [[-7.6, y - 4], [1, y - 6.4], [11.6, y - 4.6]] : [[-10, y - 4.4], [0, y - 6.4], [10, y - 4.4]], 2.2, FUR);
    d.dot(s ? 2 : -3, y - 10.6, 3, 1, 0xffd848); d.dot(s ? 2 : -3, y - 10.6, 1, 3, 0xfff0a0);
  },
  princess(d, dir, y, face, sway) {
    const crown = (x) => { d.form([[x - 5, y - 8, 1], [x - 6, y - 13, 1], [x - 2.4, y - 10.6, 1], [x, y - 15, 1], [x + 2.4, y - 10.6, 1], [x + 6, y - 13, 1], [x + 5, y - 8, 1]], GOLD, { R: 3 }); d.dot(x, y - 10, 2, 2, 0xf470b0); };
    const plait = (pts) => { for (const [i, [x, v]] of pts.entries()) d.blob(x, v, 3.1 - i * 0.25, 2.5, HAIR, { bias: i % 2 ? -0.06 : 0.04 }); const [x, v] = pts.at(-1); d.blob(x - 2, v + 2, 1.9, 1.5, ROSE); d.blob(x + 2, v + 2, 1.9, 1.5, ROSE); };
    if (dir === 'f') {
      plait([[-8.8, y + 5.6], [-10.2 - sway * 0.7, y + 9.4], [-10.4 - sway * 1.6, y + 13.4]]);
      d.blob(0, y - 0.6, 10.6, 9.8, HAIR, { R: 9, bias: -0.04 });
      d.blob(1.5, y + 1.6, 8.3, 6.8, PEACH, { R: 6, bias: 0.13 });
      d.dot(-3.8, y + 4.6, 3, 1, BLUSH); d.dot(7.8, y + 4.6, 2, 1, BLUSH);
      look(d, [[-1.4, y + 2], [6, y + 2]], face, 0x48b880); mouth(d, 3, y + 5.8, 2, face, 0xc04058);
      d.form([[-9.8, y + 5.6], [-10.4, y - 4], [-4.6, y - 9.6], [3.6, y - 9.6], [10, y - 4.6], [10.6, y + 2], [8.8, y - 1.8], [6.4, y - 3.8], [0.6, y - 4.6], [-4.6, y - 2], [-6.6, y + 2], [-7, y + 6.4]], HAIR, { R: 5, bias: 0.05 });
      crown(0.7); return;
    }
    if (dir === 'b') {
      d.blob(6.6, y + 2, 4.6, 5, PEACH, { R: 5, bias: 0.08 }); d.dot(9.4, y + 4, 2, 1, BLUSH);
      d.form([[-10.4, y], [-8.6, y - 6.6], [-3, y - 9.8], [4, y - 9.6], [9.6, y - 5.4], [10.6, y - 1], [8, y - 0.4], [6.8, y + 3], [6.6, y + 8.4], [0, y + 10], [-7, y + 8]], HAIR, { R: 9 });
      d.q.p.path([d.at([-2, y - 7]), d.at([-3.6, y]), d.at([-3, y + 7])].map((v) => v.map(Math.round)), HAIR[2]);
      plait([[-3.4 + sway * 0.3, y + 9], [-4 + sway * 0.6, y + 12.6], [-4.2 + sway, y + 16]]); crown(0.6); return;
    }
    if (dir === 'u') { d.blob(0, y, 10.4, 10, HAIR, { R: 9 }); d.q.p.path([d.at([0, y - 7]), d.at([0, y + 7])].map((v) => v.map(Math.round)), HAIR[2]); plait([[sway * 0.3, y + 9], [sway * 0.6, y + 12.6], [sway, y + 16]]); crown(0); return; }
    const s = dir === 's' ? 2.4 : 0;
    if (s) plait([[-8, y + 5], [-10 - sway, y + 9], [-10.6 - sway * 2, y + 13]]);
    d.blob(s ? 0 : 0, y - 0.6, 10.6, 9.8, HAIR, { R: 9, bias: -0.04 });
    if (!s) plait([[9, y + 6], [10 + sway * 0.4, y + 10], [10 + sway, y + 14]]);
    d.blob(s, y + 1.6, s ? 8 : 8.2, 6.8, PEACH, { R: 6, bias: 0.13 });
    d.dot(s - 5.4 + (s ? 1 : 0), y + 4.6, 3, 1, BLUSH); d.dot(s + 5.6, y + 4.6, s ? 2 : 3, 1, BLUSH);
    look(d, s ? [[1.8, y + 2], [8.4, y + 2, 2]] : [[-3.8, y + 2], [3.8, y + 2]], face, 0x48b880);
    mouth(d, s ? 5.4 : 0, y + 5.8, 2, face, 0xc04058);
    d.form(s ? [[-9.4, y + 5], [-10, y - 4], [-4, y - 9.6], [4, y - 9], [10, y - 4], [10.4, y - 2], [6, y - 4], [0, y - 4.2], [-4, y - 1], [-5.8, y + 6]] : [[-10.4, y + 6], [-10.6, y - 4], [-5, y - 9.6], [3, y - 10], [10, y - 5], [10.6, y + 5], [8.8, y + 2], [7, y - 3], [1, y - 5], [-5, y - 3.2], [-7.8, y + 2], [-8.4, y + 7]], HAIR, { R: 5, bias: 0.05 });
    crown(s ? 1 : 0);
  },
  knight(d, dir, y, face, sway) {
    if (dir === 'f') {
      d.band([[-3.6, y - 11.6], [-10, y - 9.6 - sway], [-13.4, y - 1.4 - sway * 1.7]], 3, TUNIC, { bias: -0.1 });
      d.blob(1.5, y + 1.4, 8.5, 7, PEACH, { R: 6, bias: 0.13 });
      d.dot(-4, y + 4.4, 2, 1, BLUSH); d.dot(8, y + 4.4, 2, 1, BLUSH);
      look(d, [[-1.4, y + 2.4], [6, y + 2.4]], face, 0x5898e0); mouth(d, 3, y + 5.8, 3, face, 0xa83848);
      d.form([[-9, y + 6, 1], [-9.4, y - 4], [1, y - 8], [10.4, y - 4.4], [10.6, y + 3, 1], [8.6, y - 1.4], [6, y - 3.4], [4.2, y - 1.2, 1], [1, y - 3.8], [-1.8, y - 1, 1], [-4.8, y - 1.6], [-6.4, y + 5.4, 1]], BLOND, { R: 4, bias: 0.05 });
      d.form([[-9.6, y - 4.2], [-8.6, y - 10.4], [-1, y - 14.6], [6.6, y - 12.4], [10.8, y - 4.8], [1, y - 7.2]], TUNIC, { R: 7 });
      d.band([[-9.6, y - 4.8], [0.6, y - 7.6], [10.8, y - 4.9]], 1.6, TUNIC, { bias: 0.16 });
      d.form([[-3.4, y - 7.6], [-6.4, y - 12.6], [-5.6, y - 17, 1], [-1.4, y - 12.6], [0, y - 8]], CRIMSON, { R: 3 }); d.dot(-1.6, y - 7, 2, 2, 0xffe060);
      return;
    }
    if (dir === 'b') {
      d.blob(6.6, y + 1.6, 4.8, 5, PEACH, { R: 5, bias: 0.08 }); d.dot(9.4, y + 3.8, 2, 1, BLUSH);
      d.form([[-9.2, y - 2], [-9.6, y + 5, 1], [-5.4, y + 4.8], [-3.6, y + 8.2, 1], [-0.6, y + 5.6], [2, y + 8, 1], [4, y + 4.8], [7, y + 6, 1], [7.4, y - 1], [10.4, y + 0.6, 1], [9, y - 4]], BLOND, { R: 5 });
      d.form([[-10, y], [-9.2, y - 9], [-0.6, y - 13.8], [7.6, y - 10.4], [10.6, y - 2.4]], TUNIC, { R: 8 });
      d.band([[0, y - 12], [-6, y - 8], [-8.4 + sway, y + 3.4]], 3, TUNIC, { bias: -0.02 }); d.band([[-10, y], [0, y + 0.8], [10.4, y - 2]], 1.8, TUNIC, { bias: 0.16 });
      return;
    }
    if (dir === 'u') {
      d.form([[-9, y - 2], [-9.6, y + 5, 1], [-5, y + 4.6], [-3, y + 8, 1], [0, y + 5.6], [3, y + 8, 1], [5, y + 4.6], [9.6, y + 5, 1], [9, y - 2]], BLOND, { R: 5 });
      d.form([[-10, y], [-9, y - 9], [0, y - 13.6], [9, y - 9], [10, y]], TUNIC, { R: 8 });
      d.band([[1, y - 12], [3, y - 6], [4 + sway, y + 4]], 3, TUNIC, { bias: -0.06 }); d.band([[-10, y], [0, y + 1.4], [10, y]], 1.8, TUNIC, { bias: 0.16 });
      return;
    }
    const s = dir === 's' ? 2.4 : 0;
    if (s) { d.band([[-3, y - 11], [-10, y - 9 - sway], [-14, y - 1 - sway * 2]], 3, TUNIC, { bias: -0.1 }); d.form([[-6, y - 3], [-9.6, y + 1], [-9, y + 6, 1], [-5, y + 5], [-2, y + 2]], BLOND, { R: 4, bias: -0.06 }); }
    d.blob(s, y + 1.4, 8.4, 7, PEACH, { R: 6, bias: 0.13 });
    d.dot(s - 5.6 + (s ? 1 : 0), y + 4.4, 2, 1, BLUSH); d.dot(s + 5.8, y + 4.4, 2, 1, BLUSH);
    look(d, s ? [[1.8, y + 2.4], [8.4, y + 2.4, 2]] : [[-3.8, y + 2.4], [3.8, y + 2.4]], face, 0x5898e0);
    mouth(d, s ? 5.4 : 0, y + 5.8, 3, face, 0xa83848);
    d.form(s ? [[-7, y + 4, 1], [-8, y - 5], [2, y - 8], [10.6, y - 5], [11, y - 1, 1], [8, y - 3.6], [6, y - 1.6, 1], [3, y - 3.8], [0, y - 0.8, 1], [-2.6, y - 2.4], [-4.6, y + 5, 1]] : [[-9.8, y + 6, 1], [-10, y - 4], [0, y - 8], [10, y - 4], [9.8, y + 6, 1], [7.6, y - 0.6], [4, y - 3], [2, y - 1.2, 1], [-1, y - 3.6], [-4, y - 1.2, 1], [-7.6, y - 0.8]], BLOND, { R: 4, bias: 0.05 });
    d.form(s ? [[-8.4, y - 4], [-8, y - 10], [-1, y - 14.6], [6, y - 12.6], [11, y - 5], [2, y - 7]] : [[-10.2, y - 4.4], [-9, y - 10.4], [-1, y - 14.6], [7, y - 12], [10.2, y - 4.4], [0, y - 7.4]], TUNIC, { R: 7 });
    if (!s) d.band([[4, y - 12], [10, y - 10], [13 + sway * 0.6, y - 3]], 2.6, TUNIC, { bias: -0.08 });
    d.band(s ? [[-8.4, y - 4.6], [1, y - 7.6], [11, y - 5]] : [[-10.2, y - 4.8], [0, y - 7.6], [10.2, y - 4.8]], 1.6, TUNIC, { bias: 0.16 });
    d.form(s ? [[3, y - 8], [5, y - 13], [10, y - 17, 1], [10, y - 11], [7, y - 7]] : [[-6, y - 7], [-10, y - 12], [-10, y - 17, 1], [-5, y - 13], [-3, y - 8]], CRIMSON, { R: 3 });
    d.dot(s ? 4.6 : -5, y - 7, 2, 2, 0xffe060);
  },
  elf(d, dir, y, face, sway) {
    const plait = (pts) => { for (const [i, [x, v]] of pts.entries()) d.blob(x, v, 3 - i * 0.25, 2.4, i === 1 ? SILVER : RAVEN, { bias: 0.06 }); const [x, v] = pts.at(-1); d.dot(x, v + 2.4, 3, 2, 0xe03848); d.dot(x, v + 4.4, 2, 3, 0xb01c34); };
    const ear = (x, v, s, o) => d.form([[x, v - 2], [x + s * 7.6, v - 5 - sway, 1], [x + s * 5.4, v - 0.6], [x + s, v + 3]], HONEY, { R: 2, ...o });
    const hat = (pts, brim) => { d.form(pts, GRAPE, { R: 8 }); d.band(brim, 2, HIDE, { bias: 0.06 }); }, patch = (x, v) => { d.dot(x, v, 4, 4, 0x648038); d.dot(x - 1, v - 1, 2, 1, 0x9cb04c); };
    const petal = (x, v) => { d.dot(x, v, 3, 1, 0xfc98b8); d.dot(x, v, 1, 3, 0xfc98b8); d.dot(x, v, 1, 1, 0xffe060); }, lock = (x, v) => d.limb([x, v - 3], [x - 0.6, v + 2], 1.3, SILVER, { w: 0 });
    const lines = (x, v) => { for (const i of [0, 1, 2]) d.q.p.rect(Math.round(d.cx + x + i * 2), Math.round(d.foot + v + (i === 1 ? 1 : 0)), 1, 2, RUNE); }, cover = (x, v, w = 5) => { d.dot(x, v, w, 5, 0x2c1a18); d.dot(x - 0.5, v - 1, w - 2, 1, 0x6c4830); };
    if (dir === 'f') {
      plait([[-8.6, y + 6], [-10 - sway * 0.7, y + 9.6], [-10.2 - sway * 1.6, y + 13.4]]);
      d.band([[-4, y - 12], [-10.4, y - 10 - sway], [-13, y - 3 - sway]], 2.6, GRAPE, { bias: -0.08 }); d.blob(-13, y - 0.6 - sway, 2.2, 2.2, GOLD); ear(-7, y + 2, -1);
      d.blob(1.5, y + 1.4, 8.5, 7, HONEY, { R: 6, bias: 0.1 }); look(d, [[-1.4, y + 2]], face, 0x9c5c30); d.q.p.path([d.at([-5, y - 3]), d.at([9, y + 1])].map((v) => v.map(Math.round)), 0x2c1a18); cover(6, y + 1.6); lines(-4, y + 5); mouth(d, 3.4, y + 6.2, 3, face, 0xc04050);
      d.form([[-7.4, y + 3, 1], [-8.4, y - 4], [1, y - 7], [9.6, y - 4], [9.4, y - 1, 1], [4, y - 3], [-2, y - 2.6], [-5, y + 0.6]], RAVEN, { R: 3, bias: 0.04 });
      hat([[-9.4, y - 4], [-8.6, y - 10.4], [-1, y - 14.6], [6.6, y - 12.4], [10.8, y - 4.8], [1, y - 7.2]], [[-9.6, y - 4.6], [0.6, y - 7], [10.8, y - 4.7]]); patch(4.6, y - 10.4); petal(-3, y - 6.6); lock(-6.6, y); return;
    }
    if (dir === 'b') {
      ear(8.6, y + 2, 1); d.blob(6.6, y + 1.6, 4.8, 5, HONEY, { R: 5, bias: 0.06 }); d.form([[-9.4, y - 2], [-9, y + 5], [-3, y + 8.6], [4, y + 7.6], [7, y + 4], [7.6, y - 1]], RAVEN, { R: 6 });
      plait([[-3 + sway * 0.3, y + 9], [-3.6 + sway * 0.6, y + 12.6], [-3.8 + sway, y + 16]]);
      hat([[-10, y], [-9.2, y - 9], [-0.6, y - 13.8], [7.6, y - 10.4], [10.6, y - 2.4]], [[-10, y], [0, y + 0.8], [10.4, y - 2]]); d.band([[0, y - 12], [-7, y - 8.6], [-9.4 + sway, y - 1]], 2.6, GRAPE, { bias: -0.02 }); d.blob(-9.4 + sway, y + 1.6, 2.2, 2.2, GOLD); return;
    }
    if (dir === 'u') {
      ear(-9, y + 2, -1); ear(9, y + 2, 1); d.form([[-9.4, y - 2], [-9, y + 5], [0, y + 9], [9, y + 5], [9.4, y - 2]], RAVEN, { R: 7 }); plait([[sway * 0.3, y + 9], [sway * 0.6, y + 12.6], [sway, y + 16]]);
      hat([[-10, y], [-9, y - 9], [0, y - 13.6], [9, y - 9], [10, y]], [[-10, y], [0, y + 1.4], [10, y]]); d.band([[3, y - 11.6], [8, y - 6], [9 + sway, y + 1]], 2.5, GRAPE, { bias: -0.06 }); d.blob(9 + sway, y + 3.4, 2.2, 2.2, GOLD); return;
    }
    const s = dir === 's' ? 2.4 : 0;
    if (s) { plait([[-7.4, y + 6], [-9.6 - sway, y + 9.6], [-10 - sway * 2, y + 13.4]]); d.band([[-3, y - 11], [-10, y - 9.6 - sway], [-13.4, y - 3 - sway]], 2.6, GRAPE, { bias: -0.08 }); d.blob(-13.4, y - 0.4 - sway, 2.2, 2.2, GOLD); } else { ear(-8, y + 2, -1); ear(8, y + 2, 1); plait([[-8.6, y + 7], [-9.6 - sway * 0.4, y + 10.6], [-9.6 - sway, y + 14]]); }
    d.blob(s, y + 1.4, 8.4, 7, HONEY, { R: 6, bias: 0.1 }); if (s) ear(-4, y + 2.4, -1, { bias: 0.06 });
    look(d, s ? [[1.8, y + 2]] : [[-3.8, y + 2]], face, 0x9c5c30); d.q.p.path((s ? [d.at([-3, y - 3]), d.at([10, y + 0.6])] : [d.at([-7, y - 3]), d.at([8, y + 1.4])]).map((v) => v.map(Math.round)), 0x2c1a18); cover(s ? 8.4 : 3.8, y + 1.6, s ? 4 : 5); lines(s ? -1.4 : -6.6, y + 5); mouth(d, s ? 5.4 : 0, y + 6.2, 3, face, 0xc04050);
    d.form(s ? [[-5.4, y + 2, 1], [-7.6, y - 4], [1, y - 7], [10.6, y - 4], [10.8, y - 1, 1], [5, y - 3], [0, y - 2.4], [-3, y + 0.4]] : [[-9.4, y + 3, 1], [-9.6, y - 4], [0, y - 7], [9.6, y - 4], [9.4, y + 3, 1], [7, y - 2.6], [0, y - 3], [-5, y - 2]], RAVEN, { R: 3, bias: 0.04 });
    hat(s ? [[-8.4, y - 4], [-8, y - 10], [-1, y - 14.6], [6, y - 12.6], [11, y - 5], [2, y - 7]] : [[-10.2, y - 4.4], [-9, y - 10.4], [-1, y - 14.6], [7, y - 12], [10.2, y - 4.4], [0, y - 7.4]], s ? [[-8.4, y - 4.6], [1, y - 7.4], [11, y - 4.9]] : [[-10.2, y - 4.8], [0, y - 7.4], [10.2, y - 4.8]]); patch(s ? 4.6 : 4.4, y - 10.4); petal(s ? -2 : -5, y - 6.6); lock(s ? -5 : -8, y + (s ? 0 : 1));
    if (!s) { d.band([[5, y - 12.4], [10, y - 9], [12 + sway * 0.5, y - 3]], 2.5, GRAPE, { bias: -0.06 }); d.blob(12 + sway * 0.5, y - 0.6, 2.2, 2.2, GOLD); }
  },
};

/** Half of a jetpack. */
function tank(d, w, x, b, k = 1) { if (!w.body) return; d.limb([x, -20 + b], [x, -10 + b], 2.7 * k, w.body, { bias: 0.02 }); d.form([[x - 3, -19.6 + b, 1], [x - 2, -23.4 + b], [x, -25.4 + b], [x + 2, -23.4 + b], [x + 3, -19.6 + b, 1]], w.tip, { R: 3 }); d.dot(x, -7 + b, 4, 3, 0x3c4868); d.dot(x, -7.6 + b, 4, 1, 0x94a8c4); }
/** The two views in between: f shows the face, b the back. `m` is where the nearer arm and leg are: on the left in f, on the right in b. */
function slanted(kind, dir, { step, face, air, ride }) {
  const d = stand(), w = WEAR[kind], b = step ? -1 : 0, front = dir === 'f', m = front ? -1 : 1, fall = front ? 0.45 : -0.45, sway = step * 1.2 + (air ? 2 : 0), hand = (x, v) => d.blob(x, v, 2.1, 2.1, w.glove);
  const foot = (x, v, far) => { if (!w.gown) d.limb([x * 0.7, -10 + b], [x, v - 1.6], 2.3, w.leg, { bias: far ? -0.15 : -0.04 }); d.blob(x + 0.6, v, 3, 2.1, w.boot, { bias: far ? -0.12 : 0.02 }); };
  // A step takes a boot along the slant; k: how far
  const tread = (x, v, k, far) => foot(x + k * 0.85 - (air ? 1.6 : 0), v + k * fall * 0.8 - (k > 0.1 ? 0.8 : 0) + (air ? (far ? -1 : 0.4) : 0), far);
  const arm = (x, k, far) => { const X = air ? x * 1.32 : x + k * 0.85, V = -10 + b + (air ? -3 : k * fall * 0.7); d.limb([x * 0.72, -16 + b], [X, V - 1], 2.1, w.sleeve, { bias: far ? -0.12 : 0.04 }); hand(X, V); };
  if (!ride) tread(-m * 3, -2.8, -step * 3.4, true);
  if (front) tank(d, w, -7.4, b, 0.95);
  if (!ride) arm(-m * 7.6, step * 3, true);
  if (ride) { if (front) d.blob(9.6, -2.4, 2.4, 2.2, w.boot, { bias: -0.08 }); const x = m * 3; d.limb([x, -8], [x + m * 2.6 + 1, -4], 2.6, w.gown ? w.coat : w.leg, { bias: -0.02 }); d.limb([x + m * 2.6 + 1, -4], [x + m * 2.4 + 0.4, -0.4], 2.2, w.gown ? PEACH : w.leg); d.blob(x + m * 2.4 + 1.4, 0.4, 3, 2.1, w.boot); } else tread(m * 3.2, -1.6, step * 3.4);
  if (w.gown && ride) { d.form([[-4.2, -18], [4.2, -18], [6.4, -10], [6.6, -6], [0, -5], [-6.6, -6], [-6.4, -10]], w.coat, { R: 6 }); d.band([[-4.6, -12], [4.6, -12]], 1, GOLD); } else if (w.gown) {
    d.form([[-4.4, -18 + b], [4.2, -18 + b], [6.4, -10 + b], [8.6, -4], [0.6, -2.6], [-8.2, -4], [-6, -10 + b]], w.coat, { R: 7 }); d.band([[-8, -4], [0.6, -2.7], [8.4, -4]], 1.3, ROSE); d.band([[-4.8, -12 + b], [4.8, -12 + b]], 1, GOLD);
  } else {
    d.form([[-5, -18 + b], [5, -18 + b], [6.8, -7 + b], [-6.8, -7 + b]], w.coat, { R: 6 }); const clasp = 2.4;
    if (kind === 'santa') { d.band([[-6.8, -7 + b], [0, -6.4 + b], [6.8, -7 + b]], 1.7, FUR); d.dot(0, -11 + b, 12, 2, 0x201828); if (front) { d.dot(clasp, -11 + b, 4, 3, 0xffc838); d.dot(clasp, -11 + b, 2, 1, 0x7c4410); } } else { d.dot(0, -11 + b, 12, 2, 0xe09828); if (front) d.dot(clasp, -11 + b, 2, 3, 0xfff088); d.form([[-6.8, -8 + b, 1], [-7.4, -5 + b, 1], [-3.4, -3.8 + b, 1], [0.4, -5.5 + b, 1], [4, -3.8 + b, 1], [7.6, -5 + b, 1], [6.8, -8 + b, 1]], w.coat, { R: 3 }); }
  }
  if (!front) { if (kind === 'knight') { tank(d, w, -8, b, 0.8); shield(d.q, WALKER.cx - 1.6, WALKER.foot - 12 + b, 6, 6.6); } else { tank(d, w, -5.6, b); tank(d, w, 0.8, b); } }
  const near = () => { if (!ride) arm(m * 7.4, -step * 3); else if (front) { d.limb([-5, -16], [1.6, -10.8], 2.2, w.sleeve); hand(3.6, -10); } else { d.limb([5, -16], [8, -12.8], 2.2, w.sleeve); hand(9.6, -12); } };
  if (!front) near();
  HEAD[kind](d, dir, -25 + b, face, sway);
  if (front) near();
  return d.p;
}
/** One picture. pose: { step: -1, 0 or 1, arms: 'rest' | 'up' | 'use' | 'cheer', face, air, ride } */
function person(kind, dir, { step = 0, arms = 'rest', face = 'open', air = false, ride = false } = {}) {
  if (dir === 'f' || dir === 'b') return slanted(kind, dir, { step, face, air, ride });
  const d = stand(), w = WEAR[kind], b = step ? -1 : 0, side = dir === 's', y = -25 + b, sway = step * 1.2 + (air ? 2 : 0);
  const pack = (x, k) => tank(d, w, x, b, k);
  const hand = (x, v) => d.blob(x, v, 2.1, 2.1, w.glove);
  // Legs
  const foot = (x, v, far) => { if (!w.gown) d.limb([x * 0.85, -10 + b], [x, v - 1.6], 2.3, w.leg, { bias: far ? -0.16 : -0.04 }); d.blob(x + (side ? 0.9 : 0), v, side ? 3.2 : 2.7, 2.1, w.boot, { bias: far ? -0.14 : 0.02 }); };
  if (side && !ride) { const k = air ? -3 : step * 4; foot(-k + (air ? -1 : -0.4), air ? -3 : -2 - (step > 0 ? 1 : 0), true); }
  if (side) pack(-7.4);
  // The far arm of someone seen from the side
  if (side && arms === 'rest') d.limb([1.6, -16 + b], [3.4 - step * 3, -11 + b], 1.9, w.sleeve, { bias: -0.14 });
  // In the saddle: knees forward, or one boot on either side
  if (ride) { if (side) { d.limb([-0.6, -8], [4.6, -4.4], 2.6, w.gown ? w.coat : w.leg, { bias: -0.02 }); d.limb([4.6, -4.4], [3.4, 0.6], 2.2, w.gown ? PEACH : w.leg); d.blob(5, 1.6, 3.2, 2.1, w.boot); } else for (const s of [-1, 1]) { d.limb([s * 5, -8.6], [s * 10, -4.6], 2.6, w.gown ? w.coat : w.leg); d.blob(s * 11, -1.4, 2.6, 2.6, w.boot); } } else if (side) { const k = air ? -3 : step * 4; foot(k + (air ? -3 : 0.6), air ? -2.4 : -2 - (step < 0 ? 1 : 0)); } else { foot(-3.6, -2 - (step > 0 ? 2 : 0) + (air ? 1 : 0)); foot(3.6, -2 - (step < 0 ? 2 : 0) + (air ? 1 : 0)); }
  if (dir === 'd') for (const x of [-7.4, 7.4]) pack(x, 0.85);
  // Coat, tunic or gown
  if (w.gown && ride) {
    d.form(side ? [[-3.6, -18], [3.4, -18], [5, -10], [3.4, -6], [-5.4, -6], [-5, -10]] : [[-4.6, -18], [4.6, -18], [7.4, -10], [8.6, -6], [0, -5], [-8.6, -6], [-7.4, -10]], w.coat, { R: 6 }); d.band(side ? [[-3.6, -12], [4, -12]] : [[-5, -12], [5, -12]], 1, GOLD);
  } else if (w.gown) {
    d.form(side ? [[-3.6, -18 + b], [3.4, -18 + b], [5.4, -10 + b], [7.4, -4], [1, -2.8], [-6.6, -4], [-5, -10 + b]] : [[-4.6, -18 + b], [4.6, -18 + b], [6.6, -10 + b], [9, -4], [0, -2.6], [-9, -4], [-6.6, -10 + b]], w.coat, { R: 7 });
    d.band(side ? [[-6.6, -4], [1, -2.8], [7.4, -4]] : [[-8.8, -4], [0, -2.8], [8.8, -4]], 1.3, ROSE); d.band(side ? [[-3.6, -12 + b], [4, -12 + b]] : [[-5, -12 + b], [5, -12 + b]], 1, GOLD);
  } else {
    d.form(side ? [[-4, -18 + b], [4, -18 + b], [5.6, -7 + b], [-5.4, -7 + b]] : [[-5.4, -18 + b], [5.4, -18 + b], [7.4, -7 + b], [-7.4, -7 + b]], w.coat, { R: 6 });
    if (kind === 'santa') { d.band(side ? [[-5.6, -7 + b], [5.8, -7 + b]] : [[-7.4, -7 + b], [0, -6.4 + b], [7.4, -7 + b]], 1.7, FUR); d.dot(0, -11 + b, side ? 11 : 13, 2, 0x201828); if (dir !== 'u') { d.dot(side ? 3 : 0, -11 + b, 4, 3, 0xffc838); d.dot(side ? 3 : 0, -11 + b, 2, 1, 0x7c4410); } } else { d.dot(0, -11 + b, side ? 10 : 13, 2, 0xe09828); if (dir !== 'u') d.dot(side ? 3 : 0, -11 + b, 2, 3, 0xfff088); d.form(side ? [[-5.6, -8 + b, 1], [-6.4, -5 + b, 1], [-2, -4 + b, 1], [1, -5.6 + b, 1], [4, -4 + b, 1], [6.6, -5 + b, 1], [5.8, -8 + b, 1]] : [[-7.4, -8 + b, 1], [-8, -5 + b, 1], [-4, -3.6 + b, 1], [0, -5.4 + b, 1], [4, -3.6 + b, 1], [8, -5 + b, 1], [7.4, -8 + b, 1]], w.coat, { R: 3 }); }
  }
  if (dir === 'u') { if (kind === 'knight') { shield(d.q, WALKER.cx, WALKER.foot - 12 + b, 6.6, 6.6); } for (const x of [-3.4, 3.4]) if (kind !== 'knight') pack(x); else pack(x * 2.2, 0.8); }
  const above = dir === 'u' && arms !== 'rest' && arms !== 'high'; // hands in front of somebody seen from behind are hidden by the head
  const reach = () => {
    if (side) {
      if (arms === 'rest') { const k = air ? -4 : step * 3.4; d.limb([-0.6, -16 + b], [k, -10.6 + b], 2.1, w.sleeve, { bias: 0.04 }); hand(k, -9.6 + b); }
      else if (arms === 'up') { d.limb([0, -17 + b], [3, -25 + b], 2.2, w.sleeve); hand(4, -28 + b); }
      else { d.limb([0, -16 + b], [6, -13 + b], 2.2, w.sleeve); hand(8.6, -12.4 + b); }
      return;
    }
    for (const s of [-1, 1]) {
      if (arms === 'rest') { const v = -9.6 + b + (air ? -3 : s * step * 1.6), x = s * (air ? 11 : 8.2); d.limb([s * 6, -16 + b], [x, v - 1], 2.1, w.sleeve, { bias: s < 0 ? 0.04 : -0.04 }); hand(x, v); }
      else if (arms === 'cheer') { d.limb([s * 6, -16 + b], [s * 11, -24 + b], 2.1, w.sleeve); hand(s * 11.6, -26.6 + b); }
      else if (arms === 'high') { d.band([[s * 6, -17 + b], [s * 11, -25 + b], [s * 8, -34 + b], [s * 4, -38 + b]], 2, w.sleeve); hand(s * 2.4, -39.4 + b); } // both of them over the head
      else if (arms === 'up') { d.limb([s * 6, -17 + b], [s * 9, -24 + b], 2.1, w.sleeve); hand(s * 8, -28 + b); }
      else { d.limb([s * 6, -16 + b], [s * 3.6, -11 + b], 2.1, w.sleeve); hand(s * 2.2, -9.6 + b); }
    }
  };
  if (above || (!side && arms === 'cheer')) reach();
  HEAD[kind](d, dir, y, face, sway);
  if (!above && !(!side && arms === 'cheer')) reach();
  return d.p;
}

/** All the pictures of one hero: set.d.walk[i], set.s.use, ... */
const POSES = { stand: {}, a: { step: 1 }, b: { step: -1 }, up: { arms: 'up' }, high: { arms: 'high' }, use: { arms: 'use' }, fly: { air: true, face: 'smile' }, ride: { ride: true, arms: 'use', face: 'smile' } }, HAPPY = { smile: {}, a2: { step: 1 }, b2: { step: -1 } };
function album(kind) {
  const set = {};
  for (const dir of ['d', 'u', 's', 'f', 'b']) {
    set[dir] = Object.fromEntries(Object.entries(POSES).filter(([, o]) => !(dir === 'f' || dir === 'b') || !o.arms || o.ride).map(([k, o]) => [k, person(kind, dir, o)])); // tools only point in four directions
    if (dir !== 'u' && dir !== 'b') { set[dir].blink = person(kind, dir, { face: 'blink' }); for (const [k, o] of Object.entries(HAPPY)) set[dir][k] = person(kind, dir, { ...o, face: 'smile' }); set[dir].laugh = person(kind, dir, { face: 'laugh' }); } else Object.assign(set[dir], { smile: set[dir].stand, a2: set[dir].a, b2: set[dir].b }); // nobody sees a smile from behind
  }
  set.d.cheer = person(kind, 'd', { arms: 'cheer', face: 'joy' });
  return set;
}
const each = (set, fn) => Object.fromEntries(Object.entries(set).map(([d, v]) => [d, Object.fromEntries(Object.entries(v).map(([k, p]) => [k, fn(p)]))]));

// --- Nougat, the builder of Christmas Town ------------------------------------------------------------------
export const BIG = { w: 48, h: 58, cx: 24, foot: 54 };
function nougat({ step = 0, arms = 'rest', face = 'open' } = {}) {
  const d = stand(BIG.w, BIG.h, BIG.cx, BIG.foot, 0.78), b = step ? -1 : 0, y = -30 + b;
  for (const s of [-1, 1]) { d.limb([s * 5, -10], [s * 5.4, -4 - (s * step > 0 ? 2 : 0)], 4, BEAR); d.blob(s * 5.8, -2.6 - (s * step > 0 ? 2 : 0), 5, 3, BEAR, { bias: 0.04 }); }
  d.form([[-9, -24 + b], [9, -24 + b], [13.6, -12 + b], [10, -4 + b], [0, -3 + b], [-10, -4 + b], [-13.6, -12 + b]], BEAR, { R: 10 });
  d.blob(0, -12 + b, 8, 7, BEAR, { bias: 0.16, ink: 0xc8cce4 });
  // Tool belt
  d.band([[-12.6, -9 + b], [0, -6.6 + b], [12.6, -9 + b]], 1.6, HIDE); d.form([[4, -9 + b, 1], [10, -9.6 + b, 1], [10, -3 + b], [5, -2.6 + b]], HIDE, { R: 3 }); d.dot(7, -11 + b, 2, 4, 0x94a8c4); d.dot(0, -7 + b, 4, 3, 0xffc838);
  for (const s of [-1, 1]) {
    if (arms === 'wave' && s > 0) { d.limb([10, -21 + b], [17, -31 + b + step], 3.6, BEAR); d.blob(18, -34 + b + step, 4, 4, BEAR); continue; }
    if (arms === 'hammer') { d.limb([s * 10, -20 + b], [s * 9, -13 + b - (step ? 10 : 0)], 3.6, BEAR); d.blob(s * 8, -12 + b - (step ? 11 : 0), 3.8, 3.8, BEAR); continue; }
    d.limb([s * 10, -20 + b], [s * 13.6, -11 + b + s * step], 3.6, BEAR, { bias: s < 0 ? 0.03 : -0.05 }); d.blob(s * 14, -8.6 + b + s * step, 3.8, 3.8, BEAR);
  }
  for (const s of [-1, 1]) { d.blob(s * 10, y - 9, 4, 4, BEAR); d.blob(s * 10, y - 8.6, 2, 2, ROSE, { ink: 0xc8a0b8 }); }
  d.blob(0, y, 14, 12, BEAR, { R: 11 });
  d.blob(0, y + 5, 6.4, 4.6, BEAR, { bias: 0.2, ink: 0xc8cce4 });
  d.blob(0, y + 3.4, 2.4, 1.6, BLACK); d.dot(-1, y + 3, 1, 1, 0xc8d0f0);
  if (face === 'talk') { d.dot(0, y + 7, 4, 3, DARK); d.dot(0, y + 7.6, 2, 1, 0xf47c80); } else { d.dot(-2, y + 6.6, 2, 1, DARK); d.dot(2, y + 6.6, 2, 1, DARK); d.dot(0, y + 5.8, 1, 2, DARK); }
  look(d, [[-7, y + 1.4, 3, 5], [7, y + 1.4, 3, 5]], face === 'talk' ? 'open' : face);
  d.dot(-9.6, y + 5.6, 3, 2, 0xffb0b8); d.dot(9.6, y + 5.6, 3, 2, 0xffb0b8);
  // Scarf, striped like a candy cane, and a yellow helmet
  d.band([[-10, y + 11], [0, y + 13.6], [10, y + 11]], 2.6, CRIMSON); for (const x of [-7, 0, 7]) d.dot(x, y + 12.6 + (x ? -0.8 : 0.6), 3, 4, 0xfff4f0);
  d.form([[5, y + 13, 1], [10, y + 12, 1], [11.6, y + 21, 1], [6.6, y + 22, 1]], CRIMSON, { R: 3 }); d.dot(8.6, y + 16.6, 5, 2, 0xfff4f0);
  d.form([[-9, y - 9], [-8, y - 15], [0, y - 18], [8, y - 15], [9, y - 9], [0, y - 7.6]], HELMET, { R: 6 }); d.band([[-11, y - 9], [0, y - 7], [11, y - 9]], 1.6, HELMET, { bias: 0.1 }); d.dot(0, y - 13, 3, 6, 0xfff4b0);
  return d.p;
}
/** His face for the talking window. */
function nougatFace(q, X, Y, face) {
  const k = q.k, B = (x, y, rx, ry, col, o = {}) => q.S(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k), col, { R: Math.min(rx, ry), ...o }), dark = (x, y, rx, ry, c = DARK) => q.p.fill(q.M().ellipse(X + x * k, Y + y * k, rx * k, ry * k), c);
  for (const s of [-1, 1]) { B(s * 17, -14, 7, 7, BEAR); B(s * 17, -13.4, 3.6, 3.6, ROSE); }
  B(0, 2, 24, 20, BEAR, { R: 18 }); B(0, 11, 11, 7.6, BEAR, { bias: 0.2, ink: 0xc8cce4 }); B(0, 7.4, 4.2, 3, BLACK); dark(-1.4, 6.6, 1.1, 0.8, 0xd0d8f8);
  for (const s of [-1, 1]) { if (face === 'blink') dark(s * 10.4, 2, 4, 1); else { dark(s * 10.4, 1, 3.8, 5); dark(s * 10.4 - 1.1, -1, 1.5, 1.7, 0xffffff); dark(s * 10.4 + 1.2, 3.4, 0.9, 0.9, 0xe8f0ff); } dark(s * 17, 8.6, 3.4, 2.2, 0xffb0b8); }
  if (face === 'talk') { dark(0, 14.6, 4, 3.2); dark(0, 16, 2.4, 1.6, 0xf47c80); } else q.p.path([[-4, 12.6], [-2, 14], [0, 12.8], [2, 14], [4, 12.6]].map(([x, y]) => [X + x * k, Y + y * k]), DARK);
  const at = (l) => l.map(([x, y, z]) => (z ? [X + x * k, Y + y * k, 1] : [X + x * k, Y + y * k]));
  q.S(q.shape(at([[-16, -11], [-14, -23], [0, -29], [14, -23], [16, -11], [0, -8]])), HELMET, { R: 12 }); q.S(q.M().stroke(q.path(at([[-20, -11], [0, -7], [20, -11]])), 2.8 * k), HELMET, { R: 3, bias: 0.1 }); q.S(q.shape(at([[-3, -28, 1], [3, -28, 1], [3.4, -10, 1], [-3.4, -10, 1]])), HELMET, { R: 3, bias: 0.14 });
  q.S(q.M().stroke(q.path(at([[-17, 20], [0, 25], [17, 20]])), 5 * k), CRIMSON, { R: 5 }); for (const x of [-12, -4, 4, 12]) q.p.fill(q.M().poly(at([[x - 2, 16], [x + 2, 16], [x + 4, 30], [x, 30]])).and(q.M().stroke(q.path(at([[-17, 20], [0, 25], [17, 20]])), 5 * k)), 0xfff4f0);
}

export const FACE = 58;
export const walkerSteps = [
  (a) => { a.walk = {}; for (const kind of ['santa', 'princess']) { const set = album(kind); a.walk[kind] = each(set, (p) => p.canvas()); a.walk[`${kind}2`] = each(set, (p) => DYES[kind](p.clone()).canvas()); } },
  (a) => { const set = album('knight'); a.walk.knight = each(set, (p) => p.canvas()); a.walk.knight2 = each(set, (p) => DYES.knight(p.clone()).canvas()); },
  (a) => { const set = album('elf'); a.walk.elf = each(set, (p) => p.canvas()); a.walk.elf2 = each(set, (p) => DYES.elf(p.clone()).canvas()); },
  (a) => {
    a.nougat = Object.fromEntries(Object.entries({ stand: {}, blink: { face: 'blink' }, talk: { face: 'talk' }, wave0: { arms: 'wave' }, wave1: { arms: 'wave', step: 1, face: 'talk' }, a: { step: 1 }, b: { step: -1 }, ham0: { arms: 'hammer' }, ham1: { arms: 'hammer', step: 1 } }).map(([k, o]) => [k, nougat(o).canvas()]));
    a.faces = {};
    const heads = { santa: santaHead, princess: princessHead, knight: knightHead, elf: elfHead };
    for (const [kind, head] of Object.entries(heads)) for (const face of ['calm', 'open']) { const q = pen(FACE, FACE, { k: 0.98 }); head(q, kind === 'elf' ? 30 : 27, kind === 'santa' ? 33 : 35, { face: face === 'open' ? undefined : 'calm' }); (a.faces[kind] ??= {})[face] = q.p.canvas(); (a.faces[`${kind}2`] ??= {})[face] = DYES[kind](q.p.clone()).canvas(); }
    a.faces.nougat = Object.fromEntries(['open', 'talk', 'blink'].map((f) => { const q = pen(FACE, FACE, { k: 1.06 }); nougatFace(q, 29, 32, f); return [f, q.p.canvas()]; }));
  },
];
