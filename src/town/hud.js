// Hearts, clock, purse and the ten squares at the bottom of the picture.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { css } from '../core/pix.js';
import { plate, bigText, wrap, sprite } from '../stage/draw.js';
import { JUMP_PAD, SABER_PAD, PAUSE_PAD, BELL_PAD, HOLD_PAD } from '../core/input.js';
import { swapButton } from '../stage/hud.js';
import { frame, square, steps } from './panel.js';
import { iconOf } from './effects.js';
import { nameOf as whoIs } from './folk.js';
import { bauble, weekday, date, season, hour, DAWN } from './clock.js';
import { COLS, ROWS, HOUR, drawItem, nameOf, count, ITEMS } from './items.js';
import { SNOW_NEEDED } from './talk.js';
import { isRod } from './fishing.js';
import { herdOf } from './reindeer.js';
import { PLANS, have, onFarm } from './build.js';
import { milked } from './dairy.js';
import { themeOf } from './theme.js';

const CELL = 26;
export const barAt = (w) => ({ x: Math.round((w - COLS * CELL) / 2), y: 328 });
/** Which square of the bar is under a point of this view? */
export const slotAt = (w, x, y) => { const b = barAt(w), i = Math.floor((x - b.x) / CELL); return y > b.y - 4 && i >= 0 && i < COLS ? i : -1; };
export const PANEL = { w: 162, h: 48 };
export const panelAt = (S) => (S.team.length > 1 ? 320 - PANEL.w / 2 : 640 - PANEL.w - 8 - (S.game.input.device === 'touch' ? 38 : 0));

