// Two heroes at once: the friend the computer plays, the ride back to the
// other one after getting lost, and what a sabre does to whatever is in reach.
import { sprite, exhaust } from './draw.js';
import { SANTA } from '../art/santa.js';
import { tr } from '../core/lang.js';
import { FULL } from './player.js';
import { HEROES, bladeOf, next } from './heroes.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Everything in front of a hero during one stroke, each thing once. */
export function strike(S, p, tick) {
  if (tick < 3 || tick > 12) return;
  const id = `${p.kind}${p.stroke}`, x0 = p.x - (p.face > 0 ? 14 : 64), x1 = p.x + (p.face > 0 ? 64 : 14);
  for (const q of S.things) {
    if (!q.cut || q.gone || q.out || q.struck === id || q.back) continue;
    const w = q.half ?? 10, h = q.high ?? 40;
    if (q.x + w < x0 || q.x - w > x1 || q.z + h < p.z - 6 || q.z > p.z + 84) continue;
    q.struck = id;
    q.cut(S, p);
  }
}

/** What a sensible friend would do now: stay close, mind the gaps, help with the penguins. */
export function think(S, h) {
  const L = S.team.find((q) => q !== h), c = { x: 0, jump: false, press: false, roll: false, slash: false };
  if (h.manual) { h.lost = h.under = 0; return c; }
  const side = h.side ??= -1;
  if (Math.abs(L.vx) > 1.2) h.side = -L.face; // walk behind, whichever way that is
  const d = L.x + side * 46 - h.x, far = Math.abs(d), dir = Math.sign(d) || 1, air = !h.ground;
  h.lost = far > 90 && Math.abs(h.x - (h.was ?? 0)) < 0.4 ? (h.lost ?? 0) + 1 : 0;
  h.was = h.x;
  if (Math.abs(L.x - h.x) > 430 || h.lost > 70 || (L.ground && L.z > h.z + 70 && h.ground && far < 120 && (h.under = (h.under ?? 0) + 1) > 50)) { h.under = 0; ride(S, h, 'late'); return c; }
  if (far > (h.going ? 12 : 34)) { c.x = dir * clamp(far / 60, 0.45, 1); h.going = true; } else { h.going = false; if (!air && far < 20 && Math.abs(L.vx) < 0.3) h.face = Math.sign(L.x - h.x) || h.face; }
  if (S.script) return leapIf(S, h, c, dir, far > 34);
  h.think = Math.max(0, (h.think ?? 0) - 1);
  for (const q of S.things) {
    const e = q.x - h.x, near = Math.abs(e);
    if (q.gone || q.out) continue;
    if (h.saber !== null && !h.think && near < 66 && Math.abs(q.z - h.z) < 46 && ((q.foe && q.mode !== 'sleep' && !(q.kind === 'warden' && (q.inv || !S.bossOn))) || q.kind === 'vines' || (q.kind === 'snowball' && !q.back && Math.sign(q.vx) !== Math.sign(e)))) {
      h.face = Math.sign(e) || h.face;
      c.x = 0;
      c.slash = true;
      h.think = q.kind === 'warden' ? 70 : 24;
      return c;
    }
    if (q.grate && Math.sign(e) === dir && near < 62 && far > 34 && h.z < q.top) { if (q.z >= 29) { if (near < 52) c.roll = true; } else if (near < 40) c.x = 0; }
    if ((q.block || q.kind === 'wave') && Math.sign(e) === dir && near < 58 && Math.abs(q.z - h.z) < 30) c.press = c.jump = true;
    if (q.kind === 'press' && Math.sign(e) === dir && near < 84 && near > 46) { const t = (S.t + q.ph) % q.pr; if (t > q.pr - 96 || t < 28) c.x = 0; }
  }
  return leapIf(S, h, c, dir, far > 34);
}
/** Gaps and climbs: jump, then let the jetpack do the rest. */
function leapIf(S, h, c, dir, moving) {
  if (h.does.shield && !moving && h.ground && S.things.some((q) => q.kind === 'snowball' && !q.back && Math.sign(q.vx) !== Math.sign(q.x - h.x) && Math.abs(q.x - h.x) < 90 && Math.sign(q.x - h.x) === h.face)) c.y = 1;
  const L = S.team.find((q) => q !== h), gap = S.pitAt(h.x + dir * 24) || S.pitAt(h.x + dir * 40), up = L.z > h.z + 34 && Math.abs(L.x - h.x) < 170;
  if (h.ground) {
    const edge = h.ground.w && (dir > 0 ? h.x > h.ground.x + h.ground.w - 18 : h.x < h.ground.x + 18);
    if (moving && (gap && h.ground.floor || edge && gap || up)) c.press = c.jump = !h.jet || h.fuel > 80 || !!h.does.twice;
    if (moving && gap && h.jet && h.fuel <= 80) c.x = 0;
  } else {
    const over = S.pitAt(h.x) || S.pitAt(h.x + dir * 30);
    c.jump = h.vz > 0 && h.rising || (h.jet && h.fuel > 0 && h.z < (up || over ? Math.max(L.z + 24, 44) : 0));
    if (h.does.twice && (!h.spun || h.turbo) && h.vz < 0.8 && (over || (up && h.z < L.z + 12))) c.press = c.jump = true; // near the top: again!
    if (over && !c.x) c.x = dir * 0.7;
  }
  return c;
}

