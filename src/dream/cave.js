// Under the mountain: somebody who has been away for too long, a light that pushes,
// and three round rocks that open the other way out.
import { GLOWS } from './place.js';
import { MOUTH, HOME, HALL, GATE, OUT, wall, desert } from './hollow.js';
import { Bones, EASE, blend } from './rig.js';
import { BODY } from './spec.js';
import * as V from './moves.js';
import { clamp, lerp, step, damp, dampAngle, turn, add, sub, mul, mad, mix3, norm, flat, qaxis, qmul, qeuler, qfrom } from './math.js';

const { sin, cos, abs, max, min, hypot, atan2, PI, exp } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R();
/** The colour of the push, and of her fire. */
export const BLUE = [0.22, 0.72, 1], DUSK = [[0.42, 0.66, 1], [0.3, 0.16, 1]];
const WHITE = [0.85, 0.96, 1], FIRE = [-151.6, 150.4], LOG = [-153.3, 151.85], TALLY = [-158.4, 151.6], CORK = [-149.7, 160.3], WAY = [[-148.5, 163.5], [-145, 167.2], [-140, 170], [-133.5, 170.4]];
const PLATES = [[-129.5, 165.8], [-120.6, 169.4], [-124.5, 178.2]], ROCKS = [[-131.2, 176.6], [-123.8, 173.4]], THIRD = [-133.5, 170.4], SIZE = 1.15, CORKED = 2.3;
/** Out through the door, seen from the hall. */
const AWAY = (() => { const x = GATE[0] - HALL[0], z = GATE[1] - HALL[1], n = hypot(x, z); return [x / n, 0, z / n]; })();
const SHINE = { crystal: [0.5, 1.5, 2.7], shroom: [1.5, 0.6, 2.6], lantern: [2.9, 1.2, 1.0] };
const plum = (s, o) => [s, { who: 'plum', ...o }], stranger = (s, o) => [s, { who: 'stranger', ...o }];

/** Plum, after a hundred winters. Walks by herself when nobody tells her what to do. */
export class Elder {
  constructor(W, [x, z], yaw) { Object.assign(this, { W, yaw, body: new Bones(BODY.plum), pose: { ...EASE }, clock: 0, age: 0, ph: 0, u: 0, lit: 0, light: 0, spin: 0, squat: 0, tint: [0.1, 0.78, 1], crumbs: [], how: null, k: 8, blade: { from: [0, 0, 0], to: [0, 0, 0] } }); this.p = [x, W.ground.heightAt(x, 5, z), z]; }
  get fwd() { return [sin(this.yaw), 0, cos(this.yaw)]; }
  /** pose: (clock, age) => a pose; nothing: she looks after herself again. */
  play(pose, k = 8) { this.how = pose; this.k = k; this.age = 0; }
  /** Head over heels to another place. */
  leap(to, high, time, turns = -1) { this.jump = { a: [...this.p], b: [to[0], this.W.ground.heightAt(to[0], this.p[1] + 1, to[1]), to[1]], t: 0, high, time, turns }; this.W.say('hop', this.p); this.W.fx.dust(this.p, 8, [0, 0, 0]); }
  look(at) { this.yaw = atan2(at[0] - this.p[0], at[2] - this.p[2]); }
  step(dt) {
    const { W } = this, h = W.hero; this.clock += dt; this.age += dt; this.lit = clamp(this.lit + (this.light ? dt * 7 : -dt * 4)); this.squat = damp(this.squat, 0, 7, dt); let q, k = this.k;
    if (this.jump) { const J = this.jump, t = (J.t += dt) / J.time, u = clamp(t); this.p = mix3(J.a, J.b, u); this.p[1] += 4 * J.high * u * (1 - u); this.spin = 360 * J.turns * step(0.1, 0.92, u); q = V.flip(u, this.light); k = 34; if (t >= 1) { this.jump = null; this.spin = 0; this.squat = 0.8; W.say('land', this.p, 0.7); W.fx.dust(this.p, 9, [0, 0, 0]); } }
    else if (this.how) q = this.how(this.clock, this.age); else { const d = this.follow(dt), v = this.u; q = v > 0.3 ? V.gait(this.ph, [0, 1], v, false) : V.idle(this.clock); k = v > 0.3 ? 26 : 9; if (d > 0) this.yaw = dampAngle(this.yaw, atan2(h.p[0] - this.p[0], h.p[2] - this.p[2]), 5, dt); }
    if (!this.jump) { this.p[1] = W.ground.heightAt(this.p[0], this.p[1] + 0.5, this.p[2]); if (this.squat > 0.03) q = blend(q, V.land(1), this.squat); }
    const L = W.line, says = L && ['plum', 'stranger'].includes(L.who) && L.t < L.s.length / 46, face = [...q.face]; if (says) face[2] = 0.35 + 0.5 * abs(sin(this.clock * 15)); if ((this.clock * 0.31) % 1 < 0.03 && face[0] > 0.6) face[0] = 0.08; this.pose = blend(this.pose, { ...q, face }, 1 - exp(-k * dt)); const pose = { ...this.pose }; if (this.spin) pose.tip = [pose.tip[0] + this.spin, pose.tip[1], pose.tip[2]];
    this.body.solve(pose, { p: this.p, yaw: this.yaw }); this.body.dangle(dt); const g = this.body.grip, e = this.body.edge; this.blade.from = mad(g, e, 0.1); this.blade.to = mad(g, e, 0.1 + 0.98 * this.lit); this.hilt = qfrom([0, 1, 0], e);
  }
  /** Always the way Santa went, never too close. Returns how long she has been standing. */
  follow(dt) {
    const { W } = this, h = W.hero, C = this.crumbs, d = flat(h.p, this.p), room = W.cave.hall(h.p) && W.cave.hall(this.p) ? 7.5 : 3; if (this.with && W.cave.in && h.p[1] - W.ground.heightAt(...h.p) < 0.6 && (!C.length || flat(C.at(-1), h.p) > 0.7)) C.push([...h.p]); while (C.length && flat(C[0], this.p) < 0.6) C.shift();
    let v = 0; if (this.with && W.cave.in && C.length && d > room * (this.u > 0.3 ? 0.75 : 1)) { v = clamp(2.2 + (d - room) * 1.1, 2.2, 6.2); if (d > 18 && C.length > 8) { this.p = [...C.at(-8)]; C.splice(0, C.length - 7); } }
    this.u = damp(this.u, v, 9, dt); if (this.u > 0.1 && C.length) { this.yaw = dampAngle(this.yaw, atan2(C[0][0] - this.p[0], C[0][2] - this.p[2]), 10, dt); const f = this.fwd, was = Math.floor(this.ph / PI); this.p = mad(this.p, f, this.u * dt); this.ph += dt * (4.2 + this.u * 1.72); if (Math.floor(this.ph / PI) !== was) W.say('step', this.p, clamp(this.u / 9)); }
    const E = W.cam.eye, x = E[0] - h.p[0], z = E[2] - h.p[2], n = hypot(x, z); if (this.with && !W.scene && n > 0.5) { const q = [this.p[0] - h.p[0], this.p[2] - h.p[2]], along = (q[0] * x + q[1] * z) / n, s = (q[0] * z - q[1] * x) / n; if (along > 0.2 && along < n + 1 && abs(s) < 1.25) { const k = (1.25 - abs(s)) * 3.2, g = (s < 0 ? -1 : 1) * k * dt; this.p[0] += (z / n) * g; this.p[2] -= (x / n) * g; if (this.u < 0.5) { this.ph += dt * 6; this.u = max(this.u, 0.45); } } } // never between Santa and whoever is watching
    for (const b of W.cave.balls) { const n = flat(this.p, b.p), m = b.r + 0.32; if (n < m && n > 1e-3) { this.p[0] = b.p[0] + ((this.p[0] - b.p[0]) / n) * m; this.p[2] = b.p[2] + ((this.p[2] - b.p[2]) / n) * m; } } W.cave.walls(this.p); this.still = this.u < 0.3 ? (this.still ?? 0) + dt : 0; return this.still;
  }
}

