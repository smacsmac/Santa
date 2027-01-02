// What there is to do on the gingerbread peak: fires that somebody has to light, a cold that
// only slows one down, sleds that wait at the top, and a bell that knows the way back up.
import { PEAK, TOP, REST, CAMP, START, spot, downhill, lane, frost, guide, nearPeak } from './peak.js';
import { TAKEOFF, SPAN, GOAL, LIPS, HALF, STARS, along, locate, course, powder, nearCream } from './track.js';
import * as V from './moves.js';
import { tr, language } from '../core/lang.js';
import { clamp, lerp, step, damp, dampAngle, turn, add, sub, mul, mad, mix3, norm, flat, qmul, qeuler, qfrom, qnlerp, qrot, TAU } from './math.js';

const { sin, cos, abs, max, min, hypot, atan2, floor, PI, exp } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R();
const SNOW = [0.97, 0.99, 1], ICE = [0.7, 0.9, 1], GLOW = [1, 0.66, 0.28], WARM = 75, FALL = 19, FAST = 22;
const deg = 180 / PI;
/** Two at the top, in front of the rainbow, two behind it on the ice cream, and two half-way up the gingerbread. */
const SLEDS = [[TAKEOFF.s, 0.95], [TAKEOFF.s, -0.95], [SPAN[1].s + 7, 1.2], [SPAN[1].s + 7, -1.2], [REST - 0.045, 0.16], [REST - 0.045, 0.34]];
const stand = ([a, b], i) => { if (i > 3) { const [x, z] = spot(a, b); return [x, z, downhill(lane(x, z).a)]; } const p = along(a); return [p.x + cos(p.yaw) * b, p.z - sin(p.yaw) * b, p.yaw]; };

export class Summit {
  constructor(W) {
    this.W = W; const m = (W.mem.peak ??= {}); m.lit ??= []; for (const f of W.fires) if (f.peak) f.out = !m.lit.includes(f.peak); this.flakes = 0; this.top = [PEAK.x, W.ground.height(PEAK.x, PEAK.z), PEAK.z];
    this.sleds = SLEDS.map((S, i) => { const [x, z, way] = stand(S, i), o = { i, home: [x, W.ground.height(x, z), z], way, rider: null, mate: null, u: 0 }; this.back(o); return o; });
    this.stars = STARS.map(([s, off]) => { const p = along(s), x = p.x + cos(p.yaw) * off, z = p.z - sin(p.yaw) * off; return { p: [x, W.ground.heightAt(x, p.y + 1, z) + 0.75, z], yaw: p.yaw, t: 9 }; });
  }
  get mem() { return (this.W.mem.peak ??= { lit: [] }); }
  /** A sled stands where it belongs. */
  back(o) { const { W } = this, n = W.ground.normal(o.home[0], o.home[2], 1); Object.assign(o, { p: [...o.home], yaw: o.way, rider: null, mate: null, u: 0, idle: 0, moved: false, big: 0 }); o.q0 = qfrom([0, 1, 0], n); o.q = qmul(o.q0, qeuler(0, o.yaw * deg, 0)); }

  // --- Fires -------------------------------------------------------------------------------------------------------------------------------
  /** The sabre touches what is left of a fire. */
  strike(h, o) { const { W } = this; for (const f of W.fires) if (f.out && flat(f.p, h.p) < 0.8 + o.reach && abs(f.p[1] - h.p[1]) < 1.8) this.kindle(f); }
  kindle(f) {
    const { W } = this; if (f.peak === 3) { W.home.lit(); return; } f.out = false; if (!this.mem.lit.includes(f.peak)) this.mem.lit.push(f.peak); W.keep(); W.say('kindle', f.p); W.ears.cue('safe'); W.fx.ring(add(f.p, [0, 0.6, 0]), GLOW, 2); W.fx.wave(f.p, GLOW, 4); W.cam.shake(0.15); W.buzz(0.4, 120); for (let i = 0; i < 40; i++) W.fx.put({ p: add(f.p, [rr(-0.3, 0.3), rr(0.1, 0.5), rr(-0.3, 0.3)]), v: [rr(-1.6, 1.6), rr(2, 5.4), rr(-1.6, 1.6)], life: rr(0.7, 1.8), s: rr(0.02, 0.05), c: R() < 0.5 ? [1, 0.8, 0.4] : [1, 0.5, 0.15], k: 0, drag: 0.8, g: 0.6 });
    W.news(f.peak === 2 ? 'THE HIGHEST FIRE OF ALL!' : 'A WARM PLACE!', { low: true, sub: f.peak === 2 ? 'EVERYBODY IN THE VALLEY CAN SEE IT' : 'THE WARMTH STAYS WITH YOU FOR A WHILE' });
  }

