// Reindeer: shy ones by the river and in the forest, and the ones that have made
// friends with somebody. S.herd is the list of all of them, wherever they are.
import { mix } from '../core/pix.js';
import { drawText } from '../core/font.js';
import { tr, language } from '../core/lang.js';
import { glow } from '../core/fx.js';
import { plate, sprite, spot } from '../stage/draw.js';
import { CRIMSON } from '../art/chibi.js';
import { DEER, COATS, COAT_COUNT, SNOUT, NOSES, BARN } from '../art/reindeer.js';
import { WALKER } from '../art/walkers.js';
import { T, SEA, WATER, BANK, VOID, KINDS, MEADOW, GLADE, porch } from './world.js';
import { stow } from './items.js';
import { bang } from './fishing.js';
import { viewOf, wayOf } from './way.js';
import { button, PAINT } from './hud.js';
import { DYE, recolour } from './folk.js';
import { drawHeld } from './farmer.js';

export const NEEDED = 5, NAME_LENGTH = 10, BAG = 30;
const TOP = 2.5, WIND = 190, SHY = 104, REACH = 27;
const NAMES = {
  en: ['COMET', 'SNOWY', 'CINNAMON', 'HAZEL', 'STARLIGHT', 'VANILLA', 'COOKIE', 'PEPPER', 'JINGLE', 'HOLLY', 'MAPLE', 'FROSTY', 'COCOA', 'BISCUIT', 'TINSEL', 'MARZIPAN'],
  fr: ['COMÈTE', 'FLOCON', 'CANNELLE', 'NOISETTE', 'ÉTOILE', 'VANILLE', 'RÉGLISSE', 'BISCUIT', 'GRELOT', 'HOUX', 'CARAMEL', 'GIVRE', 'CACAO', 'PRALINE', 'GUIRLANDE', 'MASSEPAIN'],
};
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Where wild ones live, and which coats they have there: a brown one and one with a red nose by the river, a white and a silver one in the forest. */
const RANGE = { river: MEADOW, forest: GLADE }, FIRST = { river: [0, 4], forest: [1, 3] };
const spotIn = (from) => { const q = RANGE[from], a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 0.8; return [(q.x + 0.5 + Math.cos(a) * q.rx * r) * T, (q.y + 0.5 + Math.sin(a) * q.ry * r) * T]; };
const wild = (id, coat, from) => { const [x, y] = spotIn(from); return { id, coat, from, owner: null, name: '', place: from, x, y, dir: Math.random() < 0.5 ? 'l' : 'r', mode: 'graze', bag: null, love: 0, fed: 0, petted: 0, milked: 0, rode: 0 }; };
export const newHerd = () => Object.entries(FIRST).flatMap(([from, coats]) => coats.map((coat, i) => wild(i + 1 + (from === 'forest' ? 2 : 0), coat, from)));
/**
 * As many as it takes: by the river one for each of the heroes who are here,
 * `team`, and in the forest a second one for each. Nobody is sent away while
 * somebody is watching: `more` only adds. In games from before the forest was
 * there everybody has one: if there are more, they keep the one they rode last,
 * and what the others carried goes into its bag, or into the chest at home.
 */
export function gather(herd, chests, team, more = false) {
  if (herd.some((d) => !d.from)) {
    const kept = [...new Set(herd.map((d) => d.owner))].filter((o) => o !== null).map((o) => herd.filter((d) => d.owner === o).sort((a, b) => b.rode - a.rode || b.love - a.love)[0]);
    for (const d of herd) if (d.owner !== null && !kept.includes(d)) for (const s of d.bag ?? []) if (s) { const n = stow(kept.find((q) => q.owner === d.owner).bag, s.id, s.n); if (n && chests[d.owner]) stow(chests[d.owner], s.id, n); }
    herd = herd.filter((d) => d.owner === null || kept.includes(d)); for (const d of herd) d.from = 'river';
  }
  const has = (p) => herd.filter((d) => d.owner === p.own).length, all = [];
  for (const [i, from] of Object.keys(FIRST).entries()) {
    const own = herd.filter((d) => d.from === from && d.owner !== null), need = Math.max(FIRST[from].length - own.length, team.filter((p) => has(p) <= i).length), free = herd.filter((d) => d.from === from && d.owner === null).slice(0, more ? herd.length : need);
    all.push(...herd.filter((d) => own.includes(d) || free.includes(d)));
    for (let k = free.length; k < need; k++) all.push(wild(1 + Math.max(0, ...herd.map((d) => d.id), ...all.map((d) => d.id)), [...FIRST[from], 2, 1, 3, 0, 4].find((c) => !herd.some((d) => d.coat === c) && !all.some((d) => d.coat === c)) ?? Math.floor(Math.random() * COAT_COUNT), from));
  }
  for (const d of all) if (d.owner !== null && !all.some((q) => q.owner === d.owner && q.main)) d.main = true;
  return all;
}
const KEPT = ['id', 'coat', 'nose', 'trail', 'owner', 'name', 'place', 'x', 'y', 'dir', 'mode', 'bag', 'love', 'fed', 'petted', 'rode', 'milked', 'from', 'main'];
export const packHerd = (herd) => herd.map((d) => Object.fromEntries(KEPT.map((k) => [k, k === 'x' || k === 'y' ? Math.round(d[k]) : k === 'mode' ? (d.owner === null ? 'graze' : ['follow', 'home'].includes(d.mode === 'milk' ? d.was : d.mode) ? (d.mode === 'milk' ? d.was : d.mode) : 'stay') : d[k]])));