export class Cave {
  constructor(W) {
    this.W = W; this.stage = W.mem.cave ?? 0; this.t = 0; this.door = this.stage > 1 ? 1 : 0; this.plates = PLATES.map(([x, z]) => ({ p: [x, this.floor(x, z) + 0.12, z], on: null, lit: 0 })); this.balls = ROCKS.map((q) => this.rock(q, SIZE));
    this.glows = GLOWS.map(([x, z, k, s]) => ({ p: [x, this.floor(x, z), z], k, s })); this.fire = [FIRE[0], this.floor(...FIRE), FIRE[1]]; this.balls.push(this.stage ? this.rock(THIRD, SIZE) : Object.assign(this.rock(CORK, CORKED), { cork: true })); this.slab = [-2.8, -1.4, 0, 1.4, 2.8].map((o) => [GATE[0] + AWAY[2] * o, GATE[1] - AWAY[0] * o, 0.75, 99]);
    if (this.stage > 1) for (const [i, b] of this.balls.entries()) this.rest(b, this.plates[i], true); else this.plum = new Elder(W, LOG, atan2(FIRE[0] - LOG[0], FIRE[1] - LOG[1])); this.plum?.play((t) => V.perch(t, 0.08), 6); this.solids();
  }
  /** Is whoever is meant just now inside the mountain, and how dark is it for them? */
  get in() { return this.W.me.inside; }
  get dark() { return this.W.me.dark; }
  floor(x, z) { return this.W.ground.heightAt(x, 5, z); }
  rock([x, z], r) { const y = this.floor(x, z) + r; return { p: [x, y, z], v: [0, 0, 0], q: qeuler(x * 40, z * 30, 0), r, lit: 0, c: [x, z, r, r > 2 ? 99 : y + r * 0.8] }; }
  solids() { this.W.solid.extra = [...this.balls.map((b) => b.c), ...(this.door < 0.6 ? this.slab : [])]; }
  hall(p) { return hypot(p[0] - HALL[0], p[2] - HALL[1]) < HALL[2] + 0.5; }
  /** Nobody walks through rock. */
  walls(p, r = 0.5) { for (let i = 0; i < 3; i++) { const d = wall(p[0], p[2]) + r; if (d < 0) return; const e = 0.35, a = wall(p[0] + e, p[2]) - wall(p[0] - e, p[2]), b = wall(p[0], p[2] + e) - wall(p[0], p[2] - e), n = hypot(a, b) || 1; p[0] -= (a / n) * min(d, 0.6); p[2] -= (b / n) * min(d, 0.6); } }

