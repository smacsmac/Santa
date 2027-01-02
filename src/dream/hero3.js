// Whoever walks through the dream: what they can do, and how it feels.
import { Bones, EASE, blend } from './rig.js';
import { SANTA, PRINCESS, PLUM } from './spec.js';
import * as V from './moves.js';
import { Cloth } from './wings.js';
import { clamp, lerp, step, damp, turn, dampAngle, add, sub, mul, mad, norm, len, flat, TAU, qeuler, qmul, qfrom, qrot, qnlerp } from './math.js';

const WALK = 2.4, RUN = 5.3, SPRINT = 7.7, CIRCLE = 3.1, FALLING = 21, RISING = 13, CLIMB = 1.7, BREATH = 11.5, REFILL = 2.8, STEEP = 0.62, FLYING = ['air', 'launch', 'soar', 'glide'];
/** leap: how quickly they leave the ground; boost: the same, when jump is held down; jet: a rocket on the back. Whoever has none jumps a second time in the air, and unfolds a pair of wings. */
export const KINDS = { santa: { body: SANTA, leap: 7.5, boost: 14.6, jet: true, pitch: 1 }, princess: { body: PRINCESS, leap: 8.1, boost: 15.2, jet: true, pitch: 1.42 }, plum: { body: PLUM, leap: 7.5, boost: 15, jet: false, pitch: 1.24 } };

const NONE = [];
/** Round things one cannot walk through, kept in squares so that only the near ones are asked. */
export class Solid {
  constructor(ground, list) { this.g = ground; this.cells = new Map(); this.extra = []; for (let i = 0; i < list.length; i += 4) this.put([list[i], list[i + 1], list[i + 2], list[i + 3]]); }
  /** What stands on top of a cave is not in the way of anybody inside it: c[4] is the ceiling it stands on. */
  put(c) { const [x, z, r] = c, roof = this.g.ceiling(x, z); if (roof < 1e8 && c[3] > this.g.heightAt(x, 999, z) - 0.05) c[4] = roof; for (let j = Math.floor((z - r - 1) / 6); j <= Math.floor((z + r + 1) / 6); j++) for (let i = Math.floor((x - r - 1) / 6); i <= Math.floor((x + r + 1) / 6); i++) { const k = i * 4096 + j; if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push(c); } }
  at(x, z) { const c = this.cells.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6)) ?? NONE, e = this.extra.length ? this.extra.filter((q) => Math.abs(q[0] - x) < 5 && Math.abs(q[1] - z) < 5) : NONE; return e.length ? [...c, ...e] : c; } // extra: what can be moved
  /** What one stands on here, when one's feet are at height y. */
  floor(x, z, y) { let h = this.g.heightAt(x, y, z); for (const [a, b, r, top, roof] of this.at(x, z)) if (!(roof > y) && top <= y + 0.42 && top > h && Math.hypot(x - a, z - b) < r + 0.08) h = top; return h; }
  push(p, r) { let hit = null; for (const c of this.at(p[0], p[2])) { const [a, b, q, top, roof] = c; if (p[1] > top - 0.4 || roof > p[1]) continue; const dx = p[0] - a, dz = p[2] - b, d = Math.hypot(dx, dz), m = q + r; if (d < m) { const k = d < 1e-4 ? [1, 0] : [dx / d, dz / d]; p[0] = a + k[0] * m; p[2] = b + k[1] * m; hit = [k[0], 0, k[1]]; } } return hit; }
}

export class Hero {
  constructor(W, tint, kind = 'santa', mesh = kind) {
    this.W = W; this.name = kind; this.kind = KINDS[kind]; this.mesh = mesh; this.body = new Bones(this.kind.body); this.wing = 0; this.tint = tint; this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.yaw = Math.PI; this.most = 8; this.hp = 8; this.lit = 0; this.wait = 0; this.pose = { ...EASE }; this.spin = 0; this.ph = 0; this.clock = 0; this.safe = 0; this.flash = 0; this.blade = { from: [0, 0, 0], to: [0, 0, 0] }; this.trail = []; this.strip = new Float32Array(260 * 6); this.fuel = 1; this.free = false; this.aim = 0; this.lean = 0; this.guardAge = 9; this.air = 0; this.chill = 0; this.cosy = 0; this.slack = 0; this.pep = this.lungs ??= 1; this.spent = false; this.rest = this.gasp = 0; this.to('stand');
  }
  to(s, o) { this.was = this.state; this.state = s; this.t = 0; this.o = o ?? {}; }
  place(x, z, yaw) { this.p = [x, this.W.ground.height(x, z), z]; this.v = [0, 0, 0]; this.yaw = yaw; this.body.sway.was = null; this.trail = []; }
  get fwd() { return [Math.sin(this.yaw), 0, Math.cos(this.yaw)]; }
  get busy() { return ['cut', 'plunge', 'whirl', 'charge', 'flurry', 'parry'].includes(this.state); }
  get armed() { return this.lit > 0.5; }
  /** Can anything hurt him right now? */
  get open() { return this.safe <= 0 && !(this.state === 'hop' && this.t < 0.34) && !(this.state === 'flip' && this.t < 0.5) && !(this.state === 'roll' && this.t > 0.03 && this.t < 0.36) && !['flurry', 'down', 'scene', 'rest', 'wake', 'sled', 'ride'].includes(this.state); }
  get dodging() { return (this.state === 'hop' && this.t < 0.34) || (this.state === 'flip' && this.t < 0.5); }
  draw() { if (this.lit < 0.05) this.W.say('light', this.p); this.wait = 5; }

