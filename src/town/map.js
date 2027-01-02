// The second page of the menu: the whole island at a glance, who is playing and
// where they are. With the box ticked, everybody else who lives here as well.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { bigText } from '../stage/draw.js';
import { T, SPOT, KINDS, make } from './world.js';
import { FOLK, COLOUR, nameOf as folkName } from './folk.js';
import { herdOf, nameOf as deerName, suit } from './reindeer.js';
import { DEER } from '../art/reindeer.js';
import { frame, topOf } from './panel.js';
import { themeOf } from './theme.js';
import { title } from './talk.js';

const G = 5; // tiles of sea between two cards
/** Where each region lies on the map, in tiles. It is the way the gates go, more or less. */
const CARDS = { beach: [0, 78], farm: [38 + G, 71], forest: [102 + G * 2, 73], river: [50, 20], town: [104 + G, 0] };
const SIZE = { beach: [38, 42], farm: [64, 50], forest: [66, 50], river: [54, 46], town: [90, 66] }, ALL = [200, 124];
const PLACES = { farm: 'THE FARM', beach: 'THE BEACH', river: 'THE RIVER', forest: 'THE FOREST', town: 'THE TOWN CENTRE', shop: 'THE FISHING SHOP', inn: 'THE GOLDEN PUDDING', stable: 'THE STABLE', castle: 'THE CASTLE', cave: 'THE ELVES\' CAVE', mine: 'THE OLD MINE', home: 'IN THE IGLOO' };
const LAND = ['#eef4ff', '#a87c5c', '#74482c', '#d8bc94', '#f0d8a0', '#3c80c8', '#a8dcf4', '#c4d4f0', '#b07848', '#c4d4f0', '#58a8e4', '#b07848', '#c8b0a8'];
/** Whoever lives here and is not played by anybody: a face, and where to find it. */
const LOCALS = [['nougat', 'farm', () => [SPOT.nougat[0] + 0.5, SPOT.nougat[1] + 1]], ['walrus', 'shop'], ['cook', 'inn'], ['pip', 'inn'], ['lili', 'inn'], ['squirrel', 'forest', () => [SPOT.squirrel[0] + 0.5, SPOT.squirrel[1] + 1]], ['fox', 'castle'], ['albert', 'castle'], ['rose', 'castle'], ['amelie', 'castle'], ['leo', 'castle'], ['owl', 'castle'], ['pierrot', 'castle'], ['praline', 'castle'], ['basil', 'cave'], ['rosie', 'cave'], ['berry', 'cave'], ['ginger', 'cave']];
/** Not on any map until somebody has been there: [x, y] on the card of the farm. */
const CAVE = [30, 45];

