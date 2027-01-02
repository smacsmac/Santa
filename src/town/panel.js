// The bag laid open, alone or next to a chest: a cursor, a hand, and squares.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { ITEMS, COLS, ROWS, FULL, drawItem, nameOf, stow } from './items.js';
import { lay, shut, FIRST } from './toolbox.js';
import { BIN, drawBin, drawSure, binned } from './bin.js';
import { FISH } from './fishing.js';
import { css } from '../core/pix.js';
import { glow } from '../core/fx.js';
import { DEER, COATS, NOSES } from '../art/reindeer.js';
import { NAME_LENGTH, suggest, suit, beam, NOSE } from './reindeer.js';
import { ZOOMS } from './farmer.js';
import { THEMES, themeOf } from './theme.js';
import { drawMap, mapping } from './map.js';
import { TRAILS, sample, swatch } from './trail.js';
import { felt, spots, drawRow, tell, choose, asking, drawAsking } from './effects.js';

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
export function square(g, x, y, size, on, hot = false, C = THEMES[0].bag) {
  g.fillStyle = on ? '#ffd048' : C.line; g.fillRect(x, y, size, size);
  g.fillStyle = hot ? C.hot : C.cell; g.fillRect(x + (on ? 2 : 1), y + (on ? 2 : 1), size - (on ? 4 : 2), size - (on ? 4 : 2));
}

/** ui: { box, list, cur: { zone, i }, hand, title }. hand.home: the square it came from, hand.from: the same for a part of a stack; grip: a stack just picked up, while the button is still down; split: how much of it shall be taken away; sure, gone, eat: see bin.js. */
export const openBag = (p) => ({ box: null, title: 'BAG', tabs: true, tab: 0, cur: { zone: 'bag', i: p.row * COLS + p.sel }, hand: null, t: 0 });
export const openBox = (p, box, title, sells = false) => ({ box, title, sells, cur: { zone: 'box', i: 0 }, hand: null, t: 0 });
const foot = (S) => ['RESUME', 'ZOOM', 'THEME', ...(S.team.length > 1 && S.game.input.seats.size > 1 ? ['SWAP GAMEPADS'] : []), 'SAVE AND QUIT'];
/** Which of the steps of the zoom: a full square for the one chosen. */
export function steps(g, x, y, at, on = false) { for (let i = 0; i < ZOOMS.length; i++) { const r = 8 - i; g.fillStyle = '#140c1e'; g.fillRect(x + i * 12, y + i - 1, r + 1, r + 1); g.fillStyle = i === at ? '#ffd048' : on ? '#a89cd8' : '#6c64a0'; g.fillRect(x + i * 12, y + i - 1, r, r); } }
/** The colours to choose from. */
function pots(g, x, y, at) { THEMES.forEach((c, i) => { const X = x + i * 13; g.fillStyle = i === at ? '#ffd048' : '#140c1e'; g.fillRect(X - 1, y - 2, 11, 11); g.fillStyle = '#140c1e'; g.fillRect(X, y - 1, 9, 9); g.fillStyle = c.dot; g.fillRect(X + 1, y, 7, 7); }); }
/** Another colour for boxes and clock: everybody has their own. */
function paint(S, p, d) { p.theme = ((p.theme ?? 0) + d + THEMES.length) % THEMES.length; S.sound('pop'); }
/** Where the menu begins: with two players, the clock hangs over it. */
export const topOf = (w) => (w < 400 ? 84 : 50);
/** The two pages of this menu: names on top of the frame, one next to the other. */
const TABS = ['BAG', 'WORLD MAP'], tabAt = (w) => { const all = TABS.map((s) => tr(s).length * 8 + 22), sum = all[0] + all[1] + 6; let x = Math.round((w - sum) / 2); return all.map((m) => { const r = [x, topOf(w) - 26, m, 20]; x += m + 6; return r; }); };
function drawTabs(g, S, p) {
  const w = p.view.w, C = themeOf(p).bag, all = tabAt(w), d = S.device(p), [l, r] = { keys: ['Q', 'E'], numpad: ['7', '9'], pad: ['LT', 'RT'] }[d] ?? ['', ''];
  all.forEach(([x, y, m, h], i) => { const on = p.ui.tab === i; g.fillStyle = '#0a0618'; g.fillRect(x - 1, y - 1, m + 2, h + 2); g.fillStyle = on ? '#ffd048' : C.line; g.fillRect(x, y, m, h); g.fillStyle = on ? C.hot : C.fill; g.fillRect(x + 1, y + 1, m - 2, h - 2); drawText(g, tr(TABS[i]), x + m / 2 + 1, y + 7, { style: on ? 'gold' : 'steel' }); });
  const key = (s, x) => { if (!s) return; const m = s.length * 8 + 8, y = topOf(w) - 25; g.fillStyle = '#140c1e'; g.fillRect(x - m / 2 - 1, y, m + 2, 18); g.fillStyle = '#8c84b0'; g.fillRect(x - m / 2, y + 1, m, 16); g.fillStyle = '#e8e4f8'; g.fillRect(x - m / 2, y + 1, m, 13); drawText(g, s, x + 1, y + 4, { style: 'ink' }); };
  key(l, all[0][0] - 20); key(r, all[1][0] + all[1][2] + 20);
}
const zones = (p) => (p.ui.box ? ['box', 'bag'] : ['bag', ...(felt(p).length ? ['fx'] : []), 'foot']), squares = (zone) => zone === 'box' || zone === 'bag';
const listOf = (p, zone) => (zone === 'box' ? p.ui.box : p.bag);
/** With two players, bag and garbage can only just fit next to each other. mid: the middle of the bag. */
const layout = (S, p, w) => { const x = w < 400 ? 15 : Math.round((w - WIDE) / 2), mid = x + WIDE / 2; return p.ui.box ? { x, mid, bag: 206, box: 88, foot: 0, top: 58, bottom: 310 } : { x, mid, bag: topOf(w) + 12, fx: topOf(w) + 109, foot: topOf(w) + 138, top: topOf(w), bottom: topOf(w) + 182 + (foot(S).length - 2) * 22 }; };

