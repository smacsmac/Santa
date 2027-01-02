// The little people of the candy cave: jujubes that hop, bats made of liquorice that hang from the ceiling, and a king who wobbles.
import { Jelly, Wings, between, wobble, beat, hang } from './sweets.js';
import { clamp, damp, lerp, step, turn, dampAngle, add, sub, mul, mad, flat, norm, TAU } from './math.js';

const { sin, cos, abs, max, min, PI, hypot, atan2, sqrt, exp } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R(), FALL = 19;
/** The ground they know: the one at the bottom, even while somebody rides over their heads on a sled. */
const low = (W, x, z) => W.ground.heightAt(x, 5, z);
/** What they are made of, as light. */
export const JUICE = { jube: [1, 0.3, 0.4], jube2: [0.35, 1, 0.45], jube3: [1, 0.62, 0.2], jube4: [0.72, 0.4, 1], king: [1, 0.3, 0.45] };
export const PINK = [1, 0.45, 0.7];

/** Something made of jelly: it squashes when it lands, leans back when it starts, and never quite stands still. */
class Blob {
  constructor(W, o) { Object.assign(this, { W, body: new Jelly(), yaw: o.yaw ?? rr(0, TAU), home: [o.x, 0, o.z], v: [0, 0, 0], clock: rr(0, 9), flash: 0, t: 0, o: {}, sq: 1, sqv: 0, lean: [0, 0], leanv: [0, 0], face: [1, 0], up: false, wait: rr(0, 1), calm: rr(0.4, 1.6), den: true, want: 1, look: [1, 0], tip: 0 }); this.p = [o.x, low(W, o.x, o.z), o.z]; }
  get head() { return [this.p[0], this.p[1] + this.tall * clamp(this.sq, 0.6, 1.2) + 0.14, this.p[2]]; }
  get juice() { return JUICE[this.mesh]; }
  to(s, o) { this.state = s; this.t = 0; this.o = o ?? {}; }
  turnTo(a, k, dt) { this.yaw = dampAngle(this.yaw, a, k, dt); }
  hop(a, v, up) { this.v = [sin(a) * v, up, cos(a) * v]; this.up = true; this.sqv += 4.5; this.W.say('hopple', this.p, clamp(0.35 + this.size * 0.2), 1.35 - 0.2 * this.size); }
  /** Falls, lands, wobbles. Returns true when it has just landed. */
  physics(dt) {
    const { W, p, v } = this; let landed = false; for (let n = Math.ceil(dt / 0.017), t = dt / n; n > 0; n--) {
      if (this.up) v[1] -= FALL * t; else { const q = exp(-14 * t); v[0] *= q; v[2] *= q; v[1] = 0; } p[0] += v[0] * t; p[1] += v[1] * t; p[2] += v[2] * t; const g = low(W, p[0], p[2]);
      if (this.up && p[1] <= g && v[1] <= 0) { landed = true; this.up = false; this.sqv -= clamp(-v[1] * 0.95, 2, 9); v[1] = 0; } if (!this.up) p[1] = g;
      const f = [sin(this.yaw), cos(this.yaw)], a = this.up ? 1 + clamp(abs(v[1]) * 0.03, 0, 0.3) : this.want; this.sqv += ((a - this.sq) * 210 - this.sqv * 10.5) * t; this.sq = clamp(this.sq + this.sqv * t, 0.3, 1.7); const s = [-(v[0] * f[1] - v[2] * f[0]) * 0.022, -(v[0] * f[0] + v[2] * f[1]) * 0.022]; for (let i = 0; i < 2; i++) { this.leanv[i] += ((s[i] - this.lean[i]) * 150 - this.leanv[i] * 7) * t; this.lean[i] = clamp(this.lean[i] + this.leanv[i] * t, -0.3, 0.3); }
    } W.solid.push(p, this.r); W.fence(p); if (landed) { W.say('squish', p, clamp(0.25 + this.size * 0.25), 1.3 - 0.2 * this.size); W.fx.drops(p, this.juice, Math.round(3 + 3 * this.size), this.size); } return landed;
  }
  dress(dt) { const L = this.W.line; if (L?.who === 'king' && this.boss && L.t < L.s.length / 46) this.look = [max(0.9, this.look[0]), 0.5 + 0.9 * abs(sin(this.clock * 13))]; const w = wobble(this.clock, this.up ? 0 : 1); this.face = [damp(this.face[0], this.look[0], 22, dt), damp(this.face[1], this.look[1], 18, dt)]; const e = (this.clock * 0.37) % 1 < 0.035 && this.face[0] > 0.6 ? 0.1 : this.face[0]; this.body.solve({ tall: this.sq * w.tall, sway: [this.lean[0] + w.sway[0], this.lean[1] + w.sway[1]], face: [e, this.face[1]], tip: this.tip, roll: this.roll ?? 0 }, this.p, this.yaw, this.size); }
  /** Somebody has come down on top of it. */
  bounce(h) { const W = this.W; this.sqv = -11; h.p[1] = max(h.p[1], this.p[1] + this.tall * 0.6); h.v[1] = this.kind === 'king' ? 12.5 : 9.2 + this.size; h.to('air', {}); h.air = 0; h.twice = false; h.safe = max(h.safe, 0.5); W.say('boing', this.p, 1, 1.25 - 0.18 * this.size); W.fx.drops(add(this.p, [0, this.tall * 0.5, 0]), this.juice, 9, 1.2); W.buzz(0.4, 90); this.sat?.(h); }
}