const known = (S, name) => !!(S.regions[name] || S.packs[name]);
/** From inside a house to the spot on the map where it stands: [region, x, y, who shares it]. */
function outside(S, place, x, y) {
  if (place === 'cave') return S.told.has('cave') ? ['farm', CAVE[0], CAVE[1] - 5, place] : null;
  if (CARDS[place]) return [place, x / T, Math.min(y / T, SIZE[place][1] - 0.6), null];
  const h = place.startsWith('home') ? S.homes[place[4]] : place === 'stable' ? S.barn : null, k = place === 'stable' ? KINDS.stable : h?.big ? KINDS.igloo2 : KINDS.igloo;
  if (h) return ['farm', h.x + k.w / 2, h.y + k.d - 1, place];
  const at = SPOT[place]; return at ? [{ castle: 'town', mine: 'forest' }[place] ?? 'river', at[0] + KINDS[place].w / 2, at[1] + KINDS[place].d - 1, place] : null;
}
/** Everybody who may be seen on this player's map. */
function crowd(S, p) {
  const list = [p, ...S.team.filter((q) => q !== p)].map((q) => ({ who: q.look, name: tr(folkName(q.own)), place: q.place, at: outside(S, q.place, q.x, q.y), dot: COLOUR[q.own], me: q === p, on: true }));
  if (S.elder) list.push({ who: 'elf', name: tr(title('elf')), place: S.elder.place, at: outside(S, S.elder.place, S.elder.x, S.elder.y), dot: COLOUR[6], on: true });
  if (p.folk) {
    for (const [who, place, at] of LOCALS) list.push({ who, name: tr(title(who)), place, at: at ? [place, ...at(), null] : outside(S, place) });
    if (S.told.has('plum') && !S.team.some((q) => q.look.startsWith('elf'))) list.push({ who: 'elf', name: tr(title('elf')), place: 'cave', at: outside(S, 'cave') });
    const [x, y] = SPOT.fire; S.crew().slice(S.team.length).forEach((who, i) => list.push({ who, name: tr(title(who)), place: 'beach', at: ['beach', x + [2.5, -1.5, 0.5][i], y + [2, 2, 4][i], null] }));
    for (const q of S.team) for (const d of herdOf(S, q)) if (d !== q.ride) list.push({ deer: d, name: deerName(d), place: d.place, at: outside(S, d.place, d.x, d.y), dot: COLOUR[q.own] });
  }
  const seen = list.filter((q) => q.at && (q.on || known(S, q.at[0]))), full = {};
  for (const q of seen) if (q.at[3]) (full[q.at[3]] ??= []).push(q);
  for (const l of Object.values(full)) l.forEach((q, i) => { q.shift = (i - (l.length - 1) / 2) * 15; });
  return seen;
}
const board = (w) => { const k = w > 400 ? 1.75 : 1.46, W = Math.round(ALL[0] * k) + 8, H = Math.round(ALL[1] * k) + 8, x = Math.round((w - W) / 2), y = topOf(w); return { k, x, y, w: W, h: H, box: [x + 8, y + H + 4, 14, 14], bottom: y + H + 40 }; };
const place = (B, [name, x, y], shift = 0) => [Math.round(B.x + 4 + (CARDS[name][0] + x) * B.k + shift), Math.round(B.y + 4 + (CARDS[name][1] + y) * B.k)];

/** One tick of the map. */
export function mapping(S, p, c, pointer) {
  const { ui } = p, B = board(p.view.w), list = crowd(S, p), X = pointer ? pointer.x - p.view.x : -99, Y = pointer?.y ?? -99, tap = pointer?.tapped; let flip = false;
  ui.t++; ui.who = Math.min(ui.who ?? 0, list.length - 1);
  const d = c.dx || c.dy; if (d) { if (list.length > 1) { ui.who = (ui.who + d + list.length) % list.length; S.sound('move'); } else S.sound('deny'); }
  if (tap || pointer?.moved) { let n = 12; list.forEach((q, i) => { const [a, b] = place(B, q.at, q.shift), m = Math.hypot(a - X, b - 8 - Y); if (m < n) { n = m; if (ui.who !== i) S.sound('move'); ui.who = i; } }); }
  if (tap && X > B.box[0] - 6 && X < B.x + B.w - 4 && Y > B.box[1] - 4 && Y < B.box[1] + 20) flip = true;
  if (ui.t < 8) return null;
  if (c.menu || c.no) return 'close';
  if (c.ok || c.x || flip) { p.folk = !p.folk; ui.who = 0; S.sound(p.folk ? 'star' : 'pop'); }
  return null;
}

