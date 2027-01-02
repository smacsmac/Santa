// What somebody has eaten and drunk, laid out in the menu: a row of little
// pictures under the bag. Enough of being a giant? Choose it, and it is gone.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { DISH_OF, HOUR } from './items.js';
import { themeOf } from './theme.js';
import { frame, square } from './panel.js';

/**
 * says: what it is called in the menu. stuck: it cannot be taken off there and
 * has to wear off by itself. That is for anything one would rather not have,
 * like the poison of an enemy; nothing that comes out of a kitchen is like that.
 * icon: a picture, if it does not come from a dish.
 */
export const EFFECTS = {
  swift: { says: 'FAST FEET' }, jet: { says: 'NEVER TIRED' }, guard: { says: 'NOTHING HURTS' }, power: { says: 'TWICE AS STRONG' }, sly: { says: 'QUIET AS SNOW' },
  rainbow: { says: 'A RAINBOW BEHIND YOU' }, tiny: { says: 'VERY SMALL' }, giant: { says: 'A GIANT' }, bubble: { says: 'A SOAP BUBBLE' }, bloom: { says: 'FLOWERS EVERYWHERE' }, stars: { says: 'SHINING STARS' },
};
/** Everything that still works for this player. */
export const felt = (p) => Object.keys(p.fx).filter((k) => p.fx[k] > 0);
export const iconOf = (S, k) => S.art.icons[EFFECTS[k]?.icon ?? DISH_OF[k]] ?? S.art.icons.cocoa;
const left = (p, k) => `${Math.ceil(p.fx[k] / HOUR)}H`;

const CELL = 26;
/** Where they are: in the middle, with their name in front if there is room for it. */
export const spots = (p, L) => { const n = felt(p).length, m = n > 7 ? 0 : tr('EFFECTS').length * 8 + 8, x = Math.round(L.mid - (n * CELL + m) / 2); return { x, y: L.fx, n, at: felt(p).map((_, i) => [x + m + i * CELL, L.fx, CELL - 2, CELL - 2]) }; };
export function drawRow(g, S, p, L, C) {
  const { ui } = p, { x, y, n, at } = spots(p, L); if (!n) return;
  if (n < 8) drawText(g, tr('EFFECTS'), x, y + 9, { align: 'left', style: 'steel' });
  felt(p).forEach((k, i) => {
    const [X, Y, w] = at[i], on = ui.cur.zone === 'fx' && ui.cur.i === i; square(g, X, Y, w, on && S.t % 24 < 17, false, C); g.drawImage(iconOf(S, k), X + 2, Y + 1); drawText(g, left(p, k), X + w, Y + 15, { align: 'right', style: 'gold' });
    if (EFFECTS[k]?.stuck) { g.fillStyle = '#140c1e'; g.fillRect(X + 1, Y + 4, 8, 7); g.fillRect(X + 2, Y + 1, 6, 4); g.fillStyle = '#ffd048'; g.fillRect(X + 2, Y + 5, 6, 5); g.fillRect(X + 3, Y + 2, 1, 3); g.fillRect(X + 6, Y + 2, 1, 3); g.fillRect(X + 3, Y + 2, 4, 1); } // a padlock
  });
}
/** One line about the chosen one. */
export const tell = (p, i) => { const k = felt(p)[i], e = EFFECTS[k]; return !k ? '' : e?.stuck ? tr('IT HAS TO WEAR OFF BY ITSELF') : `${tr(e?.says ?? k.toUpperCase())} - ${left(p, k)}`; };

/** Somebody has pressed the button on one of them. */
export function choose(S, p, i) {
  const k = felt(p)[i]; if (!k) return;
  if (EFFECTS[k]?.stuck) { S.sound('deny'); return; }
  p.ui.off = { k, no: false, t: 0 }; S.sound('confirm');
}
const BOX = { w: 262, h: 104 }, box = (w) => { const x = Math.round((w - BOX.w) / 2), y = 128; return { x, y, all: [x, y, BOX.w, BOX.h], yes: [x + 14, y + 72, 112, 22], no: [x + 136, y + 72, 112, 22] }; }, inside = ([x, y, w, h], X, Y, r = 0) => X >= x - r && X < x + w + r && Y >= y - r && Y < y + h + r;
/** Really? */
export function asking(S, p, c, pointer) {
  const { ui } = p, q = ui.off, K = box(p.view.w), X = pointer ? pointer.x - p.view.x : -99, Y = pointer?.y ?? -99, tap = pointer?.tapped, keep = () => { ui.off = null; S.sound('move'); return null; };
  q.t++; if (!(p.fx[q.k] > 0)) { ui.off = null; return null; } // too late, it has just worn off
  if (c.dx || c.dy) { q.no = !q.no; S.sound('move'); }
  if (pointer && (pointer.moved || tap)) for (const s of ['yes', 'no']) if (inside(K[s], X, Y, 2)) q.no = s === 'no';
  if (q.t < 8) return null;
  if (c.no || c.menu || (tap && !inside(K.all, X, Y, 4))) return keep();
  if (!c.ok && !(tap && (inside(K.yes, X, Y, 2) || inside(K.no, X, Y, 2)))) return null;
  if (q.no) return keep();
  delete p.fx[q.k]; ui.off = null; ui.cur.i = Math.max(0, Math.min(felt(p).length - 1, ui.cur.i)); if (!felt(p).length) ui.cur = { zone: 'foot', i: 0 };
  S.region(p).bits.push(...S.puff(p.x, p.y - 12, 12, '#ffffff', 24)); S.sound('squeak'); S.sound('pop'); return null;
}
export function drawAsking(g, S, p) {
  const { ui } = p, q = ui.off, w = p.view.w, K = box(w), { x, y } = K, C = themeOf(p), mid = Math.round(w / 2); if (!(p.fx[q.k] > 0)) return;
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(0, 0, w, 360); frame(g, ...K.all, C.fill);
  drawText(g, tr('REMOVE THIS EFFECT?'), mid, y + 9, { style: C.head });
  square(g, mid - 13, y + 24, 26, true); g.drawImage(iconOf(S, q.k), mid - 10, y + 26); drawText(g, tell(p, felt(p).indexOf(q.k)), mid, y + 56, { style: C.text });
  for (const s of ['yes', 'no']) { const [a, b, m, h] = K[s], on = q.no === (s === 'no'); g.fillStyle = on ? C.arrow : C.line; g.fillRect(a, b, m, h); g.fillStyle = on ? C.hot : C.cell; const o = on ? 2 : 1; g.fillRect(a + o, b + o, m - o * 2, h - o * 2); drawText(g, tr(s === 'yes' ? 'REMOVE' : 'KEEP IT'), a + m / 2 + 1, b + 7, { style: on ? C.on : C.text }); }
}