  // --- One moment ---------------------------------------------------------------------------------------------------------
  /** c: { mx, mz: where to go in the world, 0 to 1; jump, hold, hit, keep, guard, block, roll, dash } */
  step(dt, c) {
    const W = this.W; W.ground.notice(this.p); this.t += dt; this.clock += dt; this.safe -= dt; this.blink = Math.max(0, (this.blink ?? 0) - dt); this.flash = Math.max(0, this.flash - dt * 5); this.wait -= dt; this.guardAge = c.guard ? this.guardAge + dt : 9; if (c.block) this.guardAge = 0; if (c.guard || this.busy) this.wait = Math.max(this.wait, 4); this.lit = clamp(this.lit + (this.wait > 0 ? dt * 7 : -dt * 4)); if (this.wait <= 0 && this.lit > 0 && this.lit + dt * 4 >= 1) W.say('dark', this.p);
    const m = Math.hypot(c.mx, c.mz), floor = W.solid.floor(this.p[0], this.p[2], this.p[1]), deep = W.ground.height(this.p[0], this.p[2]) < -0.62 && floor < -0.62; this.floor = floor;
    this.recover(dt); if (c.hit) this.want = 0.28; else this.want = (this.want ?? 0) - dt; if (c.jump) this.hopWant = 0.14; else this.hopWant = (this.hopWant ?? 0) - dt; if (c.force) this.shoveWant = 0.3; else this.shoveWant = (this.shoveWant ?? 0) - dt;
    this.slack -= dt; this.sway = (this.sway ?? 9) + dt; if (this.state === 'stand' && this.sway > 0.34 && this.behind(c, m)) { this.sway = 0; this.faced = this.yaw; }
    this[`_${this.state}`]?.(dt, c, m, floor); if (deep && this.p[1] < -0.3 && !['swim', 'scene', 'down'].includes(this.state)) { this.to('swim'); W.say('splash', this.p); W.fx.splash(this.p, 16); }
    this.move(dt, c); this.dress(dt, c, m);
  }
  /** Towards a speed, as quickly as the ground allows. */
  go(vx, vz, k, dt) { const dx = vx - this.v[0], dz = vz - this.v[2], d = Math.hypot(dx, dz), s = d > 1e-5 ? Math.min(1, (k * dt) / d) : 0; this.v[0] += dx * s; this.v[2] += dz * s; }
  face(a, rate, dt) { const d = turn(a - this.yaw); this.lean = damp(this.lean, clamp(d * 26, -16, 16), 9, dt); this.yaw = dampAngle(this.yaw, a, rate, dt); }
  grounded() { return this.p[1] <= this.floor + 0.04; }
  common(c, m) { // whatever can be begun while standing or running
    if (this.hopWant > 0) { this.hopWant = 0; if (c.guard ? m > 0.35 : this.thrown(c, m)) return this.dodge(c); return this.leap(c, m); }
    if (c.roll) return this.tumble(c, m); if (this.shoveWant > 0 && this.fresh(0.15)) return this.shove(c, m); if (this.want > 0) { this.want = 0; this.cut(0, c); return true; } return false;
  }
  /** Does the stick point behind him? */
  behind(c, m, yaw = this.yaw) { const s = Math.sin(yaw), k = Math.cos(yaw), a = c.mx * s + c.mz * k; return m > 0.55 && a < -0.35 * m && -a >= Math.abs(c.mx * k - c.mz * s) * 0.9; }
  /** Backwards and jump, both at once: he has hardly begun to turn round, so he goes head over heels instead. */
  thrown(c, m) { if (this.sway > 0.26 || !this.behind(c, m, this.faced)) return false; this.yaw = this.faced; return true; }
  leap(c, m) { const W = this.W; this.v[1] = c.guard ? 6.6 : this.kind.leap; this.to('air', { jump: true, press: !c.guard }); W.say('jump', this.p); W.fx.dust(this.p, 7, [0, 0, 0]); return true; }
  dodge(c) { // seen from him: sideways is a hop, backwards a somersault, forwards a leap with the sabre ready
    const f = this.fwd, a = c.mx * f[0] + c.mz * f[2], l = c.mx * f[2] - c.mz * f[0]; if (c.guard || this.W.fight || this.W.arena) this.draw(); if (a > 0.5 && a > Math.abs(l)) { this.v = [f[0] * 5.6, 6.4, f[2] * 5.6]; this.to('air', { jump: true, sprung: true }); this.W.say('jump', this.p); return true; }
    if (a < -0.35 && -a >= Math.abs(l) * 0.9) { this.to('flip'); this.v = [-f[0] * 5.8, 5.7, -f[2] * 5.8]; } else { const s = Math.sign(l); this.to('hop', { s }); this.v = [f[2] * s * 6.9, 3.5, -f[0] * s * 6.9]; } this.W.say('hop', this.p); this.W.fx.dust(this.p, 8, [0, 0, 0]); this.W.dodged?.(); return true;
  }
  tumble(c, m) { if (m > 0.2) this.yaw = Math.atan2(c.mx, c.mz); const f = this.fwd; this.to('roll'); this.v[0] = f[0] * 8.6; this.v[2] = f[2] * 8.6; this.W.say('roll', this.p); this.W.fx.dust(this.p, 9, [0, 0, 0]); return true; }

