// Milk and cheese: sitting down next to a reindeer with a bucket, and the
// machine that does the rest. It works by the clock, so it does not matter
// whether anybody is there to watch.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { clamp } from '../core/pix.js';
import { plate, sprite } from '../stage/draw.js';
import { T } from './world.js';
import { count, take, stow, room } from './items.js';
import { nameOf } from './reindeer.js';
import { frame } from './panel.js';
import { button } from './hud.js';
import { onFarm } from './build.js';
import { themeOf } from './theme.js';

const SQUIRTS = 10;
/** One bucket a day. The better friends they are, the more there is in it. */
export const milkOf = (d) => (d.love >= 5 ? 3 : d.love >= 3 ? 2 : 1);
export const milked = (S, d) => d.milked === S.day;

export function sitDown(S, p, d) {
  if (p.ride || p.tame || p.air || d.owner !== p.own) return;
  if (milked(S, d)) { S.sound('snort'); S.hint(p, tr('{name} HAS GIVEN ALL ITS MILK FOR TODAY. MORE TOMORROW!').replace('{name}', nameOf(d))); return; }
  if (!room(p.bag, 'milk')) { S.sound('deny'); S.hint(p, 'YOUR BAG IS FULL!'); return; }
  const R = S.region(p), side = p.x < d.x ? -1 : 1, at = [side, -side].map((s) => [s, d.x + s * 27, d.y + 1]).find(([, x, y]) => p.free(R, x, y)) ?? [side, p.x, p.y];
  // Behind the reindeer, which looks the other way and thinks of holly
  Object.assign(d, { was: d.mode, mode: 'milk', z: 0, vz: 0, pose: null, way: null, moving: 0, dir: at[0] < 0 ? 'r' : 'l' });
  Object.assign(p, { x: at[1], y: at[2], dir: at[0] < 0 ? 'r' : 'l', way: null, act: null, moving: false, slip: [0, 0], cheer: 0, milk: { d, n: 0, t: 0, squirt: 0, oops: 0, done: 0 } });
  p.hints.length = 0; S.sound('knock'); if (!S.told.has('milked')) S.hint(p, S.how('milk', p));
}
export function standUp(p) { const { d } = p.milk; d.mode = d.was === 'come' ? 'stay' : d.was; d.n = 200; p.milk = null; }
/** One tick with both hands full. c: { green, blue, any, quit } */
export function milking(S, p, c) {
  const q = p.milk, { d } = q, R = S.region(p);
  q.t++; p.tick++; for (const k of ['squirt', 'oops']) if (q[k] > 0) q[k]--;
  if (q.done) { if (++q.done > 46) finish(S, R, p, d); return; }
  if (c.quit) { standUp(p); S.sound('move'); return; }
  const want = q.n % 2 ? 'blue' : 'green';
  if (c[want] || c.any) {
    q.squirt = 10; S.sound('squirt'); if (q.n % 4 === 3) R.hearts.push({ x: d.x + (Math.random() - 0.5) * 24, y: d.y - 44, t: 0, c: '#ff6888' });
    if (++q.n >= SQUIRTS) { q.done = 1; S.sound('star'); }
  } else if (c.green || c.blue) { q.oops = 10; S.sound('move'); }
}
function finish(S, R, p, d) {
  const n = milkOf(d), left = stow(p.bag, 'milk', n);
  d.milked = S.day; standUp(p); if (left) S.drop(R, 'milk', left, p.x, p.y);
  S.got(p, 'milk', n); p.cheer = 50; S.sound('heal'); S.sound('bells');
  if (!S.told.has('milked')) { S.told.add('milked'); S.sting('friend'); S.hint(p, onFarm(S, 'press') ? 'INTO THE CHEESE MACHINE WITH IT!' : 'REINDEER MILK! WITH A CHEESE MACHINE, IT BECOMES CHEESE.'); }
  else if (n < 3) S.hint(p, 'THE MORE IT LOVES YOU, THE MORE MILK IT GIVES.');
  S.save();
}
/** The bucket under the reindeer, and what goes into it. */
export function drawPail(g, S, p) {
  const { d, n, squirt, done } = p.milk, s = d.dir === 'r' ? -1 : 1, x = Math.round(d.x + s * 8), y = Math.round(d.y + 2), pic = S.art.town.pail[Math.min(4, Math.ceil((n / SQUIRTS) * 4))];
  if (squirt > 2) { g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) g.fillRect(x + ((n + i) % 2 ? 1 : -2), y - 21 + i * 3 + (10 - squirt) % 3, 1, 3); }
  sprite(g, pic.img, x, y, false, pic.x, pic.y);
  if (squirt > 6 || done) { g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) g.fillRect(x - 5 + ((S.t * 3 + i * 5) % 11), y - 11 - ((S.t + i * 3) % 5), 1, 1); }
}
/** Left hand, right hand: two buttons in turn, and how full it is. at: from a place in this region to the player's view. */
export function drawMilking(g, S, p, at) {
  const q = p.milk; if (!q) return;
  const { d } = q, { w } = p.view, [X, Y] = at(d.x, d.y - 68), x = clamp(X, 60, w - 60), y = Math.max(74, Y - 22), W = SQUIRTS * 8 + 8;
  plate(g, x - W / 2, y + 17, W, 12, 0.6); for (let i = 0; i < SQUIRTS; i++) { g.fillStyle = i < q.n ? '#ffffff' : '#48407c'; const a = Math.round(x - W / 2 + 5 + i * 8); g.fillRect(a + 1, y + 20, 3, 6); g.fillRect(a, y + 22, 5, 3); }
  if (q.done) { drawText(g, tr('WELL DONE!'), x, y - 4 - Math.round(q.done * 0.2), { style: 'gold' }); return; }
  for (const [k, i] of [['green', 0], ['blue', 1]]) { const on = (q.n % 2 === 1) === (i === 1), up = on ? Math.round(Math.abs(Math.sin(q.t * 0.14)) * 4) : 0; g.globalAlpha = on ? 1 : 0.42; button(g, S, p, k, x + (i ? 27 : -27) + (q.oops && on ? Math.round(Math.sin(q.oops * 2) * 3) : 0), y - up, !on); } g.globalAlpha = 1;
}

