// Santa under the player's control: walking in depth, jumping, flying.
// x runs along the level, y is depth on the floor, z is height above it.
import { sprite, spot } from './draw.js';
import { SANTA } from '../art/santa.js';
import { glow } from '../core/fx.js';

export const YMIN = 270, YMAX = 336, RESERVE = 40, CEILING = 208;
const GRAVITY = 0.36, JUMP = 7;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const GROUND = { floor: true, z: 0 };

export class Player {
  constructor(x, y = 304) {
    Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, vz: 0, face: 1, ground: GROUND, jet: false, fuel: 0, inv: 0, stun: 0, squat: 0, soft: 0, buffer: 0, coyote: 0, step: 0, pose: null, thrust: false, flying: false, rising: false, t: 0 });
  }
  /** c: { x, y, jump (held), press (new) } */
  update(S, c) {
    this.t++;
    c = { x: 0, y: 0, ...c };
    if (this.manual) { if (this.pose) this.pose4(); return; } // a cut-scene moves him by hand
    if (this.inv > 0) this.inv--;
    if (this.soft > 0) this.soft--;
    if (this.stun > 0) { this.stun--; c = { x: 0, y: 0 }; }
    this.buffer = c.press ? 9 : Math.max(0, this.buffer - 1);
    if (!c.jump) this.flying = false; else if (c.press && !this.ground && !this.coyote) this.flying = true;

    // Along the floor
    if (!this.stun) {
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
        if (this.jet && this.fuel < RESERVE) this.fuel += 0.7;
      }
    }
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
        this.fuel = Math.max(0, this.fuel - 0.6);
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
    else if (this.squat) { name = 'crouch'; f = this.squat > 2 ? 0 : 1; } else if (!this.ground) {
      if (this.thrust) { name = 'jet'; f = this.t / 4; } else if (this.vz > 1.2) { name = 'rise'; f = this.vz > 4 ? 0 : 1; } else if (this.vz > -1.8) name = 'apex'; else { name = 'fall'; f = this.vz > -4.6 ? 0 : 1; }
    } else if (this.soft) { name = 'crouch'; f = this.soft > 4 ? 1 : 0; } else if (v > 1.9) { name = 'run'; this.step += v / 6.4; f = this.step; } else if (v > 0.25 || Math.abs(this.vy) > 0.3) { name = 'walk'; this.step += Math.max(v, Math.abs(this.vy)) / 4.6; f = this.step; }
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