  // --- What he may be doing ------------------------------------------------------------------------------------------------
  _stand(dt, c, m, floor) {
    const W = this.W, n = W.ground.normal(this.p[0], this.p[2]), onLand = Math.abs(floor - W.ground.height(this.p[0], this.p[2])) < 0.05;
    if (this.p[1] > floor + 0.35) { this.to('air', {}); this.coyote = 0.12; return; } if (this.common(c, m)) return;
    if (onLand && n[1] < STEEP) { if (!c.guard && this.cling(c, m, true)) return; const s = norm([n[0], 0, n[2]]); this.go(s[0] * 6, s[2] * 6, 30, dt); this.slip = (this.slip ?? 0) + dt; if (this.slip > 0.12) { this.face(Math.atan2(s[0], s[2]), 8, dt); W.fx.dust(this.p, Math.random() < dt * 20 ? 1 : 0, [0, 0, 0]); } return; } this.slip = 0;
    const climb = onLand && m > 0.1 ? -(n[0] * c.mx + n[2] * c.mz) / (m * n[1]) : 0, dash = c.dash && !c.guard && m > 0.5; let v = c.guard ? CIRCLE * m : m < 0.55 ? lerp(0, WALK, m / 0.55) : lerp(WALK, RUN, (m - 0.55) / 0.45); if (dash) v = SPRINT; v *= 1 - clamp(climb * 0.55, -0.12, 0.5); const wet = clamp(-floor / 0.62); v *= (1 - 0.5 * wet) * (1 - 0.36 * this.chill); this.wet = wet; // cold feet are slow feet
    this.go((c.mx / (m || 1)) * v, (c.mz / (m || 1)) * v, m > 0.1 ? 34 : 40, dt); if (c.guard) this.face(W.aimAt(this), 16, dt); else if (m > 0.08) this.face(Math.atan2(c.mx, c.mz), dash ? 9 : 13, dt); else this.lean = damp(this.lean, 0, 9, dt);
    const u = Math.hypot(this.v[0], this.v[2]), f = this.fwd; if (u > 0.25) { const before = Math.floor(this.ph / Math.PI); this.ph += dt * (4.2 + u * 1.72); if (Math.floor(this.ph / Math.PI) !== before) { W.say(wet > 0.1 ? 'wade' : 'step', this.p, clamp(u / 6)); if (wet > 0.1) W.fx.splash([this.p[0], 0, this.p[2]], 3); else if (u > 4.5) W.fx.dust(this.p, dash ? 3 : 1, mul(this.v, -0.1)); } }
    this.dir = u > 0.1 ? [(this.v[0] * f[2] - this.v[2] * f[0]) / u, (this.v[0] * f[0] + this.v[2] * f[2]) / u] : [0, 1]; this.u = u;
  }
  /** Head over heels once more, in the middle of the air. */
  again(c, m) { const W = this.W; this.hopWant = 0; this.twice = true; this.spin = 0; this.v[1] = 7.7; if (m > 0.3) { const u = Math.max(5.2, Math.hypot(this.v[0], this.v[2])); this.v[0] = (c.mx / m) * u; this.v[2] = (c.mz / m) * u; this.yaw = Math.atan2(c.mx, c.mz); } this.to('air', { jump: true, sprung: true, flip: true }); W.say('flip', this.p); W.fx.puff(this.p, W.glow(this)); }
  /** Held up by a rocket, or by nothing but cloth and courage. */
  fly() { this.hopWant = 0; if (this.kind.jet) { this.to('soar', { from: this.p[1] }); this.W.say('jet', this.p); } else { this.sail = clamp(Math.hypot(this.v[0], this.v[2]), 7, 20); this.to('glide', { from: this.p[1] }); this.W.say('wings', this.p); } }
  /** A turn that was begun is finished, whatever comes next. */
  unwind(dt) { if (!this.spin) return; const to = this.spin > 130 ? 360 : this.spin < -130 ? -360 : 0; this.spin = damp(this.spin, to, 15, dt); if (Math.abs(this.spin - to) < 2) this.spin = 0; }
  /** Jump held down: one short breath, and up into the sky. */
  launch() { const { W, p } = this, room = Math.min(99, W.ground.over(...p) - 1.75 - p[1]); this.o.press = false; if (room < 2 || !this.fresh(0.1)) return false; this.tire(0.28); this.to('launch', { v: Math.min(this.kind.boost, Math.sqrt(2 * RISING * room)) }); W.say('breath', p); return true; }
  _launch(dt, c, m, floor) {
    const { W, p, o } = this, { jet } = this.kind; if (m > 0.1) { this.face(Math.atan2(c.mx, c.mz), 5, dt); const u = Math.max(5.6, Math.min(8, Math.hypot(this.v[0], this.v[2]))); this.go((c.mx / m) * u, (c.mz / m) * u, 14, dt); } else { this.lean = damp(this.lean, 0, 5, dt); this.go(0, 0, 4, dt); }
    if (!c.hold) { this.v[1] = Math.min(this.v[1], 9) * (o.up ? 0.7 : 1); this.to('air', { jump: true, sprung: true }); if (jet && o.up) W.say('jetoff', p); return; }
    if (!o.up) { this.v[1] = damp(this.v[1], 0.4, 18, dt); if (Math.random() < dt * 90) W.fx.breath(this, W.glow(this)); if (this.t < 0.14) return; o.up = this.t; this.v[1] = o.v; this.flash = 0.35; W.say(jet ? 'launch' : 'burst', p); W.fx.launch(p, floor, W.glow(this), jet); W.cam.shake(0.22); W.buzz(0.5, 140); return; }
    this.v[1] -= RISING * dt; if (jet) { for (let n = dt * 110; n > 0; n--) if (Math.random() < n) W.fx.jet(this.body, this.v, 1.5); } else { this.spin = 360 * step(0, 0.5, this.t - o.up); if (Math.random() < dt * 70) W.fx.trail(p, W.glow(this)); }
    if (this.want > 0) { this.want = 0; this.spin = 0; this.draw(); this.to('plunge'); W.say('swing', p, 0.7); return; } if (this.v[1] < 2.6 && this.cling(c, m)) return; if (this.v[1] < 0.8) this.fly();
  }
  _glide(dt, c, m, floor) { // wings of dream cloth: speed turns into height, and height into speed
    const W = this.W, o = this.o; if (this.cling(c, m)) return; this.unwind(dt); if (!c.hold) { this.to('air', {}); W.say('fold', this.p); return; } if (this.want > 0) { this.want = 0; this.draw(); this.to('plunge'); this.v[1] = 1.5; W.say('swing', this.p, 0.7); return; }
    if (m > 0.1) this.face(Math.atan2(c.mx, c.mz), 2.3, dt); else this.lean = damp(this.lean, 0, 4, dt); const dive = c.dive && !this.free; o.dive = damp(o.dive ?? 0, dive ? 1 : 0, 6, dt); this.sail = dive ? Math.min(21, this.sail + 9 * dt) : damp(this.sail, m > 0.1 ? 11.4 : 9.6, this.sail > 11.4 ? 0.62 : 2.2, dt);
    const f = this.fwd, up = this.free ? (c.dash ? 6.5 : 1.2) : dive ? -9.5 : this.t < 0.3 ? 0.8 : -1.65 + 0.66 * Math.max(0, this.sail - 11.4); this.v[1] = damp(this.v[1], up, dive ? 3.2 : 4.2, dt); this.go(f[0] * this.sail, f[2] * this.sail, 30, dt); W.fx.tips(this, dt); if (this.p[1] <= floor + 0.05) { const fast = this.sail > 13.5; W.say('fold', this.p); this.touch(5); if (fast && m > 0.1) this.tumble(c, m); }
  }
  _air(dt, c, m, floor) {
    const W = this.W; this.air += dt; if (this.v[1] < 1.2 && !c.guard && this.cling(c, m)) return; if (this.o.flip) this.spin = this.t < 0.46 ? 360 * step(0, 0.44, this.t) : 0; else this.unwind(dt); if (this.o.press && c.hold && !c.guard && this.t > 0.29 && this.launch()) return; if (this.o.jump && !this.o.sprung && this.t < 0.12 && m > 0.55 && (c.guard || this.behind(c, m))) { this.dodge(c); return; } // the thumb was a little ahead of the stick
    this.coyote = (this.coyote ?? 0) - dt; if (this.hopWant > 0 && this.coyote > 0) { this.hopWant = 0; this.coyote = 0; this.leap(c, m); return; } if (this.hopWant > 0 && !this.kind.jet && !this.twice && this.p[1] > floor + 0.35) { this.again(c, m); return; }
    const u = Math.max(4.6, Math.min(8, Math.hypot(this.v[0], this.v[2]))); if (m > 0.1) this.go((c.mx / m) * u, (c.mz / m) * u, 15, dt); else this.go(0, 0, 4, dt); this.v[1] -= FALLING * (this.v[1] > 0 && !c.hold && this.o.jump ? 1.7 : this.v[1] < 0 ? 1.15 : 1) * dt; if (c.guard) this.face(W.aimAt(this), 10, dt); else if (m > 0.1) this.face(Math.atan2(c.mx, c.mz), 7, dt);
    if (this.want > 0 && this.p[1] > floor + 0.5) { this.want = 0; this.draw(); this.to('plunge'); this.v[1] = Math.max(this.v[1], 3.2); W.say('swing', this.p, 0.7); return; }
    const high = this.p[1] - Math.max(floor, 0); if ((c.hold && this.v[1] < -0.6 && high > 1.1 && (this.hopWant > 0 || this.t > 0.34)) || (this.hopWant > 0 && high > 0.9)) { this.fly(); return; }
    if (this.p[1] <= floor + 0.02 && this.v[1] <= 0) this.touch(-this.v[1]);
  }
  touch(hard) { this.air = this.spin = 0; this.twice = false; this.p[1] = this.floor; this.v[1] = 0; this.squat = clamp(hard / 13, 0.25, 1); if (this.floor > -0.3) { this.W.say('land', this.p, this.squat); this.W.fx.dust(this.p, 4 + Math.round(this.squat * 8), [0, 0, 0]); } this.to('stand'); }
  _soar(dt, c, m, floor) { // the rocket on his back holds him up
    const W = this.W, f = this.fwd; if (this.cling(c, m)) return; this.unwind(dt); if (!c.hold) { this.to('air', {}); W.say('jetoff', this.p); return; } if (this.want > 0) { this.want = 0; this.draw(); this.to('plunge'); this.v[1] = 1.5; W.say('swing', this.p, 0.7); return; }
    if (m > 0.1) this.face(Math.atan2(c.mx, c.mz), 2.6, dt); else this.lean = damp(this.lean, 0, 5, dt); const v = m > 0.1 ? 9.4 : 7.2; this.go(f[0] * v, f[2] * v, 9, dt); const lift = this.free ? (c.dash ? 6.5 : 1.2) : this.t < 0.35 ? 1.4 : -1.75; this.v[1] = damp(this.v[1], lift, 5, dt); if (Math.random() < dt * 60) W.fx.jet(this.body, this.v); if (this.p[1] <= floor + 0.05) { W.say('jetoff', this.p); this.touch(4); }
  }
  _swim(dt, c, m, floor) { const W = this.W; this.air = this.spin = 0; this.twice = false; const up = Math.max(floor, -0.66); this.p[1] = damp(this.p[1], up + 0.03 * Math.sin(this.clock * 2.4), 7, dt); this.v[1] = 0; this.go(c.mx * 2.7, c.mz * 2.7, 7, dt); if (m > 0.1) this.face(Math.atan2(c.mx, c.mz), 5, dt); this.ph += dt * (2 + 5 * m); if (Math.random() < dt * (1 + 5 * m)) W.fx.ripple([this.p[0], 0.03, this.p[2]]); if (floor > -0.6) { this.to('stand'); return; } if (this.hopWant > 0) { this.hopWant = 0; this.v[1] = 6.6; this.p[1] = -0.2; this.to('air', { jump: true, sprung: true, press: true }); W.say('splash', this.p); W.fx.splash(this.p, 14); } }
  _roll(dt, c, m) { const k = this.t / 0.5, f = this.fwd; this.spin = 360 * step(0.06, 0.86, k); const v = lerp(8.8, 5.2, clamp(k)); this.v[0] = f[0] * v; this.v[2] = f[2] * v; if (k > 0.6 && this.hopWant > 0) { this.spin = 0; this.hopWant = 0; this.leap(c, m); return; } if (k > 0.55 && this.want > 0) { this.spin = 0; this.want = 0; this.cut(3, c); return; } if (k >= 1) { this.spin = 0; this.ph = 0; this.to('stand'); } if (this.p[1] > this.floor + 0.5) { this.spin = 0; this.to('air', {}); } }
  /** The blue light: first he draws breath, then both hands go out. */
  shove(c, m) { this.shoveWant = 0; const W = this.W, way = m > 0.3 ? Math.atan2(c.mx, c.mz) : this.yaw, rock = W.meant(this, way); this.yaw = rock ? Math.atan2(rock.p[0] - this.p[0], rock.p[2] - this.p[2]) : way; this.spin = this.turning = 0; this.wait = 0; this.to('push'); W.say('hush', this.p); this.tire(0.42); return true; }
  _push(dt, c, m) { const k = this.t / 0.56; this.go(0, 0, 30, dt); if (!this.o.out && k > 0.36) { this.o.out = true; this.W.push(this); this.v = mul(this.fwd, -1.6); } if (k > 0.62 && (this.hopWant > 0 || c.roll || this.shoveWant > 0)) { if (this.common(c, m)) return; } if (k >= 1) this.to('stand'); }
  _hop(dt, c, m, floor) { this.v[1] -= 19 * dt; if (this.t > 0.1 && this.p[1] <= floor + 0.03 && this.v[1] < 0) { this.p[1] = floor; this.v[1] = 0; this.v[0] *= 0.35; this.v[2] *= 0.35; this.W.say('land', this.p, 0.4); this.W.fx.dust(this.p, 5, [0, 0, 0]); this.to('stand'); this.squat = 0.4; if (this.want > 0) { this.want = 0; this.cut(0, c); } } }
  _flip(dt, c, m, floor) { this.v[1] -= 19.5 * dt; const k = clamp(this.t / 0.56); this.spin = -360 * step(0.1, 0.94, k); if (!c.guard && this.t > 0.38 && this.p[1] > floor + 0.5 && (c.hold || this.hopWant > 0)) { this.fly(); return; } if (this.t > 0.2 && this.p[1] <= floor + 0.03 && this.v[1] < 0) { this.spin = 0; this.p[1] = floor; this.v[1] = 0; this.v[0] *= 0.25; this.v[2] *= 0.25; this.W.say('land', this.p, 0.5); this.W.fx.dust(this.p, 7, [0, 0, 0]); this.to('stand'); this.squat = 0.55; } }

