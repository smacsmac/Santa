// Where the light at the end of the dream leads: into the old mine, behind its
// boards. There is a cart to push, a door to break, and somebody who has been
// away for a hundred winters and would like to see her friends again.
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { keep } from '../core/save.js';
import { sprite, spot } from '../stage/draw.js';
import { base } from '../stage/heroes.js';
import { WALKER } from '../art/walkers.js';
import { RIFT, TRACK, TURN } from '../art/mine.js';
import { T } from './world.js';
import { numberOf } from './folk.js';
import { getOff } from './reindeer.js';
import { standUp } from './dairy.js';
import { say, wait } from './talk.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), START = TRACK.from, BEND = TRACK.x - TURN, DOOR = BEND + TURN * 1.571 + 62, GONE = DOOR + 150;
/** Is this player Plum, in whatever colours? */
export const isPlum = (p) => base(p.look) === 'elf';
const played = (S) => S.team.some(isPlum);
export const shutIn = (S) => !S.told.has('mine');
/** Where the cart is once it has come this far: first to the east, round the bend, then down to the door. */
function rail(s) { if (s < BEND) return [s, TRACK.y, 's']; const a = (s - BEND) / TURN; if (a < 1.571) return [BEND + Math.sin(a) * TURN, TRACK.y + TURN - Math.cos(a) * TURN, a < 0.8 ? 's' : 'd']; return [TRACK.x, TRACK.y + TURN + s - BEND - TURN * 1.571, 'd']; }

/** What is in there depends on whether somebody has opened it. */
export function furnish(S, R) {
  if (!shutIn(S)) return; R.exits.length = 0; R.boards = R.put('boards', 13, 16, { fixed: true });
  const c = (R.cart = { s: START, v: 0, ...Object.fromEntries(['x', 'y', 'way'].map((k, i) => [k, rail(START)[i]])) });
  R.block = (x, y) => R.cart && c.v < 1.5 && Math.abs(x - c.x) < 21 && y > c.y - 13 && y < c.y + 5;
}
/** One moment in the mine. */
export function shaft(S, R, here) {
  const c = R.cart; if (S.t % 7 === 0 && !shutIn(S)) R.bits.push({ x: TRACK.x - 22 + Math.random() * 44, y: R.h * T - 6, z: 2, vx: (Math.random() - 0.5) * 0.4, vy: -0.25, vz: 1.3, t: 0, life: 50, c: '#f4f8ff', r: 1 }); if (!c) return;
  const roll = c.s >= BEND - 26, hands = here.filter((p) => !p.air && !p.busy && p.dir === 'r' && p.moving && Math.abs(p.y - c.y + 3) < 15 && p.x < c.x - 18 && p.x > c.x - 33);
  if (roll) c.v = Math.min(6.4, c.v + 0.06 + c.v * 0.012); else c.v = hands.length ? Math.min(0.55 + 0.35 * hands.length, c.v + 0.035) : Math.max(0, c.v - 0.03);
  if (hands.length && S.t % 9 === 0) R.bits.push(...S.puff(c.x - 14, c.y + 4, 2, '#c8a898')); if (!roll) for (const p of hands) { if (S.t % 34 === 0) S.sound('creak'); p.slip[0] = Math.min(p.slip[0], c.v); }
  if (!roll) for (const p of here) if (!p.air && !hands.includes(p) && p.dir === 'l' && p.moving && Math.abs(p.y - c.y + 3) < 15 && p.x > c.x + 18 && p.x < c.x + 33 && !(S.t % 40)) { c.jolt = 8; S.sound('clink'); S.hint(p, 'PUSH IT FROM THE OTHER SIDE: THE RAILS LEAD TO THE DOOR!'); }
  if (c.jolt > 0) c.jolt--; if (c.v > 0.05 && S.t % Math.max(5, Math.round(16 - c.v * 2)) === 0) S.sound(c.v > 2 ? 'knock' : 'hoof'); if (c.v > 1 && !c.told) { c.told = true; S.sound('creak'); S.sound('bells'); }
  c.s += c.v; [c.x, c.y, c.way] = rail(c.s);
  if (roll) for (const p of here) if (!p.air && Math.hypot(p.x - c.x, p.y - c.y) < 24) { p.shove = [(p.x < c.x ? -1 : 1) * 2.6, 0]; if (!p.inv) S.sound('squeak'); p.inv = Math.max(p.inv, 20); }
  if (R.boards && c.s >= DOOR) burst(S, R); if (c.s > GONE) { R.cart = R.block = null; S.sound('tumble'); S.sound('crack'); S.shake(3); if (!S.script) S.script = freed(S); }
}
/** Nothing was ever closed for good. */
function burst(S, R) {
  R.drop(R.boards); R.boards = null; for (const p of S.team) p.hints = []; R.exits.push({ side: 's', from: 13, size: 2, to: 'forest', door: 'mine' }); S.told.add('mine'); S.told.add('mined'); keep({ elf: true }); S.glare = 0.9; S.shake(6); for (const s of ['slam', 'crack', 'thunder']) S.sound(s);
  for (let i = 0; i < 70; i++) { const wood = i % 3; R.bits.push({ x: TRACK.x + (Math.random() - 0.5) * 56, y: 338, z: 4 + Math.random() * 46, vx: (Math.random() - 0.5) * 4.4, vy: -0.6 - Math.random() * 1.4, vz: 1 + Math.random() * 3, t: 0, life: 50 + Math.random() * 50, c: ['#c88c50', '#8c5c38', '#f4f8ff'][wood], r: wood < 2 ? 4 : 2 }); } S.save();
}
/** Out of the dark. */
function* freed(S) {
  for (const p of S.team) p.moving = false; S.sting('win'); S.shout = { text: tr('THE MINE IS OPEN!'), over: tr('CHRISTMAS TOWN'), t: 0 }; if (S.elder) S.elder.cheer = 90; for (const p of S.team) if (p.place === 'mine') p.cheer = 80; yield* wait(110);
  if (S.elder) {
    yield* say(S, S, 'elf', 'FRESH AIR! PINE TREES! SNOW! OH, HOW I HAVE MISSED YOU!'); yield* say(S, S, 'elf', 'WILL YOU TAKE ME TO MY FRIENDS? THEY ARE SITTING ROUND THEIR FIRE, SOUTH OF YOUR FARM.');
    yield* say(S, S, 'elf', 'AND FROM NOW ON, YOU CAN PLAY AS ME. EVERYWHERE! NO JETPACK, BUT I CAN JUMP TWICE.'); for (const p of S.team) S.hint(p, S.how('plum', p));
  } S.save();
}

