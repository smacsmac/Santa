// One player in Christmas Town: walking, flying, and whatever is in their hands.
import { T, SNOW, EARTH, SOIL, SAND, ICE, BANK, KINDS, HALLS, TREES, loose, works, digs, cropOf, ripe, porch } from './world.js';
import { ITEMS, COLS, ROWS, MEALS, FOOD, HOUR, stow, take, room } from './items.js';
import { cast, isRod, drawLine, drawCatch } from './fishing.js';
import { pace, getOff, slideOff, passenger, drawMounted, friendNear } from './reindeer.js';
import { sitDown } from './dairy.js';
import { viewOf, wayOf } from './way.js';
import { numberOf } from './folk.js';
import { glow } from '../core/fx.js';
import { css } from '../core/pix.js';
import { rod, tint } from '../stage/saber.js';
import { bladeOf, HEROES } from '../stage/heroes.js';
import { sprite, spot } from '../stage/draw.js';
import { WALKER } from '../art/walkers.js';
import { HELD } from '../art/town.js';
import { stream } from './trail.js';
import { drawBubble, surprise } from './drinks.js';
import { feeds, toss } from './cave.js';
import { shove } from './toolbox.js';

const SPIN = 20; // ticks one somersault takes
const WALK = 1.7, FLY = 2.9, HOVER = 27, SOAR = 34, TANK = 150, SWING = 22, STRIKE = 10;
export const FACE = { d: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);

/** How much of the world somebody wants to see: from close by to far away. */
export const ZOOMS = [1, 5 / 6, 2 / 3, 1 / 2];

/** Where the hand is in each of the five directions, and which way a blade in it points: degrees, up is -90. */
const GRIP = { d: [8.5, -11, -62], f: [9, -11, -48], s: [7, -11.5, -40], b: [8, -14, -58], u: [8.5, -13, -62] };
/** The sabre, or the sword, for as long as it is what this player has chosen. x, y: the feet. */
export function drawHeld(g, S, p, x, y, dir, flip) {
  if (p.lit <= 0 || p.held?.id !== 'saber' && p.lit < 0.1) return;
  const s = flip && !p.cheer ? -1 : 1, up = p.cheer > 0, [hx, hy, deg] = up ? [11, -27, -80] : GRIP[dir], bob = up ? 0 : p.moving && !p.air ? Math.sin(p.step * 3.14) * 1.4 : Math.sin(p.tick * 0.05) * 0.6, a = ((deg + (p.air ? 12 : 0) + Math.sin(p.tick * 0.045) * 2) * Math.PI) / 180, A = s > 0 ? a : Math.PI - a, px = Math.round(x + s * hx), py = Math.round(y + hy + bob);
  if (HEROES[p.look].sword) { g.save(); g.translate(px, py); g.scale(s, 1); g.rotate(a); g.drawImage(S.art.held.sword, -HELD.x, -HELD.y); g.restore(); return; }
  const c = Math.cos(A), n = Math.sin(A), blade = bladeOf(p.look, p.seat);
  glow(g, px + c * 11, py + n * 11, 30, tint(blade, S.t), 0.3 * p.lit);
  for (let i = -3; i < 4; i++) { g.fillStyle = i < 0 ? '#282c40' : '#b8c8dc'; g.fillRect(Math.round(px + c * i) - 1, Math.round(py + n * i) - 1, 2, 2); }
  rod(g, px + c * 4, py + n * 4, A, 19 * p.lit, blade, S.t, 0.8 + 0.12 * Math.sin(p.tick * 0.21));
}

/** seat: who holds the buttons, and which half of the picture is theirs. own: the number of the hero, and with it of everything they own; see folk.js. */
export class Farmer {
  constructor(seat, look, from = {}) {
    Object.assign(this, { seat, look, place: 'beach', x: 0, y: 0, dir: 'd', hearts: 5, sel: 0, row: 0, quest: 0, zoom: 0, theme: 0, folk: false, bag: Array(COLS * ROWS).fill(null), fx: {} }, from);
    this.fx = { ...from.fx }; // meals that still work: what they do, and for how many ticks
    Object.assign(this, { seat, look, own: numberOf(look), zoomed: 0, glad: 1, hits: false, step: 0, moving: false, z: 0, vz: 0, air: false, fuel: TANK, burn: 0, act: null, inv: 0, slip: [0, 0], fade: 0, going: null, script: null, box: null, ui: null, plot: null, asleep: false, cam: null, hints: [], tick: 0, way: null, veer: 0, cheer: 0, show: 0, hidden: false, got: [], rescue: null, shove: null, last: null, line: null, ride: null, tame: null, milk: null, spun: 0, flip: 0, hopped: 0, trail: [], lit: 0, girth: 1 });
  }
  pack() { const { place, x, y, dir, hearts, sel, row, quest, bag, look, fx, zoom, theme, folk } = this; return { place, x: Math.round(x), y: Math.round(y), dir, hearts, sel, row, quest, bag, look, fx: { ...fx }, zoom, theme, folk }; }
  get held() { return this.bag[this.row * COLS + this.sel]; }
  get busy() { return !!(this.script || this.ui || this.plot || this.asleep || this.going); }
  tile() { return [Math.floor(this.x / T), Math.floor((this.y - 2) / T)]; }
  /** The tile a tool would reach: the one next to this one, always, wherever on it the feet are. */
  target() { const [x, y] = this.tile(), [a, b] = FACE[this.dir]; return [x + a, y + b]; }
  /** The tiles to the left and right of that one, the one somebody is leaning towards first: the feet are not always in the middle. far: even if it is hardly more than straight ahead. */
  lean(far = false) { const [x, y] = this.target(), [i, j] = this.tile(), side = FACE[this.dir][0] !== 0, off = side ? this.y - 3.5 - (j + 0.5) * T : this.x - (i + 0.5) * T, s = off < 0 ? -1 : 1; return [...(Math.abs(off) >= 2 || far ? [s] : []), ...(far ? [-s] : [])].map((k) => (side ? [x, y + k] : [x + k, y])); }
  /** The tile this tool will hit. Straight ahead, as a rule; but if there is nothing for it there, whatever is half in front of somebody will do. */
  aimed(R, id = this.held?.id) {
    const at = this.target(), t = R.thing(...at); if (works(id, t) || (!t && digs(id, R.at(...at), R.name === 'farm'))) return at;
    return this.lean(!t && R.at(...at) === BANK).find((q) => works(id, R.thing(...q))) ?? at;
  }

