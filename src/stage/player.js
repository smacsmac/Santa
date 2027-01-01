// A hero under someone's control: walking, rolling, jumping, flying, fencing,
// and, for whoever carries a shield, hiding behind it.
// x runs along the level, z is height above the floor. Everybody walks on one
// line, LANE pixels down the screen: left, right and up are all there is.
import { sprite, spot, exhaust } from './draw.js';
import { SANTA } from '../art/santa.js';
import { drawSaber } from './saber.js';
import { HEROES } from './heroes.js';

export const LANE = 304, CEILING = 208, TURBO = 210, FULL = 5;
const GRAVITY = 0.36;
// The jetpack is alive: a full tank burns in a second and a half, and fills up
// again in one second with both boots on the ground. Let go in mid-air and,
// after a moment, it breathes in too; but every breath up there tires it, so
// the tank holds a little less each time (`cap`) until they land. Holding on
// gives under three seconds aloft, a good rhythm more than twice that, never for ever.
const BURN = 1.1, FILL = 1.7, SETTLE = 10, BREATH = 1.2, PAUSE = 7, TIRE = 1;
const KICK = 1, KICK_COST = 3; // an engine that has had its rest starts with a jolt
const ROLL = 27, REST = 15; // ticks rolling, then ticks before the next one
const FLIP = 24; // ticks once round in mid-air
const SWING = 17; // ticks one stroke of the sabre takes
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GROUND = { floor: true, z: 0 };