  // --- On a wall ------------------------------------------------------------------------------------------------------------------
  /** Hands on the wall, if there is one in front of him and he wants to go there. near: he stands on it already. */
  cling(c, m, near = false) {
    const W = this.W, G = W.ground, { p } = this; if (m < 0.25 || this.slack > 0 || this.spent || this.pep < 0.05 || W.arena || G.under(p[0], p[1] + 0.3, p[2])) return false; const d = [c.mx / m, c.mz / m];
    for (let s = 0; s <= (near ? 0.01 : 0.7); s += 0.14) {
      const x = p[0] + d[0] * s, z = p[2] + d[1] * s, h = G.height(x, z); if (!near && h < p[1] + 0.1) continue; const n = G.normal(x, z, 0.7), k = Math.hypot(n[0], n[2]); if (n[1] > STEEP || -(n[0] * d[0] + n[2] * d[1]) < 0.35 * k || G.height(x - (n[0] / k) * 1.1, z - (n[2] / k) * 1.1) < h + 1.15 || W.solid.floor(x, z, h) > h + 0.1) return false;
      if (!near) { p[0] = x; p[2] = z; p[1] = Math.min(h, p[1] + 0.35); } this.wall = n; this.yaw = Math.atan2(-n[0], -n[2]); this.v = [0, 0, 0]; this.spin = this.turning = this.air = 0; this.twice = false; this.hopWant = this.want = 0; this.to('climb', {}); W.say('grab', p); W.fx.dust(p, 5, [0, 0, 0]); W.climbs?.(this); return true;
    } return false;
  }
  /** How much strength is left: the green ring. Climbing, pushing and the great leap use it up, and a moment with both feet on the ground brings it back. */
  tire(n) { this.pep -= n; this.rest = 0.45; if (this.pep > 0) return; this.pep = 0; if (!this.spent) { this.spent = true; this.W.say('puffed', this.p); } }
  recover(dt) { this.gasp = Math.max(0, this.gasp - dt); if (['climb', 'air', 'launch', 'soar', 'glide', 'push'].includes(this.state)) return; this.rest -= dt; if (this.rest > 0 || this.pep >= this.lungs) return; this.pep = Math.min(this.lungs, this.pep + (dt / REFILL) * (1 - 0.3 * this.chill)); if (this.pep >= this.lungs) this.spent = false; }
  /** Strong enough for it? If not, one has to hear and see why. */
  fresh(n) { if (!this.spent && this.pep >= n) return true; this.shoveWant = 0; if (this.gasp <= 0) { this.gasp = 0.5; this.W.say('puffed', this.p, 0.6); this.W.tired?.(this); } return false; }
  /** Hand over hand. Up is always up the wall, wherever one looks from. */
  _climb(dt, c, m) {
    const W = this.W, G = W.ground, { p, o } = this, n = G.normal(p[0], p[2], 0.8), k = Math.hypot(n[0], n[2]) || 1e-3, up = [-n[0] / k, -n[2] / k], x = c.sx ?? 0, y = -(c.sy ?? 0), off = (v, lift) => { this.v = [-up[0] * v, lift, -up[1] * v]; this.slack = 0.45; };
    this.want = 0; this.wall = n; this.face(Math.atan2(up[0], up[1]), 12, dt); this.lean = 0;
    if (c.roll) { off(1.6, 0.5); this.to('air', {}); W.say('hop', p, 0.6); return; } // letting go
    if (this.hopWant > 0) { this.hopWant = 0; if (y < -0.45) { this.tire(0.1); off(5.4, 6.4); this.yaw += Math.PI; this.to('air', { jump: true, sprung: true, press: true }); W.say('jump', p); W.fx.dust(p, 7, [0, 0, 0]); return; } if (!(o.leap > -0.1)) { this.tire(0.14); o.leap = 0.34; o.dir = Math.abs(x) > 0.3 ? [Math.sign(x) * 0.75, y > 0.3 ? 0.66 : 0.3] : [0, 1]; W.say('jump', p, 0.8); W.fx.dust(p, 6, [0, 0, 0]); } }
    o.leap = (o.leap ?? -1) - dt; const jumps = o.leap > 0, v = jumps ? 5.6 * step(0, 0.16, o.leap) + 1 : CLIMB * (c.dash ? 1.4 : 1) * (1 - 0.3 * this.chill), a = (jumps ? o.dir[1] : y) * v, b = (jumps ? o.dir[0] : x) * v, lie = clamp(n[1], 0.08, 1), vx = up[0] * a * lie - up[1] * b, vz = up[1] * a * lie + up[0] * b;
    this.v[0] = damp(this.v[0], vx, 22, dt); this.v[2] = damp(this.v[2], vz, 22, dt); this.v[1] = 0; const u = Math.hypot(a, b), was = Math.floor(this.ph / Math.PI); this.hand = damp(this.hand ?? 0, clamp(u / 1.5), 9, dt); this.ph += dt * (jumps ? 3 : u * 3.6); if (!jumps && u > 0.2) { this.tire((dt / BREATH) * (c.dash ? 1.9 : 1) * clamp(u / CLIMB + 0.35)); if (this.pep < 0.45) W.tiring?.(this); } if (this.spent && !jumps) { off(1, 0.4); this.to('air', {}); W.say('hop', p, 0.5); return; } /* no strength left: down he goes, and softly he lands */ if (!jumps && u > 0.3 && Math.floor(this.ph / Math.PI) !== was) { W.say('grip', p); W.fx.dust(add(p, [0, 0.9, 0]), 1, [0, 0, 0]); }
    const flat2 = (q) => G.normal(p[0] + up[0] * q, p[2] + up[1] * q, 0.5)[1] > 0.72, done = W.solid.floor(p[0], p[2], p[1]) > G.height(p[0], p[2]) + 0.1; if (done || (n[1] > 0.66 && (y < 0 || flat2(0.5)))) { const q = y > 0.1 && !done ? 3.4 : 0.5; this.v = [up[0] * q, 0, up[1] * q]; this.squat = 0.5; this.to('stand'); this.slack = 0.12; if (y > 0.1) W.say('land', p, 0.3); }
  }
  _sled(dt, c, m) { this.W.peak.ride(this, dt, c, m); }
  _ride(dt, c) { this.W.herd.ride(this, dt, c); }

