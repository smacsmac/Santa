// Everyone who would rather keep Santa in prison.
import { sprite, turned, spot } from './draw.js';
import { candy } from './things.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
/** Did Santa land on this one, or bump into it? */
function clash(S, e, rx = 13, ry = 11, h = 42) {
  const p = S.p, dx = Math.abs(p.x - e.x), dy = Math.abs(p.y - e.y);
  if (S.script || p.stun) return false;
  if (dx < rx + 14 && dy < 24 && p.vz < -0.4 && p.z > e.z + h * 0.42 && p.z < e.z + h + 12) return 'stomp';
  if (dx < rx + 7 && dy < ry && p.z < e.z + h - 9 && p.z + p.tall - 6 > e.z) return 'bump';
  return false;
}
/** Santa and an enemy meet: stomped from above, bowled over by a roll, or ouch. */
function meet(S, e, reward, rx, ry, h) {
  const c = clash(S, e, rx, ry, h);
  if (!c) return;
  if (c === 'stomp' && !e.spiky) stomped(S, e, reward);
  else if (c === 'bump' && S.p.roll && !e.pinch) { S.sound('stomp'); S.shake(3); S.knock(e, reward); e.vz = 6; e.vx = S.p.way * 3.4; } else if (c === 'stomp' || e.mode !== 'sleep') S.hurt(e.x);
}
const stomped = (S, e, reward = 2) => { S.p.bounce(S.ctl.jump ? 7.4 : 5.2); S.sound('stomp'); S.knock(e, reward); };
/** Shared shape of a walking enemy. */
const foe = (kind, x, y, more) => ({
  foe: true, kind, x, y, z: 0, vz: 0, vx: 0, face: -1, age: Math.floor(Math.abs(x) % 97), mode: 'walk',
  get key() { return this.lift ?? this.y; },
  /** Knocked out: tumble off the screen seeing stars. */
  tumble() { this.vz -= 0.34; this.z += this.vz; this.x += this.vx; if (this.z < -40 || this.y - this.z > 480) this.gone = true; },
  draw(g, S) {
    const set = S.art[this.look ?? kind], a = Math.floor(this.age / (this.pace ?? 6));
    if (this.out) { turned(g, set.dizzy?.[a % 4] ?? set.walk[0], this.x, this.y - this.z - set.h / 2, this.vx * this.outAge * 0.035); this.outAge++; return; }
    const f = this.mode === 'walk' ? set.walk[a % set.walk.length] : set[this.mode][a % set[this.mode].length];
    if (!S.pitAt(this.x) || this.z > 20) spot(g, this.x, this.y - (this.base ?? 0), 30, 0.38);
    sprite(g, f, this.x, this.y - this.z + 3, this.face < 0);
    if (this.alert > 0) S.mark(g, this.x, this.y - this.z - 56);
    if (this.mode === 'sleep' && S.t % 90 < 60) S.zzz(g, this.x + 14, this.y - 50 - (S.t % 90) * 0.25);
  },
  ...more,
});
/** Patrols; comes closer when it notices Santa. */
export const guard = (x, y = 304, range = 70, o = {}) => foe('guard', x, y, {
  home: x, base: o.z ?? 0, z: o.z ?? 0, lift: o.z ? 319 : undefined, dir: -1, mode: o.asleep ? 'sleep' : 'walk', ...o.more,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    const p = S.p, d = p.x - this.x;
    if (this.mode === 'walk') {
      const sees = Math.abs(d) < 150 && !o.z;
      if (sees) this.dir = Math.sign(d) || 1; else if (Math.abs(this.x - this.home) > range) this.dir = Math.sign(this.home - this.x);
      const nx = this.x + this.dir * (sees ? 1.15 : 0.65);
      if (Math.abs(nx - this.home) < range + 6 && !(S.pitAt(nx + this.dir * 12) && !o.z)) this.x = nx;
      if (sees) this.y += clamp(p.y - this.y, -0.34, 0.34);
      this.face = this.dir;
      this.pace = sees ? 4 : 6;
    }
    meet(S, this, o.asleep ? 4 : 2);
  },
});
/** Penguin on holiday. Same job, smarter outfit. */
export const lounger = (x, y, range) => guard(x, y, range, { more: { look: 'beach' } });
/** Icicle helmet: no landing on this one. Roll! */
export const spiky = (x, y, range) => guard(x, y, range, { more: { look: 'spike', spiky: true } });
/** Belly-slider: spots Santa, honks, then comes flying across the ice. */
export const slider = (x, y = 304, look = 'guard') => foe('slider', x, y, {
  look, alert: 0,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    const p = S.p, d = p.x - this.x;
    if (this.mode === 'walk') {
      this.face = Math.sign(d) || -1;
      this.pace = 12;
      if (this.alert) {
        this.y += clamp(p.y - this.y, -0.9, 0.9);
        if (--this.alert === 0) { this.mode = 'slide'; this.pace = 3; this.vx = this.face * 4.5; S.sound('throw'); }
      } else if (Math.abs(d) < 270 && !S.script) { this.alert = 40; S.sound('honk'); }
    } else {
      this.x += this.vx;
      if (S.t % 2 === 0) S.fx.add({ kind: 'snow', x: this.x - this.vx * 5, y: this.y - 3, vx: -this.vx * 0.2, vy: -Math.random() * 1.4, r: 1 + (S.t % 4 === 0), life: 20 });
      if (this.x < S.cam - 90 || this.x > S.cam + 900) this.gone = true;
    }
    const slide = this.mode === 'slide';
    meet(S, this, 3, slide ? 20 : 13, 11, slide ? 25 : 42);
  },
});
/** Snowball in flight, with a shadow to read where it will land. A `flat` one flies straight at head height. */
const snowball = (x, y, z, vx, vy, vz, flat = 0) => ({
  kind: 'snowball', x, y, z, vz, get key() { return this.y; },
  update(S) {
    const p = S.p;
    this.x += vx; this.y += vy;
    if (flat) { if (S.t % 2) S.fx.add({ kind: 'snow', x: this.x - vx * 2, y: this.y - this.z + (Math.random() - 0.5) * 6, vx: 0, vy: 0, r: 2, life: 14 }); if (Math.abs(this.x - S.cam - 320) > 420) this.gone = true; } else { this.vz -= 0.17; this.z += this.vz; }
    const hit = Math.abs(p.x - this.x) < 14 && Math.abs(p.y - this.y) < 12 && this.z > p.z - 4 && this.z < p.z + p.tall;
    if (hit) S.hurt(this.x);
    if (hit || (this.z <= 0 && !S.pitAt(this.x)) || this.z < -90) { this.gone = true; S.sound('land'); for (let i = 0; i < 8; i++) S.fx.add({ kind: 'snow', x: this.x, y: this.y - Math.max(0, this.z) - 4, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, r: 2, life: 26 }); }
  },
  draw(g, S) { if (!S.pitAt(this.x)) spot(g, this.x, this.y, 14, 0.4); sprite(g, S.art.props.snowball, this.x, this.y - this.z); },
});
export const thrower = (x, y = 304, z = 0, look = 'thrower', flat = false) => foe('thrower', x, y, {
  look, z, base: z, lift: z ? 319 : undefined, wait: 70,
  update(S) {
    this.age++;
    if (this.out) { this.lift = undefined; return this.tumble(); }
    const p = S.p, d = p.x - this.x;
    this.face = Math.sign(d) || -1;
    this.pace = 14;
    if (Math.abs(d) < 330 && Math.abs(d) > 30 && !S.script && !(flat && d > 0)) this.wait--; else if (flat) { this.wait = Math.max(this.wait, 40); this.mode = 'walk'; } // fast balls never come from behind
    if (this.wait < 26) this.mode = 'throw';
    this.alert = flat && this.wait < 34 ? 1 : 0;
    if (this.wait <= 0) {
      this.wait = flat ? 96 : 108;
      this.mode = 'walk';
      const T = 47 + (z > 40 ? 12 : 0);
      S.sound('throw');
      if (flat) S.add(snowball(this.x + this.face * 12, this.y, z + 40, this.face * 4.6, clamp((p.y - this.y) / Math.max(30, Math.abs(d) / 4.6), -0.9, 0.9), 0, 1));
      else S.add(snowball(this.x + this.face * 8, this.y, z + 38, clamp((d + p.vx * 20) / T, -3.6, 3.6), (p.y - this.y) / T, 3.4));
    }
    meet(S, this, 3);
  },
});
/** Fast ball at head height: roll under it. */
export const pitcher = (x, y = 304, look = 'thrower') => thrower(x, y, 0, look, true);
/** Propeller-hat patrol. */
export const flyer = (x, z = 90, y = 304, sway = 46) => foe('flyer', x, y, {
  home: x, z, z0: z, mode: 'fly', pace: 3,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    this.x = this.home + Math.sin(this.age * 0.016) * sway;
    this.z = this.z0 + Math.sin(this.age * 0.041) * 16;
    this.y += clamp(S.p.y - this.y, -0.25, 0.25);
    this.face = Math.sign(S.p.x - this.x) || -1;
    meet(S, this, 3, 13, 13, 40);
  },
});
export const crab = (x, y = 304, range = 90) => foe('crab', x, y, {
  home: x, pace: 5, dir: -1, pinch: true, // claws: jump, never roll
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    // Scuttles in bursts, then thinks about it
    const c0 = this.age % 100;
    if (c0 === 0) this.dir = Math.abs(this.x - this.home) > range ? Math.sign(this.home - this.x) : Math.random() < 0.65 ? Math.sign(S.p.x - this.x) : -this.dir;
    if (c0 < 56) { const nx = this.x + this.dir * 1.7; if (!S.pitAt(nx + this.dir * 14)) this.x = nx; this.y = clamp(this.y + Math.sin(this.age * 0.05) * 0.5, 274, 334); this.pace = 4; } else this.pace = 40;
    meet(S, this, 2, 13, 11, 24);
  },
});
/** Leaps out of the water at regular intervals. */
export const fish = (x, phase = 0, y = 304) => ({
  foe: true, kind: 'fish', pinch: true, x, y, z: -60, vz: 0, key: y, age: phase,
  update(S) {
    if (this.out) { this.vz -= 0.34; this.z += this.vz; this.x += this.vx; if (this.z < -60) this.gone = true; return; }
    const c = ++this.age % 118, seen = Math.abs(x - S.cam - 320) < 340;
    if (c === 0) { this.vz = 8.1; this.z = -30; if (seen) { S.sound('splash'); S.splash(x, y); } }
    if (c < 60) { this.vz -= 0.24; this.z += this.vz; if (this.z < -30 && c > 20) this.z = -60; }
    if (this.z < -40) return;
    meet(S, this, 2, 9, 14, 22);
  },
  draw(g, S) { if (this.z < -44 && !this.out) return; const f = S.art.fish.walk; turned(g, f[Math.floor(S.t / 5) % 2], this.x, this.y - this.z - 12, this.out ? S.t * 0.3 : -clamp(this.vz * 0.16, -1.2, 1.2)); },
});

