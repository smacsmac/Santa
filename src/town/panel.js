// The bag laid open, alone or next to a chest: a cursor, a hand, and squares.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { ITEMS, COLS, ROWS, FULL, drawItem, nameOf, stow } from './items.js';
import { FISH } from './fishing.js';

const CELL = 26, WIDE = COLS * CELL;
/** Red and white frame, like everything else in this town. */
export function frame(g, x, y, w, h, fill = '#1c1438') {
  g.fillStyle = '#0a0618'; g.fillRect(x - 3, y - 2, w + 6, h + 4); g.fillRect(x - 2, y - 3, w + 4, h + 6);
  g.fillStyle = '#f8f4f0'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#d83048';
  for (let i = -2; i < w + 2; i += 10) { g.fillRect(x + i, y - 2, Math.min(5, w + 2 - i), 2); g.fillRect(x + i, y + h, Math.min(5, w + 2 - i), 2); }
  for (let i = 3; i < h; i += 10) { g.fillRect(x - 2, y + i, 2, Math.min(5, h - i)); g.fillRect(x + w, y + i, 2, Math.min(5, h - i)); }
  g.fillStyle = fill; g.fillRect(x, y, w, h);
}
export function square(g, x, y, size, on, hot = false) {
  g.fillStyle = on ? '#ffd048' : '#5c5490'; g.fillRect(x, y, size, size);
  g.fillStyle = hot ? '#4c4088' : '#2c2454'; g.fillRect(x + (on ? 2 : 1), y + (on ? 2 : 1), size - (on ? 4 : 2), size - (on ? 4 : 2));
}

/** ui: { box, list, cur: { zone, i }, hand, title } */
export const openBag = (p) => ({ box: null, title: 'BAG', cur: { zone: 'bag', i: p.row * COLS + p.sel }, hand: null, t: 0 });
export const openBox = (p, box, title, sells = false) => ({ box, title, sells, cur: { zone: 'box', i: 0 }, hand: null, t: 0 });
const FOOT = ['RESUME', 'SAVE AND QUIT'];
const zones = (ui) => (ui.box ? ['box', 'bag'] : ['bag', 'foot']);
const listOf = (p, zone) => (zone === 'box' ? p.ui.box : p.bag);
const layout = (p, w) => { const x = Math.round((w - WIDE) / 2); return { x, bag: p.ui.box ? 206 : 112, box: 88, foot: 238 }; };

