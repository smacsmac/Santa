// Close-ups for the character select screen: each hero on their own rocket.
import { pen, santaHead, princessHead, riding, flame, star, RIDE_JET } from './chibi.js';
import { SUIT } from './santa.js';
import { GOWNED } from './princess.js';
import { GALLANT, knightHead, shield } from './knight.js';
import { leaping } from './elf.js';

export const PORTRAIT_W = 132, PORTRAIT_H = 210;
const K = 2.1;
function portrait(look, head, X, Y, sack, extra) {
  const q = pen(PORTRAIT_W, PORTRAIT_H, { k: K });
  for (const [x, y, r] of [[118, 20, 7], [22, 170, 6], [108, 186, 8]]) star(q, x, y, r);
  const f = flame(72, 24, RIDE_JET.dir, 0.6, 2, true);
  q.p.blit(f.pix, Math.round(X + RIDE_JET.x * K - f.x), Math.round(Y + RIDE_JET.y * K - f.y));
  riding(q, X, Y, { ...look, head }, { face: 'open', hat: 0.1, sack });
  extra?.(q);
  return q.p;
}
export const santaPortrait = () => portrait(SUIT, santaHead, 62, 84, true);
export const princessPortrait = () => portrait(GOWNED, princessHead, 61, 92, false);
export const knightPortrait = () => portrait(GALLANT, knightHead, 63, 92, false, (q) => { shield(q, 34, 158, 22, 23); });
/** She has never needed a rocket. */
export const elfPortrait = () => { const q = pen(PORTRAIT_W, PORTRAIT_H, { k: K }); for (const [x, y, r] of [[112, 22, 7], [16, 184, 6], [100, 196, 5]]) star(q, x, y, r); leaping(q, 65, 84); return q.p; };