  update(S, c) {
    const R = S.region(this);
    this.tick++;
    this.lit = clamp(this.lit + (this.held?.id === 'saber' && !this.line && !this.asleep ? 0.09 : -0.14), 0, 1); // the blade slides out, and in again
    for (const k of ['flip', 'inv', 'cheer', 'show', 'hopped', 'zoomed']) if (this[k] > 0) this[k]--;
    if (this.tick % 130 === 0) { const u = Math.random(); this.glad = this.hearts < 2 ? 0 : u < 0.62 ? 1 : u < 0.74 ? 2 : 0; } // nobody can be serious all day long
    for (const k in this.fx) if (--this.fx[k] <= 0) { delete this.fx[k]; S.sound('squeak'); }
    if (this.going) { this.travel(S); return; }
    if (this.asleep || this.hidden) return;
    if (this.pillion) { if (this.act && ++this.act.t > 16) this.act = null; this.fuel = Math.min(TANK, this.fuel + 2.5); this.path(); return; } // somebody else does the walking
    if (this.act) this.swing(S, R);
    if (this.act?.at && !this.air) this.stepUp(R);
    this.steer(S, R, c);
    if (this.air) this.fly(S, R, c); else if (this.fuel < TANK) this.fuel = Math.min(TANK, this.fuel + 2.5);
    const out = R.exit(Math.floor(this.x / T), Math.floor(this.y / T)) ?? R.exit(...this.tile()) ?? (R.inside && this.y > (R.h - 0.6) * T ? R.exits[0] : null);
    if (out) this.leave(S, R, out); else if (!this.air) this.feet(S, R); // gates work for flyers as well
    this.path();
    if (this.ride) Object.assign(this.ride, { place: this.place, x: this.x, y: this.y, dir: this.dir, way: this.way, z: 0 });
  }
  /** The way back, for whoever follows. */
  path() { const last = this.trail[this.trail.length - 1]; if (!last || Math.hypot(last[0] - this.x, last[1] - this.y) > 6) { this.trail.push([this.x, this.y]); if (this.trail.length > 60) this.trail.shift(); } }
  steer(S, R, c) {
    let { x = 0, y = 0 } = c;
    const n = Math.hypot(x, y);
    if (this.act && !this.air) { x = y = 0; }
    if (n > 1) { x /= n; y /= n; }
    this.moving = (x || y) && n > 0.15;
    if (this.moving && !this.act) { // four directions, and a preference for the one already taken
      const side = Math.abs(x) > Math.abs(y) * (this.dir === 'l' || this.dir === 'r' ? 0.8 : 1.25);
      this.dir = side ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd';
      // The eyes know four more. Two keys are never let go at the very same moment, hence the patience
      const way = wayOf(x, y, this.way); if (way === this.way) this.veer = 0; else if (way.length > 1 || !this.way || ++this.veer > 4) { this.way = way; this.veer = 0; }
    }
    const [tx, ty] = this.tile(), ice = !this.air && !this.ride && R.at(tx, ty) === ICE, speed = this.ride ? pace(this.ride) + (this.air ? 0.35 : 0) : this.air ? FLY : ice ? 2.3 : this.fx.swift || this.fx.rainbow ? WALK * 1.35 : WALK, grip = ice ? 0.045 : 1; // hooves do not slip
    this.slip[0] += (x * speed - this.slip[0]) * grip; this.slip[1] += (y * speed - this.slip[1]) * grip;
    if (this.rescue) { const [rx, ry] = this.rescue, d = Math.hypot(rx - this.x, ry - this.y); this.slip = d > 1.5 ? [((rx - this.x) / d) * 2.4, ((ry - this.y) / d) * 2.4] : [0, 0]; }
    if (this.shove) { this.slip[0] += this.shove[0]; this.slip[1] += this.shove[1]; this.shove = null; }
    const [vx, vy] = this.slip;
    if (vx) this.shift(R, vx, 0, !vy || !y);
    if (vy) this.shift(R, 0, vy, !vx || !x);
    if (this.moving) {
      this.step += this.air ? 0 : 0.13;
      if (!this.air && this.tick % 13 === 0 && [SNOW, SAND].includes(R.at(tx, ty))) R.prints.push({ x: this.x + (Math.floor(this.step) % 2 ? 3 : -3) * (this.dir === 'u' || this.dir === 'd' ? 1 : 0), y: this.y - 1 + (this.dir === 'l' || this.dir === 'r' ? (Math.floor(this.step) % 2 ? 1 : -2) : 0), t: 0, sand: R.at(tx, ty) === SAND });
      if (R.prints.length > 90) R.prints.shift();
      if (this.ride && !this.air && this.tick % 10 === 0) { S.sound('hoof'); if (this.tick % 40 === 0) S.sound('bells'); if (!R.inside) R.bits.push(...S.puff(this.x, this.y, 2, '#ffffff', 14)); }
    } else this.step = 0;
  }
  free(R, x, y) { if (R.block && !this.air && R.block(x, y)) return false; for (const [i, j] of [[-5, -6], [5, -6], [-5, -1], [5, -1]]) if (R.solid(Math.floor((x + i) / T), Math.floor((y + j) / T), this.air)) return false; return true; }
  shift(R, dx, dy, lone) {
    if (this.free(R, this.x + dx, this.y + dy)) { this.x += dx; this.y += dy; return; }
    if (!this.free(R, this.x, this.y)) { // inside something, for instance a house that has just been built: any way out will do
      if (this.air) return; const at = R.refuge(this.x, this.y); if (at) { this.x += (at[0] - this.x) * 0.2; this.y += (at[1] - this.y) * 0.2; } return;
    }
    // Slip round corners, so doors and gaps need no aiming; but whoever leans against something heavy means it
    if (lone && !(dx && R.block?.(this.x + dx + Math.sign(dx) * 6, this.y - 3))) for (const k of [3, 6, 9]) for (const s of [-1, 1]) { const a = dy ? s * k : 0, b = dx ? s * k : 0; if (this.free(R, this.x + a + dx, this.y + b + dy) && this.free(R, this.x + Math.sign(a), this.y + Math.sign(b))) { this.x += Math.sign(a); this.y += Math.sign(b); return; } }
    if (dx) this.slip[0] = 0; else this.slip[1] = 0;
  }
  /** Things that happen because of where the feet are. */
  feet(S, R) {
    const [x, y] = this.tile(), t = R.thing(x, y);
    if (t && KINDS[t.kind].loose) this.gather(S, R, t);
    if (t?.kind === 'urchin' && !this.inv && !this.ride) this.hurt(S, 'OUCH! A SEA URCHIN!');
    const door = this.dir === 'u' && this.moving && R.thing(x, y - 1);
    const wide = Array.isArray(KINDS[door?.kind]?.door);
    if (!door || door.grow || ![KINDS[door.kind].door].flat().includes(x - door.x) || (!wide && Math.abs(this.x - (x + 0.5) * T) > 8) || this.y - y * T > 11) return;
    if (door.kind === 'mine' && !S.told.has('mine')) return;
    if (this.ride && door.kind !== 'stable') { const { x: X, y: Y, ride: d } = this; getOff(S, this, true); Object.assign(this, { x: X, y: Y }); Object.assign(d, { x: X + 30, y: Y + 8, dir: 'l' }); } // it waits outside
    S.sound('door');
    const h = HALLS[door.kind];
    if (h) this.travelTo(door.kind, h.in[0] * T, h.in[1] * T, 'u'); else this.travelTo(`home${door.seat}`, 6.5 * T, 8.7 * T, 'u');
  }
  /** Shells, mushrooms, flowers: walking over them is enough. */
  gather(S, R, t) {
    const [what] = KINDS[t.kind].gives; if (!room(this.bag, what)) { if (!(this.tick % 60)) S.hint(this, 'YOUR BAG IS FULL!'); return; }
    R.drop(t); if (R.name === 'cave') S.pluck(t); S.drop(R, what, 1, (t.x + 0.5) * T, (t.y + 0.6) * T); S.sound('pop');
    if (t.kind === 'herb' && Math.random() < 0.5) S.drop(R, 'mintseed', 1, (t.x + 0.5) * T, (t.y + 0.6) * T);
    S.first(this, what);
  }
  leave(S, R, e) {
    if (HALLS[e.door]) { const [x, y] = HALLS[e.door].out ?? [S.barn.x + 3, S.barn.y + 4]; S.sound('door'); this.travelTo(e.to, x * T, y * T + 13, 'd'); return; }
    if (e.door !== undefined) { const [x, y] = porch(S.homes[e.door]); S.sound('door'); this.travelTo('farm', x * T, y * T + 13, 'd'); return; }
    const off = clamp((e.side === 'w' || e.side === 'e' ? this.y : this.x) / T - e.from, 0.4, e.size - 0.2) + e.back, [w, h] = S.sizeOf(e.to);
    if (e.side === 'w') this.travelTo(e.to, (w - 1.2) * T, off * T, 'l'); else if (e.side === 'e') this.travelTo(e.to, 1.2 * T, off * T, 'r'); else if (e.side === 'n') this.travelTo(e.to, off * T, (h - 0.8) * T, 'u'); else this.travelTo(e.to, off * T, 1.4 * T, 'd');
  }
  travelTo(place, x, y, dir) { this.going = { place, x, y, dir, t: 0 }; this.act = this.line = this.way = null; }
  travel(S) {
    const w = this.going;
    this.fade = w.t < 14 ? w.t / 14 : w.t < 20 ? 1 : 1 - (w.t - 20) / 14;
    if (++w.t === 15) { if (w.become) { S.become(this, w.become); return; } Object.assign(this, { place: w.place, x: w.x, y: w.y, dir: w.dir, air: false, z: 0, cam: null, slip: [0, 0], rescue: null }); S.arrived(this); }
    if (w.t > 34) { this.going = null; this.fade = 0; }
  }
  /** One step closer, or one step further away; round again for whoever has only one button for it. */
  lens(S, d, round = false) {
    const n = ZOOMS.length, was = this.zoom;
    this.zoom = round ? (was + d + n) % n : clamp(was + d, 0, n - 1); this.zoomed = 110; S.told.add('zoom');
    S.sound(this.zoom === was ? 'deny' : 'move');
  }

