// What nobody can do without: the tools everybody begins with, a hand that
// never loses what it holds, and the chest at home, which can hop from one
// corner of the igloo to another but never goes away.
import { TRACK } from '../art/home.js';
import { T, KINDS, WOOD } from './world.js';
import { ITEMS, FULL, stow, take, count, room } from './items.js';
import { DRESSER } from './cosy.js';

// --- The hand ---------------------------------------------------------------------------------------------------
/** Puts down what somebody holds in their bag: where it came from, or else wherever there is room. Returns what did not fit anywhere. */
export function lay(S, p) {
  const { ui } = p, hand = ui?.hand;
  if (!hand) return 0;
  const { id } = hand, at = hand.home ?? hand.from, back = at && (at.zone === 'box' ? ui.box : p.bag), s = back?.[at.i], box = ui.sells && !ITEMS[id].price ? null : ui.box; let { n } = hand;
  if (back && !s) { back[at.i] = { id, n }; n = 0; } else if (s?.id === id && !ITEMS[id].tool) { const k = Math.min(n, FULL - s.n); s.n += k; n -= k; }
  for (const list of [p.bag, box, S.chests[p.own], ...Object.values(S.trunks)]) if (n && list) n = stow(list, id, n);
  ui.hand = null; ui.sure = 0;
  return n;
}
/** The same for a bag that has to be closed in a hurry: night falls, somebody swaps the gamepads, or goes home. */
export function shut(S, p) { const { hand } = p.ui ?? {}, n = lay(S, p); if (n) S.drop(S.region(p), hand.id, n, p.x, p.y + 4); p.ui = null; }
/** While the farm is written down, nobody holds anything. Returns how to give it back to them afterwards. */
export function lend(S, p) {
  const { ui } = p, { hand } = ui, lists = [...new Set([p.bag, ui.box, S.chests[p.own], ...Object.values(S.trunks)])].filter(Boolean), old = lists.map((l) => l.map((s) => s && { ...s }));
  lay(S, p);
  return () => { lists.forEach((l, i) => l.splice(0, l.length, ...old[i])); ui.hand = hand; };
}

// --- Lost and found ---------------------------------------------------------------------------------------------
/** Two from the beach, four from the chest. */
export const FIRST = ['shovel', 'saber', 'axe', 'pick', 'hoe', 'pail'];
const bagOf = (S, i) => S.team.find((p) => p.own === i)?.bag ?? S.people[i]?.bag;
/** Everything that belongs to one of the heroes alone; the bag comes last. */
const belongings = (S, i) => [S.trunks[DRESSER + i], ...S.herd.filter((d) => d.owner === i).map((d) => d.bag), S.chests[i], bagOf(S, i)].filter(Boolean);
/** Which of them are neither in the bag nor in the chest at home? */
export const missing = (S, p) => FIRST.filter((id) => !count(p.bag, id) && !count(S.chests[p.own] ?? [], id));
/** Where else could it be? In a dresser, on a reindeer, in one of the big chests, or with somebody who has two of them. ask: those others as well? */
export function hiding(S, p, id, ask = true) {
  const has = (l) => count(l, id) > 0, big = Object.entries(S.trunks).filter(([k]) => k < DRESSER).map(([, l]) => l), all = S.chests.map((_, i) => i).filter((i) => ask && i !== p.own).map((i) => belongings(S, i)).filter((ls) => ls.reduce((n, l) => n + count(l, id), 0) > 1);
  return [...belongings(S, p.own), ...big, ...all.flat()].find(has) ?? null;
}
/** Every tool comes home, and there is never more than one of each: what lies somewhere else is moved, and only what is nowhere is made again. */
export function rescue(S, p) {
  const home = S.homes[p.own] && S.chests[p.own], out = { found: [], made: [], left: [], bagged: false };
  for (const id of missing(S, p)) {
    const to = [home, p.bag].find((l) => l && room(l, id)), from = hiding(S, p, id);
    if (!to) { out.left.push(id); continue; }
    if (from) take(from, id);
    stow(to, id); out[from ? 'found' : 'made'].push(id); if (to === p.bag) out.bagged = true;
  }
  if (!out.left.length) S.told.delete(`lost${p.own}`);
  return out;
}

