// Fishing: throw the line, wait for a bite, then keep the fish inside the candy
// cane until all five stars are lit. Also what swims where, and everything that
// drifts about on the water.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { glow } from '../core/fx.js';
import { plate } from '../stage/draw.js';
import { T, SEA, WATER, DECK } from './world.js';
import { FACE } from './farmer.js';
import { ITEMS, RODS, stow, take, room, count } from './items.js';
import { frame } from './panel.js';
import { button } from './hud.js';
import { themeOf } from './theme.js';

/** wild: how much it struggles; w: how common it is; cm: how long; sea, night: where and when. */
export const FISH = {
  flake: { wild: 0.45, w: 30, cm: 28 }, trout: { wild: 0.7, w: 28, cm: 34 }, ginger: { wild: 0.9, w: 18, cm: 40 }, bauble: { wild: 1.1, w: 12, cm: 16, both: true }, lantern: { wild: 1.2, w: 22, cm: 24, night: true }, star: { wild: 1.5, w: 6, cm: 62 },
  herring: { wild: 0.6, w: 32, cm: 26, sea: true }, nut: { wild: 0.9, w: 18, cm: 22, sea: true }, horse: { wild: 1.15, w: 9, cm: 18, sea: true }, gold: { wild: 1.9, w: 1.6, cm: 95, both: true },
};
export const NIGHTFALL = 1080, SERVINGS = 3, DEAR = 3;
const DISHES = ['trout', 'flake', 'ginger', 'herring', 'bauble', 'trout', 'nut', 'star', 'ginger', 'lantern'];
/** What the restaurant is cooking today, and how many it still needs. */
export function dish(S) { if (S.dish.day !== S.day) S.dish = { day: S.day, n: 0 }; return { id: DISHES[(S.day - 1) % DISHES.length], left: SERVINGS - S.dish.n }; }
export const isRod = (id) => id in RODS;
export const catches = (bag) => bag.filter((s) => s && FISH[s.id]);