/** Out of the picture for a moment: float back to the other hero. why: 'late' or 'hearts' */
export function ride(S, h, why) {
  if (h.globe) return;
  h.globe = { t: 0, why };
  Object.assign(h, { ground: null, roll: 0, swing: 0, stun: 0, squat: 0, leap: 0, pit: null, thrust: false, hold: 0, mute: 0 });
  if (why === 'hearts') S.sound('pop');
}
export function riding(S, h) {
  const q = h.globe, L = S.team.find((o) => o !== h), tx = L.x - L.face * 38, tz = Math.max(L.z, 0) + (q.why === 'hearts' ? 74 + Math.sin(q.t * 0.05) * 10 : 46), dx = tx - h.x, dz = tz - h.z, D = Math.hypot(dx, dz), v = Math.min(q.why === 'hearts' ? 4.4 : 7.5, D * 0.09);
  q.t++;
  h.t++;
  if (h.ache > 0) h.ache--;
  if (D > 1) { h.x += (dx / D) * v; h.z += (dz / D) * v; }
  h.x = clamp(h.x, S.left + 16, S.right - 16);
  h.face = Math.sign(dx) || h.face;
  h.vx = h.vz = 0;
  h.thrust = h.jet && !bubble(h);
  h.burn = h.thrust ? 1 : 0;
  h.pose = null;
  h.anim = [h.thrust ? 'fly' : 'apex', Math.floor(h.t / 4)];
  if (D > 26 || L.globe) return;
  if (q.why === 'hearts' && q.t < 170) return;
  if (S.pitAt(h.x) && !(L.ground && !L.ground.floor)) return; // not over a hole
  if (q.why === 'hearts') { h.hearts = 3; S.sound('heal'); S.sound('glass'); for (let i = 0; i < 16; i++) S.twinkle(h.x + (Math.random() - 0.5) * 60, h.y - h.z - 30 + (Math.random() - 0.5) * 60); }
  h.globe = null;
  h.inv = 90;
  h.x = L.x - L.face * 8;
  h.z = Math.max(L.z, 0) + 20;
  h.safe = { ...L.safe };
}
const bubble = (h) => h.globe.why === 'hearts' || !h.jet || !h.ai;
/** A hero inside a snow globe, or simply on the way under their own steam. */
export function drawRide(g, S, h) {
  const { img, set, name, i } = h.frame(S), X = Math.round(h.x), Y = Math.round(h.y - h.z), round = bubble(h);
  if (h.thrust) exhaust(g, S, set, name, i, X, Y, h.face, 2);
  if (round) { g.fillStyle = 'rgba(150,210,255,0.24)'; g.beginPath(); g.arc(X, Y - 36, 45, 0, 7); g.fill(); }
  sprite(g, img, X, Y, h.face < 0, SANTA.cx, SANTA.foot);
  if (!round) return;
  g.strokeStyle = 'rgba(235,248,255,0.95)'; g.lineWidth = 2;
  g.beginPath(); g.arc(X, Y - 36, 45, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.beginPath(); g.ellipse(X - 18, Y - 58, 12, 6, -0.7, 0, 7); g.fill();
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) { const a = i * 2.4 + h.t * 0.012, r = 8 + ((i * 17 + h.t * 0.5) % 32); g.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y - 36 + Math.sin(a * 1.3) * r), 2, 2); }
}

/** Whose colours a hero carries: somebody playing alone chooses for both. */
export const seat = (S, h) => (S.quest.players > 1 && h.second ? 1 : 0);
/** Does somebody of this kind wear a rocket here? The elf only where there is no ground at all. */
const packs = (S, kind) => S.quest.jet && !(HEROES[kind].twice && S.zone !== 'flight');
/** Dress a hero the way the story left them. */
export function equip(S, h) {
  const { quest } = S;
  h.jet = packs(S, h.kind);
  h.fuel = quest.jet ? 100 : 0;
  h.saber = quest.saber ? bladeOf(h.kind, seat(S, h)) : null;
  h.hearts = FULL;
}
/** Somebody would rather be somebody else: a puff of stars, and so they are. */
export function trade(S, h) {
  const { team, quest, flight } = S, mate = team.find((q) => q !== h);
  if (h.globe || h.manual || h.leap || h.stun > 0 || h.inv > 100 || flight?.landing) return;
  const looks = next(h.kind, mate && { look: mate.kind, ai: mate.ai });
  if (!looks) { S.sound('deny'); return; }
  for (const [q, look] of [[h, looks[0]], [mate, looks[1]]]) {
    if (!q || !look || q.kind === look) continue;
    q.kind = look;
    q.saber = quest.saber ? bladeOf(look, seat(S, q)) : null;
    q.swing = q.guard = q.flip = 0; if (q.jet !== packs(S, look)) Object.assign(q, { jet: !q.jet, burn: 0, thrust: false, flying: false, spun: 0 });
    const f = flight?.fliers.find((o) => o.h === q), x = f ? f.x : q.x, y = f ? f.y : q.y - q.z - 34;
    if (f) S.puffAt(flight.fx, x, y, 8); else S.puff(x, y, 8);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.28; (flight?.fx ?? S.fx).add({ kind: 'spark', x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 22, vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, r: 1.8, life: 30 }); }
  }
  S.sound('pop'); S.sound('star'); if (h.does.twice && !flight && !h.ai) S.hint(tr('JUMP AGAIN IN THE AIR: A FLIP!'), 200, true);
  quest.heroes = team.map((q) => q.kind);
  const { party } = S.game;
  if (party) party.heroes = quest.heroes.slice(0, party.heroes.length);
}