  // --- The push ---------------------------------------------------------------------------------------------------------------------
  /** The rock somebody means when he stretches out his hands. */
  meant(h, way) { let best = null, s = 1.15; if (!this.near) return null; for (const b of this.balls) { if (b.on || b.path) continue; const n = flat(b.p, h.p) - b.r, a = abs(turn(atan2(b.p[0] - h.p[0], b.p[2] - h.p[2]) - way)); if (n < 8 && a + n * 0.05 < s) { s = a + n * 0.05; best = b; } } return best; }
  push(h) {
    if (!this.near) return; const f = h.fwd; for (const b of this.balls) {
      if (b.on || b.path) continue; const d = [b.p[0] - h.p[0], 0, b.p[2] - h.p[2]], n = hypot(d[0], d[2]) || 1, gap = n - b.r; if (gap > 8.5 || abs(b.p[1] - h.p[1]) > 4.5 || abs(turn(atan2(d[0], d[2]) - h.yaw)) > 0.5 + 0.7 / max(gap, 0.6)) continue; b.lit = 1; this.W.fx.ring(mad(b.p, norm(d), -b.r), BLUE, 1.6); if (b.cork) { this.uncork(b); continue; }
      let k = norm(add(mul(d, 1 / n), mul(f, 0.5))), v = 8.8 - 0.35 * max(0, gap - 2), best = 0.62; const w = atan2(k[0], k[2]); for (const q of this.plates) { if (q.on) continue; const e = [q.p[0] - b.p[0], 0, q.p[2] - b.p[2]], m = hypot(e[0], e[2]), a = abs(turn(atan2(e[0], e[2]) - w)); if (a + m * 0.012 < best) { best = a + m * 0.012; k = [e[0] / m, 0, e[2] / m]; v = clamp(2.4 + m * 0.56, 3.4, 11); } } // a little help: who aims at a plate shall hit it
      b.v = mul(k, v);
    }
  }
  uncork(b) { const W = this.W; b.cork = false; b.path = 0; b.speed = 0.5; W.say('thud', b.p, 1, 0.6); W.say('grind', b.p); W.shake(0.4, b.p); W.fx.dust(add(b.p, [0, -b.r, 0]), 26, [0, 0, 0]); this.plum?.crumbs.splice(0); W.task = null; W.queue = W.queue.filter((q) => q.who !== 'plum'); W.tell(...plum('HA! JUST LIKE THAT! AND THERE IT ROLLS...', { hold: 1 })); }
  rest(b, q, quiet) { b.on = q; q.on = b; b.v = [0, 0, 0]; b.p = [q.p[0], q.p[1] + 0.12 + b.r, q.p[2]]; b.c[0] = b.p[0]; b.c[1] = b.p[2]; if (quiet) { q.lit = 1; return; } const W = this.W, n = this.plates.filter((o) => o.on).length; W.say('bell', q.p, 0.8, [0.84, 1, 1.26][n - 1]); W.say('thud', q.p, 0.8, 0.7); W.fx.ring(q.p, BLUE, 2); W.fx.wave(q.p, BLUE, 4); W.fx.rise(q.p, WHITE, 18, 1.3); W.shake(0.2, q.p); W.buzz(0.5, 140); if (n < 3) W.tell(...plum(n === 1 ? 'ONE! THE DOOR IS LISTENING.' : 'TWO! ONLY ONE LEFT!', { hold: 0.8 })); else W.act(this.opening()); }
  roll(b, dt) {
    const W = this.W, was = [...b.p]; b.lit = max(0, b.lit - dt * 0.7);
    if (b.path !== undefined && b.path !== null) { // the big one goes its own way, and loses its crust where the hall begins
      const to = WAY[b.path]; b.speed = min(8.5, b.speed + dt * 5); const d = [to[0] - b.p[0], 0, to[1] - b.p[2]], n = hypot(d[0], d[2]), s = min(n, b.speed * dt); b.p = mad(b.p, d, s / (n || 1)); b.p[1] = this.floor(b.p[0], b.p[2]) + b.r; if (R() < dt * 30) W.fx.dust([b.p[0], b.p[1] - b.r, b.p[2]], 2, [0, 0, 0]); if (b.path > 1) b.r = max(SIZE, b.r - dt * 2.6); if (n < 0.4 && ++b.path >= WAY.length) { b.path = null; b.r = SIZE; b.v = mul(norm(d), 2.4); W.say('slam', b.p, 0.8); W.fx.poof(b.p, 1.5); W.shake(0.3, b.p); } else if (b.path === 3 && !b.bare) { b.bare = true; W.say('slam', b.p); W.say('thud', b.p); W.fx.poof(b.p, 2.2); W.fx.dust(b.p, 30, [0, 0, 0]); }
      this.turned(b, was); return;
    }
    const n = hypot(b.v[0], b.v[2]); if (b.on || b.cork || (n < 0.02 && !b.awake)) return; b.awake = true;
    const steps = clamp(Math.ceil((n * dt) / 0.2), 1, 6), t = dt / steps; for (let i = 0; i < steps; i++) {
      const free = this.plates.reduce((a, q) => (q.on || (a && flat(a.p, b.p) < flat(q.p, b.p)) ? a : q), null), e = free ? flat(free.p, b.p) : 9, v = hypot(b.v[0], b.v[2]); let ax = 0, az = 0, slow = 0.5;
      if (e < 1.6 && v < 6.5) { ax = (free.p[0] - b.p[0]) * 15; az = (free.p[2] - b.p[2]) * 15; slow = 4.6; if (e < 0.16 && v < 0.9) { this.rest(b, free); this.turned(b, was); return; } } else { const x = HALL[0] - b.p[0], z = HALL[1] - b.p[2], m = hypot(x, z), q = max(0, m - 7.4) * 1.5; ax = (x / (m || 1)) * q; az = (z / (m || 1)) * q; if (v < 0.25 && q < 0.5) slow = 4; } // the floor is a shallow bowl
      const f = exp(-slow * t); b.v[0] = (b.v[0] + ax * t) * f; b.v[2] = (b.v[2] + az * t) * f; b.p[0] += b.v[0] * t; b.p[2] += b.v[2] * t;
      const hit = (x, z, far, back = 0.55) => { b.p[0] += x * far; b.p[2] += z * far; const s = b.v[0] * x + b.v[2] * z; if (s < 0) { b.v[0] -= x * s * (1 + back); b.v[2] -= z * s * (1 + back); if (s < -1.4) { W.say('thud', b.p, clamp(-s / 8), 0.8); W.shake(clamp(-s / 40, 0, 0.16), b.p); } } return s; };
      const d = wall(b.p[0], b.p[2]) + b.r + 0.25; if (d > 0) { const g = 0.4, a = wall(b.p[0] - g, b.p[2]) - wall(b.p[0] + g, b.p[2]), c = wall(b.p[0], b.p[2] - g) - wall(b.p[0], b.p[2] + g), m = hypot(a, c) || 1; hit(a / m, c / m, min(d, 0.5)); }
      for (const [x, z, r] of W.solid.at(b.p[0], b.p[2])) { if (x === b.c[0] && z === b.c[1]) continue; const m = hypot(b.p[0] - x, b.p[2] - z), o = m - r - b.r; if (o < 0 && m > 1e-3 && !this.balls.some((q) => q !== b && q.c[0] === x && q.c[1] === z)) hit((b.p[0] - x) / m, (b.p[2] - z) / m, -o); }
      for (const o of this.balls) { if (o === b || o.path) continue; const m = flat(o.p, b.p), g = b.r + o.r - m; if (g > 0 && m > 1e-3) { const x = (b.p[0] - o.p[0]) / m, z = (b.p[2] - o.p[2]) / m, s = (b.v[0] - o.v[0]) * x + (b.v[2] - o.v[2]) * z; if (o.on) hit(x, z, g); else { b.p[0] += x * g * 0.5; b.p[2] += z * g * 0.5; o.p[0] -= x * g * 0.5; o.p[2] -= z * g * 0.5; if (s < 0) { b.v[0] -= x * s * 0.9; b.v[2] -= z * s * 0.9; o.v[0] += x * s * 0.9; o.v[2] += z * s * 0.9; W.say('thud', b.p, clamp(-s / 8), 1.1); } } } }
    }
    if (hypot(b.v[0], b.v[2]) < 0.05) b.v = [0, 0, 0]; this.turned(b, was);
  }
  /** A rock that moves has to turn as well. */
  turned(b, was) { const x = b.p[0] - was[0], z = b.p[2] - was[2], n = hypot(x, z); if (n > 1e-4) b.q = qmul(qaxis(z / n, 0, -x / n, n / b.r), b.q); const q = this.plates.reduce((a, o) => min(a, flat(o.p, b.p)), 9), y = this.floor(b.p[0], b.p[2]) + 0.24 * step(1.5, 1.15, q); b.p[1] = lerp(b.p[1], y + b.r, 0.5); b.c[0] = b.p[0]; b.c[1] = b.p[2]; b.c[2] = b.r; b.c[3] = b.path || b.cork ? 99 : b.p[1] + b.r * 0.8; }