  // --- The jetpack ----------------------------------------------------------------------------------------------
  hop(S, R) {
    if (this.act) return; const legs = HEROES[this.look].twice && !this.ride;
    if (this.air) { // no rocket, but another jump where there is nothing to jump from
      if (!legs || (this.spun && !this.fx.jet) || this.since < 5) return; this.spun = 1; this.flip = SPIN; this.vz = 2.5; S.sound('jump'); S.sound('swish'); for (let i = 0; i < 8; i++) { const a = i * 0.785; R.bits.push({ x: this.x + Math.cos(a) * 8, y: this.y + Math.sin(a) * 4, z: this.z + 2, vx: Math.cos(a) * 1.1, vy: Math.sin(a) * 0.6, vz: -0.2, t: 0, life: 18, c: i % 2 ? '#ffffff' : '#b4f0ff', r: 2 }); } return;
    }
    this.spun = 0; this.air = true; this.vz = this.ride ? 2.8 : legs ? 2.6 : 2.3; this.since = 0; S.sound('jump'); if (this.ride) S.sound('bells'); R.bits.push(...S.puff(this.x, this.y, 5, '#f4f8ff'));
  }
  fly(S, R, c) {
    this.since++;
    const { ride } = this, low = R.inside || (HEROES[this.look].twice && !ride) ? 0 : this.fuel, over = this.z < 9 && this.vz <= 0 && !this.landing(R);
    this.burn = 0;
    if (c.up && low > 0 && this.since > 7) { this.vz += clamp(((ride ? SOAR : HOVER) - this.z) * 0.12, -0.6, 1.1) * 0.3; this.vz *= 0.86; if (!this.fx.jet) this.fuel -= ride ? 0.6 : 1; this.burn = 2; } else this.vz = Math.max(-2.4, this.vz - 0.17);
    if (over) { this.rescue ??= R.refuge(this.x, this.y); this.vz = 0.5; this.burn = HEROES[this.look].twice ? 0 : 1; if (HEROES[this.look].twice && !this.flip) this.flip = SPIN; } else if (this.landing(R)) this.rescue = null;
    if (ride) { this.burn = 0; if (ride.trail) stream(R, this); else if (this.tick % 4 === 0) R.bits.push({ x: this.x - this.slip[0] * 5 + (Math.random() - 0.5) * 12, y: this.y + 2, z: this.z + 8, vx: 0, vy: 0, vz: 0.4, t: 0, life: 30, c: ['#ffe070', '#ffffff', '#ffb0d0'][this.tick % 3], r: 2 }); } // stardust instead of flames
    if (this.burn && this.since === 8) S.sound('puff');
    this.z += this.vz;
    if (this.z <= 0 && this.landing(R)) { this.z = this.vz = 0; this.air = false; this.rescue = null; this.burn = 0; S.sound('land'); R.bits.push(...S.puff(this.x, this.y, 6, '#f4f8ff')); }
  }
  landing(R) { const air = this.air; this.air = false; const ok = this.free(R, this.x, this.y); this.air = air; return ok; }
  hurt(S, why) {
    if (this.fx.guard || this.fx.bubble) { this.inv = 50; this.shield = 24; S.sound('parry'); S.region(this).bits.push(...S.puff(this.x, this.y - 10, 8, '#ffe070', 20)); if (!S.told.has('guarded')) { S.told.add('guarded'); S.hint(this, 'THE GINGERBREAD PROTECTS YOU!'); } return; }
    this.hearts--; this.inv = 90; S.sound('ouch'); S.hint(this, why); if (this.hearts < 1) S.faint(this);
  }