// --- Out of the dream ------------------------------------------------------------------------------------------------------------
/** Everybody who was dreaming wakes up here. */
export function* emerge(S) {
  const first = !S.told.has('mined') && !played(S) && !S.told.has('plum'); S.dream.out = undefined; S.haze = 0; S.glare = 1; S.woke = S.t;
  S.team.forEach((q, i) => { if (q.milk) standUp(q); if (q.ride) getOff(S, q, true); q.pillion = null; if (q.tame) { q.tame.d.mode = 'graze'; q.tame = null; } Object.assign(q, { place: 'mine', x: RIFT.x - 6 - i * 30, y: RIFT.y + 40 + i * 6, z: 0, vz: 0, air: false, dir: 'd', way: null, cam: null, slip: [0, 0], look2: null, hints: [], line: null, act: null, ui: null, asleep: false, rescue: null, going: null, fade: 0, trail: [] }); });
  if (first) { S.told.add('mined'); S.told.add('lost'); } S.elder = null; muster(S); if (S.elder) Object.assign(S.elder, { place: 'mine', x: RIFT.x + 24, y: RIFT.y + 46, dir: 'd' }); S.tuned = null; S.visit(); S.tune(); S.save();
  for (let i = 0; i <= 80; i++) { S.glare = 1 - i / 80; if (i === 30) S.sound('star'); yield; } S.glare = 0; S.shout = { text: tr('THE OLD MINE'), over: tr('CHRISTMAS TOWN'), t: 0 }; S.sting('found'); yield* wait(70);
  if (S.elder && first) {
    S.elder.cheer = 90; yield* say(S, S, 'elf', 'BRRR! COLD! REAL COLD! WE ARE AWAKE! I AM AWAKE!'); yield* say(S, S, S.team[0].look, 'THIS IS THE OLD MINE IN THE FOREST! BUT SOMEBODY HAS NAILED UP THE DOOR...');
    yield* say(S, S, 'elf', 'THEN WE OPEN IT FROM THE INSIDE! DO YOU SEE THAT CART? ONE GOOD PUSH...');
  } else if (S.elder) yield* say(S, S, 'elf', shutIn(S) ? 'HERE WE ARE AGAIN. NOW FOR THAT CART!' : 'WHAT A DREAM! AND NOW, TAKE ME TO MY FRIENDS, WILL YOU?'); else {
    yield* say(S, S, null, 'THE LIGHT AT THE END OF THE DREAM LEADS TO THE OLD MINE.'); if (!S.told.has('twice') && S.told.has('plum')) { S.told.add('twice'); yield* say(S, S, null, 'AND PLUM? SHE IS AWAKE, AND SAFE. DREAMS LOVE TO TELL THEIR BEST STORIES TWICE!'); }
  }
  if (shutIn(S)) for (const p of S.team) S.hint(p, 'WALK AGAINST THE CART TO PUSH IT!');
}

