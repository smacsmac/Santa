// Hearts, clock, purse and the ten squares at the bottom of the picture.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { css } from '../core/pix.js';
import { plate, bigText, wrap, sprite } from '../stage/draw.js';
import { JUMP_PAD, SABER_PAD, PAUSE_PAD } from '../core/input.js';
import { swapButton } from '../stage/hud.js';
import { frame, square } from './panel.js';
import { bauble, weekday, date, season, hour, DAWN } from './clock.js';
import { COLS, ROWS, drawItem, nameOf, count, ITEMS } from './items.js';
import { SNOW_NEEDED } from './talk.js';
import { isRod } from './fishing.js';

const CELL = 26;
export const barAt = (w) => ({ x: Math.round((w - COLS * CELL) / 2), y: 328 });
/** Which square of the bar is under a point of this view? */
export const slotAt = (w, x, y) => { const b = barAt(w), i = Math.floor((x - b.x) / CELL); return y > b.y - 4 && i >= 0 && i < COLS ? i : -1; };
export const PANEL = { w: 162, h: 48 };
export const panelAt = (S) => (S.team.length > 1 ? 320 - PANEL.w / 2 : 640 - PANEL.w - 8 - (S.game.input.device === 'touch' ? 38 : 0));

export function drawClock(g, S) {
  const x = panelAt(S), y = 7, { w, h } = PANEL;
  frame(g, x, y, w, h, '#fff6e4');
  bauble(g, x + 21, y + 26, S.time);
  const L = x + 42;
  drawText(g, `${tr(weekday(S.day))} ${date(S.day)}`, L, y + 5, { align: 'left', style: 'red' });
  drawText(g, tr(season(S.day)), x + w - 5, y + 5, { align: 'right', style: 'ink' });
  g.fillStyle = '#e8c890'; g.fillRect(L, y + 16, w - 47, 1);
  drawText(g, hour(S.time), L, y + 20, { align: 'left', style: S.time > 1440 && S.t % 30 < 15 ? 'red' : 'ink' });
  // A snowflake for the season
  const X = x + w - 12, Y = y + 24; g.fillStyle = '#4890d8'; g.fillRect(X, Y - 5, 1, 11); g.fillRect(X - 5, Y, 11, 1); for (const [i, j] of [[-3, -3], [3, 3], [3, -3], [-3, 3], [-2, -2], [2, 2], [2, -2], [-2, 2]]) g.fillRect(X + i, Y + j, 1, 1); g.fillRect(X - 1, Y - 4, 3, 1); g.fillRect(X - 1, Y + 4, 3, 1); g.fillRect(X - 4, Y - 1, 1, 3); g.fillRect(X + 4, Y - 1, 1, 3);
  g.drawImage(S.art.icons.coin, 0, 0, 20, 20, L - 2, y + 31, 16, 16);
  drawText(g, String(Math.round(S.purse)), x + w - 5, y + 35, { align: 'right', style: 'ink' });
}
export function goal(S, p) {
  const n = count(p.bag, 'snow'), R = S.region(p), has = (id) => count(p.bag, id) > 0;
  if (p.quest === 0) return R.name === 'beach' ? tr('FOLLOW THE PATH EAST') : tr('TALK TO NOUGAT');
  if (p.quest === 1) return n < SNOW_NEEDED ? `${tr('SNOW')} ${n}/${SNOW_NEEDED}` : tr('GO BACK TO NOUGAT');
  if (p.quest === 2) return tr('TALK TO NOUGAT');
  if (S.told.has('harvested') && !S.told.has('sold') && has('cane')) return tr('PUT YOUR CANES IN THE RED SACK');
  if (S.told.has('harvested') || (S.told.has('sown') && !S.ripe)) { const more = river(S, p, R); if (more || S.told.has('harvested')) return more; }
  if (!has('hoe') && !S.told.has('tilled')) return tr('OPEN THE CHEST IN YOUR IGLOO');
  if (!S.told.has('tilled')) return tr('PREPARE THE GROUND WITH THE HOE');
  if (!S.told.has('sown')) return tr('SOW YOUR SEEDS');
  return S.ripe ? tr('PICK YOUR CANDY CANES!') : tr('RIPE IN THREE NIGHTS: SLEEP WELL!');
}
/** The first steps by the water. */
function river(S, p, R) {
  if (!S.told.has('moustache')) return R.name === 'river' || R.name === 'shop' ? tr('TALK TO MOUSTACHE AT THE FISHING SHOP') : tr('NEW: A RIVER, NORTH OF THE FARM!');
  if (!S.told.has('fished')) return p.bag.some((s) => s && isRod(s.id)) ? tr('CATCH YOUR FIRST FISH') : null;
  if (!S.told.has('cook')) return tr('SAY HELLO AT THE GOLDEN PUDDING');
  return null;
}
/** Everything that belongs to one player, in a view of their own. */
export function drawHud(g, S, p) {
  const { w } = p.view, { props } = S.art, right = p.seat === 1 && S.team.length > 1, X = right ? w - 111 : 3, touch = S.game.input.device === 'touch';
  if (p.ui) return;
  plate(g, X, 3, 108, 24, 0.5);
  for (let i = 0; i < 5; i++) g.drawImage(i < p.hearts ? props.heart : props.heartEmpty, X + 5 + i * 20, 5 - (p.hearts === 1 && !i && S.t % 40 < 8 ? 1 : 0));
  if (p.box || p.plot) return;
  const G = p.script || p.asleep || p.line ? null : goal(S, p);
  if (G) { const L = wrap(G, S.team.length > 1 ? 20 : 40), W = Math.max(...L.map((l) => l.length)) * 8 + 24, gx = right ? w - W - 3 : 3; plate(g, gx, 30, W, L.length * 12 + 6, 0.5); g.fillStyle = '#ffd048'; g.fillRect(gx + 6, 35, 6, 6); g.fillStyle = '#fff8d0'; g.fillRect(gx + 7, 36, 2, 2); L.forEach((l, i) => drawText(g, l, gx + 17, 34 + i * 12, { align: 'left', style: 'white' })); }
  // The bar
  const b = barAt(w), q = p.held;
  frame(g, b.x - 1, b.y - 1, COLS * CELL + 2, CELL + 1, '#1c1438');
  for (let i = 0; i < COLS; i++) {
    const s = p.bag[p.row * COLS + i], on = i === p.sel;
    square(g, b.x + i * CELL + 1, b.y, CELL - 2, on);
    if (s) drawItem(g, S, s.id, b.x + i * CELL + 3, b.y + 2 - (on && S.t % 40 < 20 && p.show ? 1 : 0), p, s.n);
  }
  for (let i = 0; i < ROWS; i++) { g.fillStyle = '#140c1e'; g.fillRect(b.x - 14, b.y + 1 + i * 8, 7, 7); g.fillStyle = i === p.row ? '#ffd048' : '#6c64a0'; g.fillRect(b.x - 13, b.y + 2 + i * 8, 5, 5); }
  if (q && p.show) { const s = tr(nameOf(q.id, p.look)), W = s.length * 8 + 14; g.globalAlpha = Math.min(1, p.show / 16); plate(g, w / 2 - W / 2, b.y - 22, W, 16, 0.66); drawText(g, s, w / 2, b.y - 18, { style: 'gold' }); g.globalAlpha = 1; }
  p.got.forEach((q2, i) => { const y = b.y - 24 - i * 20, a = Math.min(1, (100 - q2.t) / 16); g.globalAlpha = a; plate(g, 4, y, 52, 18, 0.6); g.drawImage(S.art.icons[q2.id], 5, y - 1); g.globalAlpha = a; drawText(g, `+${q2.n}`, 28, y + 5, { align: 'left', style: 'white' }); g.globalAlpha = 1; });
  if (S.team.length > 1 && S.t % 900 < 160) drawText(g, p.seat ? '2P' : '1P', right ? w - 124 : 122, 11, { style: p.seat ? 'gold' : 'red' });
  if (touch && !p.seat) thumbs(g, S, p);
}
export function drawHint(g, S, p) {
  const h = p.hints[0];
  if (!h || p.box || p.ui || p.plot || S.shout) return;
  const L = wrap(h.text, Math.floor((p.view.w - 24) / 8)), w = Math.max(...L.map((l) => l.length)) * 8 + 20, x = p.view.w / 2, y = S.team.length > 1 ? 84 : 62;
  g.globalAlpha = Math.max(0, Math.min(1, h.t / 8, (h.life - h.t) / 10));
  plate(g, x - w / 2, y, w, L.length * 13 + 6, 0.76);
  L.forEach((l, i) => drawText(g, l, x, y + 5 + i * 13, { style: 'gold' }));
  g.globalAlpha = 1;
}
function thumbs(g, S, p) {
  const { input } = S.game, s = input.touch.stick, ring = (x, y, r, a, c = '#ffffff') => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }, bx = s ? s.x0 : 56, by = s ? s.y0 : 290;
  ring(bx, by, 32, 0.2, '#203050'); ring(s ? s.x : bx, s ? s.y : by, 14, 0.5);
  for (const [b, c, on] of [[JUMP_PAD, '#38c858', input.touch.jump.size], [SABER_PAD, '#3890ff', p.act || input.touch.tool.size]]) { ring(b.x, b.y, b.r, on ? 0.6 : 0.4, c); ring(b.x, b.y, b.r - 4, 0.16); }
  // Green: a hand's worth of things. Blue: whatever is selected.
  g.globalAlpha = 0.9; g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) g.fillRect(JUMP_PAD.x - i, JUMP_PAD.y - 10 + i, i * 2 + 1, 1); g.fillRect(JUMP_PAD.x - 3, JUMP_PAD.y - 1, 7, 11); g.globalAlpha = 1;
  if (p.held) drawItem(g, S, p.held.id, SABER_PAD.x - 10, SABER_PAD.y - 10, p);
  if (input.choosy) swapButton(g);
  g.globalAlpha = 0.9; g.fillStyle = '#ffffff'; g.fillRect(PAUSE_PAD.x - 8, PAUSE_PAD.y - 7, 17, 15); g.fillStyle = '#7c4c30'; g.fillRect(PAUSE_PAD.x - 7, PAUSE_PAD.y - 6, 15, 13); g.fillStyle = '#ffd048'; g.fillRect(PAUSE_PAD.x - 2, PAUSE_PAD.y - 2, 5, 5); g.globalAlpha = 1;
}
export function drawShout(g, S) {
  const s = S.shout;
  if (!s) return;
  const a = Math.min(1, s.t / 20, (190 - s.t) / 20);
  g.globalAlpha = Math.max(0, a);
  drawText(g, s.over, 320, 96, { size: 2, style: 'white' }); bigText(g, s.text, 320, 134, 'fire', 2);
  g.globalAlpha = 1;
}
/** The night: what was sold, and how much it brought in. */
export function drawNight(g, S) {
  const n = S.card;
  if (!n) return;
  const rows = n.sold.slice(0, 6), H = 118 + rows.length * 22, y = Math.round(180 - H / 2);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const x = (i * 97) % 640, v = (i * 53) % 360; if ((S.t + i * 13) % 90 > 12) g.fillRect(x, v, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
  frame(g, 180, y, 280, H, '#fff6e4');
  drawText(g, `${tr(weekday(n.day))} ${date(n.day)} - ${tr('GOOD NIGHT!')}`, 320, y + 12, { style: 'red' });
  if (!rows.length) drawText(g, tr('NOTHING SOLD TODAY'), 320, y + 42, { style: 'ink' });
  rows.forEach((r, i) => { if (n.t < 20 + i * 16) return; const Y = y + 32 + i * 22; g.drawImage(S.art.icons[r.id], 198, Y); drawText(g, `${tr(ITEMS[r.id].name)} x${r.n}`.replace('x', '- '), 224, Y + 6, { align: 'left', style: 'ink' }); drawText(g, String(r.sum), 440, Y + 6, { align: 'right', style: 'ink' }); });
  const b = y + H - 48; g.fillStyle = '#e8c890'; g.fillRect(196, b - 6, 248, 1);
  drawText(g, tr('TOTAL'), 198, b + 4, { align: 'left', style: 'red' }); g.drawImage(S.art.icons.coin, 420, b - 2); drawText(g, String(Math.round(n.shown)), 414, b + 4, { align: 'right', style: 'red' });
  if (n.t > 40 && S.t % 50 < 34) drawText(g, tr('CONTINUE'), 320, y + H - 18, { style: 'ink' });
}