// --- Whose is it? -------------------------------------------------------------------------------------------
/** A reindeer belongs to the hero who tamed it, whoever plays that hero today. */
export const mine = (S, p, d) => d.owner !== null && d.owner === p.own;
/** All of somebody's reindeer, the first one first. */
export const herdOf = (S, p) => S.herd.filter((d) => mine(S, p, d)).sort((a, b) => !!b.main - !!a.main);
/** Four live on this island: all of them for somebody who is alone, two each for two. */
export const roomFor = (S, p) => S.herd.filter((d) => d.owner === p.own).length < (S.team.length > 1 ? 2 : 4);
/** Who lives in the stable: everybody's reindeer except the first one of each hero. */
const lodgers = (S) => S.herd.filter((d) => d.owner !== null && !d.main).sort((a, b) => a.id - b.id);
/** Where it goes when told to go home: the first one to the post of its owner, the others into the stable. */
export function homeOf(S, d) {
  if (d.main) { const h = S.posts[d.owner] ?? null; return h ? { place: 'farm', x: (h.x + 0.5) * T + 31, y: (h.y + 1) * T + 1, dir: 'l', way: null } : null; }
  const i = lodgers(S).indexOf(d); return S.barn && i >= 0 && i < BARN.stalls ? { place: 'stable', x: BARN.x + i * BARN.step + BARN.step / 2 - 1, y: 99, dir: 'd', way: null } : null;
}
/** From now on this one lives at the post, and the one from the post in the stable. */
export function promote(S, d) { for (const q of S.herd) if (q.owner === d.owner) q.main = q === d; }
export const nameOf = (d) => d.name || tr('REINDEER');
const names = () => NAMES[language()] ?? NAMES.en;
export function suggest(S, not = '') { const list = names().filter((n) => n !== not && !S.herd.some((d) => d.name === n)); return (list.length ? list : names())[Math.floor(Math.random() * (list.length || names().length))]; }

// --- Legs ------------------------------------------------------------------------------------------------------
/** What stands in the way of a reindeer. Bushes and logs do not: it jumps. */
function shut(R, x, y) {
  const a = Math.floor(x / T), b = Math.floor(y / T), g = R.at(a, b), t = R.thing(a, b);
  return x < 14 || y < 24 || x > R.w * T - 14 || y > R.h * T - 8 || g === BANK || g === VOID || g === SEA || g === WATER || !!(t && KINDS[t.kind].solid && !KINDS[t.kind].low);
}
const clear = (R, x, y) => !shut(R, x - 8, y - 5) && !shut(R, x + 8, y - 5) && !shut(R, x - 8, y - 1) && !shut(R, x + 8, y - 1);
const low = (R, x, y) => { const t = R.thing(Math.floor(x / T), Math.floor((y - 3) / T)); return !!(t && KINDS[t.kind].solid); };
function face(d, x, y) { if (Math.abs(x) > Math.abs(y) * 0.8) d.dir = x < 0 ? 'l' : 'r'; else if (x || y) d.dir = y < 0 ? 'u' : 'd'; if (x || y) d.way = wayOf(x, y, d.way); }
/** Go that way; returns false when nothing gives. over: over the treetops if need be. */
function go(S, R, d, vx, vy, over = false) {
  const ok = over || clear(R, d.x + vx, d.y + vy);
  if (ok) { d.x += vx; d.y += vy; } else if (clear(R, d.x + vx, d.y)) d.x += vx; else if (clear(R, d.x, d.y + vy)) d.y += vy; else return false;
  const v = Math.hypot(vx, vy);
  face(d, vx, vy); d.moving = 2; d.step += v * 0.07;
  if ((low(R, d.x + vx * 6, d.y + vy * 6) || (over && !clear(R, d.x + vx * 3, d.y + vy * 3))) && !d.z) { d.vz = over ? 2.9 : 2.3; d.z = 0.1; }
  if (v > 1.6 && !d.z && S.t % 11 === d.id % 11) { R.bits.push(...S.puff(d.x, d.y, 2, '#ffffff', 12)); if (S.team.some((p) => p.place === R.name && far(p, d) < 260)) S.sound('hoof'); }
  return true;
}
const heart = (R, d, n = 1, c = '#ff6888') => { for (let i = 0; i < n; i++) R.hearts.push({ x: d.x + rand(-12, 12), y: d.y - 38 - rand(0, 14) - (d.z ?? 0), t: -i * 5, c }); };