/** Which square is under a pointer? */
function under(S, p, w, px, py) {
  const L = layout(S, p, w), i = Math.floor((px - L.x) / CELL);
  if (inside(BIN(L), px, py, 5)) return { zone: 'bin', i: ROWS - 1 };
  for (const zone of zones(p)) {
    if (zone === 'fx') { const k = spots(p, L).at.findIndex((r) => inside(r, px, py)); if (k >= 0) return { zone, i: k }; continue; }
    if (zone === 'foot') { for (const [k] of foot(S).entries()) if (Math.abs(py - L.foot - 8 - k * 22) < 11 && Math.abs(px - L.mid) < 110) return { zone, i: k }; continue; }
    const j = Math.floor((py - L[zone]) / CELL);
    if (i >= 0 && i < COLS && j >= 0 && j < ROWS) return { zone, i: j * COLS + i };
  }
  return null;
}
// --- A part of a stack ------------------------------------------------------------------------------------------------
const HOLD = 24, SPLIT = { w: 284, h: 136 };
/** Everything there is to touch: [x, y, w, h, what it does]. */
function knobs(w) {
  const x = Math.round((w - SPLIT.w) / 2), y = 116;
  return { x, y, bar: [x + 26, y + 67, SPLIT.w - 52, 10], keys: [[-10, 26], [-1, 66], [1, 188], [10, 228]].map(([n, a]) => [x + a, y + 35, 30, 22, n]), ok: [x + 82, y + 88, 120, 22] };
}
const inside = ([x, y, w, h], X, Y, r = 0) => X >= x - r && X < x + w + r && Y >= y - r && Y < y + h + r;
/** How many? They end up in the hand, ready to be put down somewhere else. */
function dividing(S, p, c, pointer, down) {
  const { ui } = p, q = ui.split, K = knobs(p.view.w), most = q.all - 1, was = q.n, set = (n) => { q.n = Math.max(1, Math.min(most, n)); }, X = pointer ? pointer.x - p.view.x : -99, Y = pointer?.y ?? -99, press = down.point && !q.held, tap = pointer?.tapped && !q.deaf;
  q.t++; q.held = down.point; if (!down.point) q.deaf = false; // the finger that opened this has to go first
  set(q.n + c.dx - c.dy * 10);
  if (tap) for (const k of K.keys) if (inside(k, X, Y, 2)) set(q.n + k[4]);
  if (press && inside(K.bar, X, Y, 9)) q.slide = true;
  if (q.slide ? down.point : tap && inside(K.bar, X, Y, 9)) set(1 + Math.round(((X - K.bar[0]) / K.bar[2]) * (most - 1)));
  if (q.n !== was) S.sound('move'); else if (c.dx || c.dy) S.sound('deny');
  if (tap && q.slide) { q.slide = false; return null; }
  if (!down.point) q.slide = false;
  if (q.t < 6) return null;
  if (c.no || c.menu || (tap && !inside([K.x, K.y, SPLIT.w, SPLIT.h], X, Y, 4))) { ui.split = null; S.sound('move'); return null; }
  if (!c.ok && !(tap && inside(K.ok, X, Y, 2))) return null;
  const list = listOf(p, q.zone), s = list[q.i];
  s.n -= q.n; ui.hand = { id: s.id, n: q.n, from: { zone: q.zone, i: q.i } }; ui.split = null; S.sound('pop'); S.sound('star');
  return null;
}
function drawSplit(g, S, p) {
  const { ui } = p, q = ui.split, w = p.view.w, K = knobs(w), { x, y } = K, W = SPLIT.w, C = themeOf(p), id = listOf(p, q.zone)[q.i].id, rest = q.all - q.n, mid = Math.round(w / 2), { price } = ITEMS[id];
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(0, 0, w, 360); frame(g, x, y, W, SPLIT.h, C.fill);
  drawText(g, tr('HOW MANY SHALL WE TAKE?'), mid, y + 7, { style: C.head });
  drawText(g, tr(nameOf(id, p.look)) + (price ? ` - ${price * q.n} ${tr('COINS')}` : ''), mid, y + 21, { style: C.text });
  for (const [a, b, m, h, n] of K.keys) { const on = Math.abs(n) === 1; g.fillStyle = C.line; g.fillRect(a, b, m, h); g.fillStyle = on ? C.hot : C.cell; g.fillRect(a + 1, b + 1, m - 2, h - 2); drawText(g, on ? (n < 0 ? '-' : '+') : `${n < 0 ? '-' : '+'}10`, a + m / 2 + 1, b + 7, { style: C.text }); }
  // What goes, what stays
  square(g, mid - 32, y + 33, 26, true); drawItem(g, S, id, mid - 29, y + 36, p, q.n); square(g, mid + 6, y + 33, 26, false); g.globalAlpha = 0.75; drawItem(g, S, id, mid + 9, y + 36, p, rest); g.globalAlpha = 1;
  const [a, b, m, h] = K.bar, k = Math.round((m - 2) * (q.all > 2 ? (q.n - 1) / (q.all - 2) : 0.5)); g.fillStyle = C.line; g.fillRect(a, b, m, h); g.fillStyle = C.cell; g.fillRect(a + 1, b + 1, m - 2, h - 2); for (let i = 0; i < k; i++) { g.fillStyle = (i + b) % 10 < 5 ? '#e84058' : '#fff8f0'; g.fillRect(a + 1 + i, b + 1, 1, h - 2); }
  g.fillStyle = '#8c1838'; g.fillRect(a + k - 3, b - 4, 8, h + 8); g.fillStyle = '#ffd048'; g.fillRect(a + k - 2, b - 3, 6, h + 6);
  const [i, j, u, v] = K.ok; g.fillStyle = C.yes[0]; g.fillRect(i, j, u, v); g.fillStyle = C.yes[1]; g.fillRect(i + 1, j + 1, u - 2, v - 2); drawText(g, tr('TAKE'), i + u / 2, j + 7, { style: C.text });
  drawText(g, tr(S.how('split', p)), mid, y + SPLIT.h - 18, { style: C.text });
}