  // --- Hands ------------------------------------------------------------------------------------------------------
  /** The blue button: use whatever is selected. */
  use(S, R) {
    if (this.act) return;
    const q = this.held;
    if (this.ride || this.pillion) { if (this.air) return; if (!q || !(MEALS[q.id] || FOOD[q.id] || q.id === 'snow')) { if (this.pillion) slideOff(S, this); else getOff(S, this); return; } } // both hands on the reins
    if (!q) return;
    this.way = null; // straight ahead, for whatever comes next
    if (isRod(q.id)) { cast(S, R, this); return; }
    if (q.id === 'pail') { const d = !this.air && friendNear(S, this, 44); if (d) sitDown(S, this, d); else if (!this.air) { S.hint(this, 'STAND NEXT TO YOUR REINDEER TO MILK IT'); S.sound('deny'); } return; }
    if (ITEMS[q.id].tool) { const at = this.aimed(R, q.id), [i, j] = this.target(), [a, b] = FACE[this.dir]; this.act = { id: q.id, t: 0, at, sweep: q.id === 'saber' ? [at, ...[[i, j], [i + b, j + a], [i - b, j - a]].filter(([x, y]) => x !== at[0] || y !== at[1])] : [at] }; return; }
    if (this.air) return;
    if (feeds(this, R)) { take(this.bag, q.id); toss(S, R, q.id, this, this); this.act = { id: null, t: 10 }; return; }
    const [x, y] = this.target();
    const sow = cropOf(q.id);
    if (sow >= 0) {
      const spots = [[x, y], this.tile()], at = spots.find(([a, b]) => R.at(a, b) === SOIL && !R.thing(a, b));
      if (!at) { S.hint(this, 'SEEDS NEED TILLED SOIL: USE THE HOE'); S.sound('deny'); return; }
      R.put('crop', ...at, { stage: 0, v: sow }); take(this.bag, q.id); this.act = { id: null, t: 12 }; S.sound('plant');
      S.told.add('sown'); R.bits.push(...S.puff((at[0] + 0.5) * T, (at[1] + 0.7) * T, 4, '#a06848'));
    } else if (q.id === 'snow') { take(this.bag, 'snow'); const [a, b] = FACE[this.dir]; R.balls.push({ x: this.x + a * 8, y: this.y - 2 + b * 6, z: 16, vx: a * 4.4, vy: b * 4.4, vz: 1, by: this }); this.act = { id: null, t: 10 }; S.sound('throw'); }
    else if (FOOD[q.id] && this.hearts < 5) { take(this.bag, q.id); this.hearts = Math.min(5, this.hearts + FOOD[q.id]); if (!this.ride && !this.pillion) this.cheer = 50; S.sound('heal'); }
    else if (FOOD[q.id]) S.hint(this, 'ALL YOUR HEARTS ARE FULL!');
    else if (q.id === 'lantern') S.hint(this, 'HOLD IT AT NIGHT, AND IT SHINES LIKE A LAMP!');
    else if (MEALS[q.id]) {
      const { id } = q; take(this.bag, id); this.swallow(S, id);
    }
  }
  /** Down it goes, whether out of the bag or straight over the bar. */
  swallow(S, id) {
    const m = MEALS[id === 'mystery' ? surprise() : id], { fx } = this;
    this.hearts = Math.min(5, this.hearts + m.hearts); fx[m.fx] = Math.max(fx[m.fx] ?? 0, m.hours * HOUR); if (m.fx === 'jet') this.fuel = TANK;
    if (m.fx === 'tiny') delete fx.giant; if (m.fx === 'giant') delete fx.tiny; // one size at a time
    if (!this.ride && !this.pillion) this.cheer = 50; S.sound('heal'); if (m.fx !== 'swift') S.sound('star'); if (m.fx === 'tiny') S.sound('squeak'); if (m.fx === 'giant') S.sound('slam'); S.hint(this, m.fx === 'jet' && HEROES[this.look].twice ? 'YOUR LEGS NEVER GET TIRED! FLIP AS OFTEN AS YOU LIKE.' : m.says);
    if (!S.told.has(`effect${this.own}`)) { S.told.add(`effect${this.own}`); S.hint(this, S.how('effect', this)); }
  }
  /** The blue button is still down: is there anything left to do with what this player holds? */
  again(R) {
    const id = this.held?.id; if (this.act || this.ride || this.pillion || this.air || !['axe', 'pick', 'saber', 'shovel', 'hoe'].includes(id)) return false;
    const at = this.aimed(R, id), [x, y] = this.target(), [a, b] = FACE[this.dir], fit = (t) => works(id, t) && t.kind !== 'chest' && (!KINDS[t.kind].back || t === this.last); // what Nougat has built only comes down when somebody means it
    if ((id === 'saber' ? [at, [x + b, y + a], [x - b, y - a]] : [at]).some(([i, j]) => fit(R.thing(i, j)))) return true;
    if (R.thing(...at) || id === 'pick') return false;
    const g = R.at(...at); return digs(id, g, R.name === 'farm') && g !== SAND && g !== SOIL && (id !== 'shovel' || room(this.bag, 'snow'));
  }
  /** Half a step, until whatever is to be hit is right in front, and close enough. */
  stepUp(R) {
    const { t, at: [x, y] } = this.act, { dir } = this; if (t > STRIKE) return;
    const goal = dir === 'd' ? [(x + 0.5) * T, y * T] : dir === 'u' ? [(x + 0.5) * T, (y + 1) * T + 6] : [dir === 'r' ? x * T - 5.5 : (x + 1) * T + 5.5, (y + 0.5) * T + 3.5];
    for (const k of [0, 1]) { const d = clamp(goal[k] - (k ? this.y : this.x), -1.8, 1.8), a = k ? 0 : d, b = k ? d : 0; if (Math.abs(d) > 0.05 && this.free(R, this.x + a, this.y + b)) { this.x += a; this.y += b; } }
  }
  swing(S, R) {
    const a = this.act;
    if (a.t === 3) S.sound(a.id === 'saber' ? 'swing' : 'swish');
    if (a.t === STRIKE && a.id) { const at = this.air || !a.at ? this.aimed(R, a.id) : a.at; this.hits = !!R.thing(...at); this.strike(S, R, a.id); }
    if (++a.t > (a.id ? SWING : 20)) this.act = null;
  }
  strike(S, R, id) {
    const at0 = this.air || !this.act.at ? this.aimed(R, id) : this.act.at, [x, y] = at0, [a, b] = FACE[this.dir], reach = this.air || !this.act.sweep ? [at0] : this.act.sweep;
    let done = false, heavy = false; // a sabre sweeps through every bush in reach, but only through one tree or stone
    for (const [i, j] of reach) {
      const t = R.thing(i, j), k = t && KINDS[t.kind];
      if (t?.kind === 'crop' && ripe(t) && id === 'saber') { S.harvest(this, R, t); done = true; continue; }
      if (t?.kind === 'chest' && i === x && j === y) { shove(S, R, t, this, [a, b]); done = true; continue; } // it has somewhere else to stand
      if (!t || !k.hp || !loose(t)) { if (t && k.solid) { S.sound('parry'); done = true; if (t.kind === 'oak' || t.kind === 'bigtree') { t.shake = 8; S.hint(this, t.kind === 'oak' ? 'SOMEBODY LIVES IN THIS TREE!' : 'THIS TREE BELONGS TO THE WHOLE TOWN!'); } } continue; }
      done = true;
      if (!k.tools.includes(id)) { S.sound('deny'); t.shake = 8; if (TREES.has(t.kind)) S.hint(this, 'YOU NEED THE AXE FOR TREES'); else if (t.kind === 'stone' || t.kind === 'ore') S.hint(this, 'YOU NEED THE PICKAXE FOR STONES'); continue; }
      if (id === 'saber' && ['wood', 'stone', 'copper'].includes(k.gives?.[0])) {
        if (heavy) continue; heavy = true;
        const c = bladeOf(this.look, this.seat); R.bits.push(...S.puff((t.x + 0.5) * T, (t.y + 0.5) * T, 7, c === 'steel' ? '#ffffff' : css(tint(c, S.t)), 18)); S.sound('parry');
      }
      this.last = t; S.chip(R, t, this, id);
    }
    if (done || id === 'saber' || R.thing(x, y)) return;
    const g = R.at(x, y), at = [(x + 0.5) * T, (y + 0.7) * T];
    if (id === 'shovel') {
      if (g === SNOW) { if (!room(this.bag, 'snow')) { S.hint(this, 'YOUR BAG IS FULL!'); S.sound('deny'); return; } R.set(x, y, EARTH); S.drop(R, 'snow', 1, ...at, true); S.sound('dig'); R.bits.push(...S.puff(...at, 9, '#ffffff')); }
      else if (g === SOIL) { R.set(x, y, EARTH); S.sound('dig'); } else if (g === SAND) { S.sound('dig'); R.bits.push(...S.puff(...at, 8, '#f0d8a0')); if (Math.random() < 0.08) S.drop(R, 'shell', 1, ...at, true); }
    } else if (id === 'hoe') {
      if (g === SNOW) { R.set(x, y, EARTH); S.sound('dig'); R.bits.push(...S.puff(...at, 8, '#ffffff')); } else if (g === EARTH && R.name === 'farm') { R.set(x, y, SOIL); S.sound('dig'); S.told.add('tilled'); R.bits.push(...S.puff(...at, 7, '#8c5c40')); }
    } else if (id === 'pick' && g === SOIL) { R.set(x, y, EARTH); S.sound('dig'); } else if (id === 'pick' && g === ICE) { S.sound('clink'); R.bits.push(...S.puff(...at, 5, '#d8f4ff')); }
  }
  /** Row and square of the bar. */
  pick(S, c) {
    const was = this.row * COLS + this.sel;
    if (c.turn) this.sel = (this.sel + c.turn + COLS) % COLS;
    if (c.flip) this.row = (this.row + c.flip + ROWS) % ROWS;
    if (c.digit !== undefined) this.sel = c.digit;
    if (this.row * COLS + this.sel !== was) { const lit = this.held?.id === 'saber'; S.sound(lit ? (HEROES[this.look].sword ? 'swish' : 'ignite') : 'move'); this.show = 90; }
  }

