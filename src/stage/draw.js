// Little drawing helpers shared by everything in a level.
import { shadow } from '../art/props.js';
import { text } from '../core/font.js';
import { glow } from '../core/fx.js';
import { SANTA, FLAMES } from '../art/santa.js';

/** Draw a sprite with its anchor (ox, oy) at x, y; mirrored on request. */
export function sprite(g, img, x, y, flip = false, ox = img.width / 2, oy = img.height) {
  x = Math.round(x); y = Math.round(y); ox = Math.round(ox); oy = Math.round(oy);
  if (!flip) { g.drawImage(img, x - ox, y - oy); return; }
  g.save();
  g.translate(x, y - oy);
  g.scale(-1, 1);
  g.drawImage(img, -ox, 0);
  g.restore();
}
export function turned(g, img, x, y, a) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(a);
  g.drawImage(img, -img.width / 2, -img.height / 2);
  g.restore();
}
/**
 * The flame under a rocket. set: a hero's frames; name, i: the one being shown
 * at x, y (their feet); size 0 to 3.
 */
export function exhaust(g, S, set, name, i, x, y, face, size, t = S.t) {
  const at = set.tails[name]?.[i];
  if (!at || size < 0) return;
  const { flames } = S.art, list = flames[Math.min(flames.length - 1, Math.round(size))], f = list[Math.max(0, Math.min(list.length - 1, Math.round(at[2] / FLAMES.step) + 2))][Math.floor(t / 3) % 4], X = x + (at[0] - SANTA.cx) * face, Y = y + at[1] - SANTA.foot;
  glow(g, X - face * at[2] * 0.2, Y + 12, 24 + Math.round(size) * 8, 0xff8030, 0.5);
  sprite(g, f.canvas, X, Y, face < 0, f.x, f.y);
}
/** Contact shadow. */
export function spot(g, x, y, w, a = 0.4) {
  const c = shadow(w);
  g.globalAlpha = a;
  g.drawImage(c, Math.round(x - w / 2), Math.round(y - c.height / 2));
  g.globalAlpha = 1;
}
/** Dark plate behind a line of text. */
export function plate(g, x, y, w, h, a = 0.7) {
  g.fillStyle = `rgba(8,4,26,${a})`;
  g.fillRect(x + 1, y, w - 2, h);
  g.fillRect(x, y + 1, w, h - 2);
}
/** Big title lettering: the 16-pixel font, doubled. */
export function bigText(g, str, x, y, style = 'gold', k = 2) {
  const c = text(str, { size: 2, style });
  g.drawImage(c, Math.round(x - (c.width * k) / 2), Math.round(y - 6 * k), c.width * k, c.height * k);
}
export const wrap = (str, n) => str.split(/ (?![!?])/).reduce((a, w) => { const l = a.at(-1); if ((l + ' ' + w).trim().length <= n) a[a.length - 1] = (l + ' ' + w).trim(); else a.push(w); return a; }, ['']);
/** Comic-style speech bubble with its tail at x, y; shows the first `n` letters. */
export function bubble(g, str, x, y, n = 999) {
  const lines = wrap(str, 24), w = Math.max(...lines.map((l) => l.length)) * 8 + 18, h = lines.length * 13 + 11;
  const bx = Math.round(Math.max(6, Math.min(634 - w, x - w / 2))), by = Math.round(Math.max(30, y - h - 9)), tx = Math.round(Math.max(bx + 12, Math.min(bx + w - 14, x)));
  const box = (o) => { g.fillRect(bx + 2 - o, by - o, w - 4 + o * 2, h + o * 2); g.fillRect(bx - o, by + 2 - o, w + o * 2, h - 4 + o * 2); };
  g.fillStyle = '#181230'; box(1);
  for (let i = 0; i < 8; i++) g.fillRect(tx - 6 + i, by + h + i, 11 - i, 1);
  g.fillStyle = '#fffcf4'; box(0);
  for (let i = 0; i < 6; i++) g.fillRect(tx - 5 + i, by + h - 1 + i, 9 - i, 1);
  lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, n)); n -= l.length + 1; if (s) { const c = text(s, { style: 'ink' }); g.drawImage(c, bx + 9 - 3, by + 7 + i * 13 - 3); } });
}
