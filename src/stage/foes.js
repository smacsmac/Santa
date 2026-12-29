// Everyone who would rather keep Santa in prison.
// S.p is the hero nearest to whoever is being updated.
import { sprite, turned, spot } from './draw.js';
import { LANE } from './player.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
/** Did the hero land on this one, or bump into it? */
function clash(S, e, rx = 13, h = 42) {
  const p = S.p, dx = Math.abs(p.x - e.x);
  if (S.script || p.stun || p.globe) return false;
  if (dx < rx + 14 && p.vz < -0.4 && p.z > e.z + h * 0.42 && p.z < e.z + h + 12) return 'stomp';
  if (dx < rx + 7 && p.z < e.z + h - 9 && p.z + p.tall - 6 > e.z) return 'bump';
  return false;
}
/** A hero and an enemy meet: stomped from above, bowled over by a roll, or ouch. */
function meet(S, e, reward, rx, h) {
  const c = clash(S, e, rx, h);
  if (!c) return;
  if (c === 'stomp' && !e.spiky) stomped(S, e, reward);
  else if (c === 'bump' && S.p.roll && !e.pinch) { S.sound('stomp'); S.shake(3); S.knock(e, reward); e.vz = 6; e.vx = S.p.way * 3.4; } else if (c === 'stomp' || e.mode !== 'sleep') S.hurt(e.x);
}
const stomped = (S, e, reward = 2) => { S.p.bounce(S.p.ctl.jump ? 7.4 : 5.2); S.sound('stomp'); S.knock(e, reward); };
/** One stroke of a sabre is enough for any penguin. */
const zapped = (S, e, p, reward) => { S.sound('zap'); S.shake(2); S.knock(e, reward); e.vz = 5.4; e.vx = p.face * 3.6; };
/** Shared shape of a walking enemy. */
const foe = (kind, x, more) => ({
  foe: true, kind, x, y: LANE, z: 0, vz: 0, vx: 0, face: -1, age: Math.floor(Math.abs(x) % 97), mode: 'walk', half: 13, high: 42,
  get key() { return this.y; },
  cut(S, p) { zapped(S, this, p, 3); },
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
/** Patrols; comes a little closer when it notices someone. */
export const guard = (x, range = 70, o = {}) => foe('guard', x, {
  home: x, base: o.z ?? 0, z: o.z ?? 0, dir: -1, mode: o.asleep ? 'sleep' : 'walk', ...o.more,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    const p = S.p, d = p.x - this.x;
    if (this.mode === 'walk') {
      const sees = Math.abs(d) < 130 && !o.z;
      if (sees) this.dir = Math.sign(d) || 1; else if (Math.abs(this.x - this.home) > range) this.dir = Math.sign(this.home - this.x);
      const nx = this.x + this.dir * (sees ? 0.9 : 0.55);
      if (Math.abs(nx - this.home) < range + 6 && !(S.pitAt(nx + this.dir * 12) && !o.z)) this.x = nx;
      this.face = this.dir;
      this.pace = sees ? 5 : 7;
    }
    meet(S, this, o.asleep ? 4 : 2);
  },
});
/** Penguin on holiday. Same job, smarter outfit. */
export const lounger = (x, range) => guard(x, range, { more: { look: 'beach' } });
/** Icicle helmet: no landing on this one. Roll! */
export const spiky = (x, range) => guard(x, range, { more: { look: 'spike', spiky: true } });
/** In the temple they wear pith helmets. */
export const digger = (x, range, o = {}) => guard(x, range, { ...o, more: { look: 'digger' } });
/** Belly-slider: spots someone, honks, then comes flying across the ice. */
export const slider = (x, look = 'guard') => foe('slider', x, {
  look, alert: 0,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    const d = S.p.x - this.x;
    if (this.mode === 'walk') {
      this.face = Math.sign(d) || -1;
      this.pace = 12;
      if (this.alert) { if (--this.alert === 0) { this.mode = 'slide'; this.high = 25; this.half = 20; this.pace = 3; this.vx = this.face * 3.7; S.sound('throw'); } } else if (Math.abs(d) < 290 && !S.script) { this.alert = 55; S.sound('honk'); }
    } else {
      this.x += this.vx;
      if (S.t % 2 === 0) S.fx.add({ kind: 'snow', x: this.x - this.vx * 5, y: this.y - 3, vx: -this.vx * 0.2, vy: -Math.random() * 1.4, r: 1 + (S.t % 4 === 0), life: 20 });
      if (this.x < S.cam - 90 || this.x > S.cam + 900) this.gone = true;
    }
    meet(S, this, 3, this.half, this.high);
  },
});
/** Snowball in flight. A `flat` one flies straight at head height. A sabre sends it back. */
const snowball = (x, z, vx, vz, flat = 0) => ({
  kind: 'snowball', x, y: LANE, z, vx, vz, half: 8, high: 8, get key() { return this.y; },
  cut(S, p) {
    this.vx = p.face * 6.4;
    this.vz = 0;
    this.back = flat = true;
    S.sound('zap');
    S.twinkle(this.x, this.y - this.z);
  },
  burst(S) { this.gone = true; S.sound('land'); for (let i = 0; i < 8; i++) S.fx.add({ kind: 'snow', x: this.x, y: this.y - Math.max(0, this.z) - 4, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, r: 2, life: 26 }); },
  update(S) {
    this.x += this.vx;
    if (flat) { if (S.t % 2) S.fx.add({ kind: 'snow', x: this.x - this.vx * 2, y: this.y - this.z + (Math.random() - 0.5) * 6, vx: 0, vy: 0, r: 2, life: 14 }); if (Math.abs(this.x - S.cam - 320) > 420) this.gone = true; } else { this.vz -= 0.17; this.z += this.vz; }
    if (this.back) { // on its way home
      const e = S.things.find((q) => (q.foe || q.idol) && !q.out && !q.gone && Math.abs(q.x - this.x) < (q.half ?? 13) + 9 && this.z > q.z - 6 && this.z < q.z + (q.high ?? 42) + 10);
      if (e) { this.burst(S); e.cut?.(S, { face: Math.sign(this.vx), x: this.x, ball: true }); }
      return;
    }
    const hit = S.team.find((p) => !p.globe && Math.abs(p.x - this.x) < 13 && this.z > p.z - 2 && this.z < p.z + p.tall - 2);
    if (hit?.blocks(S, this.x - this.vx * 4)) { this.vx *= -0.8; this.vz = flat ? 0 : 2.4; this.back = true; return; } // back where it came from
    if (hit) S.hurt(this.x, hit);
    if (hit || (this.z <= 0 && !S.pitAt(this.x)) || this.z < -90) this.burst(S);
  },
  draw(g, S) { if (!S.pitAt(this.x)) spot(g, this.x, this.y, 14, 0.4); sprite(g, S.art.props.snowball, this.x, this.y - this.z); },
});
export const thrower = (x, z = 0, look = 'thrower', flat = false) => foe('thrower', x, {
  look, z, base: z, wait: 80,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    const p = S.p, d = p.x - this.x;
    this.face = Math.sign(d) || -1;
    this.pace = 14;
    if (Math.abs(d) < 330 && Math.abs(d) > 30 && !S.script && !(flat && d > 0)) this.wait--; else if (flat) { this.wait = Math.max(this.wait, 40); this.mode = 'walk'; } // fast balls never come from behind
    if (this.wait < 30) this.mode = 'throw';
    this.alert = flat && this.wait < 40 ? 1 : 0;
    if (this.wait <= 0) {
      this.wait = flat ? 125 : 150;
      this.mode = 'walk';
      const T = 50 + (z > 40 ? 12 : 0);
      S.sound('throw');
      S.add(flat ? snowball(this.x + this.face * 12, z + 40, this.face * 3.9, 0, 1) : snowball(this.x + this.face * 8, z + 38, clamp((d + p.vx * 12) / T, -3.3, 3.3), 3.4));
    }
    meet(S, this, 3);
  },
});
/** Fast ball at head height: roll under it. */
export const pitcher = (x, look = 'thrower') => thrower(x, 0, look, true);
/** Propeller-hat patrol. */
export const flyer = (x, z = 90, sway = 46) => foe('flyer', x, {
  home: x, z, z0: z, mode: 'fly', pace: 3,
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    this.x = this.home + Math.sin(this.age * 0.014) * sway;
    this.z = this.z0 + Math.sin(this.age * 0.036) * 14;
    this.face = Math.sign(S.p.x - this.x) || -1;
    meet(S, this, 3, 13, 40);
  },
});
export const crab = (x, range = 90) => foe('crab', x, {
  home: x, pace: 5, dir: -1, pinch: true, high: 24, // claws: jump, never roll
  update(S) {
    this.age++;
    if (this.out) return this.tumble();
    // Scuttles in bursts, then thinks about it
    const c0 = this.age % 110;
    if (c0 === 0) this.dir = Math.abs(this.x - this.home) > range ? Math.sign(this.home - this.x) : Math.random() < 0.6 ? Math.sign(S.p.x - this.x) : -this.dir;
    if (c0 < 52) { const nx = this.x + this.dir * 1.35; if (!S.pitAt(nx + this.dir * 14)) this.x = nx; this.pace = 4; } else this.pace = 40;
    meet(S, this, 2, 13, 24);
  },
});
/** Leaps out of the water at regular intervals. */
export const fish = (x, phase = 0) => ({
  foe: true, kind: 'fish', pinch: true, x, y: LANE, z: -60, vz: 0, key: LANE, age: phase, half: 10, high: 22,
  cut(S, p) { zapped(S, this, p, 2); },
  update(S) {
    if (this.out) { this.vz -= 0.34; this.z += this.vz; this.x += this.vx; if (this.z < -60) this.gone = true; return; }
    const c = ++this.age % 140, seen = Math.abs(x - S.cam - 320) < 340;
    if (c === 0) { this.vz = 8.1; this.z = -30; if (seen) { S.sound('splash'); S.splash(x, this.y); } }
    if (c < 60) { this.vz -= 0.24; this.z += this.vz; if (this.z < -30 && c > 20) this.z = -60; }
    if (this.z < -40) return;
    meet(S, this, 2, 9, 22);
  },
  draw(g, S) { if (this.z < -44 && !this.out) return; const f = S.art.fish.walk; turned(g, f[Math.floor(S.t / 5) % 2], this.x, this.y - this.z - 12, this.out ? S.t * 0.3 : -clamp(this.vz * 0.16, -1.2, 1.2)); },
});
/** Stone penguin set in a temple wall. It spits snowballs, straight and in time; three hits crack it. */
export const idol = (x, dir = -1, period = 150, phase = 0) => ({
  kind: 'idol', idol: true, x, y: LANE - 14, z: 0, key: LANE - 14, half: 20, high: 76, block: true, wide: 20, tough: 3, age: phase, flash: 0,
  cut(S) {
    this.flash = 10;
    S.shake(3);
    S.puff(this.x, this.y - 40, 4);
    if (--this.tough > 0) { S.sound('crack'); return; }
    this.gone = true;
    S.sound('crack'); S.sound('slam');
    for (let i = 0; i < 12; i++) S.bit(S.art.props.rubble[i % 3], this.x + (Math.random() - 0.5) * 36, this.y - Math.random() * 70, (Math.random() - 0.5) * 6, -2 - Math.random() * 4, i);
    S.candy(5);
    S.pop('+5', this.x, this.y - 70);
  },
  update(S) {
    if (this.flash) this.flash--;
    if (S.script || Math.abs(x - S.p.x) > 420) return;
    const c = ++this.age % period;
    this.warn = c > period - 36;
    if (c === 0) { S.sound('throw'); S.add(snowball(this.x + dir * 24, 41, dir * 3.5, 0, 1)); }
  },
  draw(g, S) {
    spot(g, this.x, this.y, 60, 0.5);
    sprite(g, S.art.props.idol[this.warn ? 1 : 0], this.x + (this.warn && S.t % 4 < 2 ? 1 : 0), this.y + 4, dir > 0);
    if (this.flash) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = this.flash / 14; sprite(g, S.art.props.idol[1], this.x, this.y + 4, dir > 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (this.warn) S.mark(g, this.x + dir * 10, this.y - 84);
  },
});

/** The Warden: slides, hops, lobs snowballs and fires them straight. Four good stomps settle it. */
export const warden = (x) => ({
  foe: true, kind: 'warden', x, y: LANE, z: 0, vz: 0, vx: 0, face: -1, age: 0, hp: 100, shown: 100, plan: 'idle', wait: 70, inv: 0, flat: 0, look: 'walk', half: 26, high: 74, turn: -1,
  get key() { return this.y; },
  next(S) {
    const list = this.hp > 75 ? ['slide', 'hop'] : this.hp > 50 ? ['throw', 'slide', 'hop'] : this.hp > 25 ? ['volley', 'hop', 'slide', 'hop'] : ['slide', 'volley', 'hop', 'throw', 'hop'];
    this.turn++;
    this.plan = list[this.turn % list.length];
    this.wait = this.plan === 'slide' ? 58 : this.plan === 'throw' ? 40 : this.plan === 'volley' ? 56 : 34;
    if (this.plan === 'slide') S.sound('honk');
    if (this.plan === 'volley') S.sound('alert');
    this.balls = 2;
  },
  /** Lose some of the red bar. Once it is empty the fight is over. */
  wound(S, n) {
    this.inv = n > 20 ? 110 : 46;
    this.hp = Math.max(0, this.hp - n);
    this.flat = 24;
    S.freeze = 7; // the whole world holds its breath
    S.shake(8);
    S.sound('stomp');
    S.sound('honk');
    for (let i = 0; i < 14; i++) S.twinkle(this.x + (Math.random() - 0.5) * 50, this.y - this.z - 60 - Math.random() * 40);
    if (this.hp <= 0) { this.out = true; S.wardenDown(this); return; }
    this.plan = 'dizzy';
    this.wait = n > 20 ? 80 : 40;
    this.vx = 0;
    if (n > 20) this.turn = -1;
    if (S.quest.hard && n > 20) { const s = Math.sign(S.p.x - this.x) || 1; S.add(slider(s > 0 ? S.right + 40 : S.left - 40)); } // help arrives, on its belly
  },
  cut(S) { if (S.bossOn && !this.inv && !S.script) this.wound(S, 10); },
  update(S) {
    this.age++;
    const p = S.p, d = p.x - this.x;
    if (this.inv > 0) this.inv--;
    if (this.flat > 0) this.flat--;
    this.shown += (this.hp - this.shown) * 0.04; // the pale part of the bar catches up slowly
    if (this.out || S.script) return;
    if (!S.bossOn) { this.look = 'walk'; return; } // he waits for the fight to begin
    const fast = 1 + (100 - this.hp) * 0.0025;
    if (this.plan === 'idle') { this.look = 'walk'; this.face = Math.sign(d) || -1; if (--this.wait <= 0) this.next(S); } else if (this.plan === 'slide') {
      if (this.wait > 0) { this.wait--; this.look = 'walk'; this.face = Math.sign(d) || -1; if (!this.wait) { this.vx = this.face * 3.7 * fast; S.sound('throw'); } } else {
        this.look = 'slide'; this.x += this.vx;
        S.fx.add({ kind: 'snow', x: this.x - this.vx * 9, y: this.y - 4, vx: 0, vy: -Math.random() * 2, r: 2, life: 22 });
        if (this.x < S.left + 60 || this.x > S.right - 60) { this.x = clamp(this.x, S.left + 60, S.right - 60); this.plan = 'dizzy'; this.wait = 150; S.sound('slam'); S.shake(9); }
      }
    } else if (this.plan === 'dizzy') { this.look = 'dizzy'; if (this.z > 0) { this.vz -= 0.4; this.z = Math.max(0, this.z + this.vz); } if (--this.wait <= 0) { this.plan = 'idle'; this.wait = 34; this.z = 0; } } else if (this.plan === 'volley') { // straight ones: roll under
      this.look = 'throw'; this.face = Math.sign(d) || -1;
      if (--this.wait <= 0) { S.sound('throw'); S.add(snowball(this.x + this.face * 26, 40, this.face * 3.8, 0, 1)); this.wait = 66; if (--this.balls <= 0) { this.plan = 'idle'; this.wait = 60; } }
    } else if (this.plan === 'throw') {
      this.look = 'throw'; this.face = Math.sign(d) || -1;
      if (--this.wait <= 0) { S.sound('throw'); S.add(snowball(this.x + this.face * 14, 66, clamp(d / 52, -3.6, 3.6), 2.8)); this.wait = 40; if (--this.balls <= 0) { this.plan = 'idle'; this.wait = 70; } }
    } else if (this.plan === 'hop') {
      if (this.wait > 0) { this.wait--; this.look = 'walk'; this.face = Math.sign(d) || -1; if (!this.wait) { this.vz = 7.6; this.vx = clamp(d / 44, -3, 3); S.sound('boing'); } } else {
        this.look = 'jump'; this.vz -= 0.36; this.z += this.vz; this.x = clamp(this.x + this.vx, S.left + 50, S.right - 50);
        if (this.z <= 0) { this.z = 0; this.flat = 14; this.plan = 'idle'; this.wait = 62 / fast; S.sound('slam'); S.shake(8); S.add(wave(this.x, -1)); S.add(wave(this.x, 1)); }
      }
    }
    const slide = this.look === 'slide', wide = slide ? 38 : 24, tall = slide ? 42 : 74;
    for (const h of S.team) {
      if (h.globe) continue;
      S.p = h;
      const c = clash(S, this, wide, tall), off = h.x - this.x;
      if (!c) continue;
      if (this.inv || this.plan === 'dizzy' && c === 'bump') { // seeing stars: slip off him instead of bobbing on his head
        if (this.inv && !h.leap && h.z > 20) { h.vx = (Math.sign(off) || 1) * 3; h.x += (Math.sign(off) || 1) * 2; }
        continue;
      }
      if (c === 'bump') { S.hurt(this.x); continue; }
      // A clean hit: kick off towards the side with more room
      const roomy = Math.sign(off) || -h.face, dir = this.x + roomy * 190 > S.right - 20 || this.x + roomy * 190 < S.left + 20 ? -roomy : roomy;
      h.z = Math.max(h.z, this.z + tall - 8);
      h.vault(dir);
      this.wound(S, 25);
      break;
    }
  },
  draw(g, S) {
    const set = S.art.warden, f = set[this.look], sp = this.look === 'slide' ? 3 : 7;
    spot(g, this.x, this.y, 62, 0.45);
    if (this.inv && !this.out && !this.flat && this.age % 8 < 2) return;
    const warn = (this.plan === 'slide' || (this.plan === 'volley' && this.balls === 2)) && this.wait > 0, q = this.flat ? Math.cos((24 - this.flat) * 0.5) * (this.flat / 24) * 0.42 : 0;
    g.save();
    g.translate(Math.round(this.x + (warn ? Math.sin(this.age * 1.6) * 2 : 0)), Math.round(this.y - this.z + 3));
    if (q) g.scale(1 + q * 0.7, 1 - q);
    sprite(g, f[Math.floor(this.age / sp) % f.length], 0, 0, this.face < 0);
    g.restore();
    if (warn) S.mark(g, this.x, this.y - 98);
    if (this.plan === 'dizzy' || this.out) for (let i = 0; i < 4; i++) { const a = this.age * 0.09 + (i * TAU) / 4; S.starlet(g, this.x + Math.cos(a) * 26, this.y - this.z - 84 + Math.sin(a) * 7); }
  },
});
/** Ripple of snow running along the floor after a heavy landing. */
const wave = (x, dir) => ({
  kind: 'wave', x, y: LANE, z: 0, age: 0, key: LANE + 6,
  update(S) {
    this.age++;
    this.x += dir * 2.7;
    if (this.age > 54) this.gone = true;
    for (const p of S.team) if (!p.globe && Math.abs(p.x - this.x) < 12 && p.z < 13) S.hurt(this.x, p);
  },
  draw(g) {
    const h = 17 * Math.min(1, this.age / 6, (54 - this.age) / 14);
    for (let i = -3; i <= 3; i++) { const q = Math.max(0, h * (1 - Math.abs(i) * 0.2)), X = Math.round(this.x + i * 4 - dir * Math.abs(i) * 2), Y = Math.round(this.y + i * 6); g.fillStyle = '#6c98d8'; g.fillRect(X - 5, Y - q, 10, q); g.fillStyle = '#f0f8ff'; g.fillRect(X - 4, Y - q, 7, q * 0.6); }
  },
});
export { snowball };