// --- The chest at home --------------------------------------------------------------------------------------------
export const HOP = 16;
const KEEP = ['3,4', '4,5', '6,8', '22,8']; // where people stand who have just woken up, or come in; and the corner behind the armchair, where it would never get out again
/** The train needs its rug, all of it. */
const rails = (R, x, y) => R.big && Math.hypot((x * T + 10 - TRACK.x) / (TRACK.rx + 12), (y * T + 10 - TRACK.y) / (TRACK.ry + 12)) < 1;
/** May it stand on this tile? Nobody is walled in, and everything in the room stays within reach. */
function fits(S, R, t, x, y) {
  const open = (i, j) => { const q = R.thing(i, j); return (i !== x || j !== y) && R.at(i, j) === WOOD && (!q || q === t || !KINDS[q.kind].solid); }, here = S.team.filter((q) => q.place === R.name).map((q) => q.tile().join());
  if (R.at(x, y) !== WOOD || (R.thing(x, y) && R.thing(x, y) !== t) || KEEP.includes(`${x},${y}`) || here.includes(`${x},${y}`) || y > 8 || rails(R, x, y)) return false;
  const seen = new Set(), todo = [[6, 8]];
  while (todo.length) { const [i, j] = todo.pop(), k = `${i},${j}`; if (seen.has(k) || !open(i, j)) continue; seen.add(k); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
  const near = (q) => { for (let j = 0; j < q.d; j++) for (let i = 0; i < q.w; i++) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(`${q.x + i + a},${q.y + j + b}`))) return true; return false; };
  return here.every((k) => seen.has(k)) && near({ x, y, w: 1, d: 1 }) && R.things.every((q) => q === t || !KINDS[q.kind].use || near(q));
}
/** Where it stood last time. */
export function settleChest(S, R) {
  const t = R.things.find((q) => q.kind === 'chest'), at = S.homes[R.seat]?.chest;
  if (t && at && (at[0] !== t.x || at[1] !== t.y) && R.at(...at) === WOOD && !R.thing(...at)) { R.drop(t); R.put('chest', ...at, { fixed: true }); }
}
/** A blow with any tool: one square further, or over the head of whoever it was if there is a wall behind it. [a, b]: which way. */
export function shove(S, R, t, p, [a, b]) {
  const [x, y] = p.tile(), from = (i, j, a, b) => { do { i += a; j += b; } while (rails(R, i, j)); return [i, j]; }, to = [from(t.x, t.y, a, b), from(x, y, -a, -b), from(t.x, t.y, b, a), from(t.x, t.y, -b, -a), from(x, y, b, a), from(x, y, -b, -a)], busy = S.team.some((q) => q.ui?.box && q.ui.box === S.chests[R.seat]), at = !busy && to.find(([i, j]) => fits(S, R, t, i, j));
  if (!at) { S.sound('deny'); t.shake = 8; S.hint(p, busy ? 'SOMEBODY IS LOOKING INTO IT!' : 'THERE IS NO ROOM FOR IT!'); return; }
  R.drop(t); R.put('chest', ...at, { fixed: true, hop: HOP, from: [t.x, t.y] });
  S.sound('knock'); S.sound('boing'); S.bitsAt(R, t.x, t.y, 6, '#c88c50');
  if (S.homes[R.seat]) S.homes[R.seat].chest = at;
  if (!S.told.has('hopped')) { S.told.add('hopped'); S.hint(p, 'HOP! IT GOES WHEREVER YOU LIKE, BUT IT NEVER LEAVES THE IGLOO.'); }
  S.save();
}
/** While it is in the air: [to the side, down, up]. */
export function hopping(t) { const k = t.hop / HOP, x = (t.from[0] - t.x) * T * k, y = (t.from[1] - t.y) * T * k; return [x, y, Math.sin(k * 3.14) * Math.min(42, 8 + Math.hypot(t.from[0] - t.x, t.from[1] - t.y) * 11)]; }