// --- An old friend, on her way home ------------------------------------------------------------------------------------------------
/** She comes along for as long as nobody plays her and her friends do not know yet. */
export function muster(S) {
  if (!S.told.has('mined') || S.told.has('plum') || played(S)) { S.elder = null; return; } if (S.elder) return;
  const was = S.people[numberOf('elf')], lead = S.team[0], at = was && !shutIn(S) ? was : { place: shutIn(S) ? 'mine' : lead.place, x: shutIn(S) ? RIFT.x - 40 : lead.x + 16, y: shutIn(S) ? RIFT.y + 50 : lead.y };
  S.elder = { place: at.place, x: at.x, y: at.y, z: 0, dir: 'd', t: 0, step: 0, moving: false, cheer: 0, flip: 0, crumbs: [], seat: 0 };
}
/** Somebody takes over: she goes on from where she stands. */
export function lendHer(S, look) { const e = S.elder; if (!e || look !== 'elf') return; const own = numberOf('elf'); S.people[own] = { ...(S.people[own] ?? S.newcomer(0)), place: e.place, x: e.x, y: e.y, dir: e.dir }; }
export function trot(S) {
  const e = S.elder; if (!e) return; const lead = S.team[e.seat] ?? S.team[0]; e.t++; if (e.cheer > 0) e.cheer--; e.moving = false; if (e.z > 0 || e.vz > 0) { e.z += e.vz; e.vz -= 0.17; if (e.z <= 0) { e.z = e.vz = 0; S.sound('land'); } } if (e.flip > 0) e.flip--;
  if (e.guest || lead.going || lead.hidden || lead.asleep) return; if (lead.place !== e.place) { if (shutIn(S)) return; Object.assign(e, { place: lead.place, x: lead.x + (lead.dir === 'l' ? 14 : -14), y: lead.y + (S.region(lead).inside ? 0 : 2), z: 0, vz: 0, crumbs: [], dir: lead.dir }); return; }
  const R = S.regions[e.place], C = e.crumbs, last = C.at(-1); if (!last || Math.hypot(last[0] - lead.x, last[1] - lead.y) > 8) C.push([lead.x, lead.y]); if (C.length > 90) { const [x, y] = C.splice(0, C.length - 6).at(-1); Object.assign(e, { x, y }); }
  const d = Math.hypot(lead.x - e.x, lead.y - e.y), near = e.go ? 30 : 44; e.go = d > near; if (!e.go) { if (C.length > 6) C.splice(0, C.length - 4); if (!lead.moving && e.t % 50 === 0 && d > 6) e.dir = Math.abs(lead.x - e.x) > Math.abs(lead.y - e.y) ? (lead.x < e.x ? 'l' : 'r') : lead.y < e.y ? 'u' : 'd'; return; }
  while (C.length > 1 && Math.hypot(C[0][0] - e.x, C[0][1] - e.y) < 9) C.shift(); const [x, y] = C[0], n = Math.hypot(x - e.x, y - e.y) || 1, v = Math.min(n, clamp(d * 0.045, 1.2, 4.4)), a = ((x - e.x) / n) * v, b = ((y - e.y) / n) * v; e.x += a; e.y += b; e.moving = true; e.step += 0.1 + v * 0.03;
  const side = Math.abs(a) > Math.abs(b) * (e.dir === 'l' || e.dir === 'r' ? 0.8 : 1.3); e.dir = side ? (a < 0 ? 'l' : 'r') : b < 0 ? 'u' : 'd'; if (!e.z && R?.solid(Math.floor((e.x + a * 5) / T), Math.floor((e.y + b * 5 - 2) / T))) { e.vz = 2.7; e.z = 0.1; e.flip = 20; S.sound('jump'); } // whatever is in the way, she goes over it
}
/** Close enough for a word? */
export const beside = (S, p) => { const e = S.elder; if (!e || e.place !== p.place || p.ride || p.air) return null; const dx = e.x - p.x, dy = e.y - p.y, ahead = { l: -dx, r: dx, u: -dy, d: dy }[p.dir]; return Math.hypot(dx, dy) < 36 && ahead > 4 ? e : null; }; // and she is where you look: the same button jumps, after all
export function* chatter(S, p) {
  const e = S.elder; e.dir = Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? (p.x < e.x ? 'l' : 'r') : p.y < e.y ? 'u' : 'd'; S.sound('squeak');
  const L = shutIn(S) ? ['THE CART IS ON RAILS, AND THE RAILS LEAD TO THE DOOR. PUSH!', 'I WOULD HELP YOU, BUT MY BACK IS A HUNDRED YEARS OLD.'] : ['THE ELVES\' CAVE IS IN THE CLEARING SOUTH OF YOUR FARM. I CAN ALMOST SMELL THE MARSHMALLOWS!', 'DO YOU THINK THEY WILL RECOGNIZE ME?', 'SO MUCH SNOW, AND NOBODY IS THROWING IT AT ME. WONDERFUL!'];
  e.said = ((e.said ?? -1) + 1) % L.length; yield* say(S, p, 'elf', L[e.said]);
}
export function drawElder(g, S) {
  const e = S.elder, { art } = S, s = e.dir === 'l' || e.dir === 'r' ? 's' : e.dir, pose = e.cheer ? 'cheer' : e.z > 0 ? 'fly' : e.moving ? ['a2', 'smile', 'b2', 'smile'][Math.floor(e.step) % 4] : (e.t + 31) % 180 < 7 ? 'blink' : e.t % 600 < 420 ? 'smile' : 'stand', set = art.walk.elf[e.cheer ? 'd' : s], img = set[pose] ?? set.stand, left = e.dir === 'l', y = e.y - e.z - (e.cheer ? Math.abs(Math.sin(e.cheer * 0.2)) * 5 : 0);
  spot(g, e.x, e.y - 1, e.z ? 14 : 18, 0.36); if (e.flip) { g.save(); g.translate(Math.round(e.x), Math.round(y - 19)); g.rotate((1 - e.flip / 20) * 6.283 * (left ? -1 : 1)); g.scale(left ? -1 : 1, 1); g.drawImage(img, -WALKER.cx, 19 - WALKER.foot); g.restore(); } else sprite(g, img, e.x, y, left && !e.cheer, WALKER.cx, WALKER.foot);
}

