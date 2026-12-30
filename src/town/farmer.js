// One player in Christmas Town: walking, flying, and whatever is in their hands.
import { T, SNOW, EARTH, SOIL, SAND, ICE, KINDS, HALLS } from './world.js';
import { ITEMS, COLS, ROWS, stow, take, room } from './items.js';
import { cast, isRod, drawLine, drawCatch } from './fishing.js';
import { glow } from '../core/fx.js';
import { rod, tint } from '../stage/saber.js';
import { bladeOf, HEROES } from '../stage/heroes.js';
import { sprite, spot } from '../stage/draw.js';
import { WALKER } from '../art/walkers.js';
import { HELD } from '../art/town.js';

const WALK = 1.7, FLY = 2.9, HOVER = 27, TANK = 150, SWING = 22, STRIKE = 10;
export const FACE = { d: [0, 1], u: [0, -1], l: [-1, 0], r: [1, 0] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);

export class Farmer {
  constructor(seat, look, from = {}) {
    Object.assign(this, { seat, look, place: 'beach', x: 0, y: 0, dir: 'd', hearts: 5, sel: 0, row: 0, quest: 0, bag: Array(COLS * ROWS).fill(null) }, from);
    Object.assign(this, { seat, look, step: 0, moving: false, z: 0, vz: 0, air: false, fuel: TANK, burn: 0, act: null, inv: 0, slip: [0, 0], fade: 0, going: null, script: null, box: null, ui: null, plot: null, asleep: false, cam: null, hints: [], tick: 0, cheer: 0, show: 0, hidden: false, got: [], rescue: null, shove: null, line: null, warm: 0, golden: 0 });
  }
  pack() { const { place, x, y, dir, hearts, sel, row, quest, bag, look } = this; return { place, x: Math.round(x), y: Math.round(y), dir, hearts, sel, row, quest, bag, look }; }
  get held() { return this.bag[this.row * COLS + this.sel]; }
  get busy() { return !!(this.script || this.ui || this.plot || this.asleep || this.going); }
  tile() { return [Math.floor(this.x / T), Math.floor((this.y - 2) / T)]; }
  /** The tile a tool would reach. */
  target() { const [a, b] = FACE[this.dir]; return [Math.floor((this.x + a * 14) / T), Math.floor((this.y - 4 + b * (b > 0 ? 15 : 14)) / T)]; }