const water = (g) => g === WATER || g === SEA, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Where the float comes down in one direction. far: from 0, a tap on the button, to 1, a long wind-up. */
const LONGEST = 150;
function reach(R, p, dir, far = 0) {
  const [a, b] = FACE[dir];
  const deck = R.at(Math.floor((p.x + a * 40) / T), Math.floor((p.y - 5 + b * 34) / T)) === DECK; // over the whole pier, if need be
  const most = deck ? 116 : 66; for (let d = most + (LONGEST - most) * far; d >= 16; d -= far ? 3 : 5) { const x = p.x + a * d, y = p.y - 5 + b * d * 0.86; if (water(R.at(Math.floor(x / T), Math.floor(y / T))) && water(R.at(Math.floor(x / T), Math.floor((y + 5) / T)))) return [x, y]; }
  return null;
}
export function cast(S, R, p) {
  if (p.air) return;
  // Close enough counts: turn towards the water rather than complain
  const dir = [p.dir, ...Object.keys(FACE)].find((d) => reach(R, p, d));
  if (!dir) { S.hint(p, R.mid || R.shore ? 'STAND CLOSER TO THE WATER' : 'YOU CAN FISH IN THE RIVER AND IN THE SEA'); S.sound('deny'); return; }
  const [x, y] = reach(R, p, dir);
  p.dir = dir; p.way = p.act = null; p.moving = false;
  p.line = { st: 'aim', t: 0, x, y, x0: p.x, y0: p.y, fx: p.x, fy: p.y - 30, rod: p.held.id, still: false, far: 0 };
}
function choose(S, p, l, R) {
  if (!S.told.has('fished')) return R.shore ? 'herring' : 'trout';
  const sea = !!R.shore, lucky = RODS[l.rod].rare * (1 - 0.2 * l.far), list = Object.entries(FISH).filter(([, f]) => (f.both || !!f.sea === sea) && (!f.night || S.time >= NIGHTFALL)).map(([id, f]) => [id, f.w ** lucky]);
  if (Math.random() < 0.07) return 'sock';
  let u = Math.random() * list.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of list) if ((u -= w) < 0) return id;
  return list[0][0];
}
/** One tick with a line in the water. c: { press, hold, quit, blue, x, y }; blue: the button that throws is still down */
export function fish(S, p, c) {
  const l = p.line, R = S.region(p), hard = S.party.hard, near = R.shoal?.some((f) => Math.hypot(f.x - l.x, f.y - l.y) < 34), away = Math.hypot(c.x, c.y);
  l.t++;
  if (away < 0.3) l.still = true;
  if (p.air || p.going || Math.hypot(p.x - l.x0, p.y - l.y0) > 6) { p.line = null; return; }
  if (l.st === 'aim') { // the longer the button stays down, the further it goes
    if (c.quit) { p.line = null; return; }
    if (away > 0.6) { const d = Math.abs(c.x) > Math.abs(c.y) ? (c.x < 0 ? 'l' : 'r') : c.y < 0 ? 'u' : 'd'; if (d !== p.dir && reach(R, p, d)) p.dir = d; }
    const was = l.far; l.far = clamp((l.t - 10) / 48, 0, 1); [l.x, l.y] = reach(R, p, p.dir, l.far) ?? [l.x, l.y]; [l.fx, l.fy] = tip(p, l); l.fy += 9 + Math.sin(l.t * 0.3) * 1.5;
    if (l.far && l.t % 8 === 0 && l.far < 1) S.sound('reel'); if (l.far === 1 && was < 1) S.sound('star');
    if (!c.blue) { l.st = 'cast'; l.t = Math.min(9, l.t); S.sound('swish'); if (l.far > 0.4) { S.sound('throw'); S.told.add('far'); } }
    return;
  }
  if (l.st === 'cast') {
    const span = 18 + l.far * 12, k = clamp((l.t - 10) / span, 0, 1), [a, b] = tip(p, l);
    l.fx = a + (l.x - a) * k; l.fy = b + (l.y - b) * k - Math.sin(k * Math.PI) * (22 + l.far * 26);
    if (l.t < 10 + span) return;
    if (S.told.has('fished') && !S.told.has('far')) { S.told.add('far'); S.hint(p, S.how('far', p)); }
    Object.assign(l, { st: 'wait', t: 0, bait: count(p.bag, 'bait') > 0 });
    if (l.bait) take(p.bag, 'bait');
    l.left = Math.round(Math.max(50, rand(110, 300) * RODS[l.rod].pace * (l.bait ? 0.5 : 1) * (near ? 0.6 : 1))); l.nib = Math.round(l.left * rand(0.3, 0.7));
    S.sound('plop'); R.bits.push(...S.puff(l.x, l.y, 6, '#d8f4ff'));
  } else if (l.st === 'wait') {
    l.fx = l.x; l.fy = l.y + Math.sin(l.t * 0.07) * 1.2 + (Math.abs(l.t - l.nib) < 5 ? 3 : 0);
    if (l.t === l.nib) S.sound('drop');
    if (c.quit || (c.press && l.t > 8) || (l.still && away > 0.6)) { S.sound('swish'); p.line = null; return; }
    if (l.t >= l.left) { Object.assign(l, { st: 'bite', t: 0 }); S.sound('bite'); R.bits.push(...S.puff(l.x, l.y, 9, '#d8f4ff')); }
  } else if (l.st === 'bite') {
    l.fx = l.x + rand(-1, 1); l.fy = l.y + 4;
    if (l.t % 14 === 0) R.bits.push(...S.puff(l.x, l.y, 3, '#d8f4ff'));
    if (c.press) {
      const id = choose(S, p, l, R), f = FISH[id] ?? { wild: 0.4 }, first = !S.told.has('fished');
      Object.assign(l, { st: 'reel', t: 0, id, wild: f.wild * (hard ? 1.2 : 1), size: (hard ? 40 : 42) - f.wild * 6 + RODS[l.rod].size + (first ? 10 : 0), gift: !first && Math.random() < RODS[l.rod].gift ? { at: 50 + Math.round(rand(0, 60)), f: rand(8, 90), k: 0 } : null, z: 0, v: 0, f: 20, aim: 40, turn: 60, k: 0.3, inside: false });
      S.sound('confirm'); if (first) S.hint(p, S.how('reel', p));
    } else if (c.quit) p.line = null; else if (l.t > (hard ? 44 : 74)) { S.hint(p, 'IT GOT AWAY! PRESS AS SOON AS IT BITES.'); Object.assign(l, { st: 'wait', t: 0, left: Math.round(rand(90, 220)), nib: 40 }); }
  } else if (l.st === 'reel') {
    if (--l.turn <= 0) { l.aim = rand(4, 96); l.turn = rand(34, 90) / Math.max(0.6, l.wild); }
    const top = hard ? 0.4 + l.wild * 0.9 : 0.34 + l.wild * 0.62; l.f += clamp((l.aim - l.f) * 0.06, -top, top);
    l.hold = c.hold; l.v = (l.v + (c.hold ? 0.11 : -0.1)) * 0.95; l.z += l.v;
    if (l.z < 0) { l.z = 0; l.v = l.v < -0.8 ? -l.v * 0.35 : 0; } if (l.z > 100 - l.size) { l.z = 100 - l.size; l.v = Math.min(0, l.v); }
    l.inside = l.f > l.z - 1 && l.f < l.z + l.size + 1;
    // Now and then somebody has lost a present down there
    const q = l.gift;
    if (q && l.t >= q.at && q.k < 1) { if (l.t === q.at) S.sound('bells'); if (q.f > l.z - 2 && q.f < l.z + l.size + 2) { q.k += 1 / 55; if (q.k >= 1) { S.sound('candy'); S.sound('star'); } } }
    const was = Math.floor(l.k * 5);
    l.k = Math.min(1, l.k + (l.inside ? 1 / 190 : -1 / (hard ? 260 : 300)));
    if (Math.floor(l.k * 5) > was && l.k < 1) S.sound('star');
    if (l.t % (l.inside ? 7 : 15) === 0) S.sound('reel');
    const k = 0.62 * Math.max(0, l.k - 0.2), [a, b] = FACE[p.dir];
    l.fx = l.x + (p.x + a * 14 - l.x) * k + Math.sin(l.t * 0.21) * 4; l.fy = l.y + (p.y + b * 14 - l.y) * k + Math.sin(l.t * 0.13) * 3;
    if (l.t % 9 === 0) R.bits.push(...S.puff(l.fx, l.fy, 3, '#d8f4ff'));
    if (l.k <= 0) { S.sound('splash'); S.hint(p, 'OH NO, IT GOT AWAY! TRY AGAIN.'); p.line = null; } else if (l.k >= 1) land(S, R, p, l);
  } else if (l.st === 'got') { if (l.t > 110 || (l.t > 40 && (c.press || (l.still && away > 0.6)))) { p.line = null; p.cheer = 0; } else p.cheer = 3; }
}
function land(S, R, p, l) {
  Object.assign(l, { st: 'got', t: 0, still: false });
  S.sound('splash'); R.bits.push(...S.puff(l.fx, l.fy, 14, '#d8f4ff', 12)); p.dir = 'd'; p.hints.length = 0;
  if (l.id === 'sock') { l.coins = 5 + Math.floor(Math.random() * 5) * 5; S.money += l.coins; S.sound('coin'); return; }
  l.first = !S.fish[l.id]; S.fish[l.id] = (S.fish[l.id] ?? 0) + 1; S.told.add('fished');
  // How long is it? A record is worth a tip
  const best = S.sizes[l.id] ?? 0; l.cm = Math.max(5, Math.round(FISH[l.id].cm * (0.72 + Math.random() ** 1.5 * RODS[l.rod].big) * (1 + 0.2 * l.far)));
  if (l.cm > best) { S.sizes[l.id] = l.cm; if (best) { l.record = Math.ceil(ITEMS[l.id].price / 2); S.money += l.record; } }
  if (l.gift?.k >= 1) unwrap(S, R, p, l);
  if (l.id === 'flake' && l.first) S.hint(p, 'EAT THIS FISH AND YOU ARE AS QUIET AS SNOW!');
  if (room(p.bag, l.id)) { stow(p.bag, l.id, 1); S.got(p, l.id, 1); } else S.drop(R, l.id, 1, p.x, p.y + 6);
  S.sting('catch'); S.save();
}