  // --- One moment ---------------------------------------------------------------------------------------------------------------------
  step(dt) {
    const W = this.W, { fx } = W; let far = 999, loud = 0, any = false; this.t += dt; W.each((h, p) => { const d = hypot(h.p[0] - MOUTH[0], h.p[2] - MOUTH[1]); far = min(far, d); p.inside = d < 75 && W.ground.under(h.p[0], h.p[1] + 0.5, h.p[2]); any ||= p.inside; p.dark = damp(p.dark, p.inside && d > 4 ? 1 : 0, 2.5, dt); }); this.near = far < 75; if (!this.near) return;
    for (const b of this.balls) { this.roll(b, dt); loud = max(loud, (b.path ? b.speed : hypot(b.v[0], b.v[2])) * W.ears.place(b.p, 30)[0]); } W.ears.loop('roll', clamp(loud / 7) * 0.5, 0.3 + loud * 0.02); for (const q of this.plates) { q.lit = damp(q.lit, q.on ? 1 : 0, 5, dt); if (any && !q.on && R() < dt * 3) fx.rise([q.p[0], q.p[1] + 0.1, q.p[2]], BLUE, 1, 1.1); }
    if (this.moving) { const was = this.door; this.door = min(1, this.door + dt / 2.8); if (R() < dt * 40) fx.dust([GATE[0] + AWAY[2] * rr(-3, 3), this.floor(...GATE), GATE[1] - AWAY[0] * rr(-3, 3)], 2, [0, 0, 0]); if (was < 0.6 && this.door >= 0.6) this.solids(); if (this.door >= 1) { this.moving = false; W.say('boom', [GATE[0], 4, GATE[1]], 0.7); } } else if (W.solid.extra.length !== this.balls.length + (this.door < 0.6 ? 5 : 0)) this.solids();
    for (const g of this.glows) if (R() < dt * 0.9 && W.crew.some((p) => hypot(g.p[0] - p.hero.p[0], g.p[2] - p.hero.p[2]) < 26)) fx.put({ p: add(g.p, [rr(-0.5, 0.5), rr(0.3, 1.4) * g.s, rr(-0.5, 0.5)]), v: [rr(-0.1, 0.1), rr(0.1, 0.35), rr(-0.1, 0.1)], life: rr(1.5, 3.2), s: rr(0.015, 0.035), c: g.k === 'crystal' ? BLUE : g.k === 'shroom' ? [0.8, 0.4, 1] : [1, 0.5, 0.35], k: 0, a: 0.8, in: 0.3 });
    if (this.stage < 2 && !any && far < 46 && R() < dt * 2.4) { const a = this.t * 0.7; fx.put({ p: [MOUTH[0] + rr(-1, 1), MOUTH[3] + rr(0.5, 2.6), MOUTH[1] + rr(-1, 1)], v: [1.1 + 0.4 * sin(a), rr(0.1, 0.5), 1.1 + 0.4 * cos(a)], life: rr(3, 5), s: rr(0.025, 0.06), c: BLUE, k: R() < 0.3 ? 2 : 0, a: 0.9, drag: 0.15, in: 0.3 }); } // some of the light finds its way out
    if (this.door > 0.5 && R() < dt * 26) fx.put({ p: [OUT[0] + rr(-2, 2), OUT[3] + rr(0, 4), OUT[1] + rr(-2, 2)], v: mul(AWAY, rr(-2.6, -0.8)), life: rr(1, 2.6), s: rr(0.02, 0.06), c: WHITE, k: 0, a: 0.8, in: 0.3 }); W.each((h, p) => this.story(dt, h, p)); if (!W.crew.includes(this.guest) || (!this.guest.inside && any)) this.guest = W.crew.find((p) => p.inside) ?? W.lead; W.as(this.guest, () => this.plum?.step(dt)); this.work(any);
  }
  story(dt, h, who) {
    const W = this.W, P = this.plum, calm = !W.busy && !W.fight && !W.leaving && W.stage === 'play' && ['stand', 'air', 'soar', 'roll'].includes(h.state); if (!calm) return; const d = (q) => hypot(h.p[0] - q[0], h.p[2] - q[1]);
    if (!W.line && W.known && W.mem.seen) { if (desert(h.p[0], h.p[2]) > 0.5 && !this.in) W.once('sand', 'SAND! AND SOMEBODY HAS HUNG CHRISTMAS LIGHTS ON THE CACTI...', { hold: 1.2 }); if (this.stage === 0 && !this.in && d([-116, 134.5]) < 9) W.once('hum', 'SHHH... CAN YOU HEAR IT? SOMEBODY IS HUMMING. INSIDE THE MOUNTAIN!', { hold: 1.5 }); if (this.in && this.dark > 0.5) W.once('dark', this.stage < 2 ? 'IT IS DARK IN HERE. STAY CLOSE TO MY LIGHT!' : W.says({ santa: 'IT IS QUIET WITHOUT PLUM. BUT SHE IS HOME NOW!', plum: 'IT IS QUIET IN HERE WITHOUT YOUR HUMMING, PLUM!' }), { hold: 0.8 }); }
    if (P && this.stage === 0 && this.in && d(FIRE) < 8.2) { W.act(this.found()); return; }
    if (P && this.stage === 1 && !P.with && this.in && d([P.p[0], P.p[2]]) < 5) { P.with = true; P.play(null); W.tell(...plum('THERE YOU ARE! ONE NIGHT FOR YOU, A WHOLE WINTER FOR ME.')); W.tell(...plum('THE ROCKS ARE WAITING. COME ON!')); }
    if (this.stage === 1 && P?.with && this.hall(h.p) && !this.taught) { this.taught = true; W.tell(...plum('THREE ROCKS, THREE PLATES. STAND BEHIND A ROCK, AND {force} PUSH!', { hold: 2.5 })); }
    if (this.door > 0.8 && d(OUT) < 3.4) { const late = W.crew.find((q) => q !== who && hypot(q.hero.p[0] - OUT[0], q.hero.p[2] - OUT[1]) > 24); if (late && (this.stay = (this.stay ?? 0) + dt) < 6) W.once('late', 'WAIT A MOMENT! YOUR FRIEND IS STILL OUT THERE.'); else W.act(this.leave()); }
  }
  /** What there is to do in here. */
  work(any) {
    const W = this.W; if (W.show) return; const job = !any || this.stage !== 1 ? null : this.door > 0.5 ? 'OUT INTO THE LIGHT' : this.balls.some((b) => b.cork) ? 'PUSH THE FAT ROCK AWAY' : this.taught ? 'A ROCK ONTO EVERY PLATE' : null; if (job !== this.job) W.task = this.job = job;
  }
  /** Where Ember should lead us, once we are in here. */
  goal() { const P = this.plum, c = this.balls.find((b) => b.cork); if (this.door > 0.5) return { p: [OUT[0], OUT[3], OUT[1]] }; if (!this.in && this.stage < 2) return { p: [-109, 5, 127.5] }; if (this.stage === 0 || !P?.with) return P && { p: P.p }; if (c) return { p: c.p }; const b = this.balls.filter((q) => !q.on).sort((a, q) => flat(a.p, this.W.hero.p) - flat(q.p, this.W.hero.p))[0]; return b && { p: b.p }; }