  // --- The cold ------------------------------------------------------------------------------------------------------------------------------
  /** It makes one slow, and nothing else. */
  weather(h, p, dt) {
    const { W } = this, { fx } = W, c = p.dark > 0.3 ? 0 : frost(h.p), near = W.fires.find((f) => !f.out && !f.blue && flat(f.p, h.p) < 3.6 && abs(f.p[1] - h.p[1]) < 2); p.cold = damp(p.cold ?? 0, c, 2, dt);
    if (near) { if (h.chill > 0.3 && !p.scene) p.thawed = true; h.chill = max(0, h.chill - dt / 2.4); if (c > 0 || h.chill > 0 || nearPeak(h.p[0], h.p[2], 90)) h.cosy = min(WARM, h.cosy + dt * 30); if (p.thawed && h.chill < 0.02) { p.thawed = false; W.say('heart', h.p); W.once('warm', 'AAAH, NICE AND WARM! THAT WILL LAST FOR A WHILE.'); } }
    else if (h.cosy > 0) { h.cosy -= c > 0 ? dt : dt * 0.25; h.chill = max(0, h.chill - dt / 8); } else if (c > 0.05 && h.state !== 'sled' && !p.scene) { h.chill = min(1, h.chill + (dt * c) / 48); } else h.chill = max(0, h.chill - dt / (h.state === 'sled' ? 30 : 9));
    if (h.chill > 0.24 && !W.busy) W.once('cold', 'BRRR! THE COLD MAKES YOU SLOW. WARM UP AT A FIRE!', { hold: 1.5 });
    if (p.cold > 0.04) { // flakes all round whoever looks, and a little cloud at every breath
      const e = W.cam.eye, f = W.cam.flatForward; for (let n = dt * 46 * p.cold; n > 0; n--) if (R() < n) { const a = R() * TAU, r = 1.5 + 13 * Math.sqrt(R()), q = [e[0] + f[0] * 5 + cos(a) * r, e[1] + rr(0, 6.5), e[2] + f[2] * 5 + sin(a) * r]; if (q[1] > W.ground.height(q[0], q[2]) + 0.3) fx.put({ p: q, v: [W.wind[0] * rr(0.8, 2.2), rr(-1.9, -1), W.wind[1] * rr(0.8, 2.2)], life: rr(2.4, 4), s: rr(0.016, 0.04), c: SNOW, a: 0.85, k: 0, in: 0.2, m: true }); }
      p.breath = (p.breath ?? 1) - dt * (h.state === 'climb' ? 1.5 : 1); if (p.breath < 0) { p.breath = lerp(2.9, 1.3, h.chill); const d = h.fwd, at = add(mad(h.p, d, 0.34), [0, 0.98, 0]); if (!['soar', 'glide', 'launch', 'sled'].includes(h.state)) for (let i = 0; i < 5; i++) fx.put({ p: add(at, [rr(-0.03, 0.03), rr(-0.03, 0.03), rr(-0.03, 0.03)]), v: add(mul(d, rr(0.25, 0.6)), [0, rr(0.1, 0.3), 0]), life: rr(0.7, 1.3), s: rr(0.05, 0.1), grow: 2.2, c: SNOW, a: 0.3, k: 3, drag: 1.4, m: true }); if (h.chill > 0.6 && h.state === 'stand' && R() < 0.4) W.say('brr', h.p); }
    }
  }