/** One of the small ones. size: 0.75 is a baby, 1.15 a grown-up, and from 1.5 on there are two more inside. */
export class Jube extends Blob {
  constructor(W, o) { super(W, o); const s = (this.size = o.size ?? 1.15), big = s > 1.5; Object.assign(this, { kind: 'jube', mesh: o.dye ?? 'jube', big, hp: big ? 6 : s > 0.9 ? 3 : 1, r: 0.37 * s, tall: 0.76 * s, side: R() < 0.5 ? 1 : -1, seen: 0, imp: o.imp }); this.most = this.hp; this.to('rest'); }
  to(s, o) { super.to(s, o); if (!['near', 'wind', 'leap'].includes(s)) this.W.rests(this); }
  get tame() { return this.W.sweet?.tame; }
  get gone() { return this.state === 'gone' || !!this.tame; }
  get soft() { return ['fly', 'leap'].includes(this.state); }
  get wild() { return !this.tame && !['rest', 'gone', 'glee', 'home'].includes(this.state); }
  reset() { this.hp = this.most; this.p = [this.home[0], low(this.W, this.home[0], this.home[2]), this.home[2]]; this.v = [0, 0, 0]; this.up = false; this.tip = 0; this.to('rest'); }
  step(dt) {
    if (this.state === 'gone') return; const { W } = this, h = W.hero, d = flat(this.p, h.p), to = atan2(h.p[0] - this.p[0], h.p[2] - this.p[2]), down = h.state === 'down' || W.peace, t = (this.t += dt), see = !this.tame && !down && d < 9.5 && abs(h.p[1] - this.p[1]) < 4; this.clock += dt; this.flash = max(0, this.flash - dt * 6); this.calm -= dt; if (!this.up) this.wait -= dt; this.want = 1; this.look = [1, 0];
    if (this.tame && !['rest', 'hurt'].includes(this.state)) this.to('rest');
    switch (this.state) {
      case 'rest': if (this.wait < 0 && !this.up) { const out = flat(this.p, this.home); this.yaw = out > 1.6 ? atan2(this.home[0] - this.p[0], this.home[2] - this.p[2]) : this.yaw + rr(-1.4, 1.4); this.hop(this.yaw, rr(0.8, 2), rr(2.4, 3.4)); this.wait = rr(0.9, 2.8); } if (see) { this.seen += dt * (d < 4 ? 4 : 1.5); if (this.seen > 0.4) this.wake(); } else this.seen = max(0, this.seen - dt); break;
      case 'alert': this.turnTo(to, 12, dt); this.look = [1.3, 1]; if (!this.o.up) { this.o.up = 1; this.hop(to, 0, 3.6); } if (t > 0.8) this.to('near'); break;
      case 'near': { // round about, and then it is its turn
        if (down) { this.to('glee'); break; } if (d > 17 || flat(this.p, this.home) > 24) { this.to('home'); break; } const mine = W.turn === this; if (!mine && this.calm < 0 && !W.turn && W.t > (W.lull ?? 0) && d < 9) W.turn = this; this.turnTo(d < 8 ? to : this.yaw, 9, dt); if (this.up) break; if (mine && d < 3.9) { this.to('wind'); break; }
        if (this.wait < 0) { let a = mine || d > 4.6 ? to : d < 2.8 ? to + PI : to + (this.side * PI) / 2; for (const f of W.foes) if (f !== this && !f.gone && flat(f.p, this.p) < f.r + this.r + 0.2) a = atan2(this.p[0] - f.p[0], this.p[2] - f.p[2]); if (R() < 0.2) this.side *= -1; this.hop(a, mine ? 5.2 : d > 6 ? 4.6 : 3, mine ? 4.1 : 3.4); this.wait = mine ? 0.2 : rr(0.35, 0.7); } break; }
      case 'wind': { const w = this.big ? 0.8 : 0.66; this.want = lerp(1, 0.5, clamp(t / 0.3)); this.look = [1, -0.2]; if (t < w * 0.85) this.turnTo(to, 10, dt); this.p[0] += sin(t * 60) * 0.006; if (!this.o.hint && t > w * 0.4) { this.o.hint = 1; this.flash = 0.7; W.say('tink', this.p); W.fx.ring(add(this.p, [0, this.tall * 0.4, 0]), this.juice, 0.5); } if (t > w) { const up = 6.1, n = min(d + 0.35, 4.6); this.to('leap'); this.hop(to, n / ((2 * up) / FALL), up); } break; }
      case 'leap': this.look = [1.1, 1.2]; if (!this.o.done && t > 0.08) { let back = null; W.each((q) => { if (this.o.done || flat(this.p, q.p) > this.r + 0.42 || q.p[1] > this.p[1] + this.tall * 0.75 || q.p[1] + 1.25 < this.p[1]) return; const r = q.struck(this, { hurt: this.big ? 2 : 1, push: this.big ? 7 : 4.6, heavy: this.big }); if (r === 'missed') return; this.o.done = 1; if (r !== 'hurt') back = [r, q]; }); if (back) { const k = norm(sub(this.p, back[1].p)); this.v = [k[0] * 4.5, 3.4, k[2] * 4.5]; if (back[0] === 'parried') { this.to('dizzy'); this.flash = 1; } else this.to('flat'); } } break;
      case 'flat': this.want = this.up ? 1 : 0.56; this.look = [0.45, 0.5]; if (t > (this.big ? 1.3 : 1)) { this.calm = rr(0.8, 2); W.lull = W.t + 0.6; this.to('near'); } break;
      case 'hurt': this.look = [0.1, 1]; if (t > 0.45) { this.calm = rr(0.2, 0.7); this.to(this.tame ? 'rest' : 'near'); } break;
      case 'dizzy': this.want = 0.8; this.look = [0.4, 0.8]; if (!this.up) this.yaw += dt * 2.4; if (R() < dt * 9) { const a = this.clock * 5 + R() * 0.4; W.fx.put({ p: add(this.head, [cos(a) * 0.3, 0, sin(a) * 0.3]), life: 0.5, s: 0.07, c: [1, 0.9, 0.4], k: 2 }); } if (t > 2.4) { this.calm = 0.5; this.to('near'); } break;
      case 'fly': this.look = [0.1, 1.4]; this.tip -= dt * 560; if (t > 0.38) return this.vanish(); break;
      case 'home': { const a = atan2(this.home[0] - this.p[0], this.home[2] - this.p[2]); this.turnTo(a, 8, dt); if (!this.up && this.wait < 0) { this.hop(a, 3.6, 3.4); this.wait = 0.3; } if (flat(this.p, this.home) < 1.5) { this.hp = this.most; this.to('rest'); } else if (see && d < 6 && t > 2) this.to('near'); break; }
      case 'glee': this.turnTo(to, 5, dt); this.look = [0.2, 1]; if (!this.up && this.wait < 0) { this.hop(this.yaw, 0, 3.2); this.wait = 0.15; } if (!down && t > 1.5) this.to('near'); break;
    }
    if (this.physics(dt) && this.state === 'leap') this.to('flat'); this.dress(dt);
  }
  wake() { this.seen = 0; this.to('alert'); this.W.say('notice', this.p, 1, 1.3); this.W.woken?.(this); for (const f of this.W.foes) if (f !== this && f.kind === 'jube' && f.state === 'rest' && flat(f.p, this.p) < 7) { f.seen = 0; f.to('alert'); f.t = -rr(0.1, 0.5); } }
  sat() { if (!this.gone) { this.hp -= 1; if (this.hp <= 0) { this.to('fly'); this.v = [0, 2, 0]; this.up = true; } else this.to('dizzy', {}); } }
  struck(h, o) {
    if (this.gone || this.state === 'fly') return null; const W = this.W, d = sub(this.p, h.p), n = hypot(d[0], d[2]) || 1, k = [d[0] / n, 0, d[2] / n], far = o.power >= 2 || o.slam, busy = this.big && ['wind', 'leap'].includes(this.state); this.hp -= o.power; this.flash = 1; this.sqv += R() < 0.5 ? 7 : -7; W.hitting(this, o, mad(add(this.p, [0, this.tall * 0.55, 0]), k, -this.r * 0.7)); W.fx.drops(add(this.p, [0, this.tall * 0.5, 0]), this.juice, 6, 1); W.say('squish', this.p, 0.8, 1.3);
    if (this.hp <= 0) { this.v = [k[0] * 6.5, 5.4, k[2] * 6.5]; this.up = true; this.to('fly'); return 'hit'; } if (busy && !o.slam) return 'hit'; const v = o.rush ? 0.5 : (far ? 6 : 3.2) / sqrt(this.size); this.v = [k[0] * v, far ? 3.2 : 1.2, k[2] * v]; this.up = true; if (this.state !== 'dizzy') this.to('hurt'); return 'hit';
  }
  vanish() { const W = this.W; this.to('gone'); this.tip = 0; W.fx.pop(add(this.p, [0, this.tall * 0.5, 0]), this.juice, this.size); W.say('plop', this.p, 1, 1.2 - 0.2 * this.size); if (this.big) W.sweet.halves(this); W.beaten(this); }
}