  // --- The story -----------------------------------------------------------------------------------------------------------------------
  /** Somebody is sitting by a fire, and has been for a very long time. */
  *found() {
    const W = this.W, h = W.hero, { cam, fx } = W, P = this.plum, F = this.fire, go = norm([h.p[0] - F[0], 0, h.p[2] - F[2]]), at = mad(F, go, 5), ease = (t) => V.idle(t); W.filmTo = 1; W.ears.music(null); h.v = [0, 0, 0]; h.turning = h.spin = 0; h.lit = 0; h.wait = 0; h.p = [at[0], this.floor(at[0], at[2]), at[2]]; h.yaw = atan2(-go[0], -go[2]); h.to('scene', { pose: ease, k: 8 });
    const round = (q, a, r, y, up, fov = 0.7, drift = 0.04) => (t) => ({ eye: add(q(), [sin(a() + t * drift) * r, y, cos(a() + t * drift) * r]), to: add(q(), [0, up, 0]), fov }), her = () => P.p, him = () => h.p;
    cam.play(round(her, () => P.yaw + 0.62, 2.35, 0.95, 0.86, 0.74), true); yield* W.talk(stranger('HMM HM HMMM... JINGLE ALL THE... HMMM...', { hold: 0.6 })); yield* W.talk('HELLO? WHO IS THERE?'); P.play((t) => V.perch(t, 1), 20); W.say('notice', P.p, 0.7); yield* W.wait(0.55);
    const B = mad(h.p, norm(sub(P.p, h.p)), 2.5), side = norm([go[2], 0, -go[0]]); cam.play((t) => ({ eye: add(mix3(h.p, B, 0.5), add(mul(side, 5.4 - t * 0.5), [0, 1.3, 0])), to: add(mix3(h.p, B, 0.6), [0, 1.15, 0]), fov: 0.84 }), true); P.light = 1; P.leap([B[0], B[2]], 1.9, 0.95); h.to('scene', { pose: (t, s) => (s < 0.75 ? V.idle(t) : { ...V.ouch(0.6), face: [1.15, 0.9, 0.9] }), k: 14 }); W.say('light', P.p); yield* W.wait(0.95); P.look(h.p); P.play((t) => V.ready(t), 20); cam.shake(0.3); W.say('swing', P.p); yield* W.talk(stranger('HALT! NOT ONE STEP CLOSER, PENGUIN!'));
    cam.play(round(her, () => P.yaw + 0.42, 2.1, 1.0, 1.0, 0.7), true); yield* W.talk(stranger('I HAVE SEEN SIX HUNDRED OF YOU RUN, AND YOU WILL BE NUMBER...')); P.play((t) => ({ ...V.ready(t), head: [-4, 12 + 10 * sin(t * 2), 8], face: [1.1, 0.6, 0.1] }), 9); cam.play(round(him, () => h.yaw - 0.4, 2.2, 1.0, 1.0, 0.7), true); h.to('scene', { pose: (t) => ({ ...V.idle(t), head: [-2, 0, 7 * sin(t * 1.3)], face: [1.1, 0.5, 0.2] }), k: 8 }); yield* W.talk(stranger(W.says({ santa: 'WAIT. THAT BEARD. THAT BELLY. THAT LITTLE ROCKET...', princess: 'WAIT. THAT CROWN. THAT BRAID. THAT LITTLE ROCKET...', plum: 'WAIT. THAT HAT. THOSE EARS. THAT EYE PATCH...' })));
    cam.play(round(her, () => P.yaw - 0.35, 1.9, 1.02, 1.02, 0.66), true); P.light = 0; W.say('dark', P.p); P.play((t) => ({ ...V.idle(t), handL: [0.1, 0.12, 0.26], handR: [-0.1, 0.12, 0.26], elbowL: [1, -0.5, 0], elbowR: [-1, -0.5, 0], face: [1.15, 1, 0.5] }), 10); yield* W.talk(stranger(W.says({ santa: 'SANTA?! IS IT REALLY YOU?', princess: 'PRINCESS?! IS IT REALLY YOU?', plum: 'PLUM?! BUT... THAT IS ME! I AM PLUM!' }))); W.ears.music('hollow'); P.play((t) => V.cheer(t), 10); W.ears.cue('safe'); yield* W.talk(plum(W.says({ santa: 'IT IS ME! PLUM! ONE OF THE FIVE ELVES!', plum: 'TWO OF ME! NOW THIS IS WHAT I CALL A GOOD DREAM!' })));
    const two = (a, r, y) => (t) => { const m = mix3(h.p, P.p, 0.5), q = atan2(side[0], side[2]) + a + t * 0.03; return { eye: add(m, [sin(q) * r, y, cos(q) * r]), to: add(m, [0, 0.85, 0]), fov: 0.78 }; }; cam.play(two(0.35, 4.2, 1.35), true); P.play((t) => V.tale(t), 7); h.to('scene', { pose: (t) => ({ ...V.idle(t), head: [-4, 5 * sin(t * 0.6), 4] }), k: 7 }); yield* W.talk(W.says({ santa: 'PLUM? BUT PLUM IS YOUNG! AND SHE WEARS ROUND GLASSES!', plum: 'TWO PLUMS? I THINK I HAVE TO SIT DOWN...' })); yield* W.talk(plum('I USED TO. THEN I LOOKED INTO THE VIOLET FIRE FOR TOO LONG, AND FELL ASLEEP...'), plum('FOR MY FRIENDS, IT WAS A FEW NIGHTS AGO. IN HERE, EVERY NIGHT IS A WINTER.'));
    const T = [TALLY[0], this.floor(...TALLY), TALLY[1]], n = norm([F[0] - T[0], 0, F[2] - T[2]]); cam.play((t) => ({ eye: add(T, [n[0] * (3.6 - t * 0.2), 1.3, n[2] * (3.6 - t * 0.2)]), to: add(T, [0, 1, 0]), fov: 0.72 }), true); yield* W.talk(plum('ONE LINE FOR EACH OF THEM. A HUNDRED WINTERS!')); cam.play(round(her, () => P.yaw + 0.5, 2.05, 0.98, 0.98, 0.68), true); P.play((t) => V.proud(t), 7); yield* W.talk(plum('I WAS IN THE GREAT SNOWBALL WAR. THE EYE PATCH? THAT WAS A VERY, VERY BIG SNOWBALL.'));
    cam.play(two(-0.3, 4.4, 1.5), true); P.play((t) => V.tale(t), 7); yield* W.talk('AND YOU NEVER FOUND THE WAY HOME?'); yield* W.talk(plum('OH YES. BUT THREE ROCKS HAVE TO OPEN IT, AND MY ARMS ARE TOO OLD FOR THAT.'), plum('YOURS ARE NOT! COME. I WILL TEACH YOU WHAT THE STONES HAVE TAUGHT ME.'));
    // Blue light goes from hand to hand
    P.look(h.p); h.yaw = P.yaw + PI; const mid = () => add(mix3(h.p, P.p, 0.5), [0, 0.95, 0]); cam.play((t) => { const q = atan2(side[0], side[2]) + 0.15 - t * 0.12; return { eye: add(mid(), [sin(q) * (3.5 - t * 0.12), 0.25, cos(q) * (3.5 - t * 0.12)]), to: mid(), fov: 0.72 }; }, true); P.play(() => V.push(0.5), 6); h.to('scene', { pose: () => ({ ...V.push(0.5), face: [0.1, 0.4, 0] }), k: 6 }); W.say('charge', mid(), 1.2, 0.8); this.gift = 0.01;
    yield* W.talk(plum('CLOSE YOUR EYES. BREATHE IN. THINK OF SOMETHING HEAVY...')); for (let t = 0; t < 1.5;) { const d = yield; t += d; this.gift = min(1, t / 1.3); for (let i = 0; i < 3; i++) if (R() < d * 40) { const o = norm([rr(-1, 1), rr(-0.6, 1), rr(-1, 1)]); fx.put({ p: mad(mid(), o, rr(1, 2.2)), v: mul(o, -rr(1, 3)), life: 0.7, s: rr(0.03, 0.07), c: R() < 0.3 ? WHITE : BLUE, k: R() < 0.3 ? 2 : 0 }); } }
    this.gift = 0; W.glare = 1; W.say('force', mid(), 1.2); W.ears.cue('force'); fx.ring(mid(), BLUE, 3); fx.wave(h.p, BLUE, 7); fx.stars(mid(), 26, BLUE); cam.shake(0.5); W.mem.cave = this.stage = 1; W.mem.force = true; for (const p of W.team) p.hands.skilled = true; W.keep(); h.to('scene', { pose: (t, s) => (s < 1.8 ? { ...V.cheer(t), face: [1.1, 1, 1] } : V.idle(t)), k: 9 }); P.play((t, s) => (s < 1.6 ? V.cheer(t) : V.idle(t)), 9); W.news('A NEW POWER: THE PUSH!', { end: 4, low: true }); yield* W.wait(3.2);
    const c = this.balls.find((b) => b.cork); if (c) { cam.play((t) => ({ eye: [c.p[0] + 0.6, this.floor(c.p[0], c.p[2] - 6.5) + 1.7 + t * 0.06, c.p[2] - 6.6 + t * 0.15], to: add(c.p, [0, -0.3, 0]), fov: 0.78 }), true); yield* W.talk(plum('NOW TRY IT ON THAT FAT ROCK. IT HAS BEEN IN MY WAY FOR SEVENTY WINTERS!')); h.yaw = atan2(c.p[0] - h.p[0], c.p[2] - h.p[2]); } h.to('stand'); cam.behind(h); cam.play(null, true); W.filmTo = 0; P.with = true; P.play(null); W.task = 'PUSH THE FAT ROCK AWAY'; W.tell(...plum('{force} PUSH!', { hold: 4 })); W.hint = 1;
  }
  /** All three: the other way out. */
  *opening() {
    const W = this.W, h = W.hero, { cam } = W, P = this.plum, G = [GATE[0], this.floor(...GATE), GATE[1]]; yield* W.wait(0.7); W.task = null; W.filmTo = 1; h.v = [0, 0, 0]; h.turning = h.spin = 0; h.to('scene', { pose: (t) => V.idle(t), k: 8 }); W.ears.music(null); cam.play((t) => ({ eye: add(mad(G, AWAY, -8.2 + t * 0.25), [AWAY[2] * 1.6, 2.3, -AWAY[0] * 1.6]), to: add(G, [0, 1.9, 0]), fov: 0.8 }), true); yield* W.wait(1); W.say('grind', G, 1, 0.6); this.moving = true; cam.shake(0.5); W.buzz(0.6, 400); W.ears.cue('shard'); for (let t = 0, n = 0; t < 3.3;) { const d = yield; t += d; if (t > n + 0.5 && t < 2.8) { n = t; W.say('grind', G, 1, 0.55 + R() * 0.1); cam.shake(0.25); } }
    if (P) { const c = mad(h.p, norm([HALL[0] - h.p[0], 0, HALL[1] - h.p[2]]), 1.9); P.p = [c[0], this.floor(c[0], c[2]), c[2]]; P.crumbs = []; P.look(G); h.yaw = atan2(G[0] - h.p[0], G[2] - h.p[2]); P.play((t) => ({ ...V.idle(t), head: [-10, 0, 0], handL: [0.1, 0.1, 0.25], handR: [-0.1, 0.1, 0.25], face: [1.15, 1, 0.3] }), 8); cam.play((t) => ({ eye: add(P.p, [sin(P.yaw + 0.5) * (2.2 - t * 0.05), 1.05, cos(P.yaw + 0.5) * (2.2 - t * 0.05)]), to: add(P.p, [0, 1, 0]), fov: 0.68 }), true); W.ears.music('dawn'); W.tuneT = 41; yield* W.talk(plum('LIGHT... REAL LIGHT! DO YOU SMELL THAT? PINE TREES!'), plum('QUICK, BEFORE THE DREAM CHANGES ITS MIND!')); P.play(null); }
    h.to('stand'); cam.behind(h); cam.play(null); W.filmTo = 0; W.task = 'OUT INTO THE LIGHT'; W.guide = 12;
  }
  /** Into the light, and out of the dream: but not where it began. */
  *leave() {
    const W = this.W, h = W.hero, { cam } = W, P = this.plum, O = [OUT[0], this.floor(...OUT), OUT[1]], from = [...h.p], first = this.stage < 2; W.task = null; W.filmTo = 1; W.queue = []; h.turning = h.spin = 0; h.v = mul(AWAY, 1.5); h.yaw = atan2(O[0] - h.p[0], O[2] - h.p[2]); let ph = 0; h.to('scene', { pose: (t, s) => (s < 1.3 ? V.gait((ph = s * 7), [0, 1], 2, false) : V.idle(t)), k: 12 }); if (P) { const b = mad(mad(O, AWAY, -1.5), [AWAY[2], 0, -AWAY[0]], 0.9); P.p = mad(b, AWAY, -2); P.yaw = h.yaw; P.play((t, s) => (s < 1.3 ? V.gait(s * 7, [0, 1], 2, false) : V.idle(t)), 12); this.walk = [P.p, b]; } W.side = -1;
    cam.play((t) => ({ eye: add(mad(O, AWAY, -6.4 + t * 0.12), [0, 1.9, 0]), to: add(O, [0, 1.15, 0]), fov: 0.78 })); const goal = mad(mad(O, AWAY, -1.5), [AWAY[2], 0, -AWAY[0]], P ? -0.7 : 0); for (let t = 0; t < 1.3;) { const d = yield; t += d; const k = step(0, 1.3, t); h.p = mix3(from, goal, k); h.p[1] = this.floor(h.p[0], h.p[2]); if (P) P.p = mix3(this.walk[0], this.walk[1], k); } h.v = [0, 0, 0];
    if (first) { yield* W.talk(W.duo ? 'I CANNOT COME WITH YOU. I LIVE IN THE FIRE! SLEEP WELL, ALL OF YOU.' : 'I CANNOT COME WITH YOU. I LIVE IN THE FIRE! SLEEP WELL, BOTH OF YOU.'); P?.play((t) => V.cheer(t), 9); yield* W.talk(plum(W.says({ santa: 'I CAN SMELL SNOW! REAL, COLD, WET SNOW! COME ON, SANTA!', any: 'I CAN SMELL SNOW! REAL, COLD, WET SNOW! COME ON!' }))); } else yield* W.talk(W.says({ santa: 'THIS IS THE WAY TO THE MINE. GOOD NIGHT, SANTA!', any: 'THIS IS THE WAY TO THE MINE. GOOD NIGHT!' })); W.mem.cave = this.stage = 2; W.mem.out = 'mine'; W.keep(); W.veilHue = [0.94, 0.97, 1]; W.veilTo = 1; W.ears.cue('eyes'); W.ears.music(null); yield* W.wait(1.6); W.close();
  }