/** Returns 'close' or 'quit' when it is time to go. down: { key, point }: is the green button still down, or a finger? */
export function panel(S, p, c, pointer, typed = [], down = {}) {
  if (p.ui.looks) return looking(S, p, c, pointer);
  if (p.ui.split) return dividing(S, p, c, pointer, down);
  if (p.ui.off) return asking(S, p, c, pointer);
  if (p.ui.naming) return naming(S, p, c, pointer, typed);
  if (p.ui.tabs) {
    const d = (down.turn ?? 0), i = pointer?.tapped ? tabAt(p.view.w).findIndex((r) => inside(r, pointer.x - p.view.x, pointer.y, 3)) : -1, to = i >= 0 ? i : p.ui.tab + d;
    if (i >= 0 || d) { if (to !== p.ui.tab && to >= 0 && to < TABS.length && !p.ui.hand && !p.ui.grip) { p.ui.tab = to; p.ui.t = Math.min(p.ui.t, 6); S.sound('swish'); } else if (d) S.sound('deny'); return null; }
    if (p.ui.tab) return mapping(S, p, c, pointer);
  }
  if (p.ui.album) return ++p.ui.t > 12 && (c.ok || c.x || c.no || c.menu || pointer?.tapped) ? 'close' : null;
  const { ui } = p, { cur } = ui, w = p.view.w, z = zones(p), before = `${cur.zone}${cur.i}`;
  ui.t++;
  if (ui.cur.zone === 'fx') { const n = felt(p).length; if (!n) ui.cur = { zone: 'foot', i: 0 }; else if (ui.cur.i >= n) ui.cur.i = n - 1; } // one of them may have just worn off
  const on = pointer && under(S, p, w, pointer.x - p.view.x, pointer.y), tap = pointer?.tapped;
  if (on && (pointer.moved || tap)) ui.cur = { ...on };
  if (c.dx || c.dy) {
    const q = ui.cur;
    if (q.zone === 'foot') { if (c.dy < 0 && q.i === 0) ui.cur = z.includes('fx') ? { zone: 'fx', i: 0 } : { zone: 'bag', i: 2 * COLS + 4 }; else if (c.dy) q.i = Math.max(0, Math.min(foot(S).length - 1, q.i + c.dy)); else if (foot(S)[q.i] === 'ZOOM') p.lens(S, c.dx); else if (foot(S)[q.i] === 'THEME') paint(S, p, c.dx); } else if (q.zone === 'fx') { const n = felt(p).length; if (c.dy) ui.cur = c.dy < 0 ? { zone: 'bag', i: 2 * COLS + 4 } : { zone: 'foot', i: 0 }; else q.i = (q.i + c.dx + n) % n; } else if (q.zone === 'bin') { // i: the row it was reached from
      if (c.dx) ui.cur = { zone: 'bag', i: q.i * COLS + (c.dx < 0 ? COLS - 1 : 0) }; else if (c.dy < 0) ui.cur = { zone: 'bag', i: (ROWS - 1) * COLS - 1 }; else if (!ui.box) ui.cur = { zone: z[1], i: 0 };
    } else if (q.zone === 'bag' && c.dx && (q.i % COLS) + c.dx !== Math.max(0, Math.min(COLS - 1, (q.i % COLS) + c.dx))) ui.cur = { zone: 'bin', i: Math.floor(q.i / COLS) }; else {
      const col = (q.i % COLS + c.dx + COLS) % COLS, row = Math.floor(q.i / COLS) + c.dy, k = z.indexOf(q.zone);
      if (row < 0 && k > 0) ui.cur = { zone: z[k - 1], i: (ROWS - 1) * COLS + col }; else if (row >= ROWS && k < z.length - 1) ui.cur = z[k + 1] !== 'bag' ? { zone: z[k + 1], i: 0 } : { zone: z[k + 1], i: col }; else q.i = Math.max(0, Math.min(ROWS - 1, row)) * COLS + col;
    }
  }
  if (`${ui.cur.zone}${ui.cur.i}` !== before) S.sound('move');
  if (ui.eat > 0) ui.eat--;
  if (ui.cur.zone !== 'bin' || !ui.hand) ui.sure = 0; else if (ui.sure) ui.sure++; // whoever goes somewhere else has changed their mind
  const put = () => { const { hand } = ui, n = lay(S, p); if (n) S.drop(S.region(p), hand.id, n, p.x, p.y + 4); }; // back where it came from, or wherever there is room
  if (ui.grip) { // the button stays down: not all of it, then
    const { zone, i, point } = ui.grip, list = listOf(p, zone); // buttons act at once, fingers when they are lifted
    if (!(point ? down.point && on : down.key && ui.hand && !list[i]) || ui.cur.zone !== zone || ui.cur.i !== i) ui.grip = null; else if (++ui.grip.t >= HOLD) { if (!point) list[i] = { id: ui.hand.id, n: ui.hand.n }; const { n } = list[i]; ui.split = { zone, i, all: n, n: Math.floor(n / 2), t: 0, held: point, deaf: point }; ui.hand = ui.grip = null; S.sound('confirm'); return null; }
  }
  if (ui.t > 6 && (c.menu || c.no)) { if (ui.hand && c.no) { put(); S.sound('move'); return null; } put(); return 'close'; }
  if (ui.t < 5) return null;
  const q = ui.cur, parts = (s) => s?.n > 1 && !ITEMS[s.id].tool;
  if (down.point && !ui.press && on && !ui.hand && squares(on.zone) && parts(listOf(p, on.zone)[on.i])) { ui.cur = { ...on }; ui.grip = { ...on, t: 0, point: true }; }
  ui.press = down.point;
  if (c.ok || (tap && on)) {
    if (q.zone === 'fx') { put(); choose(S, p, q.i); return null; }
    if (q.zone === 'foot') {
      const what = foot(S)[q.i];
      if (what === 'ZOOM') { p.lens(S, 1, true); return null; }
      if (what === 'THEME') { const i = tap ? Math.floor((pointer.x - p.view.x - layout(S, p, w).mid - 1) / 13) : -1; paint(S, p, i >= 0 && i < THEMES.length ? i - (p.theme ?? 0) : 1); return null; }
      put(); S.sound('confirm');
      if (what === 'SWAP GAMEPADS') { S.game.input.exchange(); for (const o of S.team) if (o !== p && o.ui) shut(S, o); }
      return what === 'SAVE AND QUIT' ? 'quit' : 'close';
    }
    if (q.zone === 'bin') { binned(S, p, FIRST); return null; }
    const list = listOf(p, q.zone), s = list[q.i];
    if (ui.hand && s?.id === ui.hand.id && !ITEMS[s.id].tool) { const k = Math.min(ui.hand.n, FULL - s.n); s.n += k; ui.hand.n -= k; if (!ui.hand.n) ui.hand = null; } else { if (ui.sells && q.zone === 'box' && ui.hand && !ITEMS[ui.hand.id].price) { S.sound('deny'); S.hint(p, 'TOOLS STAY IN YOUR BAG!'); return null; } const was = ui.hand; ui.grip = !was && parts(s) ? { zone: q.zone, i: q.i, t: 0 } : null; list[q.i] = was && { id: was.id, n: was.n }; ui.hand = s ? { id: s.id, n: s.n, home: was ? was.home : { zone: q.zone, i: q.i } } : null; }
    if (s || list[q.i]) S.sound('pop');
  } else if (c.x && squares(q.zone)) { // blue: straight across to the other side, or one at a time when alone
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
  const w = p.view.w, ids = Object.keys(FISH), n = ids.filter((id) => S.fish[id]).length, narrow = w < 400, W = narrow ? 296 : 420, x = Math.round((w - W) / 2), y = narrow ? 62 : 74, col = narrow ? 1 : 2, high = narrow ? 21 : 34, H = 40 + Math.ceil(ids.length / col) * high, C = themeOf(p);
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360);
  frame(g, x, y, W, H, C.fill);
  drawText(g, `${tr('THE FISH OF CHRISTMAS TOWN')} ${n}/${ids.length}`, w / 2, y + 10, { style: C.head });
  ids.forEach((id, i) => {
    const X = x + 12 + (i % col) * 202, Y = y + 30 + Math.floor(i / col) * high, k = S.fish[id];
    g.fillStyle = C.sky; g.fillRect(X, Y, 20 + 4, 20); g.fillStyle = C.snow; g.fillRect(X, Y + 12, 24, 8); g.drawImage(k ? S.art.icons[id] : S.art.shadow[id], X + 2, Y); if (k > 1 && !narrow) drawText(g, String(k), X + 25, Y + 13, { align: 'right', style: 'white' });
    if (narrow) { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 6, { align: 'left', style: C.text }); drawText(g, k ? `${S.sizes[id] ? `${S.sizes[id]} CM` : k}` : tr(WHERE(id)), x + W - 10, Y + 6, { align: 'right', style: k ? C.head : C.text }); } else { drawText(g, k ? tr(ITEMS[id].name) : '? ? ?', X + 30, Y + 1, { align: 'left', style: C.text }); drawText(g, k ? `${ITEMS[id].price} ${tr('COINS')} - ${S.sizes[id] ? `${tr('BEST')}: ${S.sizes[id]} CM` : `${tr('CAUGHT')}: ${k}`}` : tr(WHERE(id)), X + 30, Y + 13, { align: 'left', style: k ? C.head : C.text }); }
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
  const { ui } = p, w = p.view.w, big = w > 400, at = keyAt(w), W = big ? 292 : 268, x = Math.round((w - W) / 2), y = 60, t = S.t, C = themeOf(p);
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(0, 0, w, 360); frame(g, x, y, W, 250, C.fill);
  drawText(g, tr(ui.ask ?? 'WHAT IS ITS NAME?'), w / 2, y + 9, { style: C.head });
  g.fillStyle = C.sky; g.fillRect(x + 12, y + 26, 70, 76); g.fillStyle = C.snow; g.fillRect(x + 12, y + 80, 70, 22);
  if (ui.d.coat === undefined) g.drawImage(S.art.model.igloo, x + 17, y + 38, 60, 60); else { const set = suit(S, ui.d); g.drawImage(t % 170 < 8 ? set.d.blink : set.d.stand, x + 47 - DEER.cx, y + 97 - DEER.foot); }
  // One square per letter
  const n = ui.max ?? NAME_LENGTH, s = n > 10 ? 16 : 17, X = x + (n > 10 ? 90 : 92), Y = y + 54; for (let i = 0; i < n; i++) { g.fillStyle = C.edge; g.fillRect(X + i * s, Y + 16, s - 3, 2); const ch = ui.str[i]; if (ch) drawText(g, ch, X + i * s + 8, Y + 2, { style: C.text }); else if (i === ui.str.length && t % 40 < 24) { g.fillStyle = C.arrow; g.fillRect(X + i * s + 3, Y + 1, 2, 12); } }
  KEYS.forEach((k, i) => { const [a, b, m, h] = at[i], hot = i === ui.cur; g.fillStyle = C.rule; g.fillRect(a, b + 1, m, h); g.fillStyle = hot ? C.arrow : C.line; g.fillRect(a, b, m, h); g.fillStyle = hot ? C.hot : i === DONE - 1 ? C.yes[1] : C.cell; g.fillRect(a + (hot ? 2 : 1), b + (hot ? 2 : 1), m - (hot ? 4 : 2), h - (hot ? 4 : 2)); drawText(g, k === ' ' ? tr('BLANK') : k.length > 1 ? tr(k) : k, a + m / 2 + 1, b + Math.round(h / 2) - 4, { style: hot ? C.on : C.text }); });
  drawText(g, tr(S.how('name', p)), w / 2, y + 258, { style: 'white' });
}
// --- The looks of a reindeer ------------------------------------------------------------------------------------------
const VIEWS = ['d', 'f', 's', 'b', 'u', 'b', 's', 'f'], COAT_NAMES = ['BROWN', 'WHITE', 'CHOCOLATE', 'SILVER', 'GINGER'];
/** Three rows of squares and a button. */
function swatches(w) {
  const row = (n, y, s) => Array.from({ length: n }, (_, i) => [Math.round(w / 2 - (n * s) / 2) + i * s, y, s - 4, 22]);
  return [row(COATS.length, 178, 40), row(NOSES.length, 217, 29), row(TRAILS.length, 256, 40), [[Math.round(w / 2) - 60, 287, 120, 24]]];
}
/** ui: { looks, d, coat, nose, trail, row } */
function looking(S, p, c, pointer) {
  const { ui } = p, all = swatches(p.view.w), PART = ['coat', 'nose', 'trail'], worn = () => PART.map((k) => ui[k]).join('/'), was = worn(), tap = pointer?.tapped, X = pointer ? pointer.x - p.view.x : -99, wear = (row, i) => { if (PART[row]) ui[PART[row]] = i; };
  ui.t++;
  if (c.dy) { ui.row = Math.max(0, Math.min(3, ui.row + c.dy)); S.sound('move'); }
  if (c.dx && ui.row < 3) { const n = all[ui.row].length; wear(ui.row, (ui[PART[ui.row]] + c.dx + n) % n); }
  let done = c.menu;
  if (tap) all.forEach((list, row) => list.forEach((r, i) => { if (inside(r, X, pointer.y, 2)) { ui.row = row; wear(row, i); if (row > 2) done = true; } }));
  if (was !== worn()) { S.sound('pop'); if (ui.row < 2) ui.puff = 14; }
  if (ui.puff > 0) ui.puff--;
  if (ui.t < 8) return null;
  if (c.no) { S.sound('move'); return 'close'; } // as it was
  if (c.ok) { if (ui.row > 2) done = true; else { ui.row++; S.sound('move'); } }
  if (!done) return null;
  const { d, coat, nose, trail } = ui, R = S.region(p); Object.assign(d, { coat, nose, trail });
  for (let i = 0; i < 3; i++) R.bits.push(...S.puff(d.x, d.y - 14 - i * 6, 6, ['#ffffff', '#ffe070', css(beam(S, d) ?? 0xffb0d0)][i], 26)); S.sound('star'); S.sound('bells'); S.sound('confirm');
  return 'close';
}
function drawLooks(g, S, p) {
  const { ui } = p, w = p.view.w, big = w > 400, W = big ? 330 : 290, x = Math.round((w - W) / 2), y = 14, mid = Math.round(w / 2), t = ui.t, C = themeOf(p), leap = ui.row === 2, d = { ...ui.d, coat: ui.coat, nose: ui.nose }, set = suit(S, d), light = beam(S, d), all = swatches(w);
  g.fillStyle = 'rgba(8,4,26,0.5)'; g.fillRect(0, 0, w, 360); frame(g, x, y, W, 303, C.fill);
  drawText(g, tr('HOW SHALL IT LOOK?'), mid, y + 7, { style: C.head });
  // Night, so that the nose shows what it can do
  const [a, b, m, h] = [x + 10, y + 21, W - 20, 126]; g.save(); g.beginPath(); g.rect(a, b, m, h); g.clip();
  for (let i = 0; i < h; i += 4) { const k = i / h; g.fillStyle = `rgb(${Math.round(22 + k * 40)},${Math.round(24 + k * 48)},${Math.round(64 + k * 70)})`; g.fillRect(a, b + i, m, 4); }
  g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { g.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.03 + i)); g.fillRect(a + ((i * 73) % m), b + ((i * 37) % 70), 1, 1); } g.globalAlpha = 1;
  g.fillStyle = '#8898d0'; g.beginPath(); g.ellipse(mid, b + h + 26, m * 0.7, 52, 0, 0, 7); g.fill(); g.fillStyle = '#a4b4e4'; g.beginPath(); g.ellipse(mid, b + h + 30, m * 0.62, 50, 0, 0, 7); g.fill();
  const Z = 1.6, turn = Math.floor(t / 70) % 12, view = leap ? 's' : turn < 4 ? 'd' : VIEWS[turn - 4], flip = !leap && turn - 4 > 4, img = set[view], fx = leap ? mid + 44 : mid, up = leap ? 7 + Math.sin(t * 0.06) * 5 : 0, fy = b + h - 10 - Math.round(up); // most of the time it looks at whoever is choosing
  g.fillStyle = 'rgba(16,16,56,0.35)'; g.beginPath(); g.ellipse(fx, b + h - 12, 34 - up * 0.6, 8 - up * 0.15, 0, 0, 7); g.fill();
  if (leap && ui.trail) sample(g, ui.trail, fx, fy, t, 220);
  if (light) glow(g, fx, fy - 40, 92, light, 0.34);
  g.save(); g.translate(fx, fy); g.scale(flip ? -Z : Z, Z); g.drawImage(leap ? (t % 24 < 12 ? img.a : img.b) : (view !== 'u' && view !== 'b' && t % 170 < 8 && img.blink) || img.stand, -DEER.cx, -DEER.foot); g.restore();
  if (light && NOSE[view]) { const [u, v] = NOSE[view]; glow(g, fx + (flip ? -Z : Z) * u, fy - Z * v, 30, light, 0.75 + 0.15 * Math.sin(S.t * 0.09)); }
  if (ui.puff) for (let i = 0; i < 14; i++) { const k = 14 - ui.puff, q = i * 0.45, r = 20 + k * 4; g.fillStyle = ['#ffffff', '#ffe070', '#ffb0d0'][i % 3]; g.globalAlpha = ui.puff / 14; g.fillRect(Math.round(fx + Math.cos(q) * r * 1.2), Math.round(fy - 56 + Math.sin(q) * r), 3, 3); } g.globalAlpha = 1;
  g.restore(); g.fillStyle = C.edge; for (const [i, j, k, l] of [[a - 1, b - 1, m + 2, 1], [a - 1, b + h, m + 2, 1], [a - 1, b, 1, h], [a + m, b, 1, h]]) g.fillRect(i, j, k, l);
  drawText(g, `${tr('ITS COAT')}: ${tr(COAT_NAMES[ui.coat])}`, mid, 167, { style: ui.row === 0 ? C.on : C.text }); drawText(g, `${tr('ITS NOSE')}: ${tr(NOSES[ui.nose].name)}`, mid, 206, { style: ui.row === 1 ? C.on : C.text });
  drawText(g, `${tr('WHEN IT LEAPS')}: ${tr(TRAILS[ui.trail])}`, mid, 245, { style: ui.row === 2 ? C.on : C.text });
  const cell = ([i, j, k, l], on, hot, fill) => { g.fillStyle = on ? (hot && S.t % 24 < 17 ? C.arrow : C.text === 'ink' ? '#8c5c28' : '#c8b8f0') : C.line; const o = on ? 2 : 1; g.fillRect(i - o, j - o, k + o * 2, l + o * 2); fill(i, j, k, l); };
  all[0].forEach((r, i) => cell(r, i === ui.coat, ui.row === 0, (X, Y, k, l) => { const c = COATS[i]; g.fillStyle = css(c[5]); g.fillRect(X, Y, k, l); g.fillStyle = css(c[7]); g.fillRect(X, Y, k, 5); g.fillStyle = css(c[3]); g.fillRect(X, Y + l - 5, k, 5); }));
  all[1].forEach((r, i) => cell(r, i === ui.nose, ui.row === 1, (X, Y, k, l) => {
    g.fillStyle = '#2c3468'; g.fillRect(X, Y, k, l); const n = NOSES[i], cx = X + k / 2, cy = Y + l / 2;
    if (!n.dye && i) { NOSES.filter((q) => q.dye).forEach((q, j) => { g.fillStyle = css(q.dye[5]); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 8, (j / 7) * 6.283, ((j + 1) / 7) * 6.283); g.fill(); }); return; }
    const R = i ? 7 : 5; g.fillStyle = css(n.dye ? n.dye[3] : 0x140c1e); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = css(n.dye ? n.dye[5] : 0x383048); g.beginPath(); g.arc(cx - 0.5, cy - 0.5, R - 1.5, 0, 7); g.fill(); g.fillStyle = css(n.dye ? n.dye[8] : 0x8c84a0); g.fillRect(cx - 3, cy - 4, 3, 2);
  }));
  all[2].forEach((r, i) => cell(r, i === ui.trail, ui.row === 2, (X, Y, k, l) => swatch(g, i, X, Y, k, l)));
  const [i, j, k, l] = all[3][0], hot = ui.row > 2; g.fillStyle = hot ? C.arrow : C.yes[0]; g.fillRect(i, j, k, l); g.fillStyle = hot ? C.hot : C.yes[1]; g.fillRect(i + (hot ? 2 : 1), j + (hot ? 2 : 1), k - (hot ? 4 : 2), l - (hot ? 4 : 2)); drawText(g, tr('READY'), i + k / 2 + 1, j + 8, { style: hot ? C.on : C.text });
  drawText(g, tr(S.how('look', p)), mid, y + 313, { style: 'white' });
}
export function drawPanel(g, S, p) {
  if (p.ui.looks) { drawLooks(g, S, p); return; }
  if (p.ui.naming) { drawNaming(g, S, p); return; }
  if (p.ui.album) { drawAlbum(g, S, p); return; }
  if (p.ui.tab) { drawMap(g, S, p); drawTabs(g, S, p); return; }
  const { ui } = p, w = p.view.w, L = layout(S, p, w), { top, bottom, mid } = L, C = themeOf(p).bag;
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360);
  frame(g, L.x - 10, top, WIDE + 20, bottom - top, C.fill);
  if (ui.tabs) drawTabs(g, S, p); else drawText(g, tr(ui.title), mid, top + 10, { style: 'fire' });
  const grid = (list, y, zone) => { for (let i = 0; i < COLS * ROWS; i++) { const x = L.x + (i % COLS) * CELL, v = y + Math.floor(i / COLS) * CELL, on = ui.cur.zone === zone && ui.cur.i === i, s = list[i]; square(g, x + 1, v + 1, CELL - 2, on && S.t % 24 < 17, zone === 'bag' && Math.floor(i / COLS) === p.row, C); if (s) drawItem(g, S, s.id, x + 3, v + 3, p, s.n); } };
  if (ui.box) { grid(ui.box, L.box, 'box'); drawText(g, tr('BAG'), mid, L.bag - 14, { style: 'steel' }); }
  grid(p.bag, L.bag, 'bag');
  if (!ui.box) drawRow(g, S, p, L, C);
  const b = BIN(L), bin = ui.cur.zone === 'bin'; frame(g, ...b, C.fill); drawBin(g, S, ui, b, bin);
  const s = ui.hand ?? (squares(ui.cur.zone) ? listOf(p, ui.cur.zone)[ui.cur.i] : null), y = ui.box ? 292 : L.bag + 86;
  if (ui.cur.zone === 'fx') drawText(g, tell(p, ui.cur.i), mid, y, { style: 'gold' }); else if (s) { const { price } = ITEMS[s.id], label = tr(nameOf(s.id, p.look)); drawText(g, price ? `${label} - ${price * s.n} ${tr('COINS')}` : label, mid, y, { style: 'gold' }); } else if (bin) drawText(g, ui.gone ? `${tr('THROWN AWAY')}: ${tr(nameOf(ui.gone.id, p.look))}` : tr('GARBAGE CAN: TAKE SOMETHING FIRST'), mid, y, { style: ui.gone ? 'rose' : 'gold' }); else if (ui.sells) drawText(g, tr('SOLD TONIGHT WHILE YOU SLEEP'), mid, y, { style: 'gold' });
  if (!ui.box) foot(S).forEach((f, i) => { const on = ui.cur.zone === 'foot' && ui.cur.i === i, Y = L.foot + 4 + i * 22, zoom = f === 'ZOOM' || f === 'THEME'; drawText(g, tr(f), mid - (zoom ? 8 : 0), Y, { style: on ? (S.t % 22 < 14 ? 'gold' : 'white') : 'steel', align: zoom ? 'right' : 'center' }); if (zoom) { if (f === 'ZOOM') steps(g, mid + 4, Y, p.zoom, on); else pots(g, mid + 3, Y, p.theme ?? 0); if (on) for (const s of [-1, 1]) { g.fillStyle = '#ffd048'; for (let k = 0; k < 4; k++) g.fillRect(s < 0 ? mid - 18 - tr(f).length * 8 - k : mid + (f === 'ZOOM' ? 56 : 86) + k, Y + k, 1, 8 - k * 2); } } });
  const help = S.helps(p, ui);
  drawText(g, help, w / 2, bottom + 10, { style: 'white' });
  if (ui.hand || ui.grip) { const Z = ui.cur.zone === 'fx' ? [mid - 130, L.fx] : ui.cur.zone === 'foot' ? [mid - 130, L.foot + i0(ui) * 22 - 6] : bin ? [b[0] + 1, b[1] - 15 + Math.round(Math.sin(S.t * 0.12) * 2)] : [L.x + (ui.cur.i % COLS) * CELL + 9, L[ui.cur.zone] + Math.floor(ui.cur.i / COLS) * CELL - 7]; if (ui.hand) drawItem(g, S, ui.hand.id, ...Z, p, ui.hand.n); if (ui.grip?.t > 6) { const [X, Y] = Z, k = Math.min(1, (ui.grip.t - 6) / (HOLD - 6)); g.fillStyle = '#140c1e'; g.fillRect(X - 1, Y + 23, 22, 5); g.fillStyle = '#58e060'; g.fillRect(X, Y + 24, Math.round(20 * k), 3); } }
  if (ui.sure && ui.hand) drawSure(g, S, p, L.x, L.bag);
  if (ui.split) drawSplit(g, S, p);
  if (ui.off) drawAsking(g, S, p);
}
const i0 = (ui) => ui.cur.i;