  // --- The sabre ---------------------------------------------------------------------------------------------------------------
  cut(i, c) { const W = this.W; this.draw(); const foe = W.target(this, c), m = Math.hypot(c.mx, c.mz); if (foe) this.yaw = Math.atan2(foe.p[0] - this.p[0], foe.p[2] - this.p[2]); else if (m > 0.3) this.yaw = Math.atan2(c.mx, c.mz); this.to('cut', { i, id: (this.ids = (this.ids ?? 0) + 1), foe, said: false }); this.spin = 0; }
  _cut(dt, c, m) {
    const W = this.W, o = this.o, C = V.CUTS[o.i], k = this.t / C.time, f = this.fwd; let v = 0; if (k > C.from / C.time - 0.18 && this.t < C.to) { v = C.lunge / (C.to - C.from + 0.06); if (o.foe) { const gap = flat(this.p, o.foe.p) - o.foe.r - 0.85; v = clamp(gap * 9, -1, Math.max(v, 7)); } } this.go(f[0] * v, f[2] * v, 70, dt);
    if (this.t > C.from - 0.05 && !o.said) { o.said = true; W.say('swing', this.p, 0.8 + o.i * 0.12); } if (this.t > C.from && this.t < C.to) W.strike(this, { id: o.id, reach: 2.05, arc: C.round ? 3.2 : 1.25, power: C.power, side: C.side, dir: f });
    if (C.round) this.turning = TAU * step(0.14, 0.72, k); else this.turning = 0; if (this.t > C.to && (c.roll || this.hopWant > 0)) { this.turning = 0; if (this.common(c, m)) return; }
    if (this.t > C.time * 0.74 && this.want > 0 && o.i < 3) { this.want = 0; this.turning = 0; this.cut(o.i + 1, c); return; } if (this.t > C.time * 0.9 && c.guard) { this.turning = 0; this.to('stand'); return; } if (k >= 1) { this.turning = 0; if (c.keep && o.i < 3) { this.to('charge'); W.say('charge', this.p); } else this.to('stand'); }
  }
  _charge(dt, c, m) { this.draw(); const k = clamp(this.t / 0.75); this.go(c.mx * 1.5, c.mz * 1.5, 20, dt); if (c.guard) this.face(this.W.aimAt(this), 10, dt); else if (m > 0.2) this.face(Math.atan2(c.mx, c.mz), 6, dt); if (k >= 1 && !this.o.full) { this.o.full = true; this.W.say('full', this.p); this.W.fx.ring(this.body.grip, this.tint, 0.9); this.flash = 0.6; } if (Math.random() < dt * 30 * k) this.W.fx.gather(mad(this.blade.from, sub(this.blade.to, this.blade.from), Math.random()), this.tint); if (c.roll || this.hopWant > 0) { if (this.common(c, m)) return; } if (!c.keep) { if (this.o.full) { this.to('whirl', { id: (this.ids = (this.ids ?? 0) + 1) }); this.W.say('whirl', this.p); } else this.to('stand'); } }
  _whirl(dt, c) { const W = this.W, k = this.t / 0.7; this.draw(); this.turning = TAU * 2 * (1 - (1 - clamp(k / 0.86)) ** 1.7); this.go(c.mx * 3, c.mz * 3, 30, dt); const n = Math.floor(k * 2.4); W.strike(this, { id: this.o.id + n * 0.25, reach: 3.1, arc: 3.2, power: 2, side: 1, dir: this.fwd }); if (!this.o.ring) { this.o.ring = true; W.fx.wave(add(this.p, [0, 0.5, 0]), this.tint, 3.4); W.cam.shake(0.25); } if (k >= 1) { this.turning = 0; this.to('stand'); } }
  _plunge(dt, c, m, floor) { const W = this.W, f = this.fwd; if (!this.o.down) { this.v[1] -= 16 * dt; if (this.t > 0.2) { this.o.down = true; this.v[1] = -15; this.v[0] = f[0] * 4; this.v[2] = f[2] * 4; const foe = W.target(this, c); if (foe) { const d = sub(foe.p, this.p), n = Math.hypot(d[0], d[2]) || 1, s = clamp(n * 3.4, 0, 9); this.v[0] = (d[0] / n) * s; this.v[2] = (d[2] / n) * s; this.yaw = Math.atan2(d[0], d[2]); } } return; }
    if (!this.o.done) { if (this.p[1] <= floor + 0.05) { this.o.done = 0.0001; this.p[1] = floor; this.v = [0, 0, 0]; this.air = 0; W.strike(this, { id: (this.ids = (this.ids ?? 0) + 1), reach: 2.9, arc: 3.2, power: 2.5, side: 0, dir: f, slam: true }); W.say('slam', this.p); W.fx.wave(add(this.p, [0, 0.12, 0]), this.tint, 3.2); W.fx.dust(this.p, 18, [0, 0, 0]); W.cam.shake(0.5); } return; }
    this.o.done += dt; this.go(0, 0, 40, dt); if (this.o.done > 0.3) { this.to('stand'); this.squat = 0.3; } }
  /** Time stands almost still, and he does not. */
  rush(foe) { this.draw(); this.to('flurry', { foe, n: 0 }); this.W.say('rush', this.p); }
  _flurry(dt) { const W = this.W, o = this.o, d = sub(o.foe.p, this.p), n = Math.hypot(d[0], d[2]) || 1; this.yaw = Math.atan2(d[0], d[2]); const gap = n - o.foe.r - 0.75; if (!o.near) { this.v[0] = (d[0] / n) * 22; this.v[2] = (d[2] / n) * 22; this.v[1] = 0; if (gap < 0.25 || this.t > 0.5) { o.near = true; this.t = 0; } return; } this.v[0] = this.v[2] = 0; const k = this.t / 0.17; this.cuts = k; if (k >= o.n + 0.5) { o.n++; W.strike(this, { id: (this.ids = (this.ids ?? 0) + 1), reach: 2.6, arc: 1.6, power: o.n >= 7 ? 2.5 : 0.8, side: o.n % 2 ? 1 : -1, dir: this.fwd, rush: true }); W.say('swing', this.p, 1.1 + o.n * 0.04); } if (o.n >= 7 || o.foe.gone) { this.to('stand'); this.safe = 0.5; W.rushed?.(); } }
  _parry(dt, c, m) { this.go(0, 0, 30, dt); if (this.t > 0.22 && this.want > 0) { this.want = 0; this.cut(0, c); } else if (this.t > 0.42) this.to('stand'); }
  _caught(dt, c, m) { this.go(0, 0, 18, dt); if (this.t > 0.2) this.to('stand'); }