  // --- Sleds -------------------------------------------------------------------------------------------------------------------------------------
  /** A sled one could sit down on from here. */
  reach(h) { if (h.state !== 'stand') return null; let best = null, n = 1.9; for (const o of this.sleds) { const d = flat(o.p, h.p); if (d < n && abs(o.p[1] - h.p[1]) < 1.4 && (!o.rider || (!o.mate && o.rider !== h && o.u < 2.5))) { n = d; best = o; } } return best; }
  mount(h, o) {
    const { W } = this, p = W.me; h.turning = h.spin = h.lit = h.wait = 0; h.want = h.hopWant = 0; h.v = [0, 0, 0]; if (o.rider) { o.mate = h; h.to('sled', { sled: o, lead: o.rider }); } else { o.rider = h; h.yaw = o.yaw; h.p = [...o.p]; h.to('sled', { sled: o, vy: 0, on: true }); } W.say('swish', h.p); W.fx.poof(add(h.p, [0, 0.2, 0]), 0.5); o.idle = 0; const q = lane(h.p[0], h.p[2]).q; p.run = !h.o.lead && flat(h.p, this.top) < 14 && h.p[1] > TOP - 6 ? { t: 0, q, s: 0, n: 0 } : null;
    W.once('sled', W.duo && !h.o.lead ? 'LEAN LEFT AND RIGHT, AND {jump}: JUMP! THERE IS ROOM FOR TWO ON EVERY SLED.' : 'LEAN LEFT AND RIGHT, AND {jump}: JUMP! {roll}: GET OFF.', { hold: 2 });
  }
  /** Off again: to the side, where there is room. */
  leave(h, hop = true) { const { W } = this, o = h.o.sled, f = h.fwd, s = h.o.lead ? 1 : -1; if (o.rider === h) { o.rider = o.mate; if (o.mate) { o.mate.o = { sled: o, vy: 0, on: true }; o.mate.p = [...o.p]; o.mate.v = [...h.v]; } o.mate = null; } else if (o.mate === h) o.mate = null; o.idle = 0; if (!hop) return; h.to('air', { jump: true, sprung: true }); h.v = [h.v[0] * 0.5 + f[2] * 2.2 * s, 3.6, h.v[2] * 0.5 - f[0] * 2.2 * s]; h.slack = 0.4; W.say('hop', h.p); }
  /** Downhill. Gravity does the work, and the road helps a little with the steering. */
  ride(h, dt, c) {
    const { W } = this, o = h.o, s = o.sled, { p, v } = h, G = W.ground; h.want = 0; if (s.rider !== h && s.mate !== h) { h.to('air', {}); return; } if (c.roll) { this.leave(h); return; }
    if (o.lead) { const l = o.lead, f = qrot(s.q, [0, 0, 1]); h.p = mad(l.p, f, -0.56); h.v = [...l.v]; h.yaw = l.yaw; h.lean = l.lean; h.air = 0; h.hopWant = 0; h.floor = l.floor; o.duck = l.o.duck; return; }
    const was = [...p], n = G.normal(p[0], p[2], 1.1), f = h.fwd, down = (n[0] * f[0] + n[2] * f[2]) / n[1], snow = powder(p[0], p[2], p[1]), x = c.sx ?? 0, y = -(c.sy ?? 0), wet = p[1] < -0.1; const u0 = hypot(v[0], v[2]) * (v[0] * f[0] + v[2] * f[2] < -0.02 ? -1 : 1); let u = u0; s.snow = snow; o.duck = damp(o.duck ?? 0, y > 0.3 ? 1 : 0, 6, dt);
    if (o.on) { u += clamp(down, -1.4, 1.2) * 11 * dt; u -= Math.sign(u) * (snow ? 0.25 + 0.0105 * u * u : 2 + 0.035 * u * u) * dt; if (y > 0.3) { if (u < (snow ? 9 : 3.4)) u += (snow ? 8 : 6) * dt; else u += 1.1 * dt; } if (y < -0.5) u -= min(u, (snow ? 11 : 14) * dt); u = clamp(u, -3, FAST); if (abs(u) < 0.15 && abs(down) < 0.05 && y < 0.3) u = 0; }
    const g = course(p[0], p[2], p[1]) ?? (o.on || p[1] - h.floor < 3 ? guide(p[0], p[2]) : null), rate = (o.on ? 2.1 : 1.3) * (0.35 + 0.65 * step(0.4, 4, abs(u))); h.yaw -= x * rate * dt; if (g && o.road !== undefined && abs(turn(g.yaw - h.yaw)) < 1.5) h.yaw += clamp(turn(g.yaw - o.road), -0.1, 0.1) * (g.run && !g.air ? 0.72 : 1); o.road = g?.yaw; if (g && u > 2 && abs(turn(g.yaw - h.yaw)) < 1.5) { const want = g.yaw - clamp(g.off * 0.11, -0.42, 0.42); h.yaw += turn(want - h.yaw) * (1 - exp(-(abs(x) > 0.25 ? 0.7 : g.run && !g.air ? 1.5 : 3.4) * dt)); }
    if (o.on && down < -0.22 && abs(u) < 2.5 && n[1] >= 0.66) h.yaw = dampAngle(h.yaw, atan2(n[0], n[2]), 2.4, dt); // no sled stays with its nose uphill
    if (o.on && n[1] < 0.66 && u < 6) { const k = hypot(n[0], n[2]); h.yaw = dampAngle(h.yaw, atan2(n[0], n[2]), 5, dt); v[0] += (n[0] / k) * 9 * dt; v[2] += (n[2] / k) * 9 * dt; } // too steep to stand on: round it goes, and down
    h.lean = damp(h.lean, clamp(x * 15 + (g && u > 4 ? turn(was0(o, h.yaw)) * -3 : 0), -18, 18), 7, dt); const d = h.fwd, grip = o.on ? (g ? 8 : snow ? 5 : 11) : g ? 3 : 0.9, k = 1 - exp(-grip * dt); v[0] += (d[0] * u0 - v[0]) * k; v[2] += (d[2] * u0 - v[2]) * k; if (o.on) { const l = hypot(v[0], v[2]); if (l > 0.05) { v[0] *= abs(u) / l; v[2] *= abs(u) / l; } else { v[0] = d[0] * u; v[2] = d[2] * u; } }
    if (g?.run) { // soft snow on both sides: nobody goes over the edge without a jump, until the race is over
      const vo = v[0] * g.out[0] + v[2] * g.out[1]; const free = g.s > GOAL.s + 6; o.over = x * g.side < -0.7 && g.edge > (free ? 0.3 : 0.9) && !g.air && (free || o.hop) ? (o.over ?? 0) + dt * 3.4 : free && o.over > 0.9 ? 1 : 0; if (vo > 0 && g.edge > 0 && o.over < 0.9) { const e = vo * (1 - exp(-22 * step(0, 1.4, g.edge) * dt)); v[0] -= g.out[0] * e; v[2] -= g.out[1] * e; if (g.edge > 1.3) { p[0] -= g.out[0] * (g.edge - 1.3); p[2] -= g.out[1] * (g.edge - 1.3); } if (o.on && u > 6) u -= u * 0.5 * clamp(g.edge) * dt; if (g.edge > 0.7 && vo > 1 && R() < dt * 30) this.spray(add(p, [g.out[0] * 0.5, 0, g.out[1] * 0.5]), 2, [0, 1, 0]); }
      for (const L of LIPS) if (o.on && u > 8 && (o.at ?? 1e9) < L && g.s >= L) { o.on = false; o.hop = false; o.vy = 3 + u * 0.2; W.say('jump', p, 0.8, 1.2); W.say('whee', p); W.buzz(0.3, 80); this.spray(p, 12, mul(v, 0.5)); } o.at = g.s;
      for (const q of this.stars) if (q.t > 5 && abs(q.p[1] - p[1] - 0.6) < 1.9 && flat(q.p, p) < 1.35) { q.t = 0; u = min(u + 2.6, FAST); v[0] += f[0] * 2.6; v[2] += f[2] * 2.6; W.say('star', q.p); W.fx.ring(q.p, GLOW, 1.1); for (let i = 0; i < 9; i++) W.fx.trail(add(q.p, [rr(-0.4, 0.4), rr(-0.3, 0.5), rr(-0.4, 0.4)]), [1, 0.85, 0.4]); W.buzz(0.25, 60); for (const a of W.team) if (a.run && (a.hero === h)) a.run.n++; } } else o.at = undefined;
    if (g && g.q > 0.02) { // the edge is a bank of soft snow. Who really wants to go over it leans on it for a moment, or jumps
      const a = lane(p[0], p[2]).a, out = [sin(a), -cos(a)], vo = v[0] * out[0] + v[2] * out[1]; o.over = x > 0.7 && g.off < -1 ? (o.over ?? 0) + dt * (o.hop ? 9 : 1) : 0; if (vo > 0 && g.off < -1.3 && o.over < 0.8) { const e = vo * (1 - exp(-20 * step(-1.3, -2.5, g.off) * dt)); v[0] -= out[0] * e; v[2] -= out[1] * e; if (g.off < -2 && vo > 1 && R() < dt * 30) this.spray(add(p, [out[0] * 0.5, 0, out[1] * 0.5]), 2, [0, 1, 0]); } }
    if (h.hopWant > 0 && o.on) { h.hopWant = 0; o.vy = max(o.vy, 0) + 6.4; o.on = false; o.hop = true; W.say('jump', p); this.spray(p, 8, mul(v, 0.5)); }
    o.vy -= FALL * dt; p[0] += v[0] * dt; p[2] += v[2] * dt; p[1] += o.vy * dt; // where it would fly to, if there were no ground
    const ahead = G.heightAt(p[0], was[1] + 0.3, p[2]), run = hypot(p[0] - was[0], p[2] - was[2]), rise = run > 1e-4 ? (G.heightAt(was[0] + (v[0] / (abs(u) + 1e-3)) * 0.8, was[1] + 0.3, was[2] + (v[2] / (abs(u) + 1e-3)) * 0.8) - G.heightAt(was[0], was[1] + 0.3, was[2])) / 0.8 : 0; let bump = W.solid.push(p, 0.42);
    if (ahead > p[1] && rise > 1.5) { const m = G.normal(p[0], p[2], 1), q = hypot(m[0], m[2]) || 1; bump = [m[0] / q, 0, m[2] / q]; p[0] = was[0]; p[2] = was[2]; } if (bump) { const into = -(v[0] * bump[0] + v[2] * bump[2]); if (into > 0) { const b = into > 5 ? 1.35 : 1; v[0] += bump[0] * into * b; v[2] += bump[2] * into * b; const to = atan2(v[0], v[2]); if (hypot(v[0], v[2]) > 1) h.yaw = dampAngle(h.yaw, to, 16, dt); if (into > 4 && (o.bumped ?? 0) <= 0) { o.bumped = 0.5; W.say('bump', p); W.cam.shake(0.2); W.buzz(0.4, 90); this.spray(p, 12, [0, 1, 0]); } } } o.bumped = (o.bumped ?? 0) - dt;
    W.fence(p, was); const h1 = W.solid.floor(p[0], p[2], max(p[1], was[1] - 0.2)); h.floor = h1; if (p[1] <= h1 || (o.on && !o.hop && p[1] - h1 < 0.4)) { const fell = !o.on && o.vy < -2; p[1] = h1; if (!o.on) { o.on = true; o.hop = false; if (fell) { W.say('land', p, clamp(-o.vy / 14)); W.cam.shake(clamp(-o.vy / 60, 0.05, 0.35)); this.spray(p, 8 + Math.round(clamp(-o.vy / 20) * 16), mul(v, 0.3)); h.squat = 1; if (o.vy < -7 && snow) { const q = h.fwd; v[0] += q[0] * 2; v[2] += q[2] * 2; } } } o.vy = clamp(-down * u, -16, 7); } else if (p[1] - h1 > 0.14) o.on = false;
    h.air = o.on ? 0 : h.air + dt; if (h1 < -0.45 && p[1] < 0) { this.leave(h, false); h.to('swim'); W.say('splash', p); W.fx.splash(p, 20); return; }
    const m = o.on ? G.normal(p[0], p[2], 1.1) : norm([-v[0] * 0.02, 1, -v[2] * 0.02]), up = o.on ? m : add([0, 1, 0], mul(norm([v[0], 0, v[2]]), clamp(-o.vy * 0.03, -0.3, 0.45))); s.q0 = qnlerp(s.q0, qfrom([0, 1, 0], norm(up)), 1 - exp(-(o.on ? 13 : 3) * dt)); s.p = [...p]; s.yaw = h.yaw; s.q = qmul(s.q0, qeuler(0, h.yaw * deg, -h.lean * 0.5)); s.u = u; s.moved = true; v[1] = o.vy; h.squat = damp(h.squat ?? 0, 0, 7, dt);
    if (o.on && !wet && R() < dt * abs(u) * 5) { const side = R() < 0.5 ? 0.27 : -0.27; if (snow) W.fx.put({ p: add(p, qrot(s.q, [side, 0.06, -0.6])), v: [v[0] * 0.25 + rr(-0.8, 0.8) - d[2] * x * 2, rr(0.6, 2 + u * 0.1), v[2] * 0.25 + rr(-0.8, 0.8) + d[0] * x * 2], life: rr(0.4, 0.9), s: rr(0.07, 0.17), grow: 1.5, c: SNOW, a: 0.6, k: 3, g: 5, drag: 1.8, m: true }); else W.fx.dust(p, 1, mul(v, 0.1)); }
    if (u > 5) for (const e of W.foes) if (!e.gone && !e.boss && flat(e.p, p) < e.r + 0.7 && abs(e.p[1] - p[1]) < 1.2 && (e.sledded ?? -9) < W.t - 1) { e.sledded = W.t; e.struck(h, { id: (h.ids = (h.ids ?? 0) + 1), power: 2, slam: true, side: 1, dir: d }); }
  }
  spray(p, n, v) { for (let i = 0; i < n; i++) { const a = R() * TAU, k = rr(0.8, 3); this.W.fx.put({ p: add(p, [cos(a) * 0.3, 0.1, sin(a) * 0.3]), v: add(v, [cos(a) * k, rr(0.5, 2.4), sin(a) * k]), life: rr(0.4, 0.9), s: rr(0.1, 0.22), grow: 1.5, c: SNOW, a: 0.55, k: 3, g: 3, drag: 2.4, m: true }); } }
  /** From the top to the foot, against the clock. */
  clock(h, p, dt) {
    const { W } = this, o = p.run; if (!o) return; if (h.state !== 'sled') { p.run = null; return; } o.t += dt; const S = locate(h.p[0], h.p[2], h.p[1]); if (S && !S.first && S.d < HALF + 4 && (o.s > 0 || S.s < SPAN[1].s)) { if (S.s > o.s + 32) o.cut = true; o.s = max(o.s, S.s); if (o.s < GOAL.s) return; p.run = null; this.home(h, p, o, 'fast'); return; } if (o.s > 0) { if (flat(h.p, [GOAL.x, 0, GOAL.z]) < 12) p.run = null; return; } const L = lane(h.p[0], h.p[2]); if (L.u >= 0 && L.q < o.q - 0.5) o.cut = true; if (L.u >= 0) o.q = L.q; if (h.p[1] > PEAK.foot + 1.3) return; p.run = null; this.home(h, p, o, 'best');
  }
  /** Down in one piece. key: which of the two roads it was. */
  home(h, p, o, key) {
    const { W } = this; if (o.cut) { W.ears.cue('safe'); W.news('WHAT A SHORTCUT!', { low: true, sub: 'ONLY THE WHOLE ROAD COUNTS FOR THE RECORD' }); return; } const s = o.t, best = this.mem[key], now = !best || s < best, say = (v) => v.toFixed(1).replace('.', language() === 'fr' ? ',' : '.'), first = W.duo ? `${tr(p.seat ? 'PLAYER 2' : 'PLAYER 1')}: ` : ''; if (now) { this.mem[key] = Math.round(s * 10) / 10; W.keep(); }
    W.ears.cue(now ? 'gift' : 'safe'); W.news(`${first}${say(s)} ${tr('SECONDS!')}`, { end: 4.6, sub: now ? (best ? 'A NEW RECORD!' : key === 'fast' && o.n >= STARS.length ? 'AND YOU CAUGHT EVERY SINGLE STAR!' : key === 'fast' ? 'OVER THE RAINBOW AND ALL THE WAY DOWN!' : 'FROM THE TOP TO THE FOOT, ALL IN ONE GO') : `${tr('THE RECORD')}: ${say(best)}` }); W.fx.confetti(add(h.p, [0, 1.2, 0]), now ? 70 : 30); if (key === 'fast') W.once('again2', 'AGAIN? RING THE BELL OVER THERE, AND IT CARRIES YOU BACK UP! OR FOLLOW THE SNOW ON THE ROAD.', { hold: 2 }); else W.once('again', 'AGAIN? RING THE BELL BY THE TENT, AND IT CARRIES YOU BACK UP!', { hold: 2 });
  }