/** The Warden: slides, hops, lobs snowballs and fires them straight. Five good stomps settle it. */
export const warden = (x, y = 300) => ({
  foe: true, kind: 'warden', x, y, z: 0, vz: 0, vx: 0, face: -1, age: 0, hp: 5, plan: 'idle', wait: 60, inv: 0, look: 'walk',
  get key() { return this.y; },
  next(S) {
    const list = this.hp === 5 ? ['slide', 'hop', 'hop'] : this.hp === 4 ? ['volley', 'slide', 'hop', 'hop'] : this.hp === 3 ? ['throw', 'slide', 'volley', 'hop', 'hop'] : ['volley', 'slide', 'hop', 'hop', 'throw', 'hop'];
    this.turn = (this.turn ?? -1) + 1;
    this.plan = list[this.turn % list.length];
    this.wait = this.plan === 'slide' ? 46 : this.plan === 'throw' ? 34 : this.plan === 'volley' ? 44 : 26;
    if (this.plan === 'slide') S.sound('honk');
    if (this.plan === 'volley') S.sound('alert');
    this.balls = 3;
  },
  update(S) {
    this.age++;
    const p = S.p, d = p.x - this.x;
    if (this.inv > 0) this.inv--;
    if (this.out || S.script) return;
    if (!S.bossOn) { this.look = 'walk'; return; } // he waits for the fight to begin
    const fast = 1 + (5 - this.hp) * 0.1;
    if (this.plan === 'idle') { this.look = 'walk'; this.face = Math.sign(d) || -1; if (--this.wait <= 0) this.next(S); } else if (this.plan === 'slide') {
      if (this.wait > 0) { this.wait--; this.look = 'walk'; this.face = Math.sign(d) || -1; this.y += clamp(p.y - this.y, -1, 1); if (!this.wait) { this.vx = this.face * 4.4 * fast; S.sound('throw'); } } else {
        this.look = 'slide'; this.x += this.vx;
        S.fx.add({ kind: 'snow', x: this.x - this.vx * 9, y: this.y - 4, vx: 0, vy: -Math.random() * 2, r: 2, life: 22 });
        if (this.x < S.left + 60 || this.x > S.right - 60) { this.x = clamp(this.x, S.left + 60, S.right - 60); this.plan = 'dizzy'; this.wait = 120; S.sound('slam'); S.shake(9); }
      }
    } else if (this.plan === 'dizzy') { this.look = 'dizzy'; if (--this.wait <= 0) { this.plan = 'idle'; this.wait = 24; } } else if (this.plan === 'volley') { // three straight ones: roll under
      this.look = 'throw'; this.face = Math.sign(d) || -1; this.y += clamp(p.y - this.y, -0.8, 0.8);
      if (--this.wait <= 0) { S.sound('throw'); S.add(snowball(this.x + this.face * 26, this.y + 1, 40, this.face * 4.4 * fast, 0, 0, 1)); this.wait = 52 / fast; if (--this.balls <= 0) { this.plan = 'idle'; this.wait = 50; } }
    } else if (this.plan === 'throw') {
      this.look = 'throw'; this.face = Math.sign(d) || -1;
      if (--this.wait <= 0) { S.sound('throw'); S.add(snowball(this.x + this.face * 14, this.y, 66, clamp(d / 50, -3.8, 3.8), (p.y - this.y) / 50, 2.8)); this.wait = 26; if (--this.balls <= 0) { this.plan = 'idle'; this.wait = 60; } }
    } else if (this.plan === 'hop') {
      if (this.wait > 0) { this.wait--; this.look = 'walk'; this.face = Math.sign(d) || -1; if (!this.wait) { this.vz = 7.6; this.vx = clamp(d / 42, -3.4, 3.4); this.vy = clamp((p.y - this.y) / 42, -1.2, 1.2); S.sound('boing'); } } else {
        this.look = 'jump'; this.vz -= 0.36; this.z += this.vz; this.x = clamp(this.x + this.vx, S.left + 50, S.right - 50); this.y = clamp(this.y + this.vy, 274, 332);
        if (this.z <= 0) { this.z = 0; this.plan = 'idle'; this.wait = 44 / fast; S.sound('slam'); S.shake(8); S.add(wave(this.x, this.y, -1)); S.add(wave(this.x, this.y, 1)); }
      }
    }
    const slide = this.look === 'slide', c = clash(S, this, slide ? 38 : 24, 17, slide ? 42 : 74);
    if (c === 'stomp') {
      p.bounce(8);
      p.vx = -Math.sign(d || 1) * -2.4;
      if (this.inv) { S.sound('boing'); return; }
      this.inv = 90; this.hp--; S.shake(8); S.sound('stomp'); S.sound('honk');
      for (let i = 0; i < 14; i++) S.twinkle(this.x + (Math.random() - 0.5) * 50, this.y - 60 - Math.random() * 40);
      if (this.hp <= 0) { this.out = true; S.wardenDown(this); } else { this.plan = 'dizzy'; this.wait = 50; this.z = 0; this.turn = -1; }
    } else if (c === 'bump' && this.plan !== 'dizzy' && !this.inv) S.hurt(this.x);
  },
  draw(g, S) {
    const set = S.art.warden, f = set[this.look], sp = this.look === 'slide' ? 3 : 7;
    spot(g, this.x, this.y, 62, 0.45);
    if (this.inv && !this.out && this.age % 6 < 2) return;
    const warn = (this.plan === 'slide' || (this.plan === 'volley' && this.balls === 3)) && this.wait > 0;
    sprite(g, f[Math.floor(this.age / sp) % f.length], this.x + (warn ? Math.sin(this.age * 1.6) * 2 : 0), this.y - this.z + 3, this.face < 0);
    if (warn) S.mark(g, this.x, this.y - 98);
    if (this.plan === 'dizzy' || this.out) for (let i = 0; i < 4; i++) { const a = this.age * 0.09 + (i * TAU) / 4; S.starlet(g, this.x + Math.cos(a) * 26, this.y - this.z - 84 + Math.sin(a) * 7); }
  },
});
/** Ripple of snow running along the floor after a heavy landing. */
const wave = (x, y, dir) => ({
  kind: 'wave', x, y, z: 0, age: 0, get key() { return this.y + 6; },
  update(S) {
    this.age++;
    this.x += dir * 3;
    if (this.age > 58) this.gone = true;
    const p = S.p;
    if (Math.abs(p.x - this.x) < 12 && Math.abs(p.y - this.y) < 24 && p.z < 14) S.hurt(this.x);
  },
  draw(g) {
    const h = 17 * Math.min(1, this.age / 6, (58 - this.age) / 14);
    for (let i = -3; i <= 3; i++) { const q = Math.max(0, h * (1 - Math.abs(i) * 0.2)), X = Math.round(this.x + i * 4 - dir * Math.abs(i) * 2), Y = Math.round(y + i * 6); g.fillStyle = '#6c98d8'; g.fillRect(X - 5, Y - q, 10, q); g.fillStyle = '#f0f8ff'; g.fillRect(X - 4, Y - q, 7, q * 0.6); }
  },
});
export { snowball };