  // --- Being hit -----------------------------------------------------------------------------------------------------------------
  /** Somebody hits him. Returns what became of it: 'missed', 'parried', 'blocked' or 'hurt'. */
  struck(foe, { hurt = 2, push = 5, heavy = false }) {
    const W = this.W, d = sub(this.p, foe.p), n = Math.hypot(d[0], d[2]) || 1, k = [d[0] / n, 0, d[2] / n], f = this.fwd, front = -(k[0] * f[0] + k[2] * f[2]); if (this.dodging) { W.chance(foe); return 'missed'; } if (!this.open) return 'missed';
    if (this.guardAge < 9 && front > 0.1 && ['stand', 'caught', 'parry'].includes(this.state)) { const at = mad(add(this.p, [0, 0.75, 0]), f, 0.5); if (this.guardAge < 0.24) { this.to('parry'); this.safe = 0.5; W.fx.clash(at, this.tint, 26); W.say('parry', at); W.slow(0.12, 0.34); W.cam.shake(0.3); this.flash = 0.5; return 'parried'; } this.to('caught'); this.v[0] = k[0] * push * (heavy ? 1.5 : 0.9); this.v[2] = k[2] * push * (heavy ? 1.5 : 0.9); W.fx.clash(at, this.tint, 12); W.say('block', at); W.cam.shake(0.16); W.buzz(0.3, 90); return 'blocked'; }
    this.hp = Math.max(0, this.hp - hurt); this.turning = 0; this.spin = 0; this.safe = this.blink = 1.25; this.v = [k[0] * push, heavy ? 4.6 : 2.4, k[2] * push]; this.yaw = Math.atan2(-k[0], -k[2]); W.say('ouch', this.p); W.fx.stars(add(this.p, [0, 1, 0]), 8); W.cam.shake(0.42); W.buzz(0.8, 160); W.hurt?.(); if (this.hp <= 0) { this.to('down'); W.slow(0.25, 0.7); } else this.to('hurt', { heavy }); return 'hurt';
  }
  _hurt(dt, c, m, floor) { this.v[1] -= FALLING * dt; if (this.p[1] <= floor + 0.02 && this.v[1] < 0) { this.v[1] = 0; this.go(0, 0, 22, dt); } if (this.t > (this.o.heavy ? 0.62 : 0.42)) this.to(this.p[1] > floor + 0.3 ? 'air' : 'stand', {}); }
  _down(dt, c, m, floor) { this.v[1] -= FALLING * dt; if (this.p[1] <= floor + 0.02 && this.v[1] < 0) { this.v[1] = 0; this.go(0, 0, 14, dt); } }

