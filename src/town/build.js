// What Nougat can build, what it takes, and choosing where it goes.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { clamp } from '../core/pix.js';
import { sprite } from '../stage/draw.js';
import { T, SNOW, EARTH, SOIL, SEA, BANK, KINDS, BARE, DELL, isHome, secret } from './world.js';
import { ITEMS, count, take } from './items.js';
import { herdOf } from './reindeer.js';
import { DRESSER } from './cosy.js';

/** need: tiles outside the walls that have to stay free, for a door or for a reindeer. grow: ticks it takes. nice: more for the eye than for the hand. many: one after the other, without asking again. */
export const PLANS = {
  igloo: { w: 3, d: 3, need: [[1, 3]], ask: 'WHERE SHALL THE IGLOO GO?', grow: 260 },
  igloo2: { name: 'A BIGGER IGLOO', w: 5, d: 4, need: [[2, 4]], ask: 'WHERE SHALL THE BIG IGLOO GO?', grow: 420, cost: { wood: 60, stone: 40, snow: 30, silver: 2 }, done: 'WHAT A PALACE! A SECOND ROOM, WITH A FIREPLACE, BOOKS, A DRESSER... AND A TOY TRAIN!' },
  hitch: { name: 'CANDY CANE POST', w: 1, d: 1, need: [[1, 0]], ask: 'WHERE SHALL THE POST GO?', grow: 110, cost: { wood: 8 }, done: 'THERE! NOW YOUR REINDEER HAS A PLACE OF ITS OWN. TELL IT TO GO HOME AND IT WAITS HERE.' },
  stable: { name: 'STABLE', w: 6, d: 4, need: [[2, 4], [3, 4]], ask: 'WHERE SHALL THE STABLE GO?', grow: 380, cost: { wood: 50, stone: 30 }, done: 'WHAT A STABLE! SIX STALLS! YOUR FIRST REINDEER KEEPS ITS POST, AND ALL THE OTHERS LIVE HERE.' },
  press: { name: 'CHEESE MACHINE', w: 2, d: 1, ask: 'WHERE SHALL THE MACHINE GO?', grow: 240, cost: { wood: 10, stone: 5, copper: 5, silver: 1 }, done: 'WHAT A BEAUTY! MILK GOES IN AT THE TOP, AND THREE HOURS LATER, OUT COMES CHEESE!' },
  trunk: { name: 'BIG CHEST', w: 1, d: 1, grow: 90, cost: { wood: 20, copper: 2 }, done: 'THIRTY SQUARES, FOR EVERYBODY ON THE FARM! I LOOK INTO IT WHEN I BUILD SOMETHING.' },
  fence: { name: 'CANDY CANE FENCE', w: 1, d: 1, ask: 'WHERE SHALL THE FENCE GO?', grow: 16, cost: { wood: 1 }, many: true },
  lamp: { name: 'LANTERN', w: 1, d: 1, grow: 60, cost: { wood: 3, stone: 1 }, nice: true },
  tree: { name: 'CHRISTMAS TREE', w: 1, d: 1, grow: 60, cost: { wood: 4, holly: 2 }, kind: 'fir', v: 3, nice: true },
  bench: { name: 'BENCH', w: 2, d: 1, grow: 60, cost: { wood: 6 }, nice: true },
  snowman: { name: 'SNOWMAN', w: 1, d: 1, grow: 60, cost: { snow: 12 }, nice: true },
  planter: { name: 'FLOWER BOX', w: 2, d: 1, grow: 60, cost: { wood: 4, bloom: 2, snowdrop: 3 }, nice: true },
  birdhouse: { name: 'BIRD HOUSE', w: 1, d: 1, grow: 70, cost: { wood: 6, berry: 2 }, nice: true, done: 'THE ROBINS WILL LOVE IT! THEY COME TO SEE YOU IN THE DAYTIME.' },
  fountain: { name: 'FOUNTAIN', w: 2, d: 2, grow: 200, cost: { stone: 20, copper: 4, silver: 1 }, nice: true, done: 'WATER THAT NEVER FREEZES! THAT IS THE STAR ON TOP.' },
};
/** Everywhere a player may have put things: the bag, the chest at home, the big chests, the bags of their reindeer. */
const stocks = (S, p) => [p.bag, ...(S.homes[p.own] ? [S.chests[p.own]] : []), ...Object.values(S.trunks), ...herdOf(S, p).map((d) => d.bag)];
export const have = (S, p, id) => stocks(S, p).reduce((n, list) => n + count(list, id), 0);
export const lacks = (S, p, plan) => Object.entries(plan.cost ?? {}).filter(([id, n]) => have(S, p, id) < n).map(([id, n]) => [id, n - have(S, p, id)]);
export function spend(S, p, plan) { for (const [id, n] of Object.entries(plan.cost ?? {})) { let left = n; for (const list of stocks(S, p)) if (left) left = take(list, id, left); } }
/** 50 WOOD, 30 STONE */
export const bill = (cost) => Object.entries(cost).map(([id, n]) => `${n} ${tr(ITEMS[id].name)}`).join(', ');