  update(S, c) {
    const R = S.region(this);
    this.tick++;
    for (const k of ['inv', 'cheer', 'show', 'warm', 'golden']) if (this[k] > 0) this[k]--;
    if (this.going) { this.travel(S); return; }
    if (this.asleep || this.hidden) return;
    if (this.act) this.swing(S, R);
    this.steer(S, R, c);
    if (this.air) this.fly(S, R, c); else if (this.fuel < TANK) this.fuel = Math.min(TANK, this.fuel + 2.5);
    const out = R.exit(Math.floor(this.x / T), Math.floor(this.y / T)) ?? R.exit(...this.tile()) ?? (R.inside && this.y > (R.h - 0.6) * T ? R.exits[0] : null);
    if (out) this.leave(S, R, out); else if (!this.air) this.feet(S, R); // gates work for flyers as well
  }
  steer(S, R, c) {
    let { x = 0, y = 0 } = c;
    const n = Math.hypot(x, y);
    if (this.act && !this.air) { x = y = 0; }
    if (n > 1) { x /= n; y /= n; }
    this.moving = (x || y) && n > 0.15;
    if (this.moving && !this.act) { // four directions, and a preference for the one already taken
      const side = Math.abs(x) > Math.abs(y) * (this.dir === 'l' || this.dir === 'r' ? 0.8 : 1.25);
      this.dir = side ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd';
    }
    const [tx, ty] = this.tile(), ice = !this.air && R.at(tx, ty) === ICE, speed = this.air ? FLY : ice ? 2.3 : this.warm ? WALK * 1.35 : WALK, grip = ice ? 0.045 : 1;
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
    } else this.step = 0;
  }
  free(R, x, y) { for (const [i, j] of [[-5, -6], [5, -6], [-5, -1], [5, -1]]) if (R.solid(Math.floor((x + i) / T), Math.floor((y + j) / T), this.air)) return false; return true; }
  shift(R, dx, dy, lone) {
    if (this.free(R, this.x + dx, this.y + dy)) { this.x += dx; this.y += dy; return; }
    if (!this.free(R, this.x, this.y)) { // inside something, for instance a house that has just been built: any way out will do
      if (this.air) return; const at = R.refuge(this.x, this.y); if (at) { this.x += (at[0] - this.x) * 0.2; this.y += (at[1] - this.y) * 0.2; } return;
    }
    // Slip round corners, so doors and gaps need no aiming
    if (lone) for (const k of [3, 6, 9]) for (const s of [-1, 1]) { const a = dy ? s * k : 0, b = dx ? s * k : 0; if (this.free(R, this.x + a + dx, this.y + b + dy) && this.free(R, this.x + Math.sign(a), this.y + Math.sign(b))) { this.x += Math.sign(a); this.y += Math.sign(b); return; } }
    if (dx) this.slip[0] = 0; else this.slip[1] = 0;
  }
  /** Things that happen because of where the feet are. */
  feet(S, R) {
    const [x, y] = this.tile(), t = R.thing(x, y);
    if (t?.kind === 'shell') { R.drop(t); S.drop(R, 'shell', 1, (x + 0.5) * T, (y + 0.6) * T); }
    if (t?.kind === 'urchin' && !this.inv) this.hurt(S, 'OUCH! A SEA URCHIN!');
    const door = this.dir === 'u' && this.moving && R.thing(x, y - 1);
    if (!door || door.grow || x !== door.x + KINDS[door.kind].door || Math.abs(this.x - (x + 0.5) * T) > 8 || this.y - y * T > 11) return;
    S.sound('door');
    const h = HALLS[door.kind];
    if (h) this.travelTo(door.kind, h.in[0] * T, h.in[1] * T, 'u'); else this.travelTo(`home${door.seat}`, 6.5 * T, 8.7 * T, 'u');
  }
  leave(S, R, e) {
    if (HALLS[e.door]) { const [x, y] = HALLS[e.door].out; S.sound('door'); this.travelTo(e.to, x * T, y * T + 13, 'd'); return; }
    if (e.door !== undefined) { const h = S.homes[e.door]; S.sound('door'); this.travelTo('farm', (h.x + 1.5) * T, (h.y + 3) * T + 13, 'd'); return; }
    const off = clamp((e.side === 'w' || e.side === 'e' ? this.y : this.x) / T - e.from, 0.4, e.size - 0.2) + e.back, [w, h] = S.sizeOf(e.to);
    if (e.side === 'w') this.travelTo(e.to, (w - 1.2) * T, off * T, 'l'); else if (e.side === 'e') this.travelTo(e.to, 1.2 * T, off * T, 'r'); else if (e.side === 'n') this.travelTo(e.to, off * T, (h - 0.8) * T, 'u'); else this.travelTo(e.to, off * T, 1.4 * T, 'd');
  }
  travelTo(place, x, y, dir) { this.going = { place, x, y, dir, t: 0 }; this.act = this.line = null; }
  travel(S) {
    const w = this.going;
    this.fade = w.t < 14 ? w.t / 14 : w.t < 20 ? 1 : 1 - (w.t - 20) / 14;
    if (++w.t === 15) { Object.assign(this, { place: w.place, x: w.x, y: w.y, dir: w.dir, air: false, z: 0, cam: null, slip: [0, 0], rescue: null }); S.arrived(this); }
    if (w.t > 34) { this.going = null; this.fade = 0; }
  }

  // --- The jetpack ----------------------------------------------------------------------------------------------
  hop(S, R) { if (this.air || this.act) return; this.air = true; this.vz = 2.3; this.since = 0; S.sound('jump'); R.bits.push(...S.puff(this.x, this.y, 5, '#f4f8ff')); }
  fly(S, R, c) {
    this.since++;
    const low = R.inside ? 0 : this.fuel, over = this.z < 9 && this.vz <= 0 && !this.landing(R);
    this.burn = 0;
    if (c.up && low > 0 && this.since > 7) { this.vz += clamp((HOVER - this.z) * 0.12, -0.6, 1.1) * 0.3; this.vz *= 0.86; if (!this.golden) this.fuel--; this.burn = 2; } else this.vz = Math.max(-2.4, this.vz - 0.17);
    if (over) { this.rescue ??= R.refuge(this.x, this.y); this.vz = 0.5; this.burn = 1; } else if (this.landing(R)) this.rescue = null;
    if (this.burn && this.since === 8) S.sound('puff');
    this.z += this.vz;
    if (this.z <= 0 && this.landing(R)) { this.z = this.vz = 0; this.air = false; this.rescue = null; this.burn = 0; S.sound('land'); R.bits.push(...S.puff(this.x, this.y, 6, '#f4f8ff')); }
  }
  landing(R) { const air = this.air; this.air = false; const ok = this.free(R, this.x, this.y); this.air = air; return ok; }
  hurt(S, why) { this.hearts--; this.inv = 90; S.sound('ouch'); S.hint(this, why); if (this.hearts < 1) S.faint(this); }

  // --- Hands ------------------------------------------------------------------------------------------------------
  /** The blue button: use whatever is selected. */
  use(S, R) {
    if (this.act) return;
    const q = this.held;
    if (!q) return;
    if (isRod(q.id)) { cast(S, R, this); return; }
    if (ITEMS[q.id].tool) { this.act = { id: q.id, t: 0 }; return; }
    if (this.air) return;
    const [x, y] = this.target();
    if (q.id === 'seeds') {
      const spots = [[x, y], this.tile()], at = spots.find(([a, b]) => R.at(a, b) === SOIL && !R.thing(a, b));
      if (!at) { S.hint(this, 'SEEDS NEED TILLED SOIL: USE THE HOE'); S.sound('deny'); return; }
      R.put('crop', ...at, { stage: 0 }); take(this.bag, 'seeds'); this.act = { id: null, t: 12 }; S.sound('plant');
      S.told.add('sown'); R.bits.push(...S.puff((at[0] + 0.5) * T, (at[1] + 0.7) * T, 4, '#a06848'));
    } else if (q.id === 'snow') { take(this.bag, 'snow'); const [a, b] = FACE[this.dir]; R.balls.push({ x: this.x + a * 8, y: this.y - 2 + b * 6, z: 16, vx: a * 4.4, vy: b * 4.4, vz: 1, by: this }); this.act = { id: null, t: 10 }; S.sound('throw'); }
    else if (q.id === 'cane' && this.hearts < 5) { take(this.bag, 'cane'); this.hearts++; this.cheer = 50; S.sound('heal'); }
    else if (q.id === 'cane') S.hint(this, 'ALL YOUR HEARTS ARE FULL!');
    else if (q.id === 'cocoa') { take(this.bag, 'cocoa'); this.hearts = Math.min(5, this.hearts + 1); this.warm = 5400; this.cheer = 50; S.sound('heal'); S.hint(this, 'NICE AND WARM! YOU WALK FASTER.'); }
    else if (q.id === 'pudding') { take(this.bag, 'pudding'); this.hearts = 5; this.golden = 5400; this.fuel = TANK; this.cheer = 60; S.sound('heal'); S.sound('star'); S.hint(this, 'WHAT ENERGY! YOUR JETPACK NEVER GETS TIRED.'); }
  }
  swing(S, R) {
    const a = this.act;
    if (a.t === 3) S.sound(a.id === 'saber' ? 'swing' : 'swish');
    if (a.t === STRIKE && a.id) this.strike(S, R, a.id);
    if (++a.t > (a.id ? SWING : 20)) this.act = null;
  }
  strike(S, R, id) {
    const [x, y] = this.target(), [a, b] = FACE[this.dir], reach = id === 'saber' ? [[x, y], [x + b, y + a], [x - b, y - a]] : [[x, y]];
    let done = false;
    for (const [i, j] of reach) {
      const t = R.thing(i, j), k = t && KINDS[t.kind];
      if (t?.kind === 'crop' && t.stage > 3 && id === 'saber') { S.harvest(this, R, t); done = true; continue; }
      if (!t || !k.hp || t.fixed) { if (t && k.solid) { S.sound('parry'); done = true; } continue; }
      done = true;
      if (!k.tools.includes(id)) { S.sound('deny'); t.shake = 8; if (t.kind === 'fir') S.hint(this, 'YOU NEED THE AXE FOR TREES'); else if (t.kind === 'stone') S.hint(this, 'YOU NEED THE PICKAXE FOR STONES'); continue; }
      S.chip(R, t, this);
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
    if (this.row * COLS + this.sel !== was) { S.sound('move'); this.show = 90; }
  }

  // --- The picture --------------------------------------------------------------------------------------------------
  draw(g, S) {
    if (this.hidden || this.asleep) return;
    const { art } = S, set = art.walk[this.look], flip = this.dir === 'l', dir = flip || this.dir === 'r' ? 's' : this.dir, a = this.act, x = this.x, y = this.y - this.z;
    if (!this.air || this.landing(S.region(this))) spot(g, x, this.y - 1, this.air ? 14 : 18, this.air ? 0.3 : 0.38);
    if (this.inv && this.inv % 8 < 3) return;
    const line = this.line && this.line.st !== 'got' ? this.line : null;
    if (line && this.dir === 'u') drawLine(g, S, this);
    const pose = line ? (line.st === 'cast' && line.t < 9 ? 'up' : 'use') : this.cheer ? 'cheer' : this.air ? 'fly' : a ? (a.t < STRIKE - 1 && a.id ? 'up' : 'use') : this.moving ? ['a', 'stand', 'b', 'stand'][Math.floor(this.step) % 4] : (this.tick + this.seat * 60) % 190 < 7 ? 'blink' : 'stand', d = this.cheer ? 'd' : dir, img = set[d][pose] ?? set[d].stand;
    const tool = a?.id && (() => this.tool(g, S, x, y, a)), flame = () => this.flame(g, S, x, y, dir, flip);
    if (dir !== 'u') flame();
    if (tool && this.dir === 'u') tool();
    sprite(g, img, x, y - (this.cheer ? Math.abs(Math.sin(this.cheer * 0.2)) * 5 : 0), flip && !this.cheer, WALKER.cx, WALKER.foot);
    if (dir === 'u') flame();
    if (tool && this.dir !== 'u') tool();
    if (line && this.dir !== 'u') drawLine(g, S, this);
    if (this.line) drawCatch(g, S, this);
    if (this.golden && this.tick % 60 < 40) for (let i = 0; i < 2; i++) { g.fillStyle = i ? '#fff8d0' : '#ffd848'; const a = this.tick * 0.09 + i * 3.1; g.fillRect(Math.round(x + Math.cos(a) * 14), Math.round(y - 18 + Math.sin(a * 1.3) * 13), 2, 2); }
  }
  flame(g, S, x, y, dir, flip) {
    if (!this.burn) return;
    for (const u of dir === 's' ? [flip ? 7 : -7] : dir === 'u' ? [-3.5, 3.5] : [-7, 7]) for (let i = 0; i < 4; i++) { g.fillStyle = ['#fff8c0', '#ffd048', '#ff8c30', '#e04828'][i]; const w = [4, 5, 4, 2][i], h = this.burn > 1 ? 4 : 2; g.fillRect(Math.round(x + u - w / 2 + (Math.random() - 0.5)), Math.round(y - 6 + i * h + Math.random()), w, h); }
  }
  tool(g, S, x, y, a) {
    const k = ease(clamp((a.t - 2) / (STRIKE - 1), 0, 1)), sword = a.id === 'saber' && HEROES[this.look].sword, RAD = Math.PI / 180, blade = bladeOf(this.look, this.seat);
    // Clockwise is positive: over the shoulder, then down in front
    const [from, to, hx, hy] = { r: [-125, 38, 7, -13], l: [-125, 38, 7, -13], d: [-70, 95, 0, -10], u: [50, -58, 9, -19] }[this.dir], ang = (from + (to - from) * k) * RAD, s = this.dir === 'l' ? -1 : 1;
    const px = x + s * (hx - 3 + 4 * k), py = y + hy - 9 * (1 - k);
    if (a.id === 'saber' && !sword) { const A = s > 0 ? ang : Math.PI - ang; if (k > 0.1 && k < 1) for (let i = 1; i < 5; i++) { const b = (from + (to - from) * Math.max(0, k - i * 0.09)) * RAD; glow(g, px + Math.cos(s > 0 ? b : Math.PI - b) * 17, py + Math.sin(b) * 17, 9, tint(blade, S.t), 0.5 - i * 0.09); } rod(g, px, py, A, 21, blade, S.t); return; }
    g.save(); g.translate(Math.round(px), Math.round(py)); g.scale(s, 1); g.rotate(ang); g.drawImage(S.art.held[sword ? 'sword' : a.id], -HELD.x, -HELD.y); g.restore();
  }
}