// --- Wild ones ---------------------------------------------------------------------------------------------------
function shy(S, R, d) {
  for (const q of S.herd) if (q !== d && q.place === d.place && q.mode !== 'ride' && Math.abs(q.x - d.x) < 26 && Math.abs(q.y - d.y) < 15) { const s = Math.sign(d.x - q.x || d.id - q.id) * 0.35, u = Math.sign(d.y - q.y || 1) * 0.25; if (clear(R, d.x + s, d.y + u)) { d.x += s; d.y += u; } } // not on top of each other
  let foe = null, near = 999;
  for (const p of S.team) {
    if (p.place !== R.name || p.hidden || p.going || p.tame) continue;
    const n = far(p, d), sees = p.fx.sly || p.fx.tiny ? 13 : p.ride ? 66 : p.moving || p.air || d.mode === 'flee' ? SHY : SHY * 0.5; // nobody minds a snowman
    if (n < sees * (d.mode === 'flee' ? 1.5 : 1) && n < near) { foe = p; near = n; }
  }
  if (d.mode === 'graze') {
    if (d.wind < WIND) d.wind += 1.2;
    if (foe) { for (const q of S.herd) if (q.owner === null && q.place === R.name && q.mode === 'graze' && (q === d || far(q, d) < 84)) { q.mode = 'alert'; q.n = q === d ? 0 : -Math.round(rand(4, 16)); face(q, foe.x - q.x, foe.y - q.y); } S.sound('snort'); return; }
    // Nibble, look about, wander a little, never far from the others
    if (--d.n <= 0) { d.n = Math.round(rand(70, 260)); d.look = Math.random(); const [x, y] = spotIn(d.from), q = RANGE[d.from]; d.aim = d.look < 0.45 || Math.hypot(d.x / T - q.x, (d.y / T - q.y) * 1.3) > 9 ? [x, y] : null; }
    if (d.aim) { const x = d.aim[0] - d.x, y = d.aim[1] - d.y, n = Math.hypot(x, y); if (n < 6 || !go(S, R, d, (x / n) * 0.55, (y / n) * 0.55)) d.aim = null; }
    d.pose = d.aim ? null : d.look > 0.62 ? 'graze' : null; if (d.pose) { d.way = null; if (d.dir === 'u') d.dir = d.id % 2 ? 'l' : 'r'; }
    return;
  }
  if (d.mode === 'alert') { d.pose = null; if (++d.n > (S.party.hard ? 16 : 26) || (foe && near < (foe.ride ? 34 : 58))) { d.mode = foe ? 'flee' : 'graze'; d.n = 0; d.calm = 0; d.turn = 0; } return; }
  // Run! The way that leads furthest from trouble, without running into trees
  d.pose = null;
  if (foe) { d.calm = 0; d.foe = foe; } else if (++d.calm > 80) { d.mode = 'graze'; d.n = 40; d.aim = null; return; }
  d.wind = Math.max(0, d.wind - (foe ? 1 : 0));
  if (d.turn === undefined || --d.turn <= 0) {
    const away = d.foe ? Math.atan2(d.y - d.foe.y, d.x - d.foe.x) : d.a ?? 0; let best = -99;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283, c = Math.cos(a), s = Math.sin(a); let k = Math.cos(a - away) + 0.55 * Math.cos(a - (d.a ?? away)) + rand(0, 0.12);
      for (const [n, w] of [[12, 4], [30, 1.6], [52, 0.8], [78, 0.4]]) if (!clear(R, d.x + c * n, d.y + s * n)) k -= w;
      if (k > best) { best = k; d.b = a; }
    }
    d.a = d.b; d.turn = 7;
  }
  // Even a reindeer gets out of breath
  const v = (S.party.hard ? TOP + 0.12 : TOP) * (0.77 + 0.23 * Math.min(1, d.wind / 90)); if (!go(S, R, d, Math.cos(d.a) * v, Math.sin(d.a) * v)) d.turn = 0;
}

// --- Friends --------------------------------------------------------------------------------------------------------
function friend(S, R, d) {
  const p = S.team.find((q) => q.own === d.owner);
  d.pose = null;
  if (!p && (d.mode === 'follow' || (d.mode === 'come' && !d.to))) d.mode = 'stay'; // nobody to follow today
  if (d.mode === 'follow') {
    if (p.place !== R.name) return;
    const line = S.herd.filter((q) => q.owner === d.owner && q.mode === 'follow' && q.place === R.name), k = line.indexOf(d), at = p.trail[p.trail.length - 7 - k * 5] ?? [p.x - 36 - k * 20, p.y], n = far(p, d), [x, y] = [at[0] - d.x, at[1] - d.y], m = Math.hypot(x, y);
    if (n > 460) { d.x = at[0]; d.y = at[1]; return; }
    if (n < 46 + k * 20 || m < 3) return; // a little room to turn round in
    const v = Math.min(m, clamp(m * 0.09, 1.2, 4.2)); go(S, R, d, (x / m) * v, (y / m) * v, true); return;
  }
  if (d.mode === 'come') { // called: straight on, over everything
    const to = d.to ?? p, x = to.x - d.x, y = to.y - d.y, n = Math.hypot(x, y), stop = d.to ? 3 : 30;
    if (!d.to && p.place !== R.name) { d.mode = 'stay'; return; }
    if (n < stop && !d.z) { d.mode = d.then ?? 'stay'; if (d.to) Object.assign(d, { x: to.x, y: to.y, dir: to.dir, way: null }); else heart(R, d, 3); S.sound('bells'); d.to = d.then = null; return; }
    if (n >= stop) { const v = Math.min(n, 3.6); go(S, R, d, (x / n) * v, (y / n) * v, true); } return;
  }
  if (d.mode === 'away') { // on its way home, somewhere out of the picture
    go(S, R, d, d.dir === 'l' ? -3.2 : 3.2, 0, true); if (--d.n <= 0) arrive(S, d); return;
  }
  // Standing about: look around, scratch in the snow. Wherever it has been left there is something to stand on
  if (d.mode === 'stay' && !d.z && !clear(R, d.x, d.y) && !R.inside) { const at = R.refuge(d.x, d.y); if (at && Math.hypot(at[0] - d.x, at[1] - d.y) > 1) { d.x += clamp(at[0] - d.x, -2, 2); d.y += clamp(at[1] - d.y, -2, 2); } }
  if (--d.n <= 0) { d.n = Math.round(rand(120, 400)); d.look = Math.random(); if (d.mode === 'stay' && d.look > 0.5) { d.way = ['d', 'l', 'r', 'dl', 'dr'][Math.floor(rand(0, 5))]; d.dir = d.way.at(-1); } }
  if (d.look < 0.3 && (d.dir === 'l' || d.dir === 'r')) { d.pose = 'graze'; d.way = null; }
}
/** Suddenly at home. */
function arrive(S, d) { const h = homeOf(S, d); if (h) Object.assign(d, h, { mode: 'home' }); else d.mode = 'stay'; d.z = 0; d.to = d.then = null; }