const PRESENTS = [['bait', 5], ['seeds', 3], ['holly', 3], ['cane', 2], ['cocoa', 1], ['cloud', 1], [null, 40], [null, 60]];
function unwrap(S, R, p, l) {
  const [id, n] = PRESENTS[Math.floor(Math.random() * PRESENTS.length)];
  if (!id) { S.money += n; l.present = [null, n]; S.sound('coin'); return; }
  l.present = [id, n]; if (room(p.bag, id)) { stow(p.bag, id, n); S.got(p, id, n); } else S.drop(R, id, n, p.x, p.y + 6);
}

// --- What drifts by -------------------------------------------------------------------------------------------------
/** Shadows under the surface and, on the river, a family of ducks. */
export function drift(S, R) {
  if (!R.mid && !R.shore) return;
  const H = R.h * T, deep = (x, y) => water(R.at(Math.floor(x / T), Math.floor(y / T)));
  R.shoal ??= Array.from({ length: R.mid ? 8 : 5 }, (_, i) => { const y = R.mid ? 130 + i * 88 : 90 + i * 150; return { x: (R.mid ? R.mid(y / T) + 0.5 : R.shore(y / T) - 2.2) * T, y, a: rand(0, 6.28), t: i * 40, big: i % 3 === 0 }; });
  for (const f of R.shoal) {
    f.t++; f.a += Math.sin(f.t * 0.021 + f.y) * 0.03;
    const v = 0.35 + 0.25 * Math.sin(f.t * 0.05), x = f.x + Math.cos(f.a) * v, y = f.y + Math.sin(f.a) * v;
    if (deep(x + Math.cos(f.a) * 9, y + Math.sin(f.a) * 9) && deep(x, y) && y > 110 && y < H - 60) { f.x = x; f.y = y; } else f.a += 0.12;
  }
  if (!R.mid) return;
  R.ducks ??= [0, 1, 2].map((i) => ({ x: (R.mid(14) + 0.5) * T + i * 11, y: 14 * T + i * 13, vx: 0.2, vy: 0.12, t: i * 70 }));
  for (const [i, d] of R.ducks.entries()) {
    d.t++;
    if (i) { const m = R.ducks[i - 1], n = Math.hypot(m.x - d.x, m.y - d.y); if (n > 17) { d.vx += ((m.x - d.x) / n) * 0.02; d.vy += ((m.y - d.y) / n) * 0.02; } else { d.vx -= ((m.x - d.x) / n) * 0.01; d.vy -= ((m.y - d.y) / n) * 0.01; } } else { d.vx += Math.sin(d.t * 0.011) * 0.006; d.vy += Math.cos(d.t * 0.0043) * 0.006; d.vx += ((R.mid(d.y / T) + 0.5) * T - d.x) * 0.0002; }
    const n = Math.hypot(d.vx, d.vy), top = i ? 0.42 : 0.3; if (n > top) { d.vx *= top / n; d.vy *= top / n; }
    if (deep(d.x + d.vx + Math.sign(d.vx) * 11, d.y)) d.x += d.vx; else d.vx *= -0.8;
    if (deep(d.x, d.y + d.vy + Math.sign(d.vy) * 7) && d.y + d.vy > 6 * T) d.y += d.vy; else d.vy *= -0.8;
  }
}
/** Drawn over the water and under the ground, so the banks hide what they should. */
export function drawShoal(g, R) {
  for (const f of R.shoal ?? []) { const c = Math.cos(f.a), s = Math.sin(f.a), n = f.big ? 9 : 6; g.fillStyle = 'rgba(12,30,84,0.38)'; for (let i = 0; i < n; i++) { const w = i < n - 2 ? 1 + Math.round(Math.sin(((i + 1) / n) * Math.PI) * (f.big ? 3 : 2)) : i === n - 1 ? 3 : 1, k = n / 2 - i, b = Math.sin(f.t * 0.16 - i * 0.5) * (i / n) * 1.6; g.fillRect(Math.round(f.x + c * k * 1.5 - s * b - w / 2), Math.round(f.y + s * k * 1.5 + c * b - w / 2), w + 1, w + 1); } }
}
export function drawDuck(g, S, R, d) { const i = d.vx > 0 ? 0 : 1, pic = S.art.town.ducks[S.t % 300 < 24 ? Math.floor(S.t / 6) % 2 : 0], y = Math.round(d.y + Math.sin(d.t * 0.08)); g.fillStyle = 'rgba(216,244,255,0.5)'; g.fillRect(Math.round(d.x) - 11, y, 21, 1); g.fillRect(Math.round(d.x) - 7 - (i ? -4 : 4), y + 2, 12, 1); g.save(); g.translate(Math.round(d.x), y); if (i) g.scale(-1, 1); g.drawImage(pic.img, -pic.x, -pic.y); g.restore(); }