/** Asleep on the ceiling, until somebody runs about down there. */
export class Bat {
  constructor(W, o) { Object.assign(this, { W, kind: 'bat', mesh: 'bat', body: new Wings(), size: 1.3, hp: 2, most: 2, r: 0.3, tall: 0.45, spot: [o.x, o.z], yaw: rr(0, TAU), v: [0, 0, 0], clock: rr(0, 9), flash: 0, calm: rr(0.5, 2), side: R() < 0.5 ? 1 : -1, den: true, soft: true, a: rr(0, TAU), pose: hang(0), spin: 0 }); this.reset(); }
  reset() { const [x, z] = this.spot; this.p = [x, this.W.ground.ceiling(x, z) - 0.2 * this.size, z]; this.v = [0, 0, 0]; this.hp = this.most; this.spin = 0; this.late = undefined; this.to('sleep'); }
  to(s, o) { this.state = s; this.t = 0; this.o = o ?? {}; if (!['circle', 'wind', 'swing'].includes(s)) this.W.rests(this); }
  get tame() { return this.W.sweet?.tame; }
  get gone() { return this.state === 'gone' || !!this.tame; }
  get wild() { return !this.tame && !['sleep', 'gone', 'home'].includes(this.state); }
  get head() { return [this.p[0], this.p[1] + 0.5, this.p[2]]; }
  /** Flies there, not faster than v. */
  steer(q, v, k, dt) { const d = sub(q, this.p), n = hypot(...d) || 1, s = min(v, n * 4); for (let i = 0; i < 3; i++) this.v[i] = damp(this.v[i], (d[i] / n) * s, k, dt); }
  step(dt) {
    if (this.state === 'gone') return; const { W, p } = this, h = W.hero, d = flat(p, h.p), to = atan2(h.p[0] - p[0], h.p[2] - p[2]), down = h.state === 'down' || W.peace, t = (this.t += dt), G = W.ground, g = low(W, p[0], p[2]); this.clock += dt; this.flash = max(0, this.flash - dt * 6); this.calm -= dt; let q = beat(this.clock), k = 30, face = h.p; 
    switch (this.state) {
      case 'sleep': q = hang(this.clock); k = 8; this.v = [0, 0, 0]; if (R() < dt * 0.35) W.fx.put({ p: add(p, [0, -0.3, 0]), v: [0.1, -0.1, 0], life: 1.6, s: 0.06, grow: 0.9, c: [1, 0.8, 0.95], k: 2, a: 0.6 }); if (!this.tame && !down && W.me.inside === 2 && (d < 1.6 || (d < 8 && hypot(h.v[0], h.v[2]) > 4) || (this.late !== undefined && (this.late -= dt) < 0))) { this.late = undefined; this.wake(); } break;
      case 'wake': q = { ...beat(this.clock, 16), face: [1.3, 1], ears: 20 }; this.steer([p[0], h.p[1] + 2.6, p[2]], 7, 5, dt); if (t > 0.8) this.to('circle'); break;
      case 'circle': { if (down || d > 19 || W.me.inside !== 2) { this.to('home'); break; } this.a += dt * 1.25 * this.side; if (R() < dt * 0.25) this.side *= -1; this.steer([h.p[0] + sin(this.a) * 3.5, h.p[1] + 1.95 + 0.35 * sin(this.clock * 2.1), h.p[2] + cos(this.a) * 3.5], 6.5, 4, dt); if (this.calm < 0 && !W.turn && W.t > (W.lull ?? 0) && t > 0.6) W.turn = this; if (W.turn === this && d < 4.6 && t > 0.6) this.to('wind'); break; }
      case 'wind': this.steer([p[0] - sin(to) * 0.4, h.p[1] + 1.9, p[2] - cos(to) * 0.4], 2.4, 7, dt); q = { ...beat(this.clock, 17), turn: [-16, 0, 0], face: [1.3, -0.6], ears: 24 }; if (!this.o.hint && t > 0.25) { this.o.hint = 1; this.flash = 0.7; W.say('screech', p); W.fx.ring(p, PINK, 0.5); } if (t > 0.72) { const far = d + 2.4; this.to('swing', { a: [...p], b: [p[0] + sin(to) * far, h.p[1] + 2.1, p[2] + cos(to) * far], u: d / far, low: h.p[1] + 0.72, time: clamp(far / 8.2, 0.55, 1) }); W.say('swish', p, 1.3); } break;
      case 'swing': { const o = this.o, u = clamp(t / o.time), w = u < o.u ? 1 - u / o.u : (u - o.u) / (1 - o.u), was = [...p]; p[0] = lerp(o.a[0], o.b[0], u); p[2] = lerp(o.a[2], o.b[2], u); p[1] = o.low + (o.a[1] - o.low) * w * w; this.v = mul(sub(p, was), 1 / max(dt, 1e-3)); this.yaw = atan2(o.b[0] - o.a[0], o.b[2] - o.a[2]); face = null; q = { flap: 34, fold: 0, turn: [u < o.u ? 34 : -20, 0, 14 * sin(t * 9)], face: [1, 1.2], ears: -16 }; if (!o.done) { let hit = null; W.each((m) => { if (o.done || flat(p, m.p) > 0.62 || abs(p[1] - m.p[1] - 0.7) > 0.85) return; const r = m.struck(this, { hurt: 1, push: 4 }); if (r !== 'missed') { o.done = 1; hit = r; } }); if (hit === 'parried' || hit === 'blocked') { this.v = mul(this.v, -0.3); this.to(hit === 'parried' ? 'dizzy' : 'hurt'); break; } } if (u >= 1) this.to('tired'); break; }
      case 'tired': this.steer([p[0], g + 0.8, p[2]], 3.4, 6, dt); q = { ...beat(this.clock, 9), turn: [10, 0, 0], face: [0.4, 0.5], ears: -14 }; if (t > 1.5) { this.calm = rr(1, 2.4); this.a = atan2(p[0] - h.p[0], p[2] - h.p[2]); W.lull = W.t + 0.8; this.to('circle'); } break; // out of breath: now one can reach it
      case 'hurt': q = { ...beat(this.clock, 18), turn: [-30, 0, 20 * sin(t * 20)], face: [0.1, 1] }; for (let i = 0; i < 3; i++) this.v[i] *= exp(-4 * dt); if (t > 0.5) { this.calm = rr(0.4, 1.4); this.to('circle'); } break;
      case 'dizzy': this.v[1] -= 17 * dt; this.v[0] *= exp(-4 * dt); this.v[2] *= exp(-4 * dt); q = { flap: -24 + 8 * sin(t * 9), fold: 0, turn: [0, t * 90, 9 * sin(t * 5)], face: [0.4, 0.8], ears: -20 }; face = null; if (R() < dt * 9) { const a = this.clock * 5; W.fx.put({ p: add(p, [cos(a) * 0.3, 0.5, sin(a) * 0.3]), life: 0.5, s: 0.07, c: [1, 0.9, 0.4], k: 2 }); } if (t > 2.6) { this.calm = 1; this.to('circle'); } break;
      case 'fly': this.v[1] -= 12 * dt; this.spin += dt * 700; q = { ...hang(0), turn: [this.spin, 0, 0], face: [0.1, 1] }; face = null; if (t > 0.42) return this.vanish(); break;
      case 'home': { const [x, z] = this.spot, y = G.ceiling(x, z) - 0.2 * this.size; this.steer([x, y - 0.5, z], 6, 4, dt); face = [x, 0, z]; if (hypot(p[0] - x, p[2] - z) < 0.5 && p[1] > y - 0.9) { p[0] = x; p[1] = y; p[2] = z; this.to('sleep'); } break; }
    }
    if (this.state !== 'swing') { for (let i = 0; i < 3; i++) p[i] += this.v[i] * dt; } if (this.state !== 'sleep') { const was = [p[0], p[2]]; W.fence(p); if (this.state === 'swing' && hypot(p[0] - was[0], p[2] - was[1]) > 0.15) this.to('tired'); const f = g + 0.2 * this.size; if (p[1] < f) { p[1] = f; this.v[1] = max(0, this.v[1]); } p[1] = min(p[1], G.ceiling(p[0], p[2]) - 0.3); if (['circle', 'wake', 'home'].includes(this.state) && R() < dt * 5) W.say('flap', p, 0.7); }
    if (face) this.yaw = dampAngle(this.yaw, atan2(face[0] - p[0], face[2] - p[2]), 8, dt); this.pose = between(this.pose, q, 1 - exp(-k * dt)); if (this.state === 'fly') this.pose.turn = q.turn; this.body.solve(this.pose, p, this.yaw, this.size);
  }
  wake() { this.to('wake'); this.W.say('screech', this.p, 0.8, 1.15); this.W.woken?.(this); for (const f of this.W.foes) if (f !== this && f.kind === 'bat' && f.state === 'sleep' && f.late === undefined && flat(f.p, this.p) < 5) f.late = rr(0.3, 1.1); }
  struck(h, o) {
    if (this.gone || this.state === 'fly') return null; const W = this.W, d = sub(this.p, h.p), n = hypot(d[0], d[2]) || 1, k = [d[0] / n, 0, d[2] / n]; this.hp -= o.power; this.flash = 1; W.hitting(this, o, [...this.p]); W.say('squeak', this.p, 0.8, 1.4); const v = this.hp <= 0 ? 8 : 5; this.v = [k[0] * v, this.hp <= 0 ? 4 : 2, k[2] * v]; this.to(this.hp <= 0 ? 'fly' : this.state === 'dizzy' ? 'dizzy' : 'hurt'); return 'hit';
  }
  vanish() { const W = this.W; this.to('gone'); W.fx.pop(this.p, [0.75, 0.3, 0.9], 1); W.say('plop', this.p, 0.8, 1.5); W.beaten(this); }
}