// --- The machine -----------------------------------------------------------------------------------------------------------
// t.v: how many buckets are waiting, plus ten when there are mushrooms in it;
// t.stage: how many cheeses are ready; t.n: when the next one will be, in minutes.
const HOLDS = 6, TAKES = 180;
const now = (S) => S.day * 1440 + S.time, KIND = ['cheese', 'brie'];
export const waiting = (t) => t.v % 10, kindOf = (t) => KIND[Math.floor(t.v / 10)];
/** Catch up with the clock. Returns how many cheeses that makes. */
export function brew(S, t) {
  t.stage ??= 0; t.n ??= 0;
  let n = 0;
  while (waiting(t) && now(S) >= t.n) { t.v--; t.stage++; n++; t.n += TAKES; }
  if (!waiting(t)) { t.n = 0; if (!t.stage) t.v = 0; }
  return n;
}
/** Once in a while, for everybody within earshot. */
export function watch(S, R, t) {
  if (brew(S, t)) { S.sound('bells'); t.shake = 14; for (const p of S.team) if (p.place === R.name && !S.told.has('cheese')) S.hint(p, 'DING! THE CHEESE IS READY.'); }
  if (!waiting(t)) return;
  const x = (t.x + 1) * T, y = (t.y + 1) * T - 2;
  if (S.t % 26 === 0) R.bits.push({ x: x - 21, y, z: 54, vx: 0.1, vy: 0, vz: 0.5, t: 0, life: 40, c: '#f4f8ff', r: 3 });
  if (S.t % 90 === 0 && S.team.some((p) => p.place === R.name && Math.hypot(p.x - x, p.y - y) < 120)) S.sound('bubble');
}
/** Everything that is inside, for whoever takes the machine to pieces. */
export function contents(t) { const n = waiting(t); return [...(n ? [['milk', n], ...(t.v > 9 ? [['shroom', n]] : [])] : []), ...(t.stage ? [[kindOf(t), t.stage]] : [])]; }
/** The green button in front of it. N: says something without a face. */
export function* machine(S, p, t, N) {
  brew(S, t);
  if (t.stage) {
    const id = kindOf(t), left = stow(p.bag, id, t.stage), n = t.stage - left;
    if (!n) { S.sound('deny'); yield* N('YOUR BAG IS FULL!'); return; }
    t.stage = left; brew(S, t); S.got(p, id, n); S.sound('candy'); S.save();
    if (!S.told.has('cheese')) { S.told.add('cheese'); S.sting('found'); p.cheer = 70; yield* N('CHEESE! REAL REINDEER CHEESE! IT SMELLS WONDERFUL.'); }
    if (!count(p.bag, 'milk') || left) return;
  }
  const milk = count(p.bag, 'milk'), free = HOLDS - waiting(t) - t.stage, busy = waiting(t) > 0;
  if (!milk) {
    if (busy) { const h = Math.max(1, Math.round((t.n - now(S)) / 60)); yield* N(tr(h > 1 ? 'IT IS BUBBLING! THE NEXT CHEESE IS READY IN {n} HOURS.' : 'IT IS BUBBLING! THE NEXT CHEESE IS READY IN AN HOUR.').replace('{n}', h)); } else yield* N('IT NEEDS REINDEER MILK. TAKE THE BUCKET AND GO TO YOUR REINDEER!');
    return;
  }
  if (free < 1) { S.sound('deny'); yield* N('IT IS FULL TO THE BRIM. COME BACK LATER!'); return; }
  const shrooms = count(p.bag, 'shroom'), one = Math.min(milk, free), two = Math.min(one, shrooms); let kind = busy || t.stage ? Math.floor(t.v / 10) : -1;
  if (kind < 0) { const k = yield* N('WHAT SHALL WE MAKE?', [{ s: 'CHEESE', icon: 'cheese', bill: { milk: one } }, { s: 'FOREST CHEESE', icon: 'brie', bill: { milk: Math.max(1, two), shroom: Math.max(1, two) } }, 'NOTHING TODAY']); if (k > 1) return; kind = k; }
  const n = kind ? two : one;
  if (!n) { S.sound('deny'); yield* N('FOR FOREST CHEESE, IT ALSO NEEDS HAT MUSHROOMS.'); return; }
  take(p.bag, 'milk', n); if (kind) take(p.bag, 'shroom', n);
  if (!busy) t.n = now(S) + TAKES; t.v = kind * 10 + waiting(t) + n; t.shake = 12; S.sound('plop'); S.sound('bubble'); S.told.add('pressed'); S.save();
  if (!S.told.has('brewed')) { S.told.add('brewed'); yield* N('IT WORKS! A CHEESE TAKES THREE HOURS. IT ALSO WORKS WHILE YOU SLEEP.'); }
}
/** A bubble over it when there is something to take. */
export function drawReady(g, S, t, x, y) {
  if (!t.stage) return;
  const Y = Math.round(y - 84 + Math.sin(S.t * 0.07) * 2), { fill } = themeOf(S.team[0]); frame(g, x - 13, Y, 26, 24, fill); g.fillStyle = fill; g.fillRect(x - 2, Y + 22, 5, 4); g.drawImage(S.art.icons[kindOf(t)], x - 10, Y + 2);
  if (t.stage > 1) drawText(g, String(t.stage), x + 12, Y + 13, { align: 'right', style: 'white' });
}
/** Which way a fence goes on: 1 right, 2 left, 4 down, 8 up. */
export const links = (R, t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((m, [x, y], i) => m | (R.thing(t.x + x, t.y + y)?.kind === 'fence' ? 1 << i : 0), 0);