  // --- The bell -------------------------------------------------------------------------------------------------------------------------------------
  /** Whoever has been up there once does not have to walk a second time. */
  rung() { const { W } = this, p = W.me; if (!this.mem.top) { W.once('bell', 'THIS BELL CARRIES YOU TO THE TOP. BUT ONLY IF YOU HAVE BEEN THERE BEFORE!', { hold: 1.5 }); return; } if (p.scene || W.show || p.hero.state === 'down') return; W.solo(this.lift(p)); }
  *lift(p) {
    const { W } = this, h = p.hero, a = [...h.p], i = W.crew.indexOf(p), b = [PEAK.x + 3.4, 0, PEAK.z + 3 + i * 1.3]; b[1] = W.ground.height(b[0], b[2]); const all = W.show ? W.crew : [p]; for (const q of all) q.hero.turning = q.hero.spin = q.hero.lit = q.hero.wait = 0; h.to('scene', { fly: true, pose: (t) => V.glide(t, 0, 0), k: 8 }); h.v = [0, 0, 0]; p.filmTo = 0.6; W.say('launch', a, 0.7); W.fx.launch(a, a[1], GLOW, false); const a0 = atan2(a[0] - PEAK.x, a[2] - PEAK.z), r0 = hypot(a[0] - PEAK.x, a[2] - PEAK.z), far = r0 > 75, high = b[1] + 5, T = far ? 6.4 : 4.6, at = (t) => { const k = clamp(t / T), e = step(0, 1, k), w = a0 + (far ? 4.4 : 5.4) * e, r = lerp(max(far ? 0 : r0, 48), 4, k ** 2.2), y = lerp(a[1], high, step(0, 0.92, k)), q = [PEAK.x + sin(w) * r, y, PEAK.z + cos(w) * r]; return far ? mix3([lerp(a[0], PEAK.x + sin(a0) * 44, min(1, k * 2)), y, lerp(a[2], PEAK.z + cos(a0) * 44, min(1, k * 2))], q, step(0.1, 0.6, k)) : q; };
    p.cam.play((t) => { const q = h.p, w = atan2(q[0] - PEAK.x, q[2] - PEAK.z) - 0.42, r = hypot(q[0] - PEAK.x, q[2] - PEAK.z) + 5.4; return { eye: [PEAK.x + sin(w) * r, q[1] + 1.5, PEAK.z + cos(w) * r], to: add(q, [0, 0.5, 0]), fov: 0.95 }; });
    for (let t = 0; t < T;) { const d = yield; t += d; const q = mix3(a, at(t), step(0, 0.9, t)), v = mul(sub(q, h.p), 1 / max(d, 1e-3)); if (hypot(v[0], v[2]) > 0.5) h.yaw = atan2(v[0], v[2]); h.p = mix3(q, b, step(T - 0.9, T, t)); for (let n = d * 70; n > 0; n--) if (R() < n) W.fx.trail(add(h.p, [rr(-0.4, 0.4), rr(0, 0.8), rr(-0.4, 0.4)]), R() < 0.5 ? GLOW : ICE); }
    h.p = [...b]; h.v = [0, 0, 0]; h.yaw = atan2(this.sleds[0].p[0] - b[0], this.sleds[0].p[2] - b[2]); W.say('land', b, 0.6); W.fx.poof(b, 0.7); h.to('stand'); p.cam.behind(h); p.cam.play(null, true); p.filmTo = 0;
  }