/** Which square is under a pointer? */
function under(p, w, px, py) {
  const L = layout(p, w), i = Math.floor((px - L.x) / CELL);
  for (const zone of zones(p.ui)) {
    if (zone === 'foot') { for (const [k] of FOOT.entries()) if (Math.abs(py - L.foot - 8 - k * 22) < 11 && Math.abs(px - w / 2) < 110) return { zone, i: k }; continue; }
    const j = Math.floor((py - L[zone]) / CELL);
    if (i >= 0 && i < COLS && j >= 0 && j < ROWS) return { zone, i: j * COLS + i };
  }
  return null;
}
/** Returns 'close' or 'quit' when it is time to go. */
export function panel(S, p, c, pointer) {
  if (p.ui.album) return ++p.ui.t > 12 && (c.ok || c.x || c.no || c.menu || pointer?.tapped) ? 'close' : null;
  const { ui } = p, { cur } = ui, w = p.view.w, z = zones(ui), before = `${cur.zone}${cur.i}`;
  ui.t++;
  const on = pointer && under(p, w, pointer.x - p.view.x, pointer.y), tap = pointer?.tapped;
  if (on && (pointer.moved || tap)) ui.cur = { ...on };
  if (c.dx || c.dy) {
    const q = ui.cur;
    if (q.zone === 'foot') { if (c.dy < 0 && q.i === 0) ui.cur = { zone: 'bag', i: 2 * COLS + 4 }; else if (c.dy) q.i = Math.max(0, Math.min(1, q.i + c.dy)); } else {
      const col = (q.i % COLS + c.dx + COLS) % COLS, row = Math.floor(q.i / COLS) + c.dy, k = z.indexOf(q.zone);
      if (row < 0 && k > 0) ui.cur = { zone: z[k - 1], i: (ROWS - 1) * COLS + col }; else if (row >= ROWS && k < z.length - 1) ui.cur = z[k + 1] === 'foot' ? { zone: 'foot', i: 0 } : { zone: z[k + 1], i: col }; else q.i = Math.max(0, Math.min(ROWS - 1, row)) * COLS + col;
    }
  }
  if (`${ui.cur.zone}${ui.cur.i}` !== before) S.sound('move');
  const put = () => { if (ui.hand) { stow(p.bag, ui.hand.id, ui.hand.n); ui.hand = null; } };
  if (ui.t > 6 && (c.menu || c.no)) { if (ui.hand && c.no) { put(); S.sound('move'); return null; } put(); return 'close'; }
  if (ui.t < 5) return null;
  const q = ui.cur;
  if (c.ok || (tap && on)) {
    if (q.zone === 'foot') { put(); S.sound('confirm'); return q.i ? 'quit' : 'close'; }
    const list = listOf(p, q.zone), s = list[q.i];
    if (ui.hand && s?.id === ui.hand.id && !ITEMS[s.id].tool) { const k = Math.min(ui.hand.n, FULL - s.n); s.n += k; ui.hand.n -= k; if (!ui.hand.n) ui.hand = null; } else { if (ui.sells && q.zone === 'box' && ui.hand && !ITEMS[ui.hand.id].price) { S.sound('deny'); S.hint(p, 'TOOLS STAY IN YOUR BAG!'); return null; } list[q.i] = ui.hand; ui.hand = s ?? null; }
    if (s || list[q.i]) S.sound('pop');
  } else if (c.x && q.zone !== 'foot') { // blue: straight across to the other side, or one at a time when alone
    const list = listOf(p, q.zone), s = list[q.i];
    if (!ui.box) { if (ui.hand && (!s || (s.id === ui.hand.id && s.n < FULL && !ITEMS[s.id].tool))) { list[q.i] = { id: ui.hand.id, n: (s?.n ?? 0) + 1 }; if (!--ui.hand.n) ui.hand = null; S.sound('pop'); } return null; }
    if (!s) return null;
    if (ui.sells && q.zone === 'bag' && !ITEMS[s.id].price) { S.sound('deny'); S.hint(p, 'TOOLS STAY IN YOUR BAG!'); return null; }
    const left = stow(q.zone === 'box' ? p.bag : ui.box, s.id, s.n);
    if (left === s.n) S.sound('deny'); else S.sound('candy');
    list[q.i] = left ? { id: s.id, n: left } : null;
  }
  return null;
}
/** The book next to the tank: who has been caught, and how often. */
function drawAlbum(g, S, p) {
  const w = p.view.w, ids = Object.keys(FISH), n = ids.filter((id) => S.fish[id]).length, narrow = w < 400, W = narrow ? 296 : 420, x = Math.round((w - W) / 2), y = narrow ? 62 : 74, col = narrow ? 1 : 2, high = narrow ? 21 : 34, H = 40 + Math.ceil(ids.length / col) * high;
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360);
  frame(g, x, y, W, H, '#fff6e4');
  drawText(g, `${tr('THE FISH OF CHRISTMAS TOWN')} ${n}/${ids.length}`, w / 2, y + 10, { style: 'red' });
  ids.forEach((id, i) => {
    const X = x + 12 + (i % col) * 202, Y = y + 30 + Math.floor(i / col) * high, k = S.fish[id];
    g.fillStyle = '#b8dcf4'; g.fillRect(X, Y, 20 + 4, 20); g.fillStyle = '#d8eefc'; g.fillRect(X, Y + 12, 24, 8); g.drawImage(k ? S.art.icons[id] : S.art.shadow[id], X + 2, Y);
    if (narrow) { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 6, { align: 'left', style: 'ink' }); drawText(g, k ? String(ITEMS[id].price) : tr(WHERE(id)), x + W - 10, Y + 6, { align: 'right', style: k ? 'red' : 'ink' }); } else { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 1, { align: 'left', style: 'ink' }); drawText(g, k ? `${ITEMS[id].price} ${tr('COINS')} - ${tr('CAUGHT')}: ${k}` : tr(WHERE(id)), X + 30, Y + 13, { align: 'left', style: k ? 'red' : 'ink' }); }
  });
}
const WHERE = (id) => (FISH[id].night ? 'IN THE EVENING' : FISH[id].sea ? 'IN THE SEA' : FISH[id].both ? 'EVERYWHERE' : 'IN THE RIVER');
export function drawPanel(g, S, p) {
  if (p.ui.album) { drawAlbum(g, S, p); return; }
  const { ui } = p, w = p.view.w, L = layout(p, w), top = ui.box ? 58 : 82, bottom = ui.box ? 310 : 282;
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360);
  frame(g, L.x - 10, top, WIDE + 20, bottom - top);
  drawText(g, tr(ui.title), w / 2, top + 10, { style: 'fire' });
  const grid = (list, y, zone) => { for (let i = 0; i < COLS * ROWS; i++) { const x = L.x + (i % COLS) * CELL, v = y + Math.floor(i / COLS) * CELL, on = ui.cur.zone === zone && ui.cur.i === i, s = list[i]; square(g, x + 1, v + 1, CELL - 2, on && S.t % 24 < 17, zone === 'bag' && Math.floor(i / COLS) === p.row); if (s) drawItem(g, S, s.id, x + 3, v + 3, p, s.n); } };
  if (ui.box) { grid(ui.box, L.box, 'box'); drawText(g, tr('BAG'), w / 2, L.bag - 14, { style: 'steel' }); }
  grid(p.bag, L.bag, 'bag');
  const s = ui.hand ?? (ui.cur.zone !== 'foot' ? listOf(p, ui.cur.zone)[ui.cur.i] : null), y = ui.box ? 292 : 198;
  if (s) { const { price } = ITEMS[s.id], label = tr(nameOf(s.id, p.look)); drawText(g, price ? `${label} - ${price * s.n} ${tr('COINS')}` : label, w / 2, y, { style: 'gold' }); } else if (ui.sells) drawText(g, tr('SOLD TONIGHT WHILE YOU SLEEP'), w / 2, y, { style: 'gold' });
  if (!ui.box) FOOT.forEach((f, i) => drawText(g, tr(f), w / 2, L.foot + 4 + i * 22, { style: ui.cur.zone === 'foot' && ui.cur.i === i ? (S.t % 22 < 14 ? 'gold' : 'white') : 'steel' }));
  const help = S.helps(p, ui);
  drawText(g, help, w / 2, bottom + 10, { style: 'dim' });
  if (ui.hand) { const Z = ui.cur.zone === 'foot' ? [w / 2 - 130, L.foot + i0(ui) * 22 - 6] : [L.x + (ui.cur.i % COLS) * CELL + 9, L[ui.cur.zone] + Math.floor(ui.cur.i / COLS) * CELL - 7]; drawItem(g, S, ui.hand.id, ...Z, p, ui.hand.n); }
}
const i0 = (ui) => ui.cur.i;