/** A region as a bird sees it, four dots to a tile. */
function sheet(S, name) {
  const Q = 4, R = S.regions[name] ?? (() => { const o = make(name, S.seed); if (S.packs[name]) o.unpack(S.packs[name]); return o; })(), c = Object.assign(document.createElement('canvas'), { width: R.w * Q, height: R.h * Q }), g = c.getContext('2d');
  for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { g.fillStyle = LAND[R.at(x, y)]; g.fillRect(x * Q, y * Q, Q, Q); }
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const t of [...R.things].sort((a, b) => a.y + a.d - b.y - b.d)) {
    if (t.kind === 'nougat' || t.kind === 'camper' || t.kind === 'guard' || t.kind === 'choir' || KINDS[t.kind].loose) continue;
    const pic = t.kind === 'fence' ? null : S.pic(t), x = (t.x + t.w / 2) * Q, y = (t.y + t.d) * Q;
    if (!pic?.img) { if (t.kind === 'fence') { g.fillStyle = '#d83048'; g.fillRect(x - 2, y - 2, 4, 1); } continue; }
    const k = (Q / T) * (KINDS[t.kind].door !== undefined || t.kind === 'oak' ? 1.35 : 1); g.drawImage(pic.img, x - pic.x * k, y - pic.y * k, pic.img.width * k, pic.img.height * k);
  }
  return { c, exits: R.exits };
}
export function drawMap(g, S, p) {
  const { ui } = p, w = p.view.w, B = board(w), C = themeOf(p), t = S.t, list = crowd(S, p), who = list[Math.min(ui.who ?? 0, list.length - 1)], maps = (ui.maps ??= {});
  g.fillStyle = 'rgba(8,4,26,0.55)'; g.fillRect(0, 0, w, 360); frame(g, B.x, B.y, B.w, B.bottom - B.y, C.fill);
  // The sea, and the island in it
  g.save(); g.beginPath(); g.rect(B.x + 4, B.y + 4, B.w - 8, B.h - 8); g.clip();
  g.fillStyle = '#24549c'; g.fillRect(B.x, B.y, B.w, B.h); g.fillStyle = '#4480c8'; for (let i = 0; i < 60; i++) { const x = B.x + ((i * 97 + Math.round(6 * Math.sin(t * 0.02 + i))) % B.w), y = B.y + 6 + ((i * 41) % (B.h - 10)); g.fillRect(x, y, 5, 1); g.fillRect(x + 5, y - 1, 3, 1); }
  const names = Object.keys(CARDS), rect = (n, o = 0) => { const [x, y] = place(B, [n, 0, 0]); return [x - o, y - o, Math.round(SIZE[n][0] * B.k) + o * 2, Math.round(SIZE[n][1] * B.k) + o * 2]; }, slab = (n, o, r) => { g.beginPath(); g.roundRect(...rect(n, o), r); g.fill(); };
  // One sheet a tick, so that nobody has to wait
  const next = names.find((n) => !maps[n] && (known(S, n) || !maps.done)); if (next) maps[next] = sheet(S, next); else maps.done = true;
  g.fillStyle = '#7cc0ec'; for (const n of names) slab(n, 5, 9); g.fillStyle = '#ffffff'; for (const n of names) slab(n, 2, 6);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const n of names) {
    const r = rect(n); g.save(); g.beginPath(); g.roundRect(...r, 5); g.clip();
    if (known(S, n) && maps[n]) { const { c } = maps[n]; g.drawImage(c, 0, 0, c.width, SIZE[n][1] * 4, ...r); } else { g.fillStyle = '#8ca0cc'; g.fillRect(...r); g.fillStyle = 'rgba(232,240,255,0.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r[0] + ((i * 53 + t * 0.08) % (r[2] + 40)) - 20, r[1] + ((i * 31) % r[3]), 24, 9, 0, 0, 7); g.fill(); } }
    g.restore();
  }
  g.imageSmoothingEnabled = false;
  // Dotted lines from gate to gate
  g.fillStyle = '#8c4424';
  for (const n of names) for (const e of maps[n]?.exits ?? []) { const back = maps[e.to]?.exits.find((o) => o.to === n), end = (m, q) => { const [W, H] = SIZE[m], k = q.from + q.size / 2; return place(B, [m, q.side === 'w' ? 0 : q.side === 'e' ? W : k, q.side === 'n' ? 0 : q.side === 's' ? H : k]); }; if (!back || n > e.to) continue; const [a, b] = end(n, e), [c, d] = end(e.to, back), m = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 4)); for (let i = 0; i <= m; i++) g.fillRect(Math.round(a + ((c - a) * i) / m) - 1, Math.round(b + ((d - b) * i) / m) - 1, 2, 2); }
  for (const n of names) if (!known(S, n)) { const r = rect(n); bigText(g, '?', r[0] + r[2] / 2, r[1] + r[3] / 2 + 4, 'steel', w > 400 ? 2 : 1); }
  for (const n of names) { const r = rect(n), s = tr(PLACES[n]), W = s.length * 8 + 6, x = Math.max(B.x + 5, Math.min(B.x + B.w - 5 - W, Math.round(r[0] + r[2] / 2 - W / 2))); g.fillStyle = 'rgba(12,6,32,0.72)'; g.fillRect(x, r[1] + 1, W, 13); drawText(g, s, x + W / 2 + 1, r[1] + 4, { style: who.at[0] === n ? 'gold' : 'white' }); }
  if (S.told.has('cave')) { // a place of its own, once it has been found
    const [x, y] = place(B, ['farm', ...CAVE]), pic = S.art.town.cave.img, r = w > 400 ? 15 : 13, Y = Math.min(y, B.y + B.h - r - 6), s = tr('THE CAVE'), W = s.length * 8 + 4; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, Y, r + 2, 0, 7); g.fill(); g.fillStyle = '#5c3494'; g.beginPath(); g.arc(x, Y, r, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, Y, r, 0, 7); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(pic, x - r * 1.05, Y - r * 0.92, r * 2.1, (r * 2.1 * pic.height) / pic.width); g.restore(); g.imageSmoothingEnabled = false; g.fillStyle = 'rgba(12,6,32,0.72)'; g.fillRect(x + r + 4, Y - 5, W, 13); drawText(g, s, x + r + 7, Y - 2, { align: 'left', style: who.place === 'cave' ? 'gold' : 'white' });
  }
  // Faces. Whoever looks at the map is on top of all others
  for (const q of [...list.filter((o) => o !== who && !o.me), ...list.filter((o) => o !== who && o.me), who]) {
    const [x, y] = place(B, q.at, q.shift), r = q === who ? 11 : q.on ? 10 : 8, Y = y - r - 3 - (q === who ? Math.round(1 + Math.sin(t * 0.12) * 1.4) : 0), lit = q === who;
    if (q.me) { const k = (t % 60) / 60; g.strokeStyle = `rgba(255,232,120,${1 - k})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 5 + k * 13, 3 + k * 7, 0, 0, 7); g.stroke(); g.lineWidth = 1; }
    g.fillStyle = '#140c1e'; g.beginPath(); g.moveTo(x - 5, Y + r - 3); g.lineTo(x + 5, Y + r - 3); g.lineTo(x, y + 1); g.fill(); g.beginPath(); g.arc(x, Y, r + 2, 0, 7); g.fill();
    g.fillStyle = lit ? '#ffd048' : q.dot ?? '#e8e0f4'; g.beginPath(); g.arc(x, Y, r + 1, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(x, Y, r - 0.5, 0, 7); g.clip(); g.fillStyle = q.deer ? '#5c50a8' : '#b8dcf4'; g.fillRect(x - r, Y - r, r * 2, r * 2); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (q.deer) g.drawImage(suit(S, q.deer).d.stand, DEER.cx - 21, DEER.foot - 67, 42, 42, x - r, Y - r, r * 2, r * 2); else { const f = S.art.faces[q.who], img = f.calm ?? f.open; g.drawImage(img, x - r - 1, Y - r - 1, r * 2 + 2, r * 2 + 2); }
    g.restore(); g.imageSmoothingEnabled = false;
  }
  g.restore();
  // The box to tick, and who the arrow points to
  const [a, b, m, h] = B.box; g.fillStyle = '#140c1e'; g.fillRect(a - 2, b - 2, m + 4, h + 4); g.fillStyle = C.edge; g.fillRect(a - 1, b - 1, m + 2, h + 2); g.fillStyle = C.cell; g.fillRect(a, b, m, h);
  if (p.folk) { g.fillStyle = C.yes[0]; for (let i = 0; i < 4; i++) g.fillRect(a + 2 + i, b + 6 + i, 2, 3); for (let i = 0; i < 6; i++) g.fillRect(a + 6 + i, b + 9 - i, 2, 3); }
  drawText(g, tr('SHOW THE PEOPLE'), a + 20, b + 4, { align: 'left', style: p.folk ? C.on : C.text });
  const at = tr(PLACES[who.place.startsWith('home') ? 'home' : who.place] ?? ''), line = who.me ? `${tr('YOU ARE HERE')}: ${at}` : `${who.name}: ${at}`;
  drawText(g, line, w / 2, b + 21, { style: C.head });
  const [l, r] = [w / 2 - line.length * 4 - 12, w / 2 + line.length * 4 + 8]; if (list.length > 1) { g.fillStyle = C.arrow; for (let k = 0; k < 4; k++) { g.fillRect(l - k + 3, b + 21 + k, 1, 8 - k * 2); g.fillRect(r + k, b + 21 + k, 1, 8 - k * 2); } }
  drawText(g, tr(S.how('map', p)), w / 2, B.bottom + 10, { style: 'white' });
}