// --- Pictures ------------------------------------------------------------------------------------------------------------------------
export function drawCart(g, S, c) { const pic = S.art.town.pushcart[c.way], j = c.jolt ? Math.sin(c.jolt * 1.9) * 1.6 : c.v > 0.05 ? Math.sin(c.s * 0.5) * 0.7 : 0; spot(g, c.x, c.y + 3, c.way === 's' ? 44 : 32, 0.42); sprite(g, pic.img, c.x + (c.v ? 0 : j), c.y + 5 + (c.v ? j : 0), false, pic.x, pic.y); }
const shimmer = (S) => Math.max(0.35, 1 - Math.max(0, S.t - (S.woke ?? 0)) / 2400);
export const MINEDRESS = {
  rift(g, S, q, x, y) {
    const { t } = S, k = shimmer(S); for (const [r, c, a] of [[46, 0x8050f0, 0.5], [30, 0x50a8ff, 0.55], [17, 0xf0f8ff, 0.8]]) { g.save(); g.translate(x, y - 32); g.scale(0.55, 1); glow(g, 0, 0, Math.round(r * (1 + 0.05 * Math.sin(t * 0.06 + r))), c, a * k); g.restore(); }
    for (let i = 0; i < 9; i++) { const u = ((t * 0.5 + i * 23) % 120) / 120, a = i * 2.3 + t * 0.012; g.globalAlpha = Math.min(1, u * 5, (1 - u) * 2) * k; g.fillStyle = ['#ffffff', '#a8e0ff', '#c8a0ff'][i % 3]; g.fillRect(Math.round(x + Math.cos(a) * (6 + u * 20)), Math.round(y - 18 - u * 40 + Math.sin(a) * 6), i % 3 ? 1 : 2, i % 3 ? 1 : 2); } g.globalAlpha = 1;
  },
  pitlamp(g, S, q, x, y) { glow(g, x, y - 20, 15, 0xffd070, 0.5 + 0.08 * Math.sin(S.t * 0.13 + q.x)); },
  mine(g, S, q, x, y) { if (shutIn(S)) return; const f = 0.6 + 0.15 * Math.sin(S.t * 0.09); glow(g, x, y - 14, 24, 0xffb050, 0.4 * f); },
};
export const MINELIGHT = {
  rift(on, k, f, x, y, t, S) { const s = shimmer(S); on(x, y - 26, 96, 0x8098ff, 0.85 * s); on(x, y - 30, 40, 0xe0f0ff, 0.8 * s); },
  pitlamp(on, k, f, x, y) { on(x, y - 12, 92, 0xffb060, 0.85 * f); on(x, y - 18, 34, 0xffe0a0, 0.8 * f); }, deep(on, k, f, x, y) { on(x, y - 28, 66, 0xffc080, 0.5); },
  boards(on, k, f, x, y) { on(x, y - 26, 60, 0xc8dcff, 0.7); }, picks(on, k, f, x, y) { on(x, y - 12, 40, 0xffe0a0, 0.55); },
};
/** The daylight that comes in, now that it may. */
export function dayIn(on, S, R, c) { if (!shutIn(S)) { on(TRACK.x, R.h * T - 4, 110, c, 0.95); on(TRACK.x, R.h * T - 50, 76, c, 0.6); } if (R.cart) on(R.cart.x, R.cart.y - 16, 46, 0xffc890, 0.45); }
export const MURK = 0x6a5c86;
export const MINE_TALKS = {
  *deep(S, p) { yield* say(S, p, null, 'THE GATE TO THE DEEP. SOMETHING IS GLITTERING BEHIND IT... OPENING SOON!'); },
  *boards(S, p) { S.sound('stomp'); yield* say(S, p, null, 'THICK BOARDS, NAILED SHUT FROM THE OUTSIDE. SOMETHING HEAVY WOULD HAVE TO ROLL INTO THEM...'); },
  *rift(S, p) { yield* say(S, p, null, 'A LAST LITTLE BIT OF DREAM LIGHT. IT TICKLES WHEN YOU TOUCH IT.'); S.sound('star'); },
  *picks(S, p) { yield* say(S, p, null, 'PICKAXES AND A HELMET WITH A LAMP. ALL READY FOR THE NEXT ADVENTURE!'); },
  *specs(S, p) { yield* say(S, p, null, 'AN EMPTY LOG, AND A PAIR OF ROUND GLASSES ON IT. THEY BELONG TO PLUM.'); },
  *logseat(S, p) { yield* say(S, p, null, 'PLUM\'S LOG. IT IS STILL WARM!'); },
};