// --- Rod, line and float ----------------------------------------------------------------------------------------------
const HAND = { r: [8, -13], l: [-8, -13], d: [7, -11], u: [9, -18] }, REST = { r: -42, l: -138, d: -20, u: -64 };
function tip(p, l) {
  const [hx0, hy0] = HAND[p.dir], s = p.dir === 'l' ? -1 : 1, lift = l.st === 'aim' ? Math.min(1, l.t / 9) : l.st === 'cast' ? (l.t < 9 ? l.t / 9 : Math.max(0, 1 - (l.t - 9) / 6)) : 0, hx = hx0 - s * 4 * lift, hy = hy0 + (-28 - hy0) * lift, // up over the head, then down again
     up = -70 - 22 * l.far, swing = l.st === 'aim' ? up * Math.min(1, l.t / 9) + (l.far === 1 ? Math.sin(l.t * 0.9) * 2 : 0) : l.st === 'cast' ? (l.t < 9 ? up * (l.t / 9) : up + (12 - up) * Math.min(1, (l.t - 9) / 6) - 12 * clamp((l.t - 15) / 8, 0, 1)) : l.st === 'reel' ? -26 + Math.sin(l.t * 0.5) * 3 : l.st === 'bite' ? 10 : 0, a = ((REST[p.dir] + swing * s) * Math.PI) / 180;
  return [p.x + hx + Math.cos(a) * 27, p.y + hy + Math.sin(a) * 27, p.x + hx, p.y + hy];
}
const COL = { rod: ['#7c4c30', '#c88c50'], rod3: ['#e03048', '#fff4f0'], rod4: ['#4888c8', '#d0f4ff'], rod2: ['#a86810', '#ffd848'] };
export function drawLine(g, S, p) {
  const l = p.line;
  if (!l || l.st === 'got') return;
  const [tx, ty, hx, hy] = tip(p, l), n = 24, sag = l.st === 'wait' ? 9 + 7 * l.far : l.st === 'reel' || l.st === 'aim' ? 0 : 3, bend = l.st === 'reel' || l.st === 'bite' ? 4 : 0, at = (k) => [hx + (tx - hx) * k, hy + (ty - hy) * k + bend * k * k];
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), w = i < 8 ? 4 : 3; g.fillStyle = '#140c1e'; g.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); g.fillStyle = COL[l.rod][l.rod === 'rod3' ? (i >> 1) % 2 : i > 6 ? 1 : 0]; g.fillRect(Math.round(x - 0.5), Math.round(y - 0.5), i < 8 ? 2 : 1, i < 8 ? 2 : 1); }
  g.fillStyle = '#c8d0e0'; g.fillRect(Math.round(hx - 1), Math.round(hy + 1), 3, 3);
  const [ex, ey] = at(1), m = Math.ceil(Math.hypot(l.fx - ex, l.fy - ey) / 2) + 1;
  g.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i <= m; i++) { const k = i / m; g.fillRect(Math.round(ex + (l.fx - ex) * k), Math.round(ey + (l.fy - 3 - ey) * k + Math.sin(k * Math.PI) * sag), 1, 1); }
}
export function drawFloat(g, S, p) {
  const l = p.line, x = Math.round(l.fx), y = Math.round(l.fy);
  if (l.st === 'got') return;
  if (l.st === 'aim') { // a ring where it will come down
    if (l.far) { const r = 9 - ((l.t >> 2) % 4), X = Math.round(l.x), Y = Math.round(l.y); for (const [o, c] of [[1, 'rgba(12,30,84,0.55)'], [0, l.far === 1 ? '#ffe070' : '#ffffff']]) { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.ellipse(X + 0.5, Y + 0.5 + o, r, r * 0.5, 0, 0, 7); g.stroke(); } g.fillStyle = '#ffffff'; g.fillRect(X, Y, 1, 1); }
  } else if (l.st !== 'cast') { const r = l.st === 'wait' ? 6 + ((l.t >> 3) % 5) : 7 + ((l.t >> 1) % 9); g.strokeStyle = `rgba(230,248,255,${l.st === 'wait' ? 0.55 - ((l.t >> 3) % 5) * 0.09 : 0.75 - ((l.t >> 1) % 9) * 0.07})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x + 0.5, y + 1.5, r, r * 0.45, 0, 0, 7); g.stroke(); }
  if (l.st === 'reel') { g.fillStyle = 'rgba(12,30,84,0.5)'; g.beginPath(); g.ellipse(x, y + 2, 9, 4, Math.sin(l.t * 0.2) * 0.4, 0, 7); g.fill(); return; }
  const low = l.st === 'bite' ? 3 : 0;
  g.fillStyle = '#140c1e'; g.fillRect(x - 3, y - 6 + low, 7, 8 - low); g.fillStyle = '#e83040'; g.fillRect(x - 2, y - 5 + low, 5, 3); if (!low) { g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 5, 3); } g.fillStyle = '#ffa0a0'; g.fillRect(x - 1, y - 5 + low, 1, 1);
  if (l.st === 'cast' || l.st === 'aim') return; g.fillStyle = 'rgba(80,160,220,0.7)'; g.fillRect(x - 3, y + 1, 7, 1);
}
/** Held up for everybody to see. */
export function drawCatch(g, S, p) {
  const l = p.line;
  if (l?.st !== 'got') return;
  const k = Math.min(1, l.t / 16), x = l.fx + (p.x - l.fx) * k, y = l.fy + (p.y - 62 - l.fy) * k - Math.sin(k * Math.PI) * 30, s = l.id === 'gold' ? 0xffe070 : 0xfff4c0;
  if (k === 1) { glow(g, x, y, 24, s, 0.45); for (let i = 0; i < 5; i++) { const a = l.t * 0.05 + i * 1.257; g.fillStyle = i % 2 ? '#ffffff' : '#ffe070'; g.fillRect(Math.round(x + Math.cos(a) * 19), Math.round(y + Math.sin(a) * 15), 2, 2); } }
  g.save(); g.translate(Math.round(x), Math.round(y)); if (k < 1) g.rotate(l.t * 0.4); g.drawImage(S.art.icons[l.id], -10, -10); g.restore();
}

const BANG = ['..xxxxxxx..', '.xxxxxxxxx.', 'xxxxoooxxxx', 'xxxxoooxxxx', 'xxxxoooxxxx', 'xxxxoooxxxx', 'xxxxxoxxxxx', 'xxxxxxxxxxx', 'xxxxoooxxxx', '.xxxoooxxx.', '..xxxxxxx..', '....xxx....', '.....x.....'];
/** A bubble with an exclamation mark; x, y is the point of its tail. */
export function bang(g, x, y, k = 1) {
  const X = Math.round(x - 5.5 * k), Y = Math.round(y - 13 * k);
  g.fillStyle = '#140c1e'; BANG.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') g.fillRect(X + i * k - 1, Y + j * k - 1, k + 2, k + 2); }));
  BANG.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = ch === 'o' ? '#e02840' : '#ffffff'; g.fillRect(X + i * k, Y + j * k, k, k); } }));
}
const STAR = ['...x...', '...x...', 'xxxxxxx', '.xxxxx.', '..xxx..', '.xx.xx.', '.x...x.'];
function star(g, x, y, on) { for (const [o, c] of [[1, '#140c1e'], [0, on ? '#ffd848' : '#48407c']]) STAR.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') { g.fillStyle = c; g.fillRect(x + i - o, y + j - o, 1 + o * 2, 1 + o * 2); } })); if (on) { g.fillStyle = '#fff8d0'; g.fillRect(x + 3, y + 1, 1, 2); g.fillRect(x + 2, y + 2, 2, 1); } }
/** The struggle, and the name of whoever lost it. In the coordinates of the player's own view. */
export function drawReel(g, S, p) {
  const l = p.line, { w } = p.view;
  if (!l || !p.cam) return;
  const px = p.x - Math.round(p.cam[0]), py = p.y - Math.round(p.cam[1]);
  if (l.st === 'aim') { // how far: a candy cane that fills up
    if (l.t < 11) return;
    const W = 52, x = Math.round(clamp(px - W / 2, 6, w - W - 6)), y = Math.round(py - 74), n = Math.round((W - 4) * l.far), full = l.far === 1;
    g.fillStyle = '#140c1e'; g.fillRect(x, y + 1, W, 9); g.fillRect(x + 1, y, W - 2, 11); g.fillStyle = '#48407c'; g.fillRect(x + 2, y + 2, W - 4, 7);
    for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const red = (i + j + (full ? S.t >> 2 : 0)) % 8 < 4; g.fillStyle = full ? (red ? '#ffb428' : '#fff0a0') : red ? '#ff5068' : '#ffffff'; g.fillRect(x + 2 + i, y + 2 + j, 1, 1); }
    g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 2, y + 3, n, 1); return;
  }
  if (l.st === 'bite') { const y = py - 58 - Math.abs(Math.sin(l.t * 0.3)) * 5; bang(g, px, y, 2); button(g, S, p, 'green', clamp(px + 32, 24, w - 24), y - 14, l.t % 16 < 8); return; }
  if (l.st === 'got') {
    const s = l.id === 'sock' ? tr('AN OLD SOCK! WITH {n} COINS IN IT!').replace('{n}', l.coins) : tr(ITEMS[l.id].name) + (l.first ? ` - ${tr('NEW!')}` : ''), W = Math.min(w - 8, s.length * 8 + 20), X = clamp(px, W / 2 + 4, w - W / 2 - 4);
    if (l.t <= 12) return;
    plate(g, X - W / 2, py + 8, W, 18, 0.76); drawText(g, s, X, py + 13, { style: l.first || l.id === 'sock' ? 'gold' : 'white' });
    const more = [l.cm && `${l.cm} CM${l.record ? ` - ${tr('RECORD!')} +${l.record}` : ''}`, l.present && `${tr('A PRESENT!')} ${l.present[0] ? `${l.present[1]} ${tr(ITEMS[l.present[0]].name)}` : `+${l.present[1]} ${tr('COINS')}`}`].filter(Boolean);
    more.forEach((m, i) => { if (l.t < 24 + i * 14) return; const V = Math.min(w - 8, m.length * 8 + 16), x = clamp(px, V / 2 + 4, w - V / 2 - 4), y = py + 28 + i * 18; plate(g, x - V / 2, y, V, 16, 0.66); drawText(g, m, x, y + 4, { style: i || l.record ? 'gold' : 'white' }); });
    return;
  }
  if (l.st !== 'reel') return;
  const H = 128, x = Math.round(clamp(px + (p.dir === 'r' ? -74 : 34), 8, w - 52)), y = Math.round(clamp(py - 104, 56, 292 - H)), at = (v) => y + H - 5 - (v / 100) * (H - 10);
  frame(g, x, y, 42, H, themeOf(p).bag.fill);
  for (let i = 0; i < H - 8; i += 4) { g.fillStyle = ['#2c5ca8', '#3470bc', '#3c80cc', '#4894dc'][Math.min(3, Math.floor((1 - i / H) * 4))]; g.fillRect(x + 4, y + 4 + i, 22, 4); }
  for (let i = 0; i < 5; i++) { const v = (S.t * (0.4 + i * 0.13) + i * 37) % (H - 14); g.fillStyle = 'rgba(200,240,255,0.5)'; g.fillRect(x + 7 + ((i * 7) % 17), Math.round(y + H - 8 - v), 2, 2); }
  // A length of candy cane
  const a = Math.round(at(l.z + l.size)), b = Math.round(at(l.z)), lit = l.inside;
  g.fillStyle = '#140c1e'; g.fillRect(x + 4, a, 22, b - a); g.fillRect(x + 6, a - 1, 18, b - a + 2);
  for (let v = a + 1; v < b - 1; v++) for (let i = 0; i < 20; i++) { const edge = (v < a + 3 || v > b - 4) && (i < 2 || i > 17); if (edge) continue; const red = (i + v + Math.floor(S.t / 4)) % 12 < 6; g.fillStyle = red ? (lit ? '#ff5068' : '#a84058') : lit ? '#ffffff' : '#b8b0c8'; g.fillRect(x + 5 + i, v, 1, 1); }
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 7, a + 3, 2, Math.max(0, b - a - 6));
  g.drawImage(S.art.icons[l.id === 'sock' || (!S.fish[l.id] && l.k < 0.75) ? 'mystery' : l.id], x + 5, Math.round(at(l.f)) - 10 + Math.round(Math.sin(l.t * 0.4)));
  if (l.gift && l.t >= l.gift.at && l.gift.k < 1) { const q = l.gift, Y = Math.round(at(q.f)); g.drawImage(S.art.icons.gift, x + 5 + (q.k > 0 && S.t % 6 < 3 ? 1 : 0), Y - 10); for (let i = 0; i < 6; i++) { g.fillStyle = q.k * 6 > i ? '#ffe070' : '#1c1438'; g.fillRect(x + 5 + i * 3, Y + 9, 2, 2); } }
  for (let i = 0; i < 5; i++) star(g, x + 31, y + H - 16 - i * 24, l.k * 5 > i + 0.5 || l.k >= 1);
  button(g, S, p, 'green', x + 21, y + H + 15, l.hold);
}