  // --- The first time up here ---------------------------------------------------------------------------------------------------------------------------
  *arrive(p) {
    const { W } = this, h = p.hero, { cam } = p, c = [...h.p]; this.mem.top = true; W.keep(); h.v = [0, 0, 0]; h.turning = h.spin = h.lit = h.wait = 0; c[1] = h.p[1] = W.solid.floor(c[0], c[2], c[1]); h.to('scene', { pose: (t, s) => (s < 2.4 ? V.cheer(t) : V.proud(t)), k: 7 }); p.filmTo = 1; h.yaw = atan2(20 - c[0], -60 - c[2]); W.ears.cue('shard'); W.fx.confetti(add(c, [0, 1.4, 0]), 70); W.card = { s: 'GINGERBREAD PEAK', small: 'YOU MADE IT TO THE TOP OF', t: 0, end: 6.5 };
    const f = h.fwd, a = h.yaw; cam.play((t) => { const w = a + lerp(2.5, 3.5, step(0, 8, t)), r = lerp(3.4, 6.2, step(0, 7, t)); return { eye: add(c, [sin(w) * r, 1.1 + 0.32 * t, cos(w) * r]), to: add(c, [f[0] * 2, 1.9 + 0.08 * t, f[2] * 2]), fov: lerp(0.8, 1, step(0, 6, t)) }; }); yield* W.wait(6.4); h.to('stand'); cam.behind(h); cam.pitch = 0.24; cam.play(null); p.filmTo = 0; const fire = W.fires.find((q) => q.peak === 2); if (fire.out) W.tell('NOW LIGHT THE HIGHEST FIRE OF ALL: {hit}', { hold: 1.5 }); W.tell('AND LOOK WHAT IS WAITING FOR YOU OVER THERE: SLEDS, AND A RAINBOW!', { hold: 1.5 }); this.pointed = false;
  }