  // --- The picture ----------------------------------------------------------------------------------------------------------------------
  /** At most `n` lamps, the nearest ones; they fade before another one takes their place. */
  lamps(n) {
    const W = this.W, h = W.hero, L = [], flick = 0.9 + 0.1 * sin(this.t * 13) * sin(this.t * 7.3), put = (p, r, c, bias = 0) => L.push({ p, r, c, d: hypot(p[0] - h.p[0], p[2] - h.p[2]) + bias }); for (const g of this.glows) put(add(g.p, [0, 1.5 + 1.1 * g.s, 0]), 9 + 5 * g.s, mul(SHINE[g.k], 0.7 + 0.7 * g.s), 2 - g.s * 2); put(add(this.fire, [0, 2, 0]), 16, mul([2, 2.1, 5], flick), -5); if (this.door > 0.05) put([OUT[0], OUT[3] + 2.4, OUT[1]], 19, mul([9, 9.6, 10], this.door), -6);
    L.sort((a, b) => a.d - b.d); const edge = L[n]?.d ?? 99; return L.slice(0, n).map((l) => ({ p: l.p, r: l.r, c: mul(l.c, clamp((edge - l.d) / 3.5) * clamp((34 - l.d) / 8)) }));
  }
  draw({ put, people, blades, lamps, one }) {
    if (!this.near) return; const P = this.plum, t = this.t; for (const b of this.balls) put('ball', b.p, b.r, b.q, clamp(b.lit * 1.6 + (b.on ? 0.9 : 0.12 + 0.1 * sin(t * 2.2)))); for (const q of this.plates) { put('plate', [q.p[0], q.p[1] - 0.05 * q.lit, q.p[2]], 1, [0, 0, 0, 1], 0.25 + 0.75 * q.lit + (q.on ? 0 : 0.2 * sin(t * 2.6 + q.p[0]))); }
    const y = this.floor(...GATE), lit = this.plates.filter((q) => q.on).length / 3; if (this.door < 1) put('slab', [GATE[0], y - 6.2 * step(0, 1, this.door), GATE[1]], 1, qeuler(0, (atan2(AWAY[0], AWAY[2]) * 180) / PI, 0), lit); if (this.door > 0.02) { const s = this.door; one([OUT[0] + AWAY[0] * 1.5, OUT[3] + 2, OUT[1] + AWAY[2] * 1.5], 5.5 * s, WHITE, 0.9 * s, 0); one([OUT[0] + AWAY[0] * 1.5, OUT[3] + 2, OUT[1] + AWAY[2] * 1.5], 2.6 * s, [1, 1, 1], 0.95 * s, 0); }
    if (this.in || hypot(this.W.cam.eye[0] - HOME[0], this.W.cam.eye[2] - HOME[1]) < 30) for (const g of this.glows) one(add(g.p, [0, 0.7 * g.s + (g.k === 'lantern' ? 1.2 * g.s : 0), 0]), (g.k === 'lantern' ? 0.8 : 1.4) * g.s, g.k === 'crystal' ? BLUE : g.k === 'shroom' ? [0.6, 0.25, 1] : [1, 0.4, 0.3], 0.12 + 0.03 * sin(t * 1.7 + g.p[0]), 0);
    if (P) { const e = P.body, m = this.gift ?? 0; if (this.W.scene || hypot(P.p[0] - this.W.cam.eye[0], P.p[1] + 0.9 - this.W.cam.eye[1], P.p[2] - this.W.cam.eye[2]) > 1.05) people.push({ kin: true, mesh: 'plum', body: e, flash: [0, 0.5 * m], tint: m ? [0.2, 0.7, 1, 0] : undefined }); if (P.lit > 0.05) { blades.push({ from: P.blade.from, to: P.blade.to, w: 0.022, power: P.lit, c: P.tint }); lamps.push({ p: mix3(P.blade.from, P.blade.to, 0.5), r: 7, c: mul([0.3, 0.72, 1], P.lit * 1.3) }); } if (P.lit > 0.05 || !P.how) put('hilt', P.lit > 0.05 ? e.grip : add(e.m[1] ? [e.m[1][12], e.m[1][13], e.m[1][14]] : P.p, [-P.fwd[2] * 0.2, 0.02, P.fwd[0] * 0.2]), P.lit > 0.05 ? 1 : 0.9, P.lit > 0.05 ? P.hilt : qeuler(0, 0, 0)); }
    if (this.gift) { const h = this.W.hero, c = add(mix3(h.p, P.p, 0.5), [0, 0.95, 0]); one(c, 0.9 * this.gift, BLUE, 0.8, 0); one(c, 0.32 * this.gift, [1, 1, 1], 0.95, 0); one(c, 0.8 * this.gift * (1 + 0.1 * sin(t * 30)), WHITE, 0.6, 2); lamps.push({ p: c, r: 9, c: mul(BLUE, 7 * this.gift) }); }
  }
}