/** There is one stable, and one igloo and one post for everybody. Returns the one that is standing there now. */
export const standing = (S, p, key) => S.regions.farm?.things.find((t) => (key === 'stable' ? t.kind === 'stable' : key === 'hitch' ? t.kind === 'hitch' && t.seat === p.own : key.startsWith('igloo') && isHome(t) && t.seat === p.own)) ?? null;
const MOVES = ['igloo', 'igloo2', 'hitch', 'stable', 'press', 'trunk', 'fountain'];
/** Everything of this player, or of everybody, that Nougat can carry somewhere else, whatever is in it. */
export const movable = (S, p) => MOVES.flatMap((k) => (S.regions.farm?.things ?? []).filter((t) => t.kind === k && !t.fixed && !(t.grow > 0) && (!['igloo', 'igloo2', 'hitch'].includes(k) || t.seat === p.own)).sort((a, b) => a.y - b.y || a.x - b.x));

/** Is there one of these on the farm? Works from anywhere on the island. */
export const onFarm = (S, kind) => (S.regions.farm ? S.regions.farm.things.some((t) => t.kind === kind) : !!S.packs.farm?.t.some((t) => t[0] === kind));
/** Where to begin looking. old: what is to be moved, or to make room for something bigger. */
export function plotFor(S, p, key, old = null) {
  const R = S.regions.farm, plan = PLANS[key], h = S.homes[p.own], [x, y] = old ? [old.x + Math.floor((old.w - plan.w) / 2), old.y + old.d - plan.d] : h && key === 'hitch' ? [h.x + 4, h.y + 2] : [p.tile()[0] + (key === 'igloo' || key === 'stable' ? 6 : 2), p.tile()[1] - (key === 'igloo' ? 6 : key === 'stable' ? 7 : 2)];
  return { key, plan, old, x: clamp(x, 3, R.w - 3 - plan.w), y: clamp(y, 4, DELL.y - 5 - plan.d), t: 0 };
}
const doorstep = (R, x, y) => { const t = R.thing(x, y - 1), k = t && KINDS[t.kind]; return !!(k?.door !== undefined && y === t.y + t.d && [k.door].flat().includes(x - t.x)); };
/** Why not here? null when all is well. old: what is about to go. */
export function objection(S, p, X, Y, plan, old = null) {
  const R = S.regions.farm, { w, d } = plan, tiles = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) tiles.push([X + i, Y + j, true]);
  for (const [i, j] of plan.need ?? []) tiles.push([X + i, Y + j, false]);
  for (const [x, y, wall] of tiles) {
    const g = R.at(x, y), t = R.thing(x, y) === old ? null : R.thing(x, y);
    if (secret(x, y)) return 'NOT THERE!';
    if (wall ? ![SNOW, EARTH, SOIL].includes(g) : [SEA, BANK].includes(g) || g > 8) return 'NOT THERE!';
    if (t && !(BARE.has(t.kind) && t.v !== 3) && !KINDS[t.kind].loose) return 'THERE IS SOMETHING IN THE WAY!';
    if (wall && doorstep(R, x, y) && R.thing(x, y - 1) !== old) return 'THAT IS IN FRONT OF A DOOR!';
    if (wall && S.team.some((q) => q !== p && q.place === 'farm' && Math.floor(q.x / T) === x && Math.floor((q.y - 2) / T) === y)) return 'SOMEBODY IS STANDING THERE!';
  }
  return null;
}
export function plotting(S, p, m, mouse) {
  const { plot } = p, { w, d } = plot.plan, R = S.regions.farm, put = (x, y) => { x = clamp(x, 1, R.w - 1 - w); y = clamp(y, 2, DELL.y - 2 - d); if (x !== plot.x || y !== plot.y) S.sound('move'); plot.x = x; plot.y = y; };
  plot.t++;
  if (m.dx || m.dy) put(plot.x + m.dx, plot.y + m.dy);
  let yes = m.ok && plot.t > 8;
  if (mouse?.tapped && plot.t > 8 && p.cam && mouse.x >= p.view.x && mouse.x < p.view.x + p.view.w) {
    const z = S.scale(p), x = Math.floor(((mouse.x - p.view.x) / z + p.cam[0]) / T), y = Math.floor((mouse.y / z + p.cam[1]) / T);
    if (x >= plot.x - (w < 2) && x < plot.x + w + (w < 2) && y >= plot.y - (d < 2) && y < plot.y + d + (d < 2)) yes = true; else put(x - Math.floor(w / 2), y - Math.floor(d / 2));
  }
  plot.why = objection(S, p, plot.x, plot.y, plot.plan, plot.old);
  if (m.no && plot.t > 8) { plot.done = 'no'; S.sound('deny'); }
  if (yes) { if (plot.why) { S.sound('deny'); S.hint(p, plot.why); } else { plot.done = 'yes'; S.sound('confirm'); } }
}
export function build(S, p, key, X, Y, old = null) {
  const R = S.regions.farm, plan = PLANS[key], { w, d } = plan, same = old?.kind === (plan.kind ?? key), grow = same ? Math.min(plan.grow, 200) : plan.grow;
  if (old) { for (let j = 0; j < old.d; j++) for (let i = 0; i < old.w; i++) S.bitsAt(R, old.x + i, old.y + j, 4, '#ffffff'); R.drop(old); }
  for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
    const wall = i < w && j < d; if (!wall && !(plan.need ?? []).some(([a, b]) => a === i && b === j)) continue;
    const t = R.thing(X + i, Y + j); if (t) { if (t.kind === 'fir') S.fell(R, t, i < w / 2 ? -1 : 1, 2); else R.drop(t); S.bitsAt(R, X + i, Y + j, 5, '#ffffff'); }
    if (wall && (w > 1 || R.at(X, Y) === SOIL)) R.set(X + i, Y + j, SNOW);
  }
  if (key === 'igloo' || key === 'igloo2') S.homes[p.own] = { x: X, y: Y, ...(key === 'igloo2' ? { big: true } : {}), ...(S.homes[p.own]?.chest ? { chest: S.homes[p.own].chest } : {}) };
  if (key === 'stable') S.barn = { x: X, y: Y };
  if (key === 'hitch') S.posts[p.own] = { x: X, y: Y };
  let v = plan.v ?? 0; if (key === 'trunk' && !same) { v = 1 + Math.max(0, ...Object.keys(S.trunks).map(Number).filter((k) => k < DRESSER)); S.trunks[v] = Array(30).fill(null); }
  S.sound('crack');
  return R.put(plan.kind ?? key, X, Y, { seat: p.own, v, ...(same ? { seat: old.seat, v: old.v, stage: old.stage, n: old.n } : {}), grow, total: grow });
}
export function ghost(g, S, p, top) {
  const { plot } = p, { w, d, need = [] } = plot.plan, X = plot.x * T, Y = plot.y * T, ok = !plot.why, pic = S.pic({ kind: plot.plan.kind ?? plot.key, v: plot.plan.v ?? 0, seat: p.own });
  if (!top) {
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { g.fillStyle = ok ? 'rgba(88,224,96,0.55)' : 'rgba(240,56,64,0.55)'; g.fillRect(X + i * T + 1, Y + j * T + 1, T - 2, T - 2); }
    g.fillStyle = 'rgba(255,255,255,0.4)'; for (const [i, j] of need) g.fillRect(X + i * T + 1, Y + j * T + 1, T - 2, T - 2); return;
  }
  g.globalAlpha = 0.55 + 0.12 * Math.sin(S.t * 0.1); sprite(g, pic.img, X + (w / 2) * T, Y + d * T - 2, false, pic.x, pic.y); g.globalAlpha = 1;
  g.fillStyle = ok ? '#58e060' : '#f03840'; for (const [a, b, c, e] of [[0, 0, w * T, 1], [0, d * T - 1, w * T, 1], [0, 0, 1, d * T], [w * T - 1, 0, 1, d * T]]) g.fillRect(X + a, Y + b, c, e);
}
export function plotSign(g, S, p) {
  const w = p.view.w, s = tr(S.how('plot', p)).split(' - '), lines = S.team.length > 1 ? s : [s.join(' - ')];
  g.fillStyle = 'rgba(8,4,26,0.72)'; g.fillRect(0, 344 - lines.length * 14, w, 16 + lines.length * 14); lines.forEach((l, i) => drawText(g, l, w / 2, 352 - (lines.length - i) * 14 + 2, { style: 'white' }));
  drawText(g, tr(p.plot.plan.ask ?? 'WHERE SHALL IT GO?'), w / 2, S.team.length > 1 ? 66 : 40, { style: 'gold' });
}
/** Block by block, with a good deal of hammering. */
export function raise(S, R, t) {
  t.grow--;
  const k = 1 - t.grow / t.total, x = (t.x + t.w / 2) * T, y = (t.y + t.d) * T, wide = t.w * T, high = { igloo: 54, igloo2: 84, stable: 116, press: 56, fountain: 60, birdhouse: 54 }[t.kind] ?? 34;
  if (t.grow % 26 === 14) { S.sound('knock'); R.bits.push(...S.puff(x + (Math.random() - 0.5) * wide * 0.8, y - k * high, 6, '#ffffff', 16)); }
  if (t.grow % 9 === 0) R.bits.push(...S.puff(x + (Math.random() - 0.5) * wide, y - 3, 2, '#ffffff', 10));
  if (t.grow) return;
  if (t.kind === 'fence') { S.sound('knock'); return; }
  S.sting(t.total > 200 ? 'found' : 'friend'); S.shake(t.total > 200 ? 4 : 2);
  for (let i = 0; i < 5; i++) R.bits.push(...S.puff(x + (i / 4 - 0.5) * wide, y - 16, 6, ['#fff0a0', '#ff90a8', '#a0e8ff'][i % 3], 20));
}
