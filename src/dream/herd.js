// The reindeer. They are shy: while they eat one may come closer, but when they look up, stand
// still! Whoever sits down on one has to calm it, and then has a friend who comes when called,
// and who can do something no other animal can.
import { DeerBones, CALM, blend, gait, pace, graze, alert, buck, leap, nuzzle } from './deer.js';
import * as V from './moves.js';
import { lid, near as byHut, HUT } from './house.js';
import { clamp, lerp, step, damp, dampAngle, turn, add, mul, mad, norm, flat, qmul, qeuler, qfrom, qnlerp, qrot, TAU } from './math.js';

const { sin, cos, abs, max, min, hypot, atan2, PI, exp } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R(), deg = 180 / PI;
export const MEADOW = [22, 72];
/** Who lives there: coat, name, where it likes to stand. The little one is not shy at all. */
const KIN = [['deer', 'CINNAMON', -5, -3], ['deer2', 'SNOWDROP', 5, 2], ['deer3', 'TRUFFLE', -2, 7], ['deer4', 'HONEY', 8, -6], ['fawn', 'BISCUIT', -7, 3]];
const TROT = 6.4, RUN = 12.5, WIDE = 0.5, FLIGHT = 5, LOW = -0.82, GOLD = [1, 0.84, 0.4], BOW = [[1, 0.45, 0.5], [1, 0.8, 0.35], [0.5, 1, 0.55], [0.45, 0.8, 1], [0.8, 0.55, 1]];

export class Herd {
  constructor(W) {
    this.W = W; this.t = 0; this.list = KIN.map(([mesh, name, x, z], i) => { const a = rr(0, TAU), d = { i, mesh, name, baby: mesh === 'fawn', size: mesh === 'fawn' ? 0.58 : 1, home: [MEADOW[0] + x, MEADOW[1] + z], p: [MEADOW[0] + x, 0, MEADOW[1] + z], yaw: a, u: 0, vy: 0, on: true, ph: R(), clock: R() * 9, state: 'graze', t: rr(0, 2), eat: rr(2, 4), turnTo: a, q0: [0, 0, 0, 1], pose: { ...CALM }, body: new DeerBones(), shy: 0, calm: 0, rider: null, mate: null, lean: 0, stuck: 0 }; d.p[1] = W.ground.height(d.p[0], d.p[2]); return d; });
    for (const seat of [0, 1]) { const d = this.list[this.mem[seat]]; if (d) this.belongs(d, seat); } for (const d of this.list) this.dress(d, 0.016);
  }
  /** Which one belongs to whom. */
  get mem() { return (this.W.mem.deer ??= {}); }
  belongs(d, seat) { for (const q of this.list) if (q.seat === seat) q.seat = undefined; d.seat = seat; }
  to(d, s, o = {}) { d.state = s; d.t = 0; d.o = o; }
  mine(p) { return this.list.find((d) => d.seat === p.seat); }