  // --- The picture --------------------------------------------------------------------------------------------------
  draw(g, S) {
    if (this.hidden || this.asleep) return;
    if (Math.abs(this.girth - 1) < 0.01 || this.line) { this.figure(g, S); return; }
    g.save(); g.translate(this.x, this.y); g.scale(this.girth, this.girth); g.translate(-this.x, -this.y); this.figure(g, S); g.restore();
  }
  figure(g, S) {
    if (this.pillion) return; // in the same picture as the one in front
    if (this.ride || this.tame) { drawMounted(g, S, this); this.charm(g, S, 32); passenger(S, this)?.charm(g, S, 36); return; }
    const { art } = S, set = art.walk[this.look], [dir, flip] = viewOf(this), away = dir === 'u' || dir === 'b', a = this.act, x = this.x, y = this.y - this.z - (this.fx.bubble && !this.line ? 6 + Math.sin(this.tick * 0.06) * 2.5 : 0);
    if (!this.air || this.landing(S.region(this))) spot(g, x, this.y - 1, this.air ? 14 : 18, this.air ? 0.3 : 0.38);
    if (this.inv && this.inv % 8 < 3) return;
    const line = this.line && this.line.st !== 'got' ? this.line : null;
    if (line && this.dir === 'u') drawLine(g, S, this);
    const pose = line ? (line.st === 'aim' || (line.st === 'cast' && line.t < 9) ? 'up' : 'use') : this.cheer ? 'cheer' : this.air ? 'fly' : a ? (!a.id ? 'use' : this.dir === 'd' || this.dir === 'u' ? (a.t < 7 ? 'high' : 'use') : a.t < STRIKE - 1 ? 'up' : 'use') : this.moving ? (this.glad ? ['a2', 'smile', 'b2', 'smile'] : ['a', 'stand', 'b', 'stand'])[Math.floor(this.step) % 4] : (this.tick + this.seat * 60) % 190 < 7 ? 'blink' : this.glad > 1 ? 'laugh' : this.glad ? 'smile' : 'stand', d = this.cheer ? 'd' : dir, img = set[d][pose] ?? set[d].stand;
    const tool = a?.id ? (this.dir === 'u' && a.t > 5 ? () => this.tool(g, S, a) : null) : this.lit > 0 && !line ? () => drawHeld(g, S, this, x, y, dir, flip) : null, flame = () => this.flame(g, S, x, y, dir, flip);
    if (this.fx.sly) g.globalAlpha = 0.6;
    if (!away) flame();
    if (tool && (a?.id ? this.dir === 'u' : away)) tool();
    if (this.flip && this.air) { g.save(); g.translate(Math.round(x), Math.round(y - 19)); g.rotate((1 - this.flip / SPIN) * 6.283 * (flip ? -1 : 1)); g.scale(flip ? -1 : 1, 1); g.drawImage(img, -WALKER.cx, 19 - WALKER.foot); g.restore(); } else sprite(g, img, x, y - (this.cheer ? Math.abs(Math.sin(this.cheer * 0.2)) * 5 : 0), flip && !this.cheer, WALKER.cx, WALKER.foot);
    if (away) flame();
    if (tool && !a?.id && !away) tool();
    g.globalAlpha = 1;
    if (line && this.dir !== 'u') drawLine(g, S, this);
    if (this.line) drawCatch(g, S, this);
    this.charm(g, S, 0);
  }
  /** What the last meal does, for everybody to see. */
  charm(g, S, up) {
    const { fx, tick } = this, x = this.x, y = this.y - this.z - 18 - up, dot = (a, b, c, r = 2) => { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), r, r); };
    if (fx.jet && tick % 60 < 40) for (let i = 0; i < 2; i++) { const a = tick * 0.09 + i * 3.1; dot(x + Math.cos(a) * 14, y + Math.sin(a * 1.3) * 13, i ? '#fff8d0' : '#ffd848'); }
    if (fx.power) for (let i = 0; i < 3; i++) { const k = (tick * 0.8 + i * 13) % 40; dot(x - 11 + ((i * 41 + Math.floor((tick * 0.8 + i * 13) / 40) * 17) % 23), y + 14 - k * 0.8, k < 20 ? '#ffb040' : '#e04828', k < 28 ? 2 : 1); }
    if (fx.sly) for (let i = 0; i < 3; i++) { const k = (tick * 0.5 + i * 20) % 60; g.globalAlpha = 0.8 * (1 - k / 60); dot(x + Math.sin(k * 0.12 + i * 2) * 13, y + 12 - k * 0.5, '#ffffff', 3); g.globalAlpha = 1; }
    if (fx.bubble && !this.line) drawBubble(g, x, y + 1 - (up ? 0 : 5) + Math.sin(tick * 0.06) * 2.5, tick);
    if (this.shield > 0) { this.shield--; g.strokeStyle = `rgba(255,224,112,${this.shield / 24})`; g.lineWidth = 2; g.beginPath(); g.arc(Math.round(x), Math.round(y + 2), 24 - this.shield * 0.3, 0, 7); g.stroke(); g.lineWidth = 1; }
  }
  flame(g, S, x, y, dir, flip) {
    if (!this.burn) return;
    for (const v of { s: [-7], f: [-7], u: [-3.5, 3.5], b: [-5.5, 1], d: [-7, 7] }[dir]) for (let i = 0; i < 4; i++) { g.fillStyle = ['#fff8c0', '#ffd048', '#ff8c30', '#e04828'][i]; const w = [4, 5, 4, 2][i], h = this.burn > 1 ? 4 : 2; g.fillRect(Math.round(x + (flip ? -v : v) - w / 2 + (Math.random() - 0.5)), Math.round(y - 6 + i * h + Math.random()), w, h); }
  }
  /** What is in front of everything: a tool that comes down, drawn over the tree or the stone it hits. z: where in the picture that is, or nothing if it belongs behind whoever holds it. */
  get front() { const a = this.act; return !a?.id || this.hidden || this.ride || this.pillion || (this.dir === 'u' && a.t > 5) ? null : Math.max(this.y, a.at ? (a.at[1] + 1) * T - 1.5 : 0) + 0.4; }
  drawFront(g, S) { const k = this.girth; g.save(); if (Math.abs(k - 1) > 0.01) { g.translate(this.x, this.y); g.scale(k, k); g.translate(-this.x, -this.y); } this.tool(g, S, this.act); g.restore(); }
  tool(g, S, a) {
    const x = this.x, y = this.y - this.z - (this.fx.bubble ? 6 + Math.sin(this.tick * 0.06) * 2.5 : 0), k = ease(clamp((a.t - 2) / (STRIKE - 1), 0, 1)), sword = a.id === 'saber' && HEROES[this.look].sword, laser = a.id === 'saber' && !sword, blade = bladeOf(this.look, this.seat), held = S.art.held, hit = a.t >= STRIKE && a.t < STRIKE + 6 ? (a.t - STRIKE) / 6 : -1;
    const spark = (X, Y) => { if (hit < 0 || !this.hits) return; const r = 3 + hit * 7; g.globalAlpha = 1 - hit; g.fillStyle = '#ffffff'; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillRect(Math.round(X + i * r - (i ? 2 : 0)), Math.round(Y + j * r - (j ? 2 : 0)), i ? 4 : 1, j ? 4 : 1); g.fillStyle = '#ffe070'; for (const i of [-1, 1]) for (const j of [-1, 1]) g.fillRect(Math.round(X + i * r * 0.7), Math.round(Y + j * r * 0.7), 2, 2); g.globalAlpha = 1; };
    if (this.dir === 'd' || this.dir === 'u') { // straight over the head and straight down, as if on a rail: what comes towards us looks short for a moment
      const down = this.dir === 'd', turn = (down ? -78 + 160 * k : 0) * (Math.PI / 180), far = down ? Math.sin(turn) : -(k < 0.5 ? 0.62 + 0.76 * k : 1 - 0.5 * (k - 0.5)), long = Math.max(0.3, Math.abs(far)), s = Math.sign(far) || 1, py = y + (down ? -39 + 29 * k : -40 + 11 * k), wide = down ? 1 + 0.3 * (1 - Math.abs(far)) : 1;
      if (k > 0.25 && hit < 0 && k < 1) { g.fillStyle = laser ? css(tint(blade, S.t)) : '#ffffff'; for (const [i, h] of [[-4, 0.6], [0, 1], [4, 0.6]]) { g.globalAlpha = 0.34 * h; const tip = py + s * long * 21, h2 = 16 * h; g.fillRect(Math.round(x + i), Math.round(down ? tip - h2 - 4 : tip - h2 * 0.4), 2, Math.round(h2)); } g.globalAlpha = 1; }
      if (laser) rod(g, x, py, s * Math.PI / 2, 21 * long, blade, S.t); else { g.save(); g.translate(Math.round(x), Math.round(py)); g.rotate((s * Math.PI) / 2); g.scale(long, wide); g.drawImage(held[`${a.id}0`] ?? held[sword ? 'sword' : a.id], -HELD.x, -HELD.y); g.restore(); }
      spark(x, down ? y + 9 : y - 46); return;
    }
    // From the side. Clockwise is positive: over the shoulder, then down in front
    const RAD = Math.PI / 180, from = -125, to = 38, ang = (from + (to - from) * k) * RAD, s = this.dir === 'l' ? -1 : 1, px = x + s * (4 + 4 * k), py = y - 13 - 9 * (1 - k);
    if (laser) { const A = s > 0 ? ang : Math.PI - ang; if (k > 0.1 && k < 1) for (let i = 1; i < 5; i++) { const b = (from + (to - from) * Math.max(0, k - i * 0.09)) * RAD; glow(g, px + Math.cos(s > 0 ? b : Math.PI - b) * 17, py + Math.sin(b) * 17, 9, tint(blade, S.t), 0.5 - i * 0.09); } rod(g, px, py, A, 21, blade, S.t); } else { g.save(); g.translate(Math.round(px), Math.round(py)); g.scale(s, 1); g.rotate(ang); g.drawImage(held[sword ? 'sword' : a.id], -HELD.x, -HELD.y); g.restore(); }
    spark(x + s * 18, y - 5);
  }
}