/** His Majesty. The bigger he is, the harder he lands; and every time he loses a piece, he gets quicker. */
export class King extends Blob {
  constructor(W, o) { super(W, o); Object.assign(this, { kind: 'king', mesh: 'king', boss: true, seat: o.seat, tired: 0, phase: 0, full: 3.3, poise: 0, firm: 0, gums: [] }); this.reset(); }
  get gone() { return ['throne', 'awake', 'beaten', 'small'].includes(this.state); } // nobody one could fight just now
  get soft() { return this.state === 'leap'; }
  get wild() { return !this.gone; }
  get hard() { return this.W.duo ? 42 : 30; }
  grow(s) { this.size = s; this.r = 0.38 * s; this.tall = 0.8 * s; }
  reset() { this.most = this.hard; this.hp = this.most * (1 - 0.15 * this.tired); this.phase = 0; this.poise = this.firm = 0; this.grow(this.full); this.p = [...this.seat]; this.v = [0, 0, 0]; this.up = false; this.tip = 0; this.gums = []; this.to('throne'); }
  /** Everybody within reach, each of them once. True if somebody throws him off balance. */
  sweep(reach, o) { const hits = (this.o.hits ??= new Set()); let lost = false; this.W.each((h) => { if (hits.has(h) || flat(this.p, h.p) > reach || h.p[1] > this.p[1] + this.tall * 0.8) return; hits.add(h); if (h.struck(this, o) === 'parried') lost = true; }); if (lost) this.stun(2.9); return lost; }
  stun(s) { this.to('dizzy', { for: s }); this.v = [0, 0, 0]; this.flash = 1; this.poise = 0; this.W.fx.stars(add(this.p, [0, this.tall, 0]), 14); this.W.say('squish', this.p, 1, 0.6); }
  rests() { this.calm = [rr(0.9, 1.5), rr(0.7, 1.2), rr(0.45, 0.9)][this.phase]; this.to('stand'); }
  step(dt) {
    const { W } = this, h = W.hero, d = flat(this.p, h.p), to = atan2(h.p[0] - this.p[0], h.p[2] - this.p[2]), down = h.state === 'down' || W.peace, t = (this.t += dt), F = this.phase; this.clock += dt; this.flash = max(0, this.flash - dt * 6); this.calm -= dt; this.firm -= dt; this.poise = max(0, this.poise - dt * 0.4); if (!this.up) this.wait -= dt; this.want = 1; this.look = [1, 0]; this.throw(dt);
    switch (this.state) {
      case 'throne': this.look = [0.08, 0.25 + 0.25 * sin(this.clock * 1.5)]; this.want = 0.94 + 0.05 * sin(this.clock * 1.5); this.sq = damp(this.sq, this.want, 6, dt); this.sqv = 0; this.p = [...this.seat]; if (!this.up) { this.turnTo(this.o.yaw ?? 2.8, 9, dt); if (R() < dt * 1.1) W.fx.put({ p: add(this.head, [0.6, -0.3, 0]), v: [0.2, 0.5, 0], life: 2, s: 0.16, grow: 0.8, c: [1, 0.85, 0.95], k: 2, a: 0.7 }); if (!W.show && W.me.inside === 2 && d < 24 && (this.o.snore ?? 0) < t) { this.o.snore = t + 4.2; W.say('snore', this.p); } } this.dress(dt); return;
      case 'awake': { const q = this.o; this.look = q.look ?? [1, 0]; this.want = q.want ?? 1; if (q.yaw !== undefined) this.turnTo(q.yaw, 6, dt); if (!this.up && !q.free) this.v = [0, 0, 0]; break; }
      case 'small': this.small(dt, d, to); break;
      case 'beaten': this.want = 0.7; this.look = [0.1, 0.6]; break;
      case 'stand': { if (down) { this.calm = 1; this.look = [0.2, 1]; if (!this.up && this.wait < 0) { this.hop(this.yaw, 0, 3); this.wait = 0.3; } break; } this.turnTo(to, 5, dt); if (this.calm < 0 && !this.up) this.plan(d); else if (!this.up && this.wait < 0 && d > 5) { this.hop(to, 3.4, 3.6); this.wait = 0.45; } break; }
      case 'squat': { const w = [1, 0.85, 0.72][F]; this.want = lerp(1, 0.48, clamp(t / (w * 0.5))); this.look = [1, -0.3]; this.turnTo(to, 7, dt); this.p[0] += sin(t * 55) * 0.012; if (!this.o.hint && t > w * 0.4) { this.o.hint = 1; this.flash = 0.45; W.say('tink', this.p, 1.3, 0.8); W.fx.ring(add(this.p, [0, this.tall * 0.5, 0]), PINK, 1.5); } if (t > w) { const up = 10.5, air = (2 * up) / FALL, n = min(max(0, d - 0.3), 11); this.to('leap', { at: [this.p[0] + sin(to) * n, 0, this.p[2] + cos(to) * n], more: this.o.more }); this.hop(to, n / air, up); W.say('boing', this.p, 1, 0.62); } break; }
      case 'leap': { const a = this.o.at; this.look = [1.1, 1.3]; this.turnTo(atan2(this.v[0], this.v[2]), 4, dt); for (let i = 0; i < 3; i++) if (R() < dt * 40) { const b = R() * TAU, r = this.r + 0.5, x = a[0] + sin(b) * r, z = a[2] + cos(b) * r; W.fx.put({ p: [x, low(W, x, z) + 0.08, z], v: [0, rr(0.2, 0.7), 0], life: 0.4, s: 0.13, c: PINK, k: 0, a: 0.9 }); } break; } // where he is going to land
      case 'splat': this.want = 0.42; this.look = [0.35, 0.7]; if (t > [1.9, 1.6, 1.35][F]) this.rests(); break;
      case 'chase': { this.turnTo(to, 9, dt); this.look = [1, 0.8]; if (!this.up && this.wait < 0) { if ((this.o.n = (this.o.n ?? 0) + 1) > 3 + (F > 1 ? 1 : 0)) { this.to('puffed'); break; } this.o.hits = null; this.hop(to, min(d / 0.5, 5.4 + F * 0.8), 4.9); this.wait = 0.24 - F * 0.04; W.say('squish', this.p, 1, 0.8); } break; }
      case 'puffed': this.want = 0.8 + 0.05 * sin(t * 14); this.look = [0.4, 0.8]; if (t > 1.15) this.rests(); break;
      case 'breathe': this.turnTo(to, 7, dt); this.want = 1 + 0.3 * step(0, 0.7, t); this.look = [1.1, 1.4]; if (!this.o.hint) { this.o.hint = 1; W.say('gulp', this.p, 1.4, 0.6); } if (t > 0.35 && !this.o.ding) { this.o.ding = 1; this.flash = 0.4; W.say('tink', this.p); } if (t > 0.9) { this.to('spit'); this.sqv = -9; W.say('plop', this.p, 1.2, 0.7); this.spit(); } break;
      case 'spit': this.turnTo(to, 4, dt); this.look = [1, 1.6]; if (F > 0 && t > 0.5 && !this.o.two) { this.o.two = 1; this.sqv = -8; W.say('plop', this.p, 1.2, 0.8); this.spit(); } if (t > (F ? 1.3 : 0.9)) this.rests(); break;
      case 'dizzy': this.want = 0.72 + 0.04 * sin(t * 6); this.look = [0.35, 0.8]; this.roll = 7 * sin(t * 4); if (R() < dt * 14) { const a = this.clock * 4 + R(); W.fx.put({ p: add(this.head, [cos(a) * 0.9, 0, sin(a) * 0.9]), life: 0.6, s: 0.15, c: [1, 0.9, 0.4], k: 2 }); } if (t > this.o.for) { this.roll = 0; this.calm = 0.6; this.to('stand'); } break;
      case 'split': { const s0 = this.o.from, s1 = this.full - this.phase * 0.52; this.look = [0.1, 1.3]; this.want = 1 + 0.16 * sin(t * 30) * (t < 0.9 ? 1 : 0); if (t > 0.9 && !this.o.done) { this.o.done = 1; this.sqv = 12; W.sweet.crumble(this); } this.grow(lerp(s0, s1, step(0.85, 1.2, t))); if (t > 1.7) { this.grow(s1); this.rests(); } break; }
    }
    if (this.state !== 'dizzy') this.roll = 0; if (this.physics(dt)) { if (this.state === 'leap') this.land(); else if (this.state === 'chase') { W.shake(0.16, this.p); W.fx.dust(this.p, 8, [0, 0, 0]); this.sweep(this.r + 0.62, { hurt: 1, push: 7 }); } } if (this.state !== 'small' && this.state !== 'awake') W.ring?.(this.p, 11.6, false, W.sweet.hall); this.dress(dt);
  }
  plan(d) { const L = this.phase ? [['squat'], ['chase'], ['breathe'], ['squat', 1]] : [['squat'], ['chase'], ['breathe']]; let l = L[Math.floor(R() * L.length)]; if (l[0] === this.last) l = L[(L.indexOf(l) + 1) % L.length]; if (l[0] === 'chase' && d > 9) l = L[0]; this.last = l[0]; this.wait = 0; this.to(l[0], { more: l[1] }); }
  land() { const W = this.W, more = this.o.more; W.say('slam', this.p); W.shake(0.7, this.p); W.fx.dust(this.p, 24, [0, 0, 0]); W.fx.drops(this.p, this.juice, 24, 2.4); W.wave([...this.p], this); if (this.sweep(this.r + 0.5, { hurt: this.tired < 2 ? 2 : 1, push: 8, heavy: true })) return; if (more) this.to('squat', {}); else this.to('splat'); }
  /** Chewing gum, in high arcs: one of them always knows where somebody is. */
  spit() { const W = this.W, h = W.hero, n = 3 + this.phase, K = ['gumG', 'gumY', 'gumB', 'gumR', 'gumG'], from = add(this.p, [sin(this.yaw) * this.r, this.tall * 0.5, cos(this.yaw) * this.r]); for (let i = 0; i < n; i++) { const a = rr(0, TAU), r = i ? rr(1.8, 3.8) : 0, at = [h.p[0] + sin(a) * r, 0, h.p[2] + cos(a) * r]; W.sweet.keepIn(at); at[1] = low(W, at[0], at[2]); const T = rr(1, 1.25); this.gums.push({ k: K[i], from, at, t: 0, T, high: rr(3.4, 4.6), s: 0.72 }); } W.once('gum', 'CHEWING GUM! GET OUT OF THE GLOWING CIRCLES!', { hold: 1 }); }
  throw(dt) {
    const W = this.W; for (const g of this.gums) { g.t += dt; const u = clamp(g.t / g.T); g.p = [lerp(g.from[0], g.at[0], u), lerp(g.from[1], g.at[1] + 0.2, u) + 4 * g.high * u * (1 - u), lerp(g.from[2], g.at[2], u)]; if (R() < dt * 60) { const b = R() * TAU; W.fx.put({ p: [g.at[0] + sin(b) * 0.85, g.at[1] + 0.07, g.at[2] + cos(b) * 0.85], v: [0, rr(0.1, 0.5), 0], life: 0.3, s: 0.1, c: [1, 0.8, 0.3], k: 0, a: 0.9 }); } if (u < 1) continue; g.done = true; W.say('squish', g.p, 1, 1.1); W.fx.drops(g.at, [1, 0.8, 0.3], 10, 1.3); W.fx.ring(g.at, [1, 0.7, 0.4], 1); W.each((h) => { if (flat(h.p, g.at) < 1.05 && h.p[1] < g.at[1] + 1) h.struck({ p: g.at, r: 0, gone: true }, { hurt: 1, push: 3.4 }); }); }
    this.gums = this.gums.filter((g) => !g.done);
  }
  /** Out of the cave at last: nobody hops about on the grass like he does. */
  small(dt, d, to) { this.look = [1, 0.35]; if (d < 5) { this.turnTo(to, 6, dt); this.look = [1, 0.9]; } if (!this.up && this.wait < 0) { const out = flat(this.p, this.home); if (d > 5) this.yaw = out > 3 ? atan2(this.home[0] - this.p[0], this.home[2] - this.p[2]) : this.yaw + rr(-1.5, 1.5); this.hop(this.yaw, d < 5 ? 0 : rr(1, 2.6), d < 5 ? 2.6 : rr(2.6, 3.8)); this.wait = d < 5 ? rr(0.8, 1.6) : rr(0.5, 1.9); } }
  sat() { if (this.gone) return; const W = this.W; this.hp = max(0, this.hp - 1); this.flash = 0.8; if (this.hp <= 0) this.lose(); W.once('trampoline', 'HE IS A TRAMPOLINE! WHILE HE IS FLAT, HE IS DEFENCELESS!', { hold: 1 }); }
  lose() { const W = this.W; this.roll = 0; this.gums = []; this.to('beaten'); W.say('squish', this.p, 1.2, 0.5); W.beaten(this); }
  struck(h, o) {
    if (this.gone || this.state === 'split') return null; const W = this.W, d = sub(this.p, h.p), n = hypot(d[0], d[2]) || 1, k = [d[0] / n, 0, d[2] / n], weak = ['splat', 'dizzy', 'puffed'].includes(this.state), at = mad(add(this.p, [0, 1, 0]), k, -this.r); this.hp = max(0, this.hp - o.power * (weak ? 1.35 : 0.85)); this.flash = 1; this.sqv += R() < 0.5 ? 4 : -4; if (!(this.firm > 0)) this.poise += o.power; W.hitting(this, o, at); W.fx.drops(at, this.juice, 7, 1.2); if (this.hp <= 0) { this.lose(); return 'hit'; }
    const line = [2 / 3, 1 / 3][this.phase]; if (this.hp / this.most < line && !this.up) { this.roll = 0; this.phase++; this.to('split', { from: this.size }); this.poise = 0; W.say('squish', this.p, 1.2, 0.55); return 'hit'; } if (!weak && this.poise > 10 && !this.up) { this.stun(2.4); this.firm = 7; } return 'hit';
  }
}