  // --- Coming close -----------------------------------------------------------------------------------------------------------------------
  /** One that somebody could sit on from here. */
  reach(h) {
    if (h.state !== 'stand') return null; let best = null, n = 2.15; for (const d of this.list) { const k = flat(d.p, h.p); if (k > n || abs(d.p[1] - h.p[1]) > 1.5 || ['buck', 'startle'].includes(d.state) || (d.rider && (d.mate || d.u > 2.5))) continue; n = k; best = d; }
    return best && { k: 'deer', p: best.p, up: 2.55 * best.size, text: best.baby ? 'PET' : best.rider ? 'SIT DOWN TOO' : 'RIDE', use: (q) => this.use(q, best) };
  }
  use(h, d) { if (d.baby) { this.W.solo(this.cuddle(h, d)); return; } this.mount(h, d); }
  *cuddle(h, d) { const { W } = this; h.turning = h.spin = h.lit = h.wait = 0; h.v = [0, 0, 0]; this.to(d, 'nuzzle', { h }); W.say('snort', d.p, 0.6, 1.7); yield* W.home.busy(h, { p: d.p }, 2.2, V.stroke, (t) => { if (t > (d.o.n ?? 0) * 0.5 + 0.3) { d.o.n = (d.o.n ?? 0) + 1; W.home.love(add(d.p, [rr(-0.3, 0.3), 1.2, rr(-0.3, 0.3)])); } }); this.to(d, 'graze'); d.fond = 24; d.fan = W.me; W.once('fawn', 'AWW, BISCUIT IS STILL SMALL. BUT NOT SHY AT ALL!', { hold: 0.8 }); }
  mount(h, d) {
    const { W } = this, p = W.me; h.turning = h.spin = h.lit = h.wait = 0; h.want = h.hopWant = 0; h.v = [0, 0, 0]; W.say('hop', h.p); if (d.rider) { d.mate = h; h.to('ride', { deer: d, lead: d.rider }); return; } d.rider = h; h.to('ride', { deer: d }); h.yaw = d.yaw;
    if (d.seat !== undefined) { this.to(d, 'ride'); W.say('snort', d.p); W.once('ride', 'HOLD {roll}: GALLOP. {jump}: LEAP! {hit}: PET. {call}: GET OFF.', { hold: 2 }); return; } this.to(d, 'buck'); d.calm = d.shy; d.seenBy = p; W.say('neigh', d.p); W.once('buck', 'HOLD ON TIGHT! PET IT UNTIL IT IS CALM: {hit} {hit} {hit}', { hold: 1.5 });
  }
  leave(h, hop = true) { const { W } = this, d = h.o.deer, f = h.fwd, s = h.o.lead ? 1 : -1, at = d.p; if (d.rider === h) { d.rider = d.mate; if (d.mate) d.mate.o = { deer: d }; d.mate = null; } else if (d.mate === h) d.mate = null; if (!d.rider && d.state === 'ride') { this.to(d, 'stand'); if (d.on) d.u *= 0.3; } if (!hop) return; h.p = [at[0] + f[2] * 0.75 * s, max(h.p[1], W.ground.heightAt(at[0], at[1] + 1, at[2])), at[2] - f[0] * 0.75 * s]; h.to('air', { jump: true, sprung: true }); h.v = [f[0] * d.u * 0.4 + f[2] * 1.9 * s, 2.6, f[2] * d.u * 0.4 - f[0] * 1.9 * s]; h.slack = 0.4; W.say('hop', h.p); }
  /** Not this time. */
  thrown(h, d) { const { W } = this, f = h.fwd; d.rider = d.mate = null; d.shy = min(0.5, d.calm * 0.5 + 0.1); h.to('air', { jump: true, sprung: true }); h.v = [-f[0] * 3.4, 6.2, -f[2] * 3.4]; h.slack = 0.6; h.squat = 1; W.say('whoosh', h.p); W.say('ouch', h.p, 0.6, 1.2); this.startle(d, h.p); W.tell('OOPS! CATCH YOUR BREATH, AND TRY AGAIN. IT KNOWS YOU A LITTLE BETTER NOW.', { hold: 1.5 }); }
  tamed(h, d) {
    const { W } = this, p = W.me; this.belongs(d, p.seat); this.mem[p.seat] = d.i; W.keep(); this.to(d, 'ride'); W.ears.cue('gift'); W.say('jingle', d.p); W.fx.confetti(add(d.p, [0, 2, 0]), 60); for (let i = 0; i < 9; i++) W.home.love(add(d.p, [rr(-0.9, 0.9), rr(1.2, 2.1), rr(-0.9, 0.9)]), 0.4);
    W.card = { s: d.name, small: 'A NEW FRIEND', t: 0, end: 4.6 }; W.tell('IT LIKES YOU! HOLD {roll}: GALLOP. {jump}: LEAP. {call}: GET OFF.', { hold: 2 }); W.tell('AND IF YOU NEED IT: {call}. IT COMES FROM ANYWHERE!', { hold: 2 }); W.tell('BUT WHAT HAPPENS WHEN YOU LEAP AT A GALLOP AND HOLD {jump}? THE OLD STORY SAYS...', { hold: 2 });
  }
  startle(d, from, kind = 1) { const { W } = this, a = atan2(d.p[0] - from[0], d.p[2] - from[2]), back = atan2(d.home[0] - d.p[0], d.home[1] - d.p[2]), far = hypot(d.home[0] - d.p[0], d.home[1] - d.p[2]); this.to(d, 'startle', { a: far > 18 ? a + turn(back - a) * 0.6 : a + rr(-0.5, 0.5), s: kind * rr(1.5, 2) }); d.scared = (d.scared ?? 0) + 1; W.say('snort', d.p, 1, 1.25); if (d.on) { d.vy = 3.4; d.on = false; } }
  /** Called: it comes, from wherever it is. */
  call(h, p) {
    const d = this.mine(p), { W } = this; if (!d || d.rider || p.scene || p.home || W.arena || p.inside) return !!d; if (flat(d.p, h.p) < 4) { if (p.spot?.p === d.p) { p.spot = null; this.mount(h, d); } return true; } W.say('whistle', h.p); this.to(d, 'come', { p, wait: 0.4 }); W.say('jingle', d.p); if (flat(d.p, h.p) < 62 && abs(d.p[1] - h.p[1]) < 14) return true;
    const e = p.cam.flatForward; for (const [r, a] of [[24, 0], [20, 0.5], [20, -0.5], [14, 0.9], [14, -0.9], [9, 0], [6, 1], [3, 1.5]]) { const x = h.p[0] - (e[0] * cos(a) + e[2] * sin(a)) * r, z = h.p[2] - (e[2] * cos(a) - e[0] * sin(a)) * r, y = W.ground.heightAt(x, h.p[1] + 2, z); if ((y < 0.1 || abs(y - h.p[1]) > 4 || byHut(x, z, 1)) && r > 3) continue; d.p = [x, y, z]; d.yaw = atan2(h.p[0] - x, h.p[2] - z); d.u = 5; d.vy = 0; d.on = true; break; } return true;
  }

