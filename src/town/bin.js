// The garbage can next to the bag. It is always hungry, and it asks twice.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { drawItem, nameOf } from './items.js';
import { themeOf } from './theme.js';
import { frame } from './panel.js';

/** Where it stands: to the right of the last row. */
export const BIN = (L) => [L.x + 277, L.bag + 42, 22, 35];
const PATIENCE = 18; // ticks before the second press counts: nobody throws anything away by pressing too fast

/**
 * Somebody has pressed the button over it. The first time it only opens its
 * lid; the second time it eats. What it ate last can still be taken back, for
 * as long as the bag is open. tools: what Nougat has spare ones of.
 */
export function binned(S, p, tools) {
  const { ui } = p;
  if (!ui.hand) {
    if (!ui.gone) { S.sound('deny'); return; }
    ui.hand = ui.gone; ui.gone = null; ui.eat = 0; S.sound('pop'); S.sound('star'); return;
  }
  if (!ui.sure) { ui.sure = 1; S.sound('creak'); S.sound('squeak'); return; }
  if (ui.sure < PATIENCE) return;
  ui.gone = ui.hand; ui.hand = null; ui.sure = 0; ui.eat = 44; S.sound('clunk'); S.sound('bite');
  if (tools.includes(ui.gone.id)) S.hint(p, 'IF YOU NEED THAT TOOL AGAIN, TALK TO NOUGAT!');
}
/** What the buttons do here. d: which ones they are. */
export function binHelp(ui, d) {
  const key = tr({ keys: 'SPACE', numpad: '0', pad: 'GREEN' }[d] ?? 'TAP'), no = { keys: 'ESC: NO', numpad: '.: NO', pad: 'RED: NO' }[d];
  if (ui.hand) return ui.sure ? [`${key}: ${tr('YES, THROW IT AWAY')}`, no].filter(Boolean).map(tr).join(' - ') : `${key}: ${tr('THROW AWAY')}`;
  return ui.gone ? `${key}: ${tr('TAKE IT BACK')}` : { keys: 'ESC: CLOSE', pad: 'RED: CLOSE', numpad: '.: CLOSE' }[d] ? tr({ keys: 'ESC: CLOSE', pad: 'RED: CLOSE', numpad: '.: CLOSE' }[d]) : tr('TAP A SQUARE, THEN ANOTHER ONE');
}

// --- The picture ----------------------------------------------------------------------------------------------------
export function drawBin(g, S, ui, [x, y, w, h], on) {
  const C = (c, a, b, m, n) => { g.fillStyle = c; g.fillRect(x + a, y + b, m, n); }, { t } = S, eat = ui.eat > 0, wide = ui.sure > 0, ask = on && ui.hand && !wide, shut = eat && ui.eat < 34;
  const bob = eat && shut ? (Math.floor(ui.eat / 4) % 2) : 0, X = wide ? Math.round(Math.sin(t * 0.9) * 0.6) : 0, top = 15 + bob;
  if (on) { g.strokeStyle = t % 24 < 17 ? '#ffd048' : '#a08030'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  // What it has just been given falls in; before that, its mouth is dark
  const lid = wide ? 7 : ask ? 2 : eat && !shut ? 7 : 0;
  C('rgba(0,0,0,0.3)', 3, h - 3, 17, 2);
  C('#140c1e', 2 + X, top, 18, h - top - 2); C('#8c9cc0', 3 + X, top + 1, 16, h - top - 4); C('#b4c4e0', 4 + X, top + 1, 4, h - top - 4); C('#dce8f8', 5 + X, top + 1, 1, h - top - 4); C('#6c7ca4', 15 + X, top + 1, 4, h - top - 4);
  for (let i = 0; i < 16; i++) C((i + 2) % 6 < 3 ? '#e03048' : '#fff8f0', 3 + i + X, h - 7, 1, 3); // a candy cane ribbon
  if (lid) { C('#140c1e', 2 + X, top - 1, 18, 3); C('#301828', 3 + X, top, 16, 2); }
  // Eyes, and what they think of it
  const dx = on && ui.hand ? 0 : Math.round(Math.sin(t * 0.02)), up = ask || wide ? -1 : 0;
  if (t % 210 < 6 && !wide) { C('#140c1e', 6 + X, top + 6, 3, 1); C('#140c1e', 13 + X, top + 6, 3, 1); } else for (const a of [6, 13]) { C('#ffffff', a - 1 + X, top + 4, 4, 4); C('#140c1e', a + dx + X, top + 5 + up, 2, 2); }
  if (wide) { C('#140c1e', 5 + X, top + 2, 2, 1); C('#140c1e', 7 + X, top + 1, 2, 1); C('#140c1e', 15 + X, top + 2, 2, 1); C('#140c1e', 13 + X, top + 1, 2, 1); } // oh dear
  if (wide) C('#140c1e', 10 + X, top + 9, 3, 2); else if (shut && Math.floor(ui.eat / 4) % 2) C('#140c1e', 9 + X, top + 9, 4, 2); else { C('#140c1e', 9 + X, top + 9, 4, 1); C('#140c1e', 8 + X, top + 8, 1, 1); C('#140c1e', 13 + X, top + 8, 1, 1); }
  // The lid, tilted while it is open
  g.save(); g.translate(x + 2 + X, y + top); g.rotate(lid ? -0.07 * lid : 0); g.fillStyle = '#140c1e'; g.fillRect(-1, -4, 20, 5); g.fillRect(6, -7, 6, 4); g.fillStyle = '#b4c4e0'; g.fillRect(0, -3, 18, 3); g.fillStyle = '#dce8f8'; g.fillRect(1, -3, 15, 1); g.fillStyle = '#d83048'; g.fillRect(7, -6, 4, 2); g.restore();
  if (eat && !shut) { const k = (44 - ui.eat) / 10; g.save(); g.beginPath(); g.rect(x, y - 24, w, top + 24); g.clip(); drawItem(g, S, ui.gone?.id ?? 'snow', x + 1, y - 14 + Math.round(k * k * 30), null, 1); g.restore(); }
}
/** The question, right across the bag. */
export function drawSure(g, S, p, x, y) {
  const { ui } = p, { id, n } = ui.hand, C = themeOf(p), mid = x + 130, name = tr(nameOf(id, p.look));
  frame(g, x + 1, y + 1, 258, 47, C.fill);
  drawText(g, tr('BE CAREFUL!'), mid, y + 5, { style: ui.sure % 20 < 13 ? 'fire' : C.head });
  drawText(g, tr(S.device(p) === 'touch' ? 'TAP AGAIN TO THROW AWAY:' : 'PRESS AGAIN TO THROW AWAY:'), mid, y + 20, { style: C.text });
  drawText(g, n > 1 ? `${n} ${name}` : name, mid, y + 34, { style: C.head });
}