/** Everybody's turn. */
export function roam(S) {
  for (const d of S.herd) {
    if (d.step === undefined) Object.assign(d, { step: 0, z: 0, vz: 0, n: Math.round(rand(20, 200)), wind: WIND, moving: 0, look: Math.random(), pose: null, a: 0 });
    const R = S.regions[d.place];
    if (d.mode === 'ride' || d.mode === 'milk') continue;
    if (d.moving > 0) d.moving--;
    if (!R?.picture) { if (d.mode === 'away' || (d.mode === 'come' && d.to)) arrive(S, d); else if (d.mode === 'come') d.mode = 'stay'; else if (d.owner === null) d.mode = 'graze'; continue; }
    if (d.z > 0) { d.z += d.vz; d.vz -= 0.16; if (d.z <= 0) { d.z = 0; R.bits.push(...S.puff(d.x, d.y, 4, '#ffffff', 12)); } }
    if (d.owner === null) shy(S, R, d); else friend(S, R, d);
  }
  for (const R of Object.values(S.regions)) { for (const h of R.hearts) h.t++; if (R.hearts.length) R.hearts = R.hearts.filter((h) => h.t < 50); }
}

// --- Getting on, and staying on ----------------------------------------------------------------------------------------
/** Is there a wild one to jump onto, or a friend to talk to? */
export function wildNear(S, p) { if (p.tame) return null; let best = null, n0 = REACH + (p.air || p.ride ? 8 : 0); for (const d of S.herd) if (d.owner === null && d.place === p.place && far(p, d) < n0) { n0 = far(p, d); best = d; } return best; }
export function friendNear(S, p, reach = 30) {
  if (p.ride || p.tame) return null;
  const at = { x: p.x + { l: -14, r: 14 }[p.dir] || p.x, y: p.y + ({ u: -10, d: 12 }[p.dir] ?? 0) };
  let best = null, n0 = reach;
  for (const d of S.herd) { if (!mine(S, p, d) || d.place !== p.place || d.mode === 'ride' || d.mode === 'milk' || d.mode === 'away' || (d.mode === 'follow' && p.moving)) continue; const n = Math.min(far(at, d), far(p, d) + 8); if (n < n0) { n0 = n; best = d; } }
  return best;
}
const KEYS = ['green', 'blue', 'yellow', 'red'];
/** All four buttons in an order nobody can guess, then all four again, and never the same one twice running. */
function nextKey(q) { if (!q.keys.length) { q.keys = KEYS.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k); if (q.keys[0] === q.last) q.keys.push(q.keys.shift()); } return (q.last = q.keys.shift()); }
/** Onto the back of a wild one: now hold tight. */
export function leapOn(S, R, p, d) {
  if (!roomFor(S, p)) { S.sound('deny'); S.hint(p, S.team.length > 1 ? 'TWO REINDEER EACH! LEAVE THIS ONE FOR SOMEBODY ELSE.' : 'YOU HAVE FOUR REINDEER. LEAVE THIS ONE FOR SOMEBODY ELSE!'); d.mode = 'flee'; d.calm = 0; d.foe = p; return; }
  if (p.ride) getOff(S, p, true); // from one back to the other
  d.mode = 'ride'; d.z = 0; d.pose = null; p.hints.length = 0;
  Object.assign(p, { tame: { d, n: 0, miss: 0, t: 0, wait: 62, key: null, keys: [], last: null, left: 0, a: rand(0, 6.28), kick: 0, good: 0, need: S.party.hard ? 7 : NEEDED }, x: d.x, y: d.y, air: false, z: 0, vz: 0, burn: 0, act: null, slip: [0, 0], rescue: null, moving: false });
  S.sound('jump'); S.sound('snort'); R.bits.push(...S.puff(d.x, d.y, 10, '#ffffff', 20));
  if (!S.told.has('tamed')) S.hint(p, S.how('tame', p));
}
/** One tick of bucking. c: { green, blue, yellow, red } */
export function hold(S, p, c) {
  const q = p.tame, R = S.region(p), { d } = q, hard = S.party.hard;
  q.t++; p.tick++; if (q.kick > 0) q.kick--; if (q.good > 0) q.good--;
  // Round and round it goes
  if (q.t % 16 === 0) q.a += rand(-0.9, 0.9);
  const v = q.kick ? 0.4 : 1.25; if (!go(S, R, d, Math.cos(q.a) * v, Math.sin(q.a) * v)) q.a += 2.2;
  if (!clear(R, d.x, d.y)) { const at = R.refuge(d.x, d.y); if (at) { d.x += clamp(at[0] - d.x, -2, 2); d.y += clamp(at[1] - d.y, -2, 2); } } // caught in the middle of a leap over a roof
  d.step += 0.1; p.x = d.x; p.y = d.y; p.dir = d.dir; p.way = d.way; p.z = Math.abs(Math.sin(q.t * 0.17)) * (q.kick ? 16 : 7);
  if (q.t % 18 === 0) { S.sound('hoof'); R.bits.push(...S.puff(d.x, d.y, 4, '#ffffff', 18)); }
  if (q.key) {
    const hit = c[q.key], wrong = !hit && KEYS.some((k) => c[k]);
    if (hit) { q.key = null; q.n++; q.good = 26; q.wait = Math.round(rand(26, 60)); S.sound('star'); heart(R, d, 3); if (q.n >= q.need) tamed(S, R, p, d); return; }
    if (wrong && !hard) { q.left -= 22; q.oops = 12; S.sound('deny'); } // a slip costs a little time, no more
    if (q.oops > 0) q.oops--;
    if ((wrong && hard) || --q.left <= 0) { q.key = null; q.miss++; q.kick = 34; q.wait = Math.round(rand(44, 70)); S.sound('boing'); S.sound('snort'); if (q.miss > 2) thrown(S, R, p, d); }
    return;
  }
  if (--q.wait <= 0) { q.key = nextKey(q); q.max = q.left = Math.round((hard ? 68 : 112) * (S.told.has('tamed') || q.n ? 1 : 1.3)); S.sound('confirm'); } // time to find the right one
}
function thrown(S, R, p, d) {
  Object.assign(d, { x: p.x, y: p.y, mode: 'flee', wind: WIND, calm: 0, foe: p, a: undefined, turn: 0 });
  const a = rand(0, 6.28); Object.assign(p, { tame: null, air: true, z: 22, vz: 2.6, since: 0, inv: 70, slip: [Math.cos(a) * 2.4, Math.sin(a) * 2] });
  S.sound('tumble'); S.hint(p, 'WHOA! SO CLOSE! CATCH IT AND TRY AGAIN.');
}
function tamed(S, R, p, d) {
  Object.assign(d, { owner: p.own, mode: 'ride', bag: Array(BAG).fill(null), love: 1, fed: 0, petted: 0, milked: 0, main: !S.herd.some((q) => q.owner === p.own) }); p.tame = null; p.ride = d; p.z = 0;
  S.told.add('tamed'); S.sting('tamed'); heart(R, d, 12); p.cheer = 0; p.hints.length = 0;
  for (let i = 0; i < 4; i++) R.bits.push(...S.puff(d.x, d.y - 16, 6, ['#ffd848', '#ff90a8', '#a0e8ff', '#ffffff'][i], 34));
  p.script = S.christen(p, d, true);
}
/** Onto the back of a friend. */
export function mount(S, p, d) {
  const R = S.region(p); if (p.free(R, d.x, d.y) && !R.inside) { p.x = d.x; p.y = d.y; }
  Object.assign(d, { mode: 'ride', pose: null, z: 0, rode: 1 + Math.max(...S.herd.map((q) => q.rode ?? 0)), to: null, then: null }); p.ride = d; p.act = null;
  p.hopped = 14; S.sound('jump'); S.sound('bells'); R.bits.push(...S.puff(p.x, p.y, 6, '#ffffff', 16));
  if (S.team.length > 1 && !S.told.has('two')) { S.told.add('two'); for (const q of S.team) S.hint(q, 'NEW: TWO CAN RIDE ON ONE REINDEER! THE OTHER ONE SITS IN THE BACK.'); }
  if (!S.told.has('rode')) { S.told.add('rode'); S.hint(p, S.how('ride', p)); } else if (!S.told.has('trails')) { S.told.add('trails'); S.hint(p, 'NEW: A RAINBOW OR STARS BEHIND IT WHEN IT LEAPS! CHOOSE IN ITS MENU, UNDER ITS LOOK.'); }
}
export function getOff(S, p, quiet = false) {
  const d = p.ride, R = S.region(p); if (!d) return;
  Object.assign(d, { place: p.place, x: p.x, y: p.y, dir: p.dir, way: p.way, mode: 'stay', z: 0, n: 200 }); p.ride = null; p.hopped = 0;
  const h = homeOf(S, d); if (h && h.place === p.place && (R.inside || far(h, d) < 52)) { d.mode = 'come'; d.to = h; d.then = 'home'; }
  const at = [[-19, 3], [19, 3], [0, 14], [0, -14]].map(([x, y]) => [p.x + x, p.y + y]).find(([x, y]) => p.free(R, x, y) && Math.floor(y / T) < R.h); if (at) { p.x = at[0]; p.y = at[1]; }
  p.slip = [0, 0]; if (!quiet) S.sound('land');
  const o = passenger(S, p); if (o) slideOff(S, o, d); // and the one in the back, on the other side
}
// --- Two on one back -----------------------------------------------------------------------------------------------------
/** Who sits behind this rider? */
export const passenger = (S, p) => S.team.find((o) => o !== p && o.pillion === p);
/** Somebody in a saddle with room for one more, close by and with all four feet on the ground. */
export function seatNear(S, p, reach = 40) { if (p.ride || p.pillion || p.tame || p.milk) return null; return S.team.find((q) => q !== p && q.ride && !q.air && !q.going && !q.hidden && q.place === p.place && !passenger(S, q) && far(p, q) < reach) ?? null; }
/** Up, and hold tight: from now on, somebody else holds the reins. */
export function hopOn(S, p, q) {
  Object.assign(p, { pillion: q, act: null, line: null, hopped: 14, slip: [0, 0], moving: false, rescue: null, cheer: 0, look2: null }); const R = S.region(p);
  S.sound('jump'); S.sound('bells'); S.sound('heal'); R.bits.push(...S.puff(q.x, q.y, 8, '#ffffff', 18)); heart(R, q.ride, 5); along(S, p);
  if (!S.told.has('pillion')) { S.told.add('pillion'); S.hint(p, 'HOLD TIGHT! THE ONE IN FRONT HOLDS THE REINS.'); S.hint(q, 'YOU HAVE A PASSENGER! OFF YOU GO, BOTH OF YOU.'); }
}
/** Down again, next to the reindeer, wherever there is room. */
export function slideOff(S, p, d = p.pillion?.ride ?? p, quiet = false) {
  const R = S.region(p), { x, y } = d; Object.assign(p, { pillion: null, air: false, z: 0, vz: 0, slip: [0, 0], hopped: 0 });
  const at = [[20, 3], [-20, 3], [0, 15], [0, -15], [20, 15], [-20, 15]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => p.free(R, a, b) && Math.floor(b / T) < R.h && !S.team.some((q) => q !== p && q.place === p.place && Math.hypot(q.x - a, q.y - b) < 10)) ?? (p.free(R, x, y) ? [x, y] : R.refuge(x, y)); if (at) [p.x, p.y] = at;
  if (!quiet) S.sound('land');
}
/** Wherever the reindeer goes, so does whoever sits in the back: through gates, into the stable, over the treetops. */
export function along(S, p) {
  const q = p.pillion; if (!S.team.includes(q) || !q.ride) { slideOff(S, p, q?.place === p.place ? q : p); return; }
  if (q.place !== p.place) { Object.assign(p, { place: q.place, x: q.x, y: q.y, cam: null }); S.arrived(p); }
  Object.assign(p, { x: q.x, y: q.y, z: q.z, air: q.air, dir: q.dir, way: q.way, fade: q.going ? q.fade : 0, moving: false });
}
/** The yellow button: straight into the saddle, and straight out of it again; from further away, a whistle. Returns true when it did anything. */
/** Closer to the seat behind somebody else than to a reindeer of one's own? */
const climb = (S, p) => { const q = seatNear(S, p), d = q && friendNear(S, p, 40); if (!q || (d && far(p, d) < far(p, q))) return false; hopOn(S, p, q); return true; };
export function saddle(S, p) {
  if (p.pillion) { if (p.air) return false; slideOff(S, p); return true; }
  if (!p.ride && !p.air && climb(S, p)) return true;
  if (p.ride) { if (p.air) return false; getOff(S, p); return true; }
  if (!herdOf(S, p).length || p.air) return false;
  const R = S.region(p), d = friendNear(S, p, 44) ?? herdOf(S, p).filter((q) => q.place === p.place && ['follow', 'stay', 'home', 'come'].includes(q.mode) && far(p, q) < 60).sort((a, b) => far(p, a) - far(p, b))[0];
  if (d && (!R.inside || R.name === 'stable')) mount(S, p, d); else whistle(S, p);
  return true;
}
/** The red button: get on, get off, or two fingers in the mouth. */
export function whistle(S, p) {
  if (p.pillion) { if (!p.air) slideOff(S, p); return; }
  if (!p.ride && !p.air && climb(S, p)) return;
  if (p.ride) { if (!p.air) getOff(S, p); return; }
  if (p.air) return;
  const d = friendNear(S, p, 40), R = S.region(p); if (d) { mount(S, p, d); return; }
  const own = herdOf(S, p).filter((q) => q.mode !== 'ride' && q.mode !== 'milk').sort((a, b) => b.rode - a.rode);
  S.sound('whistle'); p.cheer = 0;
  if (!own.length) { if (S.told.has('meadow')) S.hint(p, 'NOBODY COMES. YOU DO NOT HAVE A REINDEER YET!'); return; }
  if (R.inside && R.name !== 'stable') { S.hint(p, 'IT CANNOT HEAR YOU FROM IN HERE!'); return; }
  const best = own.find((q) => q.place === p.place) ?? own[0];
  if (best.place !== p.place) { // it comes flying, from the side with more sky
    const s = p.x > (R.w * T) / 2 ? -1 : 1; Object.assign(best, { place: p.place, x: p.x + s * ((S.team.length > 1 ? 200 : 350) / S.scale(p)), y: p.y - 30, z: 70, vz: 1.4 });
  }
  Object.assign(best, { mode: 'come', to: null, then: 'stay' });
}
export function sendHome(S, p, d) {
  const h = homeOf(S, d); if (!h) return false;
  if (h.place === d.place) Object.assign(d, { mode: 'come', to: h, then: 'home' }); else Object.assign(d, { mode: 'away', n: Math.round((S.team.length > 1 ? 70 : 110) / S.scale(p)), dir: p.x > d.x ? 'l' : 'r' });
  S.sound('bells'); return true;
}
/** Friends that follow come along through gates, and into the stable. */
export function tagAlong(S, p) {
  const R = S.region(p); p.trail.length = 0;
  if (p.ride) Object.assign(p.ride, { place: p.place, x: p.x, y: p.y });
  if (R.inside && R.name !== 'stable') return;
  for (const [i, d] of S.herd.filter((q) => mine(S, p, q) && q.mode === 'follow').entries()) if (d.place !== p.place) Object.assign(d, { place: p.place, x: p.x + (i % 2 ? 12 : -12), y: p.y + (R.inside ? -4 : 0), z: 0 });
}
/** At its post, in its stall, or next to the igloo as long as there is neither. */
export function lodge(S, d) { const h = homeOf(S, d), ig = S.homes[d.owner], i = herdOf(S, { own: d.owner }).indexOf(d); if (h) Object.assign(d, h, { mode: 'home' }); else if (ig) Object.assign(d, { place: 'farm', x: (ig.x + (ig.big ? 5 : 3)) * T + 16 + (i % 2) * 30, y: porch(ig)[1] * T - 2 + Math.floor(i / 2) * 22, dir: 'l', way: null, mode: 'stay' }); else d.mode = 'stay'; }
/** Bed time: friends go home by themselves, and the wild ones are back in the meadow. */
export function herdSleeps(S) {
  for (const p of S.team) p.ride = p.tame = p.milk = p.pillion = null;
  for (const d of S.herd) {
    if (d.owner !== null) lodge(S, d); else { const [x, y] = spotIn(d.from); Object.assign(d, { place: d.from, x, y, mode: 'graze' }); }
    Object.assign(d, { z: 0, wind: WIND, to: null, then: null });
  }
}
/** Faster on its back than on foot, and a little faster still when it likes somebody. */
export const pace = (d) => 2.95 + (d.love ?? 0) * 0.09;