  // --- On its back -------------------------------------------------------------------------------------------------------------------------
  ride(h, dt, c) {
    const { W } = this, d = h.o.deer; h.want = 0; if (d.rider !== h && d.mate !== h) { h.to('air', {}); return; } if (W.arena) { this.leave(h); return; } // a duel is fought on one's own feet
    const back = h.o.lead ? 1 : 0;
    if (!back) { const m = hypot(c.mx, c.mz);
      if (d.state === 'buck') {
        d.t += dt; d.calm = max(0, d.calm - dt * 0.055); if (c.hit) { d.calm += 0.072; W.home.love(add(d.body.neck, [rr(-0.2, 0.2), 0.3, rr(-0.2, 0.2)]), 0.26); W.say('pat', h.p); h.patT = 0.2; } h.tire(dt / 7.5); if (R() < dt * 2.2) W.say('hoof', d.p, 1.4); d.turnTo += dt * 2.6 * sin(d.t * 0.9); this.go(d, dt, { a: d.turnTo, v: 2.1 }); if (d.calm >= 1) this.tamed(h, d); else if (h.pep <= 0.001) { this.thrown(h, d); return; }
      } else {
        if (c.hit && (h.patT ?? 0) < -0.3) { h.patT = 0.5; W.home.love(add(d.body.neck, [rr(-0.2, 0.2), 0.4, rr(-0.2, 0.2)]), 0.28); W.say('pat', h.p); W.say('snort', d.p, 0.5, 1.1); } const jump = h.hopWant > 0; if (jump) h.hopWant = 0;
        this.go(d, dt, { a: m > 0.2 ? atan2(c.mx, c.mz) : null, v: m > 0.2 ? (c.dash ? RUN : TROT * clamp(m)) * (1 - 0.25 * h.chill) : 0, jump, hold: c.hold, h }); if (d.rider !== h) return;
      }}
    h.patT = (h.patT ?? 0) - dt; this.dress(d, back ? 0 : dt); const s = d.body.seat(back), up = qrot(d.q0, [0, 1, 0]); h.p = mad(s, up, -0.42); h.v = [sin(d.yaw) * d.u, d.vy, cos(d.yaw) * d.u]; h.yaw = d.yaw; h.lean = 0; h.air = 0; h.floor = h.p[1];
  }
  /** One step over the land. o: { a: which way, v: how fast, jump, hold, h: who rides } */
  go(d, dt, o) {
    const { W } = this, G = W.ground, { p } = d, was = [...p], wet = p[1] < -0.45 && d.on, top = min(o.v ?? 0, wet ? 4.2 : 99); let want = top;
    if (o.a !== null && o.a !== undefined) { const q = turn(o.a - d.yaw), rate = lerp(5.2, 2.3, step(2, RUN, d.u)) * (d.on ? 1 : 0.55), k = clamp(q * 5, -rate, rate); d.yaw += k * dt; if (abs(q) > 1.2) want *= lerp(1, 0.3, step(1.2, 2.4, abs(q))); d.lean = damp(d.lean, clamp(-k * d.u * 0.62, -15, 15), 7, dt); } else d.lean = damp(d.lean, 0, 7, dt);
    d.u += clamp(want - d.u, -(d.on ? 15 : 3) * dt, (d.on ? (d.u < 5 ? 11 : 6.5) : 3) * dt); const f = [sin(d.yaw), 0, cos(d.yaw)];
    if (o.jump && d.on && !wet) { d.vy = 6.9 + d.u * 0.13; d.on = false; d.from = p[1]; d.fly = 0; d.air = 0; W.say('jump', p); W.say('jingle', p, 0.7); W.fx.dust(p, 9, mul(f, d.u * 0.4)); if (o.h) W.buzz(0.25, 70); } else if (o.jump && wet) { d.vy = 5.4; d.on = false; d.from = p[1]; d.fly = 0; d.air = 0; W.fx.splash(p, 16); W.say('splash', p); }
    if (!d.on) {
      d.air = (d.air ?? 0) + dt; const { h } = o, may = h && o.hold && d.u > 5 && d.air > 0.34 && !h.spent && h.pep > 0.02 && !d.fell; d.vy -= (o.hold && d.vy > 0 ? 13 : 19) * dt;
      if (may) { if (!d.fly) { W.say('launch', p, 0.4, 1.4); W.fx.ring(d.body.core, GOLD, 2); W.once('fly', 'THE STORY WAS TRUE! IT CAN FLY, AS LONG AS YOUR STRENGTH LASTS!', { hold: 1.5 }); d.bell = 0; } d.fly = 1; h.tire(dt / FLIGHT); d.vy = damp(d.vy, clamp(((d.from ?? p[1]) + 6.5 - p[1]) * 1.3, -2, 4.6), 9, dt); d.u = damp(d.u, RUN + 1, 1.4, dt); if ((d.bell -= dt) < 0) { d.bell = 0.27; W.say('jingle', p, 0.55, 1 + 0.1 * (Math.floor(d.air * 3.7) % 3)); } } else if (d.fly > 0 && o.hold) d.vy = max(d.vy, -3.6); else if (d.fly > 0) d.fly = max(0, d.fly - dt);
      if (d.fly > 0) for (let n = dt * 110; n > 0; n--) if (R() < n) { const hoof = d.body.m[[14, 17, 20, 23][(R() * 4) | 0]], q = [hoof[12], hoof[13], hoof[14]]; W.fx.put({ p: add(q, [rr(-0.1, 0.1), rr(-0.1, 0.1), rr(-0.1, 0.1)]), v: [rr(-0.4, 0.4), rr(-0.9, 0.1), rr(-0.4, 0.4)], life: rr(0.7, 1.7), s: rr(0.04, 0.11), c: R() < 0.5 ? GOLD : BOW[(R() * 5) | 0], k: R() < 0.5 ? 2 : 0, a: 0.95, g: 0.4, turn: rr(-1, 1) }); }
    }
    p[0] += f[0] * d.u * dt; p[2] += f[2] * d.u * dt; p[1] += d.vy * dt; if (d.on) d.vy = 0;
    // What is in the way: things, houses, the dark, and walls
    const hit = W.solid.push(p, WIDE); if (hit && d.u > 0) { const k = -(f[0] * hit[0] + f[2] * hit[2]); if (k > 0.5) d.u *= exp(-k * 9 * dt); } const l = lid(p[0], p[2]); if ((byHut(p[0], p[2], 0.55) && p[1] < HUT.y + 2.4) || G.under(p[0], p[1] + 0.4, p[2]) || (l && p[1] < l.top - 0.7 && p[1] > HUT.y + 2)) { const dark = G.under(p[0], p[1] + 0.4, p[2]); p[0] = was[0]; p[2] = was[2]; d.u = 0; if (dark && o.h) { W.once('dark', 'IT IS AFRAID OF THE DARK. IT WILL WAIT OUTSIDE FOR YOU.', { hold: 1 }); this.leave(o.h); return; } }
    W.fence(p, was); const now = G.heightAt(was[0], was[1] + 0.3, was[2]), run = hypot(p[0] - was[0], p[2] - was[2]); let floor = W.solid.floor(p[0], p[2], max(p[1], was[1]) + 0.2);
    if (run > 1e-4) { const q = [was[0] + f[0] * 0.75, was[2] + f[2] * 0.75], rise = (G.heightAt(q[0], was[1] + 0.3, q[1]) - now) / 0.75; if (floor > p[1] + 0.02 && rise > 1.15 && floor > was[1] + 0.01) { const n = G.normal(p[0], p[2], 1), k = hypot(n[0], n[2]) || 1, a = [n[0] / k, n[2] / k], into = -(f[0] * a[0] + f[2] * a[1]); p[0] = was[0]; p[2] = was[2]; if (into > 0) { const s = d.u * dt * (1 - into * 0.6), t = [f[0] + a[0] * into, f[2] + a[1] * into]; if (into < 0.92) { p[0] += t[0] * s; p[2] += t[1] * s; } d.u *= exp(-into * 7 * dt); } floor = W.solid.floor(p[0], p[2], max(p[1], was[1]) + 0.2); d.wall = 0.3; } } d.wall = (d.wall ?? 0) - dt;
    floor = max(floor, LOW); if (p[1] <= floor || (d.on && p[1] - floor < 0.55)) { if (!d.on) { const hard = clamp(-d.vy / 13); d.on = true; d.fly = 0; d.fell = false; d.squat = 0.4 + hard; W.say(floor < -0.3 ? 'splash' : 'land', p, 0.5 + hard * 0.5); if (floor < -0.3) W.fx.splash(p, 22); else W.fx.dust(p, 8 + Math.round(8 * hard), mul(f, d.u * 0.25)); if (o.h) { W.cam.shake(0.08 + hard * 0.16); W.buzz(0.3 * hard, 80); } } p[1] = d.on ? (p[1] > floor ? damp(p[1], floor, 26, dt) : floor) : floor; d.vy = 0; } else if (d.on) { d.on = false; d.air = 0; d.fly = 0; d.from = p[1]; d.vy = 0; d.fell = false; }
    const n = d.on && floor > LOW + 0.05 ? G.normal(p[0], p[2], 1.3) : [0, 1, 0]; if (d.on && n[1] < 0.56) { const k = hypot(n[0], n[2]) || 1; p[0] += (n[0] / k) * 5 * dt; p[2] += (n[2] / k) * 5 * dt; } const tilt = d.on ? norm([n[0] * 0.8, n[1], n[2] * 0.8]) : [0, 1, 0]; d.q0 = qnlerp(d.q0, qfrom([0, 1, 0], tilt), 1 - exp(-(d.on ? 9 : 2.5) * dt));
    const was2 = d.ph, v = d.on ? d.u : d.u * 0.5; d.ph += pace(v) * dt; if (d.on && d.u > 0.5) { const q = d.u > 7 ? 3 : 2; if (Math.floor(d.ph * q) !== Math.floor(was2 * q)) { W.say(wet ? 'wade' : 'hoof', p, clamp(0.35 + d.u / 12) * (d.size < 1 ? 0.4 : 1), rr(0.92, 1.08)); if (wet) W.fx.ripple([p[0], 0.03, p[2]]); else if (d.u > 5) W.fx.dust(add(p, mul(f, -0.5)), 2, mul(f, d.u * 0.15)); if (o.h && d.u > 7 && R() < 0.5) W.say('jingle', p, 0.22); } }
    if (d.u > 6 && o.h) for (const e of W.foes) if (!e.gone && !e.boss && flat(e.p, p) < e.r + 0.8 && abs(e.p[1] - p[1]) < 1.4 && (e.rammed ?? -9) < W.t - 1) { e.rammed = W.t; e.struck(o.h, { id: (o.h.ids = (o.h.ids ?? 0) + 1), power: 2, slam: true, side: 1, dir: f }); }
  }
  /** Bones, ears and tail. */
  dress(d, dt) {
    if (!dt) return; d.clock += dt; const t = d.clock, s = d.state; let q, k = 9; if (s === 'buck') { q = buck(d.t); k = 22; } else if (!d.on) { q = leap(t, clamp(d.vy / 7, -1, 1)); if (d.fly > 0) q = blend(q, { ...gait(t * 1.9, 9, t), tip: [-10 * clamp(d.vy / 5, -1, 1), 0, 0] }, 0.72); k = 11; } else if (d.u > 0.25) { q = gait(d.ph, d.u, t); k = 26; } else if (s === 'look' || (s === 'graze' && d.fond > 0)) q = alert(t, d.at ?? 0); else if (s === 'nuzzle') q = nuzzle(t); else if (s === 'graze' || (s === 'stand' && d.t > 3 && t % 11 < 7 && !d.rider)) { q = graze(t); k = 4.5; } else q = gait(d.ph, 0, t);
    if (d.seat !== undefined && s === 'stand' && d.at !== undefined) q = { ...q, neck: [q.neck[0], q.neck[1] + d.at * 0.4, 0] }; d.squat = damp(d.squat ?? 0, 0, 7, dt); d.pose = blend(d.pose, q, 1 - exp(-k * dt)); const o = { ...d.pose }; if ((t * 0.31) % 1 < 0.03) o.face = [0.08, o.face[1]]; if (d.squat > 0.01) o.at = [o.at[0], o.at[1] - 0.16 * d.squat, o.at[2]];
    d.body.solve(o, d.p, qmul(d.q0, qeuler(0, d.yaw * deg, d.lean)), d.size);
  }