export function drawClock(g, S) {
  const x = panelAt(S), y = 7, { w, h } = PANEL, C = themeOf(S.team[0]);
  frame(g, x, y, w, h, C.fill);
  bauble(g, x + 21, y + 26, S.time);
  const L = x + 42;
  drawText(g, `${tr(weekday(S.day))} ${date(S.day)}`, L, y + 5, { align: 'left', style: C.head });
  drawText(g, tr(season(S.day)), x + w - 5, y + 5, { align: 'right', style: C.text });
  g.fillStyle = C.rule; g.fillRect(L, y + 16, w - 47, 1);
  drawText(g, hour(S.time), L, y + 20, { align: 'left', style: S.time > 1440 && S.t % 30 < 15 ? C.low : C.text });
  // A snowflake for the season
  const X = x + w - 12, Y = y + 24; g.fillStyle = C.text === 'ink' ? '#4890d8' : '#a0d8ff'; g.fillRect(X, Y - 5, 1, 11); g.fillRect(X - 5, Y, 11, 1); for (const [i, j] of [[-3, -3], [3, 3], [3, -3], [-3, 3], [-2, -2], [2, 2], [2, -2], [-2, 2]]) g.fillRect(X + i, Y + j, 1, 1); g.fillRect(X - 1, Y - 4, 3, 1); g.fillRect(X - 1, Y + 4, 3, 1); g.fillRect(X - 4, Y - 1, 1, 3); g.fillRect(X + 4, Y - 1, 1, 3);
  g.drawImage(S.art.icons.coin, 0, 0, 20, 20, L - 2, y + 31, 16, 16);
  const n = (p) => { const v = Math.round(p.purse ?? S.coins(p)); return v > 99999 ? `${Math.floor(v / 1000)}K` : String(v); }, duo = S.purses && S.team.length > 1;
  drawText(g, n(S.team[duo ? 1 : 0]), x + w - 5, y + 35, { align: 'right', style: C.text });
  if (duo) { drawText(g, n(S.team[0]), L + 13, y + 35, { align: 'left', style: C.text }); g.fillStyle = C.rule; g.fillRect(L + 57, y + 33, 1, 11); } // two purses: each on the side of whoever it belongs to
}
export function goal(S, p) {
  const n = count(p.bag, 'snow'), R = S.region(p), has = (id) => count(p.bag, id) > 0;
  if (p.quest === 0) return R.name === 'beach' ? tr('FOLLOW THE PATH EAST') : tr('TALK TO NOUGAT');
  if (p.quest === 1) return n < SNOW_NEEDED ? `${tr('SNOW')} ${n}/${SNOW_NEEDED}` : tr('GO BACK TO NOUGAT');
  if (p.quest === 2) return tr('TALK TO NOUGAT');
  if ((R.name === 'town' || R.name === 'castle') && !S.told.has('fox')) return tr(R.name === 'town' && !S.told.has('castle') ? 'GO AND SEE THE CASTLE' : 'SAY HELLO TO CLEMENTINE AT THE BAR');
  if (S.told.has('harvested') && !S.told.has('sold') && has('cane')) return tr('PUT YOUR CANES IN THE RED SACK');
  if (S.told.has('harvested') || (S.told.has('sown') && !S.ripe)) { const more = river(S, p, R); if (more || S.told.has('harvested')) return more; }
  if (!has('hoe') && !S.told.has('tilled')) return tr('OPEN THE CHEST IN YOUR IGLOO');
  if (!S.told.has('tilled')) return tr('PREPARE THE GROUND WITH THE HOE');
  if (!S.told.has('sown')) return tr('SOW YOUR SEEDS');
  return S.ripe ? tr('PICK YOUR CANDY CANES!') : tr('RIPE IN THREE NIGHTS: SLEEP WELL!');
}
/** The first steps by the water. */
function river(S, p, R) {
  const has = (id) => count(p.bag, id) > 0;
  if (!S.told.has('moustache')) return R.name === 'river' || R.name === 'shop' ? tr('TALK TO MOUSTACHE AT THE FISHING SHOP') : tr('NEW: A RIVER, NORTH OF THE FARM!');
  if (!S.told.has('fished')) return p.bag.some((s) => s && isRod(s.id)) ? tr('CATCH YOUR FIRST FISH') : null;
  if (!S.told.has('cook')) return tr('SAY HELLO AT THE GOLDEN PUDDING');
  // Then the reindeer
  const own = herdOf(S, p);
  if (!own.length) return R.name === 'river' ? tr('TAME A REINDEER IN THE MEADOW') : tr('NEW: WILD REINDEER BY THE RIVER!');
  // What is still missing for something Nougat could build
  const build = (key, name, ask) => { const list = Object.entries(PLANS[key].cost).map(([id, n]) => [id, Math.min(n, have(S, p, id)), n]); return list.some(([, a, n]) => a < n) ? { s: tr(name), list } : tr(ask); };
  if (!S.posts[p.own]) return build('hitch', 'A POST FOR YOUR REINDEER', 'ASK NOUGAT FOR A CANDY CANE POST');
  // The middle of town
  if (S.told.has('forest') || S.told.has('town')) {
    if (!S.told.has('town')) return tr(R.name === 'river' || R.name === 'forest' ? 'FOLLOW THE SIGNS TO THE TOWN CENTRE' : 'NEW: THE TOWN CENTRE, EAST OF THE RIVER!');
    if (!S.told.has('castle')) return tr('GO AND SEE THE CASTLE');
    if (!S.told.has('fox')) return tr('SAY HELLO TO CLEMENTINE AT THE BAR');
  }
  // The forest, and cheese
  if (!S.told.has('forest')) return tr('NEW: A FOREST, EAST OF THE FARM!');
  if (!S.told.has('pistachio')) return tr(R.name === 'forest' ? 'TALK TO PISTACHIO AT THE OLD TREE' : 'SOMEBODY LIVES IN THE FOREST...');
  if (!S.told.has('milked')) return own.some((d) => !milked(S, d)) ? tr(has('pail') ? 'MILK YOUR REINDEER' : 'TAKE THE BUCKET FROM YOUR CHEST') : null;
  if (!S.told.has('cheese')) {
    if (!onFarm(S, 'press')) return build('press', 'CHEESE MACHINE', 'ASK NOUGAT FOR THE CHEESE MACHINE');
    if (!S.told.has('pressed')) return tr(have(S, p, 'milk') ? 'PUT THE MILK IN THE CHEESE MACHINE' : 'MILK YOUR REINDEER');
    return null;
  }
  if (!S.told.has('cheesegift')) return has('cheese') || has('brie') ? tr('LET PISTACHIO TASTE YOUR CHEESE') : null;
  if (S.barn || own.length < 2) return null;
  return build('stable', 'A STABLE', 'ASK NOUGAT FOR A STABLE');
}
export const PAINT = { yellow: ['#8c5408', '#f8b818', '#fff0a0'], green: ['#0c5c28', '#30b850', '#a0f4a0'], blue: ['#143c8c', '#3890ff', '#b0dcff'], red: ['#80142c', '#e83848', '#ffb0b0'] };
const CAPS = { keys: { green: 'SPACE', blue: 'X', red: 'C', yellow: 'V' }, numpad: { green: '0', blue: 'ENTER', red: '.', yellow: '+' }, pad: { green: 'A', blue: 'X', red: 'B', yellow: 'Y' }, touch: { green: '', blue: '', red: '', yellow: '' } };
/** The button itself, as it looks on whatever this player is holding. x, y: its middle. */
export function button(g, S, p, what, x, y, down = false) {
  const d = S.device(p), [edge, face, shine] = PAINT[what], s = tr(CAPS[d][what]), key = d === 'keys' || d === 'numpad', w = key ? Math.max(22, s.length * 8 + 12) : 24, X = Math.round(x - w / 2), Y = Math.round(y - 11), o = down ? 3 : 0;
  if (key) {
    g.fillStyle = '#140c1e'; g.fillRect(X - 1, Y + o, w + 2, 24 - o); g.fillRect(X, Y - 1 + o, w, 26 - o);
    g.fillStyle = edge; g.fillRect(X, Y + o, w, 24 - o); g.fillStyle = face; g.fillRect(X, Y + o, w, 19); g.fillStyle = shine; g.fillRect(X + 1, Y + o, w - 2, 1); g.fillRect(X, Y + 1 + o, 1, 16);
  } else {
    const disc = (r, c, v) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const k = Math.round(Math.sqrt(r * r + r * 0.8 - j * j)); g.fillRect(Math.round(x) - k, Math.round(y) + j + v, k * 2 + 1, 1); } };
    disc(13, '#140c1e', 1); disc(12, edge, 2); disc(12, '#140c1e', o - 1); disc(11, face, o - 1); g.fillStyle = shine; g.fillRect(Math.round(x) - 5, Math.round(y) - 10 + o, 10, 1); g.fillRect(Math.round(x) - 8, Math.round(y) - 8 + o, 3, 2);
  }
  if (s) drawText(g, s, Math.round(x) + 1, Y + (key ? 6 : 6) + o, { style: 'white' });
}
/** What this player has eaten, and for how many hours it still works. */
function effects(g, S, p, X, right) {
  Object.entries(p.fx).filter(([, n]) => n > 0).forEach(([k, n], i, all) => {
    const step = S.team.length > 1 && all.length > 4 ? 23 : 28, x = right ? X - 30 - i * step : X + 112 + i * step;
    if (n < 500 && S.t % 30 < 10) return;
    plate(g, x, 3, 25, 24, 0.5); g.drawImage(iconOf(S, k), x + 2, 3); drawText(g, `${Math.ceil(n / HOUR)}H`, x + 26, 17, { align: 'right', style: 'gold' });
  });
}
/** What to do next: a line of text, and if something has to be collected, how much of it there is. */
function task(g, S, p, G, w, right) {
  const L = wrap(G.s ?? G, S.team.length > 1 ? 20 : 40), rows = [[]], most = S.team.length > 1 ? 176 : 330; let at = 0, wide = 0;
  for (const [id, a, n] of G.list ?? []) { const s = `${a}/${n}`, k = s.length * 8 + 28; if (at + k > most) { rows.push([]); at = 0; } rows.at(-1).push([id, s, at, a >= n]); at += k; wide = Math.max(wide, at); }
  const W = Math.max(Math.max(...L.map((l) => l.length)) * 8 + 24, G.list ? wide + 8 : 0), H = L.length * 12 + 6 + (G.list ? rows.length * 19 + 1 : 0), x = right ? w - W - 3 : 3;
  plate(g, x, 30, W, H, 0.5); g.fillStyle = '#ffd048'; g.fillRect(x + 6, 35, 6, 6); g.fillStyle = '#fff8d0'; g.fillRect(x + 7, 36, 2, 2);
  L.forEach((l, i) => drawText(g, l, x + 17, 34 + i * 12, { align: 'left', style: 'white' }));
  if (G.list) rows.forEach((row, j) => row.forEach(([id, s, X, ok]) => { const y = 34 + L.length * 12 + j * 19; g.drawImage(S.art.icons[id], x + 5 + X, y - 2); drawText(g, s, x + 26 + X, y + 5, { align: 'left', style: ok ? 'gold' : 'white' }); }));
}
/** Everything that belongs to one player, in a view of their own. */
/** While holding on, the four keys take the place of the bar; a mouse can click them. */
const GRIP = ['green', 'blue', 'red', 'yellow'];
function grip(S, p) {
  const caps = CAPS[S.device(p)], ws = GRIP.map((k) => Math.max(26, tr(caps[k]).length * 8 + 14)), all = ws.reduce((a, b) => a + b + 8, -8);
  let x = p.view.w / 2 - all / 2; return GRIP.map((k, i) => { const r = { k, x: x + ws[i] / 2, w: ws[i], y: 340 }; x += ws[i] + 8; return r; });
}
export const gripped = (S, p, x, y) => grip(S, p).find((r) => Math.abs(x - r.x) < r.w / 2 + 3 && Math.abs(y - r.y) < 18)?.k;
export function drawHud(g, S, p) {
  const { w } = p.view, { props } = S.art, right = p.seat === 1 && S.team.length > 1, X = right ? w - 111 : 3, touch = S.game.input.device === 'touch';
  if (p.ui) return;
  plate(g, X, 3, 108, 24, 0.5);
  for (let i = 0; i < 5; i++) g.drawImage(i < p.hearts ? props.heart : props.heartEmpty, X + 5 + i * 20, 5 - (p.hearts === 1 && !i && S.t % 40 < 8 ? 1 : 0));
  effects(g, S, p, X, right);
  if (p.box || p.plot) return;
  const G = p.script || p.asleep || p.line || p.tame ? null : goal(S, p);
  if (G) task(g, S, p, G, w, right);
  if (p.tame && /keys|numpad/.test(S.device(p))) {
    const L = grip(S, p), a = L[0], z = L[3]; plate(g, Math.round(a.x - a.w / 2) - 8, 323, Math.round(z.x + z.w / 2 - a.x + a.w / 2) + 16, 34, 0.6);
    for (const r of L) { const on = r.k === p.tame.key; g.globalAlpha = on ? 1 : 0.45; button(g, S, p, r.k, r.x, r.y - (on ? 2 : 0), !on); } g.globalAlpha = 1; return;
  }
  // The bar
  const b = barAt(w), q = p.held, C = themeOf(p).bag;
  frame(g, b.x - 1, b.y - 1, COLS * CELL + 2, CELL + 1, C.fill);
  for (let i = 0; i < COLS; i++) {
    const s = p.bag[p.row * COLS + i], on = i === p.sel;
    square(g, b.x + i * CELL + 1, b.y, CELL - 2, on, false, C);
    if (s) drawItem(g, S, s.id, b.x + i * CELL + 3, b.y + 2 - (on && S.t % 40 < 20 && p.show ? 1 : 0), p, s.n);
  }
  for (let i = 0; i < ROWS; i++) { g.fillStyle = '#140c1e'; g.fillRect(b.x - 14, b.y + 1 + i * 8, 7, 7); g.fillStyle = i === p.row ? '#ffd048' : '#6c64a0'; g.fillRect(b.x - 13, b.y + 2 + i * 8, 5, 5); }
  if (q && p.show) { const s = tr(nameOf(q.id, p.look)), W = s.length * 8 + 14; g.globalAlpha = Math.min(1, p.show / 16); plate(g, w / 2 - W / 2, b.y - 22, W, 16, 0.66); drawText(g, s, w / 2, b.y - 18, { style: 'gold' }); g.globalAlpha = 1; }
  p.got.forEach((q2, i) => { const y = b.y - 24 - i * 20, a = Math.min(1, (100 - q2.t) / 16); g.globalAlpha = a; plate(g, 4, y, 52, 18, 0.6); g.drawImage(S.art.icons[q2.id], 5, y - 1); g.globalAlpha = a; drawText(g, `+${q2.n}`, 28, y + 5, { align: 'left', style: 'white' }); g.globalAlpha = 1; });
  if (S.team.length > 1 && S.t % 900 < 160 && !Object.values(p.fx).some((n) => n > 0)) drawText(g, p.seat ? '2P' : '1P', right ? w - 124 : 122, 11, { style: p.seat ? 'gold' : 'red' });
  if (touch && !p.seat) thumbs(g, S, p);
}
/** Just after somebody has moved closer or further away. */
export function drawZoom(g, S, p) {
  const w = 104, x = Math.round(p.view.w / 2 - w / 2), y = p.ui ? 6 : 284;
  if (p.ui) return;
  g.globalAlpha = Math.min(1, p.zoomed / 16); plate(g, x, y, w, 18, 0.7); drawText(g, 'ZOOM', x + 8, y + 5, { align: 'left', style: 'gold' }); steps(g, x + 48, y + 5, p.zoom); g.globalAlpha = 1;
}
export function drawHint(g, S, p) {
  const h = p.hints[0];
  if (!h || p.box || p.ui || p.plot || S.shout) return;
  const L = wrap(h.text, Math.floor((p.view.w - 24) / 8)), w = Math.max(...L.map((l) => l.length)) * 8 + 20, x = p.view.w / 2, y = p.milk ? 238 : S.team.length > 1 ? 84 : 62; // out of the way of the two buttons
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
  if (input.bucking) { ring(HOLD_PAD.x, HOLD_PAD.y, HOLD_PAD.r, 0.45, '#f8b818'); ring(HOLD_PAD.x, HOLD_PAD.y, HOLD_PAD.r - 4, 0.16); }
  if (p.tame?.key) { const b = { green: JUMP_PAD, blue: SABER_PAD, yellow: HOLD_PAD, red: BELL_PAD }[p.tame.key], k = p.tame.t % 24; g.globalAlpha = 1 - k / 24; g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, b.r + k * 0.6, 0, 7); g.stroke(); g.globalAlpha = g.lineWidth = 1; } // this one!
  if (p.held && !p.tame) drawItem(g, S, p.held.id, SABER_PAD.x - 10, SABER_PAD.y - 10, p);
  if (input.choosy) swapButton(g);
  if (input.bucking) ring(BELL_PAD.x, BELL_PAD.y, BELL_PAD.r, 0.45, '#e83848'); else if (input.belled) { // red: whistle, or get off
    const { x, y, r } = BELL_PAD; ring(x, y, r, 0.45, '#e83848'); ring(x, y, r - 4, 0.16);
    g.globalAlpha = 0.95; g.fillStyle = '#ffffff'; if (p.ride) { for (let i = 0; i < 7; i++) g.fillRect(x - i, y + 7 - i, i * 2 + 1, 1); g.fillRect(x - 2, y - 8, 5, 9); } else { for (const s of [-1, 1]) { g.fillRect(x + s * 4 - 1, y - 6, 3, 9); g.fillRect(x + s * 9 - 1, y - 8, 3, 7); g.fillRect(x + (s > 0 ? 4 : -10), y - 2, 7, 3); } g.fillRect(x - 5, y + 2, 11, 7); g.fillStyle = '#e83848'; g.fillRect(x - 1, y + 6, 3, 3); }
    g.globalAlpha = 1;
  }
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
  g.fillStyle = '#ffffff'; for (let i = 0; i < 70; i++) { const x = (i * 97) % 640, v = (i * 53) % 360; if ((S.t + i * 13) % 90 > 12) g.fillRect(x, v, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
  const lines = Math.max(...n.bills.map((b) => Math.min(6, b.sold.length))), H = 118 + lines * 22, y = Math.round(180 - H / 2), two = n.bills.length > 1;
  n.bills.forEach((b, k) => {
    const X = two ? 20 + k * 308 : 180, mid = X + 140 + (two ? 6 : 0), W = two ? 292 : 280, C = themeOf(b.p ?? S.team[0]), rows = b.sold.slice(0, 6), end = X + W - 20; frame(g, X, y, W, H, C.fill);
    drawText(g, two ? tr(whoIs(b.p.own)) : `${tr(weekday(n.day))} ${date(n.day)} - ${tr('GOOD NIGHT!')}`, mid, y + 12, { style: C.head });
    if (!rows.length) drawText(g, tr('NOTHING SOLD TODAY'), mid, y + 42, { style: C.text });
    rows.forEach((r, i) => { if (n.t < 20 + i * 16) return; const Y = y + 32 + i * 22; g.drawImage(S.art.icons[r.id], X + 18, Y); drawText(g, `${tr(ITEMS[r.id].name)} - ${r.n}`, X + 44, Y + 6, { align: 'left', style: C.text }); drawText(g, String(r.sum), end, Y + 6, { align: 'right', style: C.text }); });
    const v = y + H - 48; g.fillStyle = C.rule; g.fillRect(X + 16, v - 6, W - 32, 1);
    drawText(g, tr('TOTAL'), X + 18, v + 4, { align: 'left', style: C.head }); g.drawImage(S.art.icons.coin, end - 20, v - 2); drawText(g, String(Math.round(b.shown)), end - 26, v + 4, { align: 'right', style: C.head });
    if (!two && n.t > 40 && S.t % 50 < 34) drawText(g, tr('CONTINUE'), mid, y + H - 18, { style: C.text });
  });
  if (two) { drawText(g, `${tr(weekday(n.day))} ${date(n.day)} - ${tr('GOOD NIGHT!')}`, 320, y - 20, { style: 'gold' }); if (n.t > 40 && S.t % 50 < 34) drawText(g, tr('CONTINUE'), 320, y + H + 14, { style: 'white' }); }
}