// --- The picture ---------------------------------------------------------------------------------------------------------
/** Which nose? Until somebody chooses one, only the ginger ones have a red nose. */
export const noseOf = (d) => d.nose ?? (d.coat % COAT_COUNT === COAT_COUNT - 1 ? 1 : 0);
const BRIGHT = NOSES.filter((n) => n.dye), TURN = 34; // how long a rainbow keeps each of its colours
/** The colour of the light a nose gives, or null: black ones give none. */
export function beam(S, d) {
  const n = NOSES[noseOf(d)], i = Math.floor(S.t / TURN); if (n.dye) return n.dot;
  return noseOf(d) ? mix(BRIGHT[i % BRIGHT.length].dot, BRIGHT[(i + 1) % BRIGHT.length].dot, (S.t % TURN) / TURN) : null;
}
const suits = new WeakMap();
/** All pictures of one reindeer: its coat, its nose, and a saddle in the colour of its owner. Each is dyed when it is needed for the first time. */
export function suit(S, d) {
  const n = noseOf(d), coat = d.coat % COAT_COUNT, nose = NOSES[n].dye ? n : n && NOSES.indexOf(BRIGHT[Math.floor(S.t / TURN + 0.5) % BRIGHT.length]), key = `${coat}/${nose}/${d.owner}`;
  let all = suits.get(S.art.deer); if (!all) suits.set(S.art.deer, all = {});
  if (all[key]) return all[key];
  const from = S.art.deer[nose ? 'bright' : 'plain'][d.owner === null ? 'wild' : 'tame'], dyes = [...(coat ? [[COATS[0], COATS[coat]]] : []), ...(nose ? [[SNOUT, NOSES[nose].dye]] : []), ...(DYE[d.owner] ? [[CRIMSON, DYE[d.owner]]] : [])];
  const lazy = (v) => { const o = {}; for (const k of Object.keys(v)) { let img = null; Object.defineProperty(o, k, { enumerable: true, get: () => (img ??= dyes.length ? recolour(v[k], dyes) : v[k]) }); } return o; };
  return (all[key] = Object.fromEntries(Object.entries(from).map(([dir, v]) => [dir, lazy(v)])));
}
const poseOf = (d, dir, t) => (d.z > 0 ? 'a' : d.moving > 0 ? ['a', 'stand', 'b', 'stand'][Math.floor(d.step) % 4] : d.pose === 'graze' && dir !== 'u' ? 'graze' : dir !== 'u' && dir !== 'b' && (t + d.id * 47) % 200 < 8 ? 'blink' : 'stand');
export const NOSE = { d: [0, 21], s: [30, 38], f: [18, 30] };
const shine = (g, S, d, x, y, dir, flip) => { const c = NOSE[dir] && S.time > 1060 && beam(S, d); if (c) glow(g, x + (flip ? -1 : 1) * NOSE[dir][0], y - NOSE[dir][1], 15, c, 0.75 + 0.15 * Math.sin(S.t * 0.09)); };
export function drawDeer(g, S, d) {
  const [dir, flip] = viewOf(d), set = suit(S, d)[dir], k = poseOf(d, dir, S.t), y = d.y - (d.z ?? 0), a = d.mode === 'away' ? clamp(d.n / 24, 0, 1) : 1;
  g.globalAlpha = a; spot(g, d.x, d.y - 1, d.z ? 29 : 36, d.z ? 0.24 : 0.34);
  sprite(g, set[k] ?? set.stand, d.x, y, flip, DEER.cx, DEER.foot); shine(g, S, d, d.x, y, dir, flip); g.globalAlpha = 1;
  if (d.mode === 'alert' && d.n > 0) bang(g, Math.round(d.x), Math.round(y - 68));
  if (d.mode === 'home' && S.time > 1200 && S.t % 90 < 60) drawText(g, 'Z', d.x + 16, y - 68 - (S.t % 90) * 0.2, { style: 'white' });
}
/** Somebody in the saddle. */
const SEAT = { s: [-4, -22], d: [0, -26], u: [0, -25], f: [-5, -25], b: [-2, -24] }, TWO = { s: [[2, -22], [-13, -23]], d: [[-3, -25], [9, -33]], u: [[-6, -33], [3, -23]], f: [[-1, -24], [-14, -29]], b: [[6, -30], [-8, -23]] }, OVER = { d: 'head', f: 'headf' }; // whose head is in front of the rider
export function drawMounted(g, S, p) {
  const q = p.tame, d = p.ride ?? q.d, [dir, flip] = viewOf(p), moving = p.moving || q, k = p.air ? (p.tick % 24 < 12 ? 'a' : 'b') : moving ? ['a', 'stand', 'b', 'stand'][Math.floor(q ? q.t * 0.16 : p.step * 1.5) % 4] : (p.tick + 40) % 200 < 8 && dir !== 'u' && dir !== 'b' ? 'blink' : 'stand', set = suit(S, d), lift = k === 'a' ? 2 : 0, o = passenger(S, p), [sx, sy] = o ? TWO[dir][0] : SEAT[dir], x = Math.round(p.x), y = Math.round(p.y - p.z), hop = p.hopped > 0 ? Math.sin((p.hopped / 14) * Math.PI) * 14 : 0;
  const away = dir === 'u' || dir === 'b', blade = () => drawHeld(g, S, p, x + (flip ? -1 : 1) * sx, y + sy - lift - hop, dir, flip);
  spot(g, p.x, p.y - 1, p.z > 4 ? 29 : 37, p.z > 4 ? 0.26 : 0.36);
  if (p.inv && p.inv % 8 < 3) return;
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  const lean = { s: 1, f: 0.6, b: 0.6 }[dir] ?? 0; if (q && lean) g.rotate(Math.sin(q.t * 0.17) * (q.kick ? 0.42 : 0.16) * lean); else if (p.air && lean) g.rotate(lean * clamp(-p.vz * 0.07, -0.2, 0.16));
  if (!q && away) { g.restore(); blade(); g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); }
  g.drawImage(set[dir][k] ?? set[dir].stand, -DEER.cx, -DEER.foot);
  const sit = (q, X, Y, up, k = 1) => { const h = S.art.walk[q.look][dir].ride; if (q.fx.sly) g.globalAlpha = 0.6; if (Math.abs(k - 1) < 0.01) g.drawImage(h, Math.round(X - WALKER.cx), Math.round(Y - lift - up - WALKER.foot)); else { g.save(); g.translate(X, Y - lift - up); g.scale(k, k); g.drawImage(h, -WALKER.cx, -WALKER.foot); g.restore(); } g.globalAlpha = 1; };
  const two = o && (() => sit(o, ...TWO[dir][1], o.hopped > 0 ? Math.sin((o.hopped / 14) * Math.PI) * 14 : 0, o.girth / p.girth));
  if (two && !away) two(); sit(p, sx, sy, hop); if (two && away) two(); // whoever is further away comes first
  const top = set[OVER[dir]]; if (top) g.drawImage(top[k] ?? top.stand, -DEER.cx, -DEER.foot);
  g.restore(); if (!q && !away) blade(); shine(g, S, d, x, y, dir, flip);
}
export function drawHearts(g, R) {
  for (const h of R.hearts) { if (h.t < 0) continue; const x = Math.round(h.x + Math.sin(h.t * 0.14) * 3), y = Math.round(h.y - h.t * 0.5); g.globalAlpha = Math.min(1, (50 - h.t) / 14); g.fillStyle = '#7c1838'; g.fillRect(x - 4, y - 2, 9, 4); g.fillRect(x - 3, y - 3, 3, 7); g.fillRect(x + 1, y - 3, 3, 7); g.fillRect(x - 1, y + 3, 3, 2); g.fillStyle = h.c; g.fillRect(x - 3, y - 1, 7, 2); g.fillRect(x - 2, y - 2, 2, 4); g.fillRect(x + 1, y - 2, 2, 4); g.fillRect(x - 1, y + 1, 3, 2); g.fillStyle = '#ffd8e0'; g.fillRect(x - 2, y - 1, 1, 1); }
  g.globalAlpha = 1;
}
const HEART = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'];
/** on: all of it, or 0.5 for the left half. */
export const pip = (g, x, y, on, c = '#ff5878') => { for (const [o, col, w] of [[1, '#140c1e', 7], [0, '#48407c', 7], ...(on > 0 ? [[0, c, on < 1 ? 4 : 7]] : [])]) HEART.forEach((r, j) => [...r.slice(0, w)].forEach((ch, i) => { if (ch === 'x') { g.fillStyle = col; g.fillRect(x + i - o, y + j - o, 1 + o * 2, 1 + o * 2); } })); };
/** Above the heads: buttons to press, names, how good friends they are. at: from a place in this region to the player's view. */
export function drawSigns(g, S, p, R, at) {
  const { w } = p.view;
  for (const q of S.team) {
    if (q.place !== R.name || !q.tame) continue;
    const m = q.tame, [x, y0] = at(q.x, q.y - q.z * 0.4 - 62), y = y0 - 32, W = m.need * 11 - 4;
    for (let i = 0; i < m.need; i++) pip(g, clamp(x, W / 2 + 6, w - W / 2 - 6) - W / 2 + i * 11, y + 16, i < m.n);
    for (let i = 0; i < m.miss; i++) { g.fillStyle = '#ff5050'; for (let k = 0; k < 5; k++) { g.fillRect(x - W / 2 + i * 9 + k, y + 27 + k, 2, 2); g.fillRect(x - W / 2 + i * 9 + 4 - k, y + 27 + k, 2, 2); } }
    if (m.key && q !== p) continue; // each player sees only their own button
    if (m.key) { // the ring closes; press before it is gone
      const k = m.left / m.max, by = y - 10 + Math.round(Math.sin(m.t * 0.3) * 2); g.lineWidth = 3; g.strokeStyle = 'rgba(20,12,30,0.75)'; g.beginPath(); g.arc(x, by + 1, 22, 0, 6.3); g.stroke(); g.strokeStyle = k > 0.35 ? '#fff0a0' : '#ff6848'; g.beginPath(); g.arc(x, by + 1, 22, -1.571, -1.571 + 6.283 * k); g.stroke(); g.lineWidth = 1;
      const X = x + (m.oops > 0 ? Math.round(Math.sin(m.oops * 2) * 3) : 0); button(g, S, q, m.key, X, by, m.t % 14 < 5);
      if (S.device(q) === 'pad') { const at = { green: [0, 1], blue: [-1, 0], yellow: [0, -1], red: [1, 0] }, cx0 = x + 40; for (const [k, [i, j]] of Object.entries(at)) { const on = k === m.key, r = on ? 5 : 4; for (const [o, c] of [[1, '#140c1e'], [0, on ? PAINT[k][1] : '#6c64a0']]) { g.fillStyle = c; g.beginPath(); g.arc(cx0 + i * 9 + 0.5, by + j * 9 + 0.5, r + o, 0, 7); g.fill(); } } } // letters differ from pad to pad, places do not
    } else if (m.good > 0) drawText(g, tr(['GOOD!', 'YES!', 'WELL DONE!'][m.n % 3]), clamp(x, 44, w - 44), y - 6 - Math.round((26 - m.good) * 0.3), { style: 'gold' });
  }
  // Room for one more
  const q = !p.busy && !p.air && seatNear(S, p, 48); if (q) { const s = tr(S.how('hopon', p)), W = s.length * 8 + 10, [x, y0] = at(q.x, q.y - 74), X = clamp(x, W / 2 + 3, w - W / 2 - 3), y = y0 - 24 + Math.round(Math.sin(S.t * 0.1) * 1.5); plate(g, X - W / 2, y, W, 15, 0.72); drawText(g, s, X, y + 4, { style: 'gold' }); }
  // The name of the nearest one
  const near = p.box || p.ride || p.pillion ? [] : S.herd.filter((d) => d.place === R.name && d.owner !== null && d.mode !== 'ride' && d.mode !== 'milk' && far(d, p) < 56).sort((a, b) => far(a, p) - far(b, p)).slice(0, 1);
  for (const d of near) {
    const s = nameOf(d), W = s.length * 8 + 10, [x, y0] = at(d.x, d.y - (d.z ?? 0) - 63), y = y0 - 22;
    plate(g, x - W / 2, y, W, 14, 0.6); drawText(g, s, x, y + 3, { style: mine(S, p, d) ? 'gold' : 'white' }); if (mine(S, p, d)) for (let i = 0; i < 5; i++) pip(g, x - 21 + i * 9, y - 9, Math.min(1, d.love - i));
  }
}
