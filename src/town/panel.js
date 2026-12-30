// The bag laid open, alone or next to a chest: a cursor, a hand, and squares.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { ITEMS, COLS, ROWS, FULL, drawItem, nameOf, stow } from './items.js';
import { FISH } from './fishing.js';
import { DEER } from '../art/reindeer.js';
import { NAME_LENGTH, suggest, suit } from './reindeer.js';
import { ZOOMS } from './farmer.js';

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
const foot = (S) => ['RESUME', 'ZOOM', ...(S.team.length > 1 && S.game.input.seats.size > 1 ? ['SWAP GAMEPADS'] : []), 'SAVE AND QUIT'];
/** Which of the steps of the zoom: a full square for the one chosen. */
export function steps(g, x, y, at, on = false) { for (let i = 0; i < ZOOMS.length; i++) { const r = 8 - i; g.fillStyle = '#140c1e'; g.fillRect(x + i * 12, y + i - 1, r + 1, r + 1); g.fillStyle = i === at ? '#ffd048' : on ? '#a89cd8' : '#6c64a0'; g.fillRect(x + i * 12, y + i - 1, r, r); } }
const zones = (ui) => (ui.box ? ['box', 'bag'] : ['bag', 'foot']);
const listOf = (p, zone) => (zone === 'box' ? p.ui.box : p.bag);
const layout = (S, p, w) => { const x = Math.round((w - WIDE) / 2), y = p.ui.box ? 0 : (foot(S).length - 2) * 13; return { x, bag: p.ui.box ? 206 : 112 - y, box: 88, foot: 238 - y, top: p.ui.box ? 58 : 82 - y, bottom: p.ui.box ? 310 : 282 + (foot(S).length - 2) * 22 - y }; };