  // --- Left alone --------------------------------------------------------------------------------------------------------------------------
  step(dt) {
    const { W } = this, G = W.ground; this.t += dt; W.each((h, p) => { if (p.playing && !p.spot && !p.sled && !W.fight && !W.arena) p.spot = this.reach(h); });
    for (const d of this.list) {
      for (const k of ['rider', 'mate']) { const h = d[k]; if (h && (h.state !== 'ride' || h.o.deer !== d)) { d[k] = null; if (k === 'rider' && d.mate) { d.rider = d.mate; d.mate = null; d.rider.o = { deer: d }; } if (!d.rider && ['ride', 'buck'].includes(d.state)) this.to(d, d.seat === undefined ? 'graze' : 'stand'); } } if (d.rider) { if (d.rider.o.lead) d.rider.o = { deer: d }; continue; }
      const who = W.near(d.p), h = who.hero, far = flat(h.p, d.p), m = atan2(h.p[0] - d.p[0], h.p[2] - d.p[2]); if (far > 120 && d.state !== 'come') continue; d.t += dt; d.fond = max(0, (d.fond ?? 0) - dt); const see = clamp(turn(m - d.yaw) * deg, -75, 75); d.at = damp(d.at ?? 0, far < 16 ? see : 0, 4, dt); G.notice(d.p); this[`_${d.state}`](d, dt, { who, h, far, m, loud: ['soar', 'launch', 'glide', 'sled', 'ride'].includes(h.state) || (h.state !== 'stand' && h.state !== 'scene' && h.state !== 'swim') || h.lit > 0.4 }); this.dress(d, dt);
    }
    G.notice(W.hero.p); W.each((h, p) => { if (W.busy || W.arena || !p.playing || W.line || W.queue.length || this.mine(p)) return; const d = this.list.find((q) => !q.baby && q.seat === undefined && flat(q.p, h.p) < 20); if (d) W.once('herd', 'SHHH, REINDEER! COME CLOSER WHILE THEY EAT. WHEN ONE LOOKS UP: DO NOT MOVE!', { hold: 2 }); });
  }
  /** Eating. Somebody is coming? Then it looks up every now and then. */
  _graze(d, dt, { who, h, far, loud }) {
    const wild = d.seat === undefined && !d.baby, tame = d.baby && d.fond > 0 && d.fan; if (tame && far < 40) { const q = d.fan.hero, n = flat(q.p, d.p); this.go(d, dt, { a: n > 2.4 ? atan2(q.p[0] - d.p[0], q.p[2] - d.p[2]) : null, v: n > 3 ? min(7, n) : 0 }); return; } const u = hypot(h.v[0], h.v[2]); if (wild && far < 7.5 && (loud || u > 6.4) && !who.scene) { this.startle(d, h.p); return; }
    if (wild && far < 15 && d.t > d.eat) { for (const q of this.list) if (q === d || (q.state === 'graze' && q.seat === undefined && !q.baby && flat(q.p, h.p) < 20)) this.to(q, 'look'); /* all of them at once, so that one can count along */ this.W.say('notice', d.p, 0.35, 1.5); return; } const off = hypot(d.home[0] - d.p[0], d.home[1] - d.p[2]); if (d.walk > 0) { d.walk -= dt; this.go(d, dt, { a: d.turnTo, v: off > 14 ? 2.6 : 0.9 }); } else { this.go(d, dt, { a: null, v: 0 }); if ((d.idle = (d.idle ?? rr(2, 6)) - dt) < 0 && far > 9) { d.idle = rr(3, 9); d.walk = off > 14 ? 3 : rr(0.8, 2); d.turnTo = off > 7 ? atan2(d.home[0] - d.p[0], d.home[1] - d.p[2]) + rr(-0.5, 0.5) : rr(0, TAU); } }
  }
  /** One, two, three, sun! */
  _look(d, dt, { who, h, far, m, loud }) {
    this.go(d, dt, { a: abs(turn(m - d.yaw)) > 1.3 ? m : null, v: 0 }); const u = hypot(h.v[0], h.v[2]), kind = min(1, (d.scared ?? 0) * 0.16), grace = 0.62 + 0.35 * kind; if (d.t > grace && far < 15 && !who.scene && (loud || u > 0.7 + 1.1 * kind) && far > 1.9) { this.startle(d, h.p); return; } if (d.t > grace + lerp(1.25, 0.7, kind) || far > 17) { this.to(d, 'graze'); d.eat = rr(1.5, 2.6) + kind; }
  }
  _startle(d, dt) { this.go(d, dt, { a: d.o.a, v: d.t < d.o.s ? 10.5 : 0, jump: d.wall > 0 && d.t > 0.5 && R() < dt * 2 }); if (d.t > d.o.s + 0.8) { this.to(d, 'graze'); d.eat = rr(2, 3); } }
  _nuzzle(d, dt, { m }) { this.go(d, dt, { a: abs(turn(m - d.yaw)) > 0.3 ? m : null, v: 0 }); if (d.t > 4) this.to(d, 'graze'); }
  /** A friend waits, and looks where one is. */
  _stand(d, dt, { far, m }) { this.go(d, dt, { a: far < 14 && abs(turn(m - d.yaw)) > 1.5 && d.t > 1.2 ? m : null, v: 0 }); }
  _come(d, dt) {
    const { W } = this, h = d.o.p.hero, n = flat(h.p, d.p), a = atan2(h.p[0] - d.p[0], h.p[2] - d.p[2]); if (n < 2.3 && abs(h.p[1] - d.p[1]) < 2) { this.go(d, dt, { a, v: 0 }); if (d.u < 0.4) { this.to(d, 'stand'); W.say('snort', d.p, 0.8, 1.1); W.home.love(add(d.p, [0, 2, 0])); } return; }
    d.stuck = d.wall > 0 || d.u < 1 ? d.stuck + dt : max(0, d.stuck - dt); this.go(d, dt, { a: a + (d.stuck > 0.6 ? 0.9 * sin(d.t * 2) : 0), v: n > 7 ? 12 : lerp(2, 8, clamp((n - 2) / 5)), jump: d.stuck > 0.5 && R() < dt * 4 }); if (d.t > 16 || d.stuck > 4) { const f = h.fwd; W.fx.poof(add(d.p, [0, 1, 0])); d.p = [h.p[0] - f[0] * 2.4, h.p[1], h.p[2] - f[2] * 2.4]; d.p[1] = W.ground.heightAt(d.p[0], h.p[1] + 1, d.p[2]); d.u = 0; d.stuck = 0; W.fx.poof(add(d.p, [0, 1, 0])); W.say('poof', d.p); this.to(d, 'stand'); }
  }
  _ride(d, dt) { this.to(d, 'stand'); this.go(d, dt, { a: null, v: 0 }); }
  _buck(d, dt) { this.to(d, 'graze'); this.go(d, dt, { a: null, v: 0 }); }
  draw({ people, one }) { const e = this.W.cam.eye, near = this.W.view.q.view; for (const d of this.list) { if (flat(d.p, e) > 130 * near) continue; people.push({ mesh: d.mesh, body: d.body, flash: [0, 0], deer: d }); if (d.seat !== undefined) people.push({ mesh: d.seat ? 'gear2' : 'gear', body: d.body, flash: [0, 0], deer: d }); if (d.mesh === 'deer') one(d.body.nose, 0.3, [1, 0.2, 0.2], 0.4, 0); } }
}