export class Player {
  constructor(x, kind = 'santa') {
    Object.assign(this, {
      kind, x, y: LANE, z: 0, vx: 0, vz: 0, face: 1, ground: GROUND, hearts: FULL, ache: 0, ctl: {},
      jet: false, fuel: 0, cap: 100, idle: 99, burn: 0, spark: 0, breathing: false, turbo: 0, still: 0, thrust: false, flying: false, rising: false,
      saber: null, swing: 0, stroke: 0, lit: 0, blade: 0, guard: 0, block: 0,
      inv: 0, stun: 0, hold: 0, mute: 0, muted: 0, squat: 0, soft: 0, buffer: 0, coyote: 0, step: 0, roll: 0, way: 1, rest: 0, want: 0, leap: 0, spun: 0, flip: 0, pose: null, t: 0,
    });
  }
  /** How high they reach: rolling, they fit under things. */
  get tall() { return this.roll ? 26 : 56; }
  get key() { return this.y + (this.second ? 0.1 : 0.2); }
  get does() { return HEROES[this.kind]; }
  /** c: { x, y, jump (held), press (new), roll (new), slash (new) } */
  update(S, c) {
    this.t++;
    this.ctl = c = { x: 0, ...c };
    if (this.ache > 0) this.ache--;
    if (this.block > 0) this.block--;
    this.blade = clamp(this.blade + (this.lit > 0 || this.swing ? 0.2 : -0.08), 0, 1);
    if (this.lit > 0) this.lit--;
    if (this.manual) { if (this.pose) this.pose4(); return; } // a cut-scene moves them by hand
    if (this.inv > 0) this.inv--;
    if (this.soft > 0) this.soft--;
    if (this.rest > 0) this.rest--;
    if (this.turbo > 0) { this.turbo--; this.fuel = this.cap = 100; if (this.t % 5 === 0) S.twinkle(this.x + (Math.random() - 0.5) * 36, this.y - this.z - Math.random() * 60); }
    if (this.stun > 0) { this.stun--; c = { x: 0 }; }
    // Back from a fall: a moment to catch their breath, and a direction that is
    // still held down from before does not count until it is pressed again
    if (this.hold > 0) { this.hold--; c = { x: 0 }; }
    if (this.mute) { if (Math.sign(this.ctl.x) !== this.mute || --this.muted <= 0) this.mute = 0; else c = { ...c, x: 0 }; }
    if (this.leap > 0) { this.leap--; c = { x: 0 }; }
    if (c.slash && this.saber === null) c = { ...c, roll: true }; // nothing to swing yet
    this.want = c.roll ? 9 : Math.max(0, this.want - 1);
    this.buffer = c.press ? 9 : Math.max(0, this.buffer - 1);
    if (this.flip > 0) this.flip--;
    if (!c.jump) this.flying = false; else if (c.press && !this.ground && !this.coyote) this.flying = true;

    // The shield comes up while they hold down, and everything else has to wait
    this.guard = this.does.shield && c.y > 0.5 && !c.slash && !c.press && this.ground && !this.roll && !this.swing && !this.squat ? Math.min(9, this.guard + 1) : 0;
    if (this.guard) { if (Math.abs(c.x) > 0.3) this.face = Math.sign(c.x); c = { ...c, x: 0 }; }

    // The sabre: down, then up, then down again
    if (this.swing > 0) { this.swing--; S.strike(this, SWING - this.swing); }
    if (c.slash && this.saber !== null && this.swing < 5 && !this.stun && !this.roll) {
      this.swing = SWING;
      this.stroke++;
      this.lit = 100;
      S.sound(this.does.sword ? 'swish' : 'swing');
    }

    // Head over heels
    if (this.want && this.ground && !this.roll && !this.rest && !this.squat && !this.stun) {
      this.want = 0;
      this.roll = ROLL;
      this.swing = 0;
      this.way = Math.abs(c.x) > 0.3 ? Math.sign(c.x) : this.face;
      this.face = this.way;
      S.sound('tumble');
      S.dust(this.x, this.y - this.z, 5);
    }
    if (this.roll) {
      const low = S.low(this);
      if (--this.roll === 0) { if (low) this.roll = 1; else this.rest = REST; } // stay tucked until there is room
      if (this.buffer && this.coyote && !low) { this.roll = 0; this.rest = 6; } // a jump out of the roll carries its speed
      this.vx = this.way * Math.max(3.4, 5.2 - (ROLL - this.roll) * 0.07);
      if (this.ground && this.t % 5 === 0) S.dust(this.x - this.way * 12, this.y - this.z, 1);
    } else if (!this.stun && !this.leap) { // Along the floor
      const top = (this.thrust ? 3.3 : this.ground ? 2.7 : 2.9) * (this.swing && this.ground ? 0.55 : 1), acc = this.ground ? 0.3 : 0.2;
      this.vx += clamp(c.x * top - this.vx, -acc, acc);
      if (Math.abs(c.x) > 0.1 && !this.swing) this.face = Math.sign(c.x);
    }
    this.x = clamp(this.x + this.vx, S.left + 16, S.right - 16);
    S.solid(this);

    // What is underfoot?
    const g = this.ground;
    if (g) {
      if (g.dx) this.x += g.dx;
      if (g.floor ? S.pitAt(this.x) : g.gone || this.x < g.x - 7 || this.x > g.x + g.w + 7) this.ground = null;
      else {
        this.z = g.z;
        if (!g.move && !S.danger(this)) this.safe = { x: g.floor ? this.x : clamp(this.x, g.x + Math.min(30, g.w / 2), g.x + g.w - Math.min(30, g.w / 2)), z: this.z, ground: g };
        if (this.jet && ++this.still > SETTLE) { this.cap = 100; this.fuel = Math.min(100, this.fuel + FILL); }
      }
    }
    if (!this.ground) this.still = 0; else this.spun = 0;
    this.coyote = this.ground ? 7 : Math.max(0, this.coyote - 1);

    // Knees bend for a moment, then up they go
    if (this.squat) { if (--this.squat === 0) { this.vz = this.does.jump; this.ground = null; this.coyote = 0; this.rising = true; S.sound('jump'); S.dust(this.x, this.y - this.z, 4); } } else if (this.buffer && this.coyote) { this.squat = 4; this.buffer = 0; }

    this.thrust = this.breathing = false;
    if (!this.ground && !this.squat) this.fly(S, c);
    this.fade();
    this.pose4();
  }
  /** The flame grows and shrinks a little behind the button. */
  fade() { this.burn += clamp((this.thrust ? 1 : 0) - this.burn, -0.2, 0.34); if (this.spark > 0) this.spark--; }
  fly(S, c) {
    const z0 = this.z;
    if (this.rising && !c.jump && this.vz > 2.8 && !this.leap) this.vz = 2.8; // short tap, short hop
    if (this.vz <= 0) this.rising = false;
    if (this.does.twice && !this.jet && this.buffer === 9 && !this.coyote && !this.leap && !this.stun && (this.turbo || !this.spun)) this.again(S);
    if (this.jet && c.jump && this.vz < 1.6) this.flying = true;
    if (this.jet && c.jump && this.flying) {
      if (this.fuel > 0) {
        if (this.idle >= PAUSE && this.fuel > 8) { // whoomph
          this.vz = this.vz < 0 ? this.vz * 0.6 + KICK : this.vz + 0.4;
          if (!this.turbo) this.fuel -= KICK_COST;
          this.spark = 11;
          S.sound('puff');
          S.puff(this.x - this.face * 16, this.y - this.z - 6, 3);
        }
        this.idle = 0;
        this.thrust = true;
        this.roll = 0;
        if (!this.turbo) this.fuel = Math.max(0, this.fuel - BURN);
        this.vz = Math.min(this.vz + (this.vz < 0 ? 1.05 : 0.64), Math.max(3.3, this.vz));
      } else if (this.t % 7 === 0) S.puff(this.x - this.face * 16, this.y - this.z - 10, 2);
    }
    if (!this.thrust) this.idle++;
    if (this.jet && !c.jump && this.idle > PAUSE && this.fuel < this.cap) {
      const sip = Math.min(BREATH, this.cap - this.fuel);
      this.fuel += sip;
      this.cap = Math.max(0, this.cap - sip * TIRE);
      this.breathing = true;
    }
    this.vz = Math.max(this.vz - GRAVITY, -7.4);
    this.z += this.vz;
    if (this.z > CEILING) { this.z = CEILING; this.vz = Math.min(0, this.vz); }
    const pit = S.pitAt(this.x);
    if (this.z < 0 && this.pit) this.x = clamp(this.x, this.pit.x + 9, this.pit.x + this.pit.w - 9); else this.pit = pit;
    if (this.vz <= 0) {
      const g = S.support(this.x, z0, this.z);
      if (g) {
        this.z = g.z;
        this.ground = g;
        this.leap = 0;
        if (this.vz < -3) { this.soft = 10; S.sound('land'); S.dust(this.x, this.y - this.z, 5); }
        this.vz = 0;
      }
    }
    if (this.z < S.depth) S.fell(this);
  }
  /** Another jump where there is nothing to jump from. Once; or, full of cocoa, as often as they like. */
  again(S) {
    this.spun++; this.buffer = 0;
    Object.assign(this, { vz: this.does.twice, rising: true, flip: FLIP, roll: 0 });
    S.sound('jump'); S.sound('swish');
    const x = this.x, y = this.y - this.z - 4;
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; S.fx.add({ kind: 'spark', x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 4, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 0.7 + 0.5, r: 1.6, life: 22 }); }
    S.dust(x, y + 2, 4);
  }
  /** Does the shield take it? Only from the front, and not in the middle of something else. */
  blocks(S, x) {
    if (!this.does.shield || this.roll || this.swing || this.stun > 0 || this.globe || Math.sign(x - this.x) === -this.face) return false;
    this.block = 16;
    S.sound('clunk');
    for (let i = 0; i < 5; i++) S.twinkle(this.x + this.face * 24, this.y - this.z - 34 + (Math.random() - 0.5) * 24);
    return true;
  }
  bounce(v) { this.vz = v; this.ground = null; this.rising = true; this.squat = 0; this.coyote = 0; this.leap = 0; this.spun = 0; }
  /** Kick off something big: a somersault that lands well clear of it. */
  vault(dir, far = 4, up = 7.6) {
    this.bounce(up);
    Object.assign(this, { leap: 90, vx: dir * far, way: dir, face: -dir, roll: 0, swing: 0, flying: false, inv: Math.max(this.inv, 50) });
  }
  pose4() {
    const v = Math.abs(this.vx);
    let name = 'idle', f = this.t / 9;
    if (this.stun > 0) name = 'hurt';
    else if (this.guard || this.block > 4) { name = 'guard'; f = this.t / 20; } else if (this.leap > 0 && !this.ground && this.vz > -5.4) { name = 'roll'; f = 800 - this.t * 0.36; } else if (this.flip && !this.ground && !this.swing) { name = 'roll'; f = ((FLIP - this.flip) * 8) / FLIP; } else if (this.swing) { name = this.stroke % 2 ? 'cut' : 'lift'; f = Math.min(3, (SWING - this.swing) / 3.4); } else if (this.roll) { name = 'roll'; f = ((ROLL - this.roll) * 8 * 1.5) / ROLL; } else if (this.squat) { name = 'crouch'; f = this.squat > 2 ? 0 : 1; } else if (!this.ground) {
      if (this.thrust || (this.burn > 0.3 && this.vz > -2)) { name = v > 2.1 && Math.sign(this.vx) === this.face ? 'dash' : 'jet'; f = this.t / 4; } else if (this.vz > 1.2) { name = 'rise'; f = this.vz > 4 ? 0 : 1; } else if (this.vz > -1.8) name = 'apex'; else { name = 'fall'; f = this.vz > -4.6 ? 0 : 1; }
    } else if (this.soft) { name = 'crouch'; f = this.soft > 4 ? 1 : 0; } else if (v > 1.9) { name = 'run'; this.step += v / 6.4; f = this.step; } else if (v > 0.25) { name = 'walk'; this.step += v / 4.6; f = this.step; }
    if (this.roll === 1 && !this.stun) f = this.t / 3;
    if (this.pose) { name = this.pose; f = this.t / (name === 'sit' ? 14 : name === 'cheer' ? 12 : 5); }
    this.anim = [name, Math.floor(f)];
  }
  /** The frame to show: { img, hand: [x, y, blade angle], and where it came from } */
  frame(S) {
    const set = S.art[this.does.art + (this.jet ? 'Jet' : '')], name = set[this.anim?.[0]] ? this.anim[0] : 'idle', list = set[name], n = list.length, i = (((this.anim?.[1] ?? 0) % n) + n) % n;
    return { img: list[i], hand: set.hands[name]?.[i], set, name, i };
  }
  draw(g, S) {
    if (!this.hidden) this.paint(g, S);
  }
  paint(g, S) {
    const below = S.support(this.x, 999, -999, this.z), Y = this.y - this.z - (this.flip && this.anim?.[0] === 'roll' ? 14 * Math.sin((this.flip / FLIP) * Math.PI) ** 0.5 : 0);
    if (below && !this.noShadow) spot(g, this.x, this.y - below.z, 34, 0.42 - Math.min(0.26, (this.z - below.z) / 500));
    if (!this.second) S.flame.draw(g);
    const { img, hand, set, name, i } = this.frame(S);
    if (this.jet && this.burn > 0.12) { // it splutters when the tank runs low
      exhaust(g, S, set, name, i, this.x, Y, this.face, this.burn * 2.2 - 0.2 + (this.spark ? 1 : 0) - (this.fuel < 16 && this.t % 8 < 3 ? 1.6 : 0));
      if (this.t % 3 === 0) S.flame.add({ kind: 'spark', x: this.x - this.face * 16 + (Math.random() - 0.5) * 8, y: Y + 10, vx: -this.face * Math.random() * 1.4, vy: 1.4 + Math.random() * 2, r: 0.8, life: 16 + Math.random() * 14 });
    }
    if (this.inv > 0 && this.stun <= 0 && !this.leap && this.t % 8 < 4) g.globalAlpha = 0.35; // safe for a moment after a knock
    sprite(g, img, this.x, Y, this.face < 0, SANTA.cx, SANTA.foot);
    if (this.saber !== null && hand) drawSaber(g, S, this, this.x + (hand[0] - SANTA.cx) * this.face, Y + hand[1] - SANTA.foot, hand[2], SWING - this.swing);
    g.globalAlpha = 1;
  }
}