  // --- One moment after the other --------------------------------------------------------------------------------------------------------------------------
  step(dt) {
    const { W } = this; W.each((h, p) => {
      this.weather(h, p, dt); this.clock(h, p, dt); p.sled = p.playing && !h.lit ? this.reach(h) : p.playing && !W.fight ? this.reach(h) : null; if (W.busy || W.arena || !p.playing) return;
      const free = !W.line && !W.queue.length, [x, , z] = h.p; if (!this.mem.top && flat(h.p, this.top) < 11.5 && h.p[1] > TOP - 2.6 && ['stand', 'cut'].includes(h.state)) { W.solo(this.arrive(p)); return; } if (!free) return;
      if (hypot(x - CAMP[0], z - CAMP[1]) < 15 || hypot(x - START[0], z - START[1]) < 12) W.once('peak', 'GINGERBREAD PEAK! FOLLOW THE WHITE ROAD, OR CLIMB STRAIGHT UP THE WALL!', { hold: 1.5 }); for (const f of W.fires) if (f.out && flat(f.p, h.p) < 7 && abs(f.p[1] - h.p[1]) < 3) W.once('out', 'THIS FIRE HAS GONE OUT. ONE STROKE OF YOUR SABRE WILL LIGHT IT: {hit}', { hold: 1.5 }); if (this.mem.top && this.mem.lit.length > 0 && p.sled) W.once('hop', 'A SLED! {hit}: SIT DOWN, AND OFF YOU GO!', { hold: 1 }); });
    for (const q of this.stars) q.t += dt;
    for (const o of this.sleds) { // nobody on it any more? Then it finds its own way home
      for (const k of ['rider', 'mate']) { const h = o[k]; if (h && (h.state !== 'sled' || h.o.sled !== o)) { o[k] = null; if (k === 'rider' && o.mate) { o.rider = o.mate; o.mate = null; o.rider.o = { sled: o, vy: 0, on: true }; } } } o.big = min(1, o.big + dt * 2.5); if (o.rider) { o.idle = 0; o.still = o.u < 0.5 ? (o.still ?? 0) + dt : 0; continue; } o.u = 0; if (!o.moved) continue; o.idle += dt; const g = W.ground.height(o.p[0], o.p[2]); o.p[1] = max(g, o.p[1] - 9 * dt); if (o.idle > 9 && W.crew.every((p) => flat(p.hero.p, o.p) > 2.4)) { W.fx.poof(add(o.p, [0, 0.3, 0]), 0.8); W.say('poof', o.p, 0.6); this.back(o); W.fx.ring(add(o.p, [0, 0.5, 0]), ICE, 1); }
    }
  }
  draw({ put }) {
    const t = this.W.t, e = this.W.cam.eye; for (const q of this.stars) if (q.t > 5 && flat(q.p, e) < 130) put('star', add(q.p, [0, 0.07 * sin(t * 2.4 + q.p[0]), 0]), 1.15 * step(5, 5.5, q.t), qeuler(0, (q.yaw + PI + 0.6 * sin(t * 1.7 + q.p[2])) * deg, 0));
    for (const o of this.sleds) put('sled', add(o.p, [0, 0.02, 0]), 1.06 * step(-0.1, 1, o.big || 0.01), o.q); }
  /** Is somebody whizzing down the mountain? Then there has to be a song. */
  get fast() { const r = this.W.crew.some((p) => p.hero.state === 'sled' && !p.hero.o.lead && abs(p.hero.o.sled.u) > 4 && (nearPeak(p.hero.p[0], p.hero.p[2], 80) || nearCream(p.hero.p[0], p.hero.p[2], 90) || course(p.hero.p[0], p.hero.p[2], p.hero.p[1]))); this.sings = r ? 1.6 : max(0, (this.sings ?? 0) - 1 / 60); return r || this.sings > 0; }
  /** How loud the runners are. */
  hiss(h) { const s = h.state === 'sled' && !h.o.lead ? h.o : null; return s && s.on ? clamp(abs(s.sled.u) / 16) * (s.sled.snow ? 1 : 0.6) : 0; }
  /** Where Ember leads somebody who has nothing else to look for. */
  goal() { if (this.mem.top) return null; const h = this.W.hero, L = lane(h.p[0], h.p[2]); if (!nearPeak(h.p[0], h.p[2], 52) || L.u < 0) return { p: [START[0], PEAK.foot, START[1]] }; const q = L.q + 0.045; if (q > PEAK.turns - 0.1) return { p: this.top }; const [x, z] = spot(q, 0.28); return { p: [x, this.W.ground.height(x, z), z] }; }
}
/** How much the nose has turned since the last time. */
const was0 = (o, yaw) => { const d = turn(yaw - (o.nose ?? yaw)); o.nose = yaw; return clamp(d * 60, -4, 4); };
