// Santa under the player's control: walking in depth, rolling, jumping, flying.
// x runs along the level, y is depth on the floor, z is height above it.
import { sprite, spot } from './draw.js';
import { SANTA } from '../art/santa.js';
import { glow } from '../core/fx.js';

export const YMIN = 270, YMAX = 336, CEILING = 208, TURBO = 210;
const GRAVITY = 0.36, JUMP = 7;
// The jetpack is a quick burst: a full tank burns in a second and a half, and
// fills up again in one second, but only with both boots on the ground.
const BURN = 1.1, FILL = 1.7, SETTLE = 10;
const ROLL = 27, REST = 15; // ticks rolling, then ticks before the next one
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GROUND = { floor: true, z: 0 };

export class Player {
  constructor(x, y = 304) {
    Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, ground: GROUND, jet: false, fuel: 0, inv: 0, stun: 0, squat: 0, soft: 0, buffer: 0, coyote: 0, step: 0, roll: 0, way: 1, rest: 0, want: 0, turbo: 0, still: 0, pose: null, thrust: false, flying: false, rising: false, t: 0 });
  }
  /** How high he reaches: rolling, he fits under things. */
  get tall() { return this.roll ? 26 : 56; }
  /** c: { x, y, jump (held), press (new), roll (new) } */
  update(S, c) {
    this.t++;
    c = { x: 0, y: 0, ...c };
    if (this.manual) { if (this.pose) this.pose4(); return; } // a cut-scene moves him by hand
    if (this.inv > 0) this.inv--;
    if (this.soft > 0) this.soft--;
    if (this.rest > 0) this.rest--;
    if (this.turbo > 0) { this.turbo--; this.fuel = 100; if (this.t % 5 === 0) S.twinkle(this.x + (Math.random() - 0.5) * 36, this.y - this.z - Math.random() * 60); }
    if (this.stun > 0) { this.stun--; c = { x: 0, y: 0 }; }
    this.want = c.roll ? 9 : Math.max(0, this.want - 1);
    this.buffer = c.press ? 9 : Math.max(0, this.buffer - 1);
    if (!c.jump) this.flying = false; else if (c.press && !this.ground && !this.coyote) this.flying = true;

    // Head over heels
    if (this.want && this.ground && !this.roll && !this.rest && !this.squat && !this.stun) {
      this.want = 0;
      this.roll = ROLL;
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
      this.vy += clamp(c.y * 1.2 - this.vy, -0.2, 0.2);
      if (this.ground && this.t % 5 === 0) S.dust(this.x - this.way * 12, this.y - this.z, 1);
    } else if (!this.stun) { // Along the floor
      const top = this.thrust ? 3.3 : this.ground ? 2.7 : 2.9, acc = this.ground ? 0.3 : 0.2;
      this.vx += clamp(c.x * top - this.vx, -acc, acc);
      this.vy += clamp(c.y * 1.6 - this.vy, -0.3, 0.3);
      if (Math.abs(c.x) > 0.1) this.face = Math.sign(c.x);
    }
    this.x = clamp(this.x + this.vx, S.left + 16, S.right - 16);
    this.y = clamp(this.y + this.vy, YMIN, YMAX);
    if (S.solid) S.solid(this);

    // What is underfoot?
    const g = this.ground;
    if (g) {
      if (g.dx) this.x += g.dx;
      if (g.floor ? S.pitAt(this.x) : this.x < g.x - 7 || this.x > g.x + g.w + 7) this.ground = null;
      else {
        this.z = g.z;
        if (!g.floor) this.y = clamp(this.y, g.y + 6, g.y + 23);
        if (!g.move && !S.danger?.(this)) this.safe = { x: this.x, y: this.y, z: this.z, ground: g };
        if (this.jet && ++this.still > SETTLE) this.fuel = Math.min(100, this.fuel + FILL);
      }
    }
    if (!this.ground) this.still = 0;
    this.coyote = this.ground ? 7 : Math.max(0, this.coyote - 1);

    // Knees bend for a moment, then up he goes
    if (this.squat) { if (--this.squat === 0) { this.vz = JUMP; this.ground = null; this.coyote = 0; this.rising = true; S.sound('jump'); S.dust(this.x, this.y - this.z, 4); } } else if (this.buffer && this.coyote) { this.squat = 4; this.buffer = 0; }

    this.thrust = false;
    if (!this.ground && !this.squat) this.fly(S, c);
    this.pose4(S);
  }
  fly(S, c) {
    const z0 = this.z;
    if (this.rising && !c.jump && this.vz > 2.8) this.vz = 2.8; // short tap, short hop
    if (this.vz <= 0) this.rising = false;
    if (this.jet && c.jump && this.vz < 1.6) this.flying = true;
    if (this.jet && c.jump && this.flying) {
      if (this.fuel > 0) {
        this.thrust = true;
        this.roll = 0;
        if (!this.turbo) this.fuel = Math.max(0, this.fuel - BURN);
        this.vz = Math.min(this.vz + (this.vz < 0 ? 1.05 : 0.64), Math.max(3.3, this.vz));
      } else if (this.t % 7 === 0) S.puff(this.x - this.face * 14, this.y - this.z - 30, 2);
    }
    this.vz = Math.max(this.vz - GRAVITY, -7.4);
    this.z += this.vz;
    if (this.z > CEILING) { this.z = CEILING; this.vz = Math.min(0, this.vz); }
    const under = S.support(this.x, 999, -999, z0);
    if (under && !under.floor && this.vz < 1) this.y += clamp((under.y + 15 - this.y) * 0.16, -2.4, 2.4); // glide over the platform
    const pit = S.pitAt(this.x);
    if (this.z < 0 && this.pit) this.x = clamp(this.x, this.pit.x + 9, this.pit.x + this.pit.w - 9); else this.pit = pit;
    if (this.vz <= 0) {
      const g = S.support(this.x, z0, this.z);
      if (g) {
        this.z = g.z;
        this.ground = g;
        if (this.vz < -3) { this.soft = 10; S.sound('land'); S.dust(this.x, this.y - this.z, 5); }
        this.vz = 0;
      }
    }
    if (this.z < S.depth) S.fell(this);
  }
  bounce(v) { this.vz = v; this.ground = null; this.rising = true; this.squat = 0; this.coyote = 0; }
  pose4() {
    const v = Math.abs(this.vx);
    let name = 'idle', f = this.t / 9;
    if (this.stun > 0) name = 'hurt';
    else if (this.roll) { name = 'roll'; f = ((ROLL - this.roll) * 8 * 1.5) / ROLL; } else if (this.squat) { name = 'crouch'; f = this.squat > 2 ? 0 : 1; } else if (!this.ground) {
      if (this.thrust) { name = 'jet'; f = this.t / 4; } else if (this.vz > 1.2) { name = 'rise'; f = this.vz > 4 ? 0 : 1; } else if (this.vz > -1.8) name = 'apex'; else { name = 'fall'; f = this.vz > -4.6 ? 0 : 1; }
    } else if (this.soft) { name = 'crouch'; f = this.soft > 4 ? 1 : 0; } else if (v > 1.9) { name = 'run'; this.step += v / 6.4; f = this.step; } else if (v > 0.25 || Math.abs(this.vy) > 0.3) { name = 'walk'; this.step += Math.max(v, Math.abs(this.vy)) / 4.6; f = this.step; }
    if (this.roll === 1 && !this.stun) f = this.t / 3;
    if (this.pose) { name = this.pose; f = this.t / (name === 'sit' ? 14 : name === 'cheer' ? 12 : 5); }
    this.anim = [name, Math.floor(f)];
  }
  get key() { return this.y + 0.2; }
  draw(g, S) {
    if (!this.hidden) this.paint(g, S);
  }
  paint(g, S) {
    const { art } = S, below = S.support(this.x, 999, -999, this.z);
    if (below && !this.noShadow) spot(g, this.x, this.y - below.z, 34, 0.42 - Math.min(0.26, (this.z - below.z) / 500));
    if (this.jet) {
      if (this.thrust) { S.flame.jet(this.x - this.face * 13, this.y - this.z - 30, -this.face * 0.22, 1, 0.72); S.flame.jet(this.x - this.face * 17, this.y - this.z - 31, -this.face * 0.22, 1, 0.62); glow(g, this.x - this.face * 14, this.y - this.z - 18, 40, 0xff8030, 0.6); }
      S.flame.draw(g);
    }
    const set = (this.jet ? art.santaJet : art.santa), list = set[this.anim?.[0] ?? 'idle'] ?? set.idle;
    if (this.inv > 0 && this.stun <= 0 && this.t % 8 < 4) g.globalAlpha = 0.35; // safe for a moment after a knock
    sprite(g, list[(this.anim?.[1] ?? 0) % list.length], this.x, this.y - this.z, this.face < 0, SANTA.cx, SANTA.foot);
    g.globalAlpha = 1;
  }
}