  // --- From wishes to places ---------------------------------------------------------------------------------------------------------
  move(dt) {
    const p = this.p, W = this.W, was = [...p]; if (this.state === 'scene' || this.state === 'rest' || this.state === 'wake') { if (!this.o.fly) p[1] = W.solid.floor(p[0], p[2], p[1] + 1); return; } if (this.state === 'sled' || this.state === 'ride') return;
    p[0] += this.v[0] * dt; p[2] += this.v[2] * dt; p[1] += this.v[1] * dt; W.solid.push(p, 0.3); for (const f of W.foes) if (!f.gone && !f.soft && this.state !== 'flurry') { const d = flat(p, f.p), m = f.r + 0.28; if (d < m && d > 1e-3 && p[1] < f.p[1] + f.tall) { p[0] = f.p[0] + ((p[0] - f.p[0]) / d) * m; p[2] = f.p[2] + ((p[2] - f.p[2]) / d) * m; } }
    if (FLYING.includes(this.state)) this.bump(was, dt); W.fence(p, was); const h = W.solid.floor(p[0], p[2], p[1]), top = Math.max(h, W.ground.over(...p) - 1.75); if (p[1] > top) { p[1] = top; this.v[1] = Math.min(0, this.v[1]); } const walks = !['air', 'soar', 'glide', 'launch', 'hop', 'flip', 'plunge', 'hurt', 'down', 'swim'].includes(this.state); this.floor = h; if (this.state === 'climb') p[1] = h > p[1] + 0.6 ? p[1] + 9 * dt : damp(p[1], h, 40, dt); else if (walks) { if (p[1] - h < 0.4) p[1] = p[1] < h ? damp(p[1], h, 30, dt) : Math.max(h, p[1] - 9 * dt); else if (p[1] > h) { this.turning = 0; if (this.state !== 'flurry') this.to('air', {}); } if (p[1] < h - 0.25) p[1] = h - 0.25; } else if (p[1] < h && this.state !== 'swim') p[1] = h;
    const s = this.solidLift ?? 0; this.solidLift = damp(s, p[1] - W.ground.height(p[0], p[2]) > 0.06 && walks ? 1 : 0, 12, dt);
  }
  /** Nobody flies through a wall, nor up along it just by pushing. */
  bump(was, dt) { const { p, v, W } = this, G = W.ground, h = G.heightAt(p[0], was[1] + 0.3, p[2]), far = Math.hypot(p[0] - was[0], p[2] - was[2]); if (p[1] > h || far < 1e-4 || (h - G.heightAt(was[0], was[1] + 0.3, was[2])) / far < 1.3) return; const n = G.normal(p[0], p[2], 0.6), k = Math.hypot(n[0], n[2]) || 1, a = -(v[0] * n[0] + v[2] * n[2]) / k; if (a <= 0) return; v[0] += (n[0] / k) * a; v[2] += (n[2] / k) * a; p[0] += (n[0] / k) * a * dt; p[2] += (n[2] / k) * a * dt; }
  /** Picks the pose that goes with it all, and moves towards it. */
  dress(dt, c, m) {
    const W = this.W, t = this.clock, a = this.armed; let q, k = 16; switch (this.state) {
      case 'stand': { const u = Math.hypot(this.v[0], this.v[2]); this.squat = damp(this.squat ?? 0, 0, 9, dt); this.still = u > 0.25 || a ? 0 : (this.still ?? 0) + dt; if (c.guard) { q = u > 0.3 ? V.circle(this.ph, this.dir ?? [0, 1], u, true) : V.guard(t); k = 24; } else if (u > 0.3) { q = V.gait(this.ph, this.dir ?? [0, 1], u, a, this.lean); k = 26; } else { q = a ? V.ready(t) : this.chill > 0.3 ? blend(V.idle(t), V.shiver(t), step(0.3, 0.6, this.chill)) : this.still > 7 ? V.proud(t) : V.idle(t); k = 10; } if (this.slip > 0.12) q = { ...V.fall(t, a), spine: [-10, 0, 0] }; if (this.squat > 0.03) q = blend(q, V.land(1), this.squat); break; }
      case 'air': q = this.o.flip && this.t < 0.4 ? V.roll(0.15 + this.t, a) : this.v[1] > 1 ? V.rise(clamp(this.v[1] / 7), a) : V.fall(t, a); k = this.o.flip ? 26 : 14; break; case 'launch': q = this.o.up ? (this.kind.jet ? V.rocket(t, a) : this.t - this.o.up < 0.4 ? V.roll(0.15 + this.t - this.o.up, a) : V.glide(t, 0, 0)) : V.breath(a); k = this.o.up ? 20 : 26; break; case 'glide': q = V.glide(t, this.lean * 2.3, this.o.dive ?? 0); k = 10; break; case 'soar': q = V.soar(t, this.lean * 1.6); k = 8; break; case 'swim': q = V.swim(this.ph, clamp(Math.hypot(this.v[0], this.v[2]) / 2.5)); k = 8; break;
      case 'roll': q = V.roll(clamp(this.t / 0.5), a); k = 40; break; case 'flip': q = V.flip(clamp(this.t / 0.6), a); k = 34; break; case 'hop': q = V.hop(clamp(this.t / 0.42), this.o.s, a); k = 34; break;
      case 'cut': { const C = V.CUTS[this.o.i]; q = V.clip(C.keys, clamp(this.t / C.time)); k = 48; break; } case 'charge': q = V.charge(t, clamp(this.t / 0.75)); k = 20; break; case 'whirl': q = V.whirl; k = 40; break; case 'plunge': q = V.plunge(this.o.done ? 1 : this.o.down ? 0.99 : clamp(this.t / 0.9)); k = 40; break; case 'flurry': q = V.flurry(this.o.near ? this.cuts ?? 0 : 0); k = 60; break;
      case 'climb': q = V.climb(this.ph, this.hand ?? 0, this.o.leap > 0 ? this.o.leap / 0.34 : 0, t); k = 22; break; case 'sled': q = V.sledge(t, this.lean, this.o.duck ?? 0, !!this.o.lead); k = 14; break; case 'ride': { const d = this.o.deer; q = V.astride(t, d.state === 'buck' ? Math.sin(d.t * 9.5) : d.on ? Math.sin(d.ph * TAU + 0.9) * step(0.5, 9, d.u) : 0, step(7, 13, d.u), (this.patT ?? 0) > 0, !!this.o.lead); k = 16; break; } case 'push': q = V.push(clamp(this.t / 0.56)); k = 44; break; case 'parry': q = V.parry(clamp(this.t / 0.42)); k = 50; break; case 'caught': q = V.caught(1 - clamp(this.t / 0.2)); k = 50; break; case 'hurt': q = V.ouch(clamp(this.t / 0.5)); k = 30; break; case 'down': q = V.flat(1); k = 9; break; default: q = this.o.pose?.(t, this.t) ?? V.idle(t); k = this.o.k ?? 8; }
    if (this.look && !this.busy) q = { ...q, head: [q.head[0] + this.look[1], q.head[1] + this.look[0], q.head[2]] }; if (this.safe > 0 && this.state !== 'hurt' && this.state !== 'down') q.face = [Math.min(q.face[0], 1), q.face[1], q.face[2]];
    const blink = (t * 0.37) % 1 < 0.035 && q.face[0] > 0.6; this.pose = blend(this.pose, q, 1 - Math.exp(-k * dt)); const pose = { ...this.pose }; if (blink) pose.face = [0.08, pose.face[1], pose.face[2]]; if (this.spin) pose.tip = [pose.tip[0] + this.spin, pose.tip[1], pose.tip[2]];
    // Feet find the ground, each for itself
    if (['stand', 'cut', 'scene', 'push'].includes(this.state)) { const f = this.fwd, h = [[1, 'footL'], [-1, 'footR']].map(([s, n]) => { const q0 = pose[n], x = this.body.spec.hip[0] * s + q0[0], z = q0[2], X = this.p[0] + f[2] * x + f[0] * z, Z = this.p[2] - f[0] * x + f[2] * z; return clamp(W.solid.floor(X, Z, this.p[1]) - this.p[1], -0.3, 0.3); }); this.feet ??= [0, 0]; this.feet = this.feet.map((v, i) => damp(v, h[i], 18, dt)); pose.footL = [pose.footL[0], pose.footL[1] + this.feet[0], ...pose.footL.slice(2)]; pose.footR = [pose.footR[0], pose.footR[1] + this.feet[1], ...pose.footR.slice(2)]; pose.at = [pose.at[0], pose.at[1] + Math.min(0, ...this.feet) * 0.85, pose.at[2]]; }
    let at = this.p, lean = null; if (this.state === 'climb') { const n = this.wall, k = Math.hypot(n[0], n[2]) || 1, up = [(-n[0] / k) * n[1], k, (-n[2] / k) * n[1]], w = this.body.spec.hips[1]; lean = this.tilt = qnlerp(this.tilt ?? [0, 0, 0, 1], qfrom([0, 1, 0], norm(up)), 1 - Math.exp(-14 * dt)); at = add(mad(mad(this.p, up, w), n, 0.16), [0, -w, 0]); } else if (this.state === 'sled') { lean = this.tilt = this.o.sled.q0 ?? [0, 0, 0, 1]; const w = this.body.spec.hips[1]; at = add(add(this.p, qrot(lean, [0, w + 0.24, 0])), [0, -w, 0]); } else if (this.state === 'ride') { lean = this.tilt = this.o.deer.q0; const w = this.body.spec.hips[1]; at = add(add(this.p, qrot(lean, [0, w, 0])), [0, -w, 0]); } else this.tilt = null;
    this.body.solve(pose, { p: at, yaw: this.yaw + (this.turning ?? 0), lean }); this.body.dangle(dt); this.shown = pose; this.wing = this.kind.jet ? 0 : clamp(this.wing + (this.state === 'glide' || (this.state === 'launch' && this.o.up && this.t - this.o.up > 0.55) ? dt * 4.5 : -dt * 6)); this.corners = this.wing > 0.01 ? this.sew(this.wing).corners : null;
    const g = this.body.grip, e = this.body.edge; this.blade.from = mad(g, e, 0.1); this.blade.to = mad(g, e, 0.1 + 0.98 * this.lit); this.hilt = qfrom([0, 1, 0], e);
    // The light the sabre leaves in the air
    const swings = (this.state === 'cut' && this.t > V.CUTS[this.o.i].from * 0.7 && this.t < V.CUTS[this.o.i].to + 0.1) || this.state === 'whirl' || this.state === 'flurry' || (this.state === 'plunge' && this.o.down && !this.o.done) || (this.state === 'parry' && this.t < 0.2); this.trail.push({ a: this.blade.from, b: this.blade.to, age: 0, on: swings }); for (const q2 of this.trail) q2.age += dt; while (this.trail.length && (this.trail[0].age > 0.17 || this.trail.length > 60)) this.trail.shift();
  }
  sew(open) { this.cloth ??= new Cloth(this.mesh); this.cloth.sew(this.body, open, this.clock, this.sail ?? 11); return this.cloth; }
  ribbon() { return ribbon(this); }
  get sheet() { return this.wing > 0.01 ? this.cloth : null; }
}
/** The trail of a blade as a strip of triangles, rounded off between one picture and the next. */
export function ribbon({ trail: T, strip: o, tint }) {
  let n = 0; const put = (p, v, a) => { o[n++] = p[0]; o[n++] = p[1]; o[n++] = p[2]; o[n++] = v; o[n++] = a; o[n++] = 0; }, at = (i, r, t) => [0, 1, 2].map((c) => { const p0 = T[Math.max(0, i - 1)][r][c], p1 = T[i][r][c], p2 = T[Math.min(T.length - 1, i + 1)][r][c], p3 = T[Math.min(T.length - 1, i + 2)][r][c]; return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); });
  for (let i = 0; i < T.length - 1; i++) { if (!T[i].on && !T[i + 1].on && !(T[i - 1]?.on)) continue; const cuts = T.length > 24 ? 2 : 4; for (let s = 0; s < cuts; s++) { if (n > 250 * 6) break; const t = s / cuts, age = lerp(T[i].age, T[i + 1].age, t), a = (T[i].on ? 1 : 0) * clamp(1 - age / 0.17); put(at(i, 'a', t), 0, a); put(at(i, 'b', t), 1, a); } } return { n: n / 6, data: o, c: tint };
}