/** Which square is under a pointer? */
function under(S, p, w, px, py) {
  const L = layout(S, p, w), i = Math.floor((px - L.x) / CELL);
  for (const zone of zones(p.ui)) {
    if (zone === 'foot') { for (const [k] of foot(S).entries()) if (Math.abs(py - L.foot - 8 - k * 22) < 11 && Math.abs(px - w / 2) < 110) return { zone, i: k }; continue; }
    const j = Math.floor((py - L[zone]) / CELL);
    if (i >= 0 && i < COLS && j >= 0 && j < ROWS) return { zone, i: j * COLS + i };
  }
  return null;
}
/** Returns 'close' or 'quit' when it is time to go. */
export function panel(S, p, c, pointer, typed = []) {
  if (p.ui.naming) return naming(S, p, c, pointer, typed);
  if (p.ui.album) return ++p.ui.t > 12 && (c.ok || c.x || c.no || c.menu || pointer?.tapped) ? 'close' : null;
  const { ui } = p, { cur } = ui, w = p.view.w, z = zones(ui), before = `${cur.zone}${cur.i}`;
  ui.t++;
  const on = pointer && under(S, p, w, pointer.x - p.view.x, pointer.y), tap = pointer?.tapped;
  if (on && (pointer.moved || tap)) ui.cur = { ...on };
  if (c.dx || c.dy) {
    const q = ui.cur;
    if (q.zone === 'foot') { if (c.dy < 0 && q.i === 0) ui.cur = { zone: 'bag', i: 2 * COLS + 4 }; else if (c.dy) q.i = Math.max(0, Math.min(foot(S).length - 1, q.i + c.dy)); else if (foot(S)[q.i] === 'ZOOM') p.lens(S, c.dx); } else {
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
    if (q.zone === 'foot') {
      const what = foot(S)[q.i];
      if (what === 'ZOOM') { p.lens(S, 1, true); return null; }
      put(); S.sound('confirm');
      if (what === 'SWAP GAMEPADS') { S.game.input.exchange(); for (const o of S.team) if (o !== p) o.ui = null; }
      return what === 'SAVE AND QUIT' ? 'quit' : 'close';
    }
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
    g.fillStyle = '#b8dcf4'; g.fillRect(X, Y, 20 + 4, 20); g.fillStyle = '#d8eefc'; g.fillRect(X, Y + 12, 24, 8); g.drawImage(k ? S.art.icons[id] : S.art.shadow[id], X + 2, Y); if (k > 1 && !narrow) drawText(g, String(k), X + 25, Y + 13, { align: 'right', style: 'white' });
    if (narrow) { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 6, { align: 'left', style: 'ink' }); drawText(g, k ? `${S.sizes[id] ? `${S.sizes[id]} CM` : k}` : tr(WHERE(id)), x + W - 10, Y + 6, { align: 'right', style: k ? 'red' : 'ink' }); } else { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 1, { align: 'left', style: 'ink' }); drawText(g, k ? `${ITEMS[id].price} ${tr('COINS')} - ${S.sizes[id] ? `${tr('BEST')}: ${S.sizes[id]} CM` : `${tr('CAUGHT')}: ${k}`}` : tr(WHERE(id)), X + 30, Y + 13, { align: 'left', style: k ? 'red' : 'ink' }); }
  });
}
const WHERE = (id) => (FISH[id].night ? 'IN THE EVENING' : FISH[id].sea ? 'IN THE SEA' : FISH[id].both ? 'EVERYWHERE' : 'IN THE RIVER');
// --- A name, letter by letter ----------------------------------------------------------------------------------------
const KEYS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '-', ' ', 'ERASE', 'ANOTHER', 'READY'], ACROSS = 9, DONE = KEYS.length;
/** Where every key is: three rows of nine letters, a short one, and the long ones underneath. Number DONE - 1 finishes. */
const keyAt = (w) => { const big = w > 400, s = big ? 28 : 26, x0 = Math.round(w / 2 - (ACROSS * s) / 2), y0 = 178; return KEYS.map((k, i) => (i < 27 ? [x0 + (i % ACROSS) * s, y0 + Math.floor(i / ACROSS) * 24, s - 3, 21] : i === 27 ? [x0, y0 + 74, 60, 21] : i === 28 ? [x0 + 66, y0 + 74, ACROSS * s - 69, 21] : i === 29 ? [x0, y0 + 100, Math.round(ACROSS * s * 0.52), 24] : [x0 + Math.round(ACROSS * s * 0.52) + 6, y0 + 100, ACROSS * s - Math.round(ACROSS * s * 0.52) - 9, 24])); };
const LETTER = /^[A-ZÀÂÇÉÈÊËÎÏÔÙÛ-]$/;
export function naming(S, p, c, pointer, typed) {
  const { ui } = p, w = p.view.w, at = keyAt(w), was = ui.cur, idea = () => (ui.idea ?? ((s) => suggest(S, s)))(ui.str);
  ui.t++;
  const add = (ch) => { if (ui.str.length < (ui.max ?? NAME_LENGTH) && (ch !== ' ' || ui.str.length)) { ui.str += ch; S.sound('pop'); } else S.sound('deny'); }, erase = () => { if (ui.str) { ui.str = ui.str.slice(0, -1); S.sound('move'); } else S.sound('deny'); };
  for (const k of typed) { ui.fresh ??= (ui.str = '', true); if (k === 'BACKSPACE') { if (ui.str) erase(); } else if (LETTER.test(k)) add(k); }
  const x = pointer ? pointer.x - p.view.x : -1, on = pointer ? at.findIndex(([a, b, m, n]) => x >= a && x < a + m && pointer.y >= b && pointer.y < b + n) : -1;
  if (on >= 0 && (pointer.moved || pointer.tapped)) ui.cur = on;
  if (c.dx || c.dy) { // to the nearest key that way
    const [a, b, m, n] = at[ui.cur], X = a + m / 2, Y = b + n / 2; let best = -1, d0 = Infinity;
    at.forEach(([i, j, k, l], q) => { const u = i + k / 2 - X, v = j + l / 2 - Y, fwd = c.dx ? u * c.dx : v * c.dy, side = Math.abs(c.dx ? v : c.dy && k > 40 ? Math.max(0, Math.abs(u) - k / 2) : u); if (fwd > 8 && (!c.dx || side < 12)) { const d = fwd + side * 2; if (d < d0) { d0 = d; best = q; } } });
    if (best < 0 && c.dx) best = at.reduce((o, [i, j], q) => (Math.abs(j - b) < 4 && (o < 0 || (c.dx > 0 ? i < at[o][0] : i > at[o][0])) ? q : o), -1);
    if (best >= 0) ui.cur = best;
  }
  if (ui.cur !== was) S.sound('move');
  if (ui.t < 8) return null;
  if (c.no) { erase(); return null; }
  const go = c.ok || (pointer?.tapped && on >= 0), k = KEYS[ui.cur];
  if (c.menu || (go && k === 'READY')) { const s = ui.str.trim(); if (!s) { ui.str = idea(); S.sound('deny'); return null; } ui.d.name = s; S.sound('confirm'); return 'close'; }
  if (!go) return null;
  if (k === 'ERASE') erase(); else if (k === 'ANOTHER') { ui.str = idea(); S.sound('star'); } else add(k);
  return null;
}
export function drawNaming(g, S, p) {
  const { ui } = p, w = p.view.w, big = w > 400, at = keyAt(w), W = big ? 292 : 268, x = Math.round((w - W) / 2), y = 60, t = S.t;
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(0, 0, w, 360); frame(g, x, y, W, 250, '#fff6e4');
  drawText(g, tr(ui.ask ?? 'WHAT IS ITS NAME?'), w / 2, y + 9, { style: 'red' });
  g.fillStyle = '#b8dcf4'; g.fillRect(x + 12, y + 26, 70, 76); g.fillStyle = '#eef6fe'; g.fillRect(x + 12, y + 80, 70, 22);
  if (ui.d.coat === undefined) g.drawImage(S.art.model.igloo, x + 17, y + 38, 60, 60); else { const set = suit(S, ui.d); g.drawImage(t % 170 < 8 ? set.d.blink : set.d.stand, x + 47 - DEER.cx, y + 97 - DEER.foot); }
  // One square per letter
  const n = ui.max ?? NAME_LENGTH, s = n > 10 ? 16 : 17, X = x + (n > 10 ? 90 : 92), Y = y + 54; for (let i = 0; i < n; i++) { g.fillStyle = '#c89048'; g.fillRect(X + i * s, Y + 16, s - 3, 2); const ch = ui.str[i]; if (ch) drawText(g, ch, X + i * s + 8, Y + 2, { style: 'ink' }); else if (i === ui.str.length && t % 40 < 24) { g.fillStyle = '#d83048'; g.fillRect(X + i * s + 3, Y + 1, 2, 12); } }
  KEYS.forEach((k, i) => { const [a, b, m, h] = at[i], hot = i === ui.cur; g.fillStyle = '#d8b880'; g.fillRect(a, b + 1, m, h); g.fillStyle = hot ? '#d83048' : '#c89048'; g.fillRect(a, b, m, h); g.fillStyle = hot ? '#ffe0a8' : i === DONE - 1 ? '#c8f0b0' : '#ffeccc'; g.fillRect(a + (hot ? 2 : 1), b + (hot ? 2 : 1), m - (hot ? 4 : 2), h - (hot ? 4 : 2)); drawText(g, k === ' ' ? tr('BLANK') : k.length > 1 ? tr(k) : k, a + m / 2 + 1, b + Math.round(h / 2) - 4, { style: hot ? 'red' : 'ink' }); });
  drawText(g, tr(S.how('name', p)), w / 2, y + 258, { style: 'white' });
}
export function drawPanel(g, S, p) {
  if (p.ui.naming) { drawNaming(g, S, p); return; }
  if (p.ui.album) { drawAlbum(g, S, p); return; }
  const { ui } = p, w = p.view.w, L = layout(S, p, w), { top, bottom } = L;
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360);
  frame(g, L.x - 10, top, WIDE + 20, bottom - top);
  drawText(g, tr(ui.title), w / 2, top + 10, { style: 'fire' });
  const grid = (list, y, zone) => { for (let i = 0; i < COLS * ROWS; i++) { const x = L.x + (i % COLS) * CELL, v = y + Math.floor(i / COLS) * CELL, on = ui.cur.zone === zone && ui.cur.i === i, s = list[i]; square(g, x + 1, v + 1, CELL - 2, on && S.t % 24 < 17, zone === 'bag' && Math.floor(i / COLS) === p.row); if (s) drawItem(g, S, s.id, x + 3, v + 3, p, s.n); } };
  if (ui.box) { grid(ui.box, L.box, 'box'); drawText(g, tr('BAG'), w / 2, L.bag - 14, { style: 'steel' }); }
  grid(p.bag, L.bag, 'bag');
  const s = ui.hand ?? (ui.cur.zone !== 'foot' ? listOf(p, ui.cur.zone)[ui.cur.i] : null), y = ui.box ? 292 : L.bag + 86;
  if (s) { const { price } = ITEMS[s.id], label = tr(nameOf(s.id, p.look)); drawText(g, price ? `${label} - ${price * s.n} ${tr('COINS')}` : label, w / 2, y, { style: 'gold' }); } else if (ui.sells) drawText(g, tr('SOLD TONIGHT WHILE YOU SLEEP'), w / 2, y, { style: 'gold' });
  if (!ui.box) foot(S).forEach((f, i) => { const on = ui.cur.zone === 'foot' && ui.cur.i === i, Y = L.foot + 4 + i * 22, zoom = f === 'ZOOM'; drawText(g, tr(f), w / 2 - (zoom ? 28 : 0), Y, { style: on ? (S.t % 22 < 14 ? 'gold' : 'white') : 'steel' }); if (zoom) { steps(g, w / 2 + 2, Y, p.zoom, on); if (on) for (const s of [-1, 1]) { g.fillStyle = '#ffd048'; for (let k = 0; k < 4; k++) g.fillRect(w / 2 + (s < 0 ? -56 - k : 56 + k) - 8, Y + k, 1, 8 - k * 2); } } });
  const help = S.helps(p, ui);
  drawText(g, help, w / 2, bottom + 10, { style: 'dim' });
  if (ui.hand) { const Z = ui.cur.zone === 'foot' ? [w / 2 - 130, L.foot + i0(ui) * 22 - 6] : [L.x + (ui.cur.i % COLS) * CELL + 9, L[ui.cur.zone] + Math.floor(ui.cur.i / COLS) * CELL - 7]; drawItem(g, S, ui.hand.id, ...Z, p, ui.hand.n); }
}
const i0 = (ui) => ui.cur.i;
