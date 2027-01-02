// Life in the little house: a fire that wants to be lit, cocoa, cake, a cat, a bed for a nap and
// a music box. Nothing to win and nobody to fight, it is simply nice in here.
import { HUT, inHut, room, near } from './house.js';
import * as V from './moves.js';
import { step, damp, dampAngle, add, flat, qeuler } from './math.js';

const { sin, cos, max, min, hypot, atan2, PI } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R();
const GLOW = [1, 0.66, 0.28], PINK = [1, 0.5, 0.65], SNOW = [0.97, 0.99, 1];
/** What one can do in here: [what, where its middle is, from how far, how high the words hang, what they say]. */
const SPOTS = [
  ['cocoa', -4.4, 2.9, 1.7, 1.75, 'HOT COCOA'], ['cake', -4.5, 0.35, 1.45, 1.35, 'A PIECE OF CAKE'], ['bed', 5.35, 1.6, 1.5, 1.35, 'GO TO BED'], ['bed', 3.45, 1.6, 1.5, 1.35, 'GO TO BED'], ['chair', 1.45, 1.55, 1.15, 1.5, 'SIT DOWN'], ['music', -1.55, 3.05, 1.25, 1.65, 'MUSIC BOX'],
  ['book', -2.02, 1.35, 1.1, 2.0, 'READ A STORY'], ['tree', 1.6, 3.0, 1.35, 2.5, 'SHAKE THE TREE'], ['horse', 5.2, -2.0, 1.25, 1.6, 'ROCKING HORSE'], ['toys', 3.0, -3.05, 1.25, 1.2, 'TOY BOX'], ['cat', 0, 0, 1.1, 0.75, 'PET THE CAT'],
];
/** The cat never lies in the same place for two days: on the rug, at the foot of the left bed, under the tree. */
const NAPS = [[-1.0, 0.85, 0.06, 200], [3.45, 1.45, 0.62, 150], [0.55, -0.3, 0.06, 250], [-3.0, 1.75, 0.03, 120]];
const TALES = [
  ['ONCE UPON A TIME A REINDEER LIVED IN THESE HILLS, AND HE COULD FLY.', 'BUT HE ONLY SHOWED IT TO THOSE WHO CAME CLOSE VERY SLOWLY. THE END!'],
  ['ONCE UPON A TIME THERE WAS A KING MADE OF JELLY. WHEN HE WAS CROSS, HE FELL INTO PIECES.', 'AND THE PIECES WERE CROSS TOO! THEY LIVE UNDER THE ICE CREAM. THE END!'],
  ['ONCE UPON A TIME A RAINBOW FROZE, BECAUSE IT WAS SO COLD ON THE PEAK.', 'SINCE THEN ONE CAN RIDE A SLED OVER IT. THE END!'],
  ['ONCE UPON A TIME A CAT LIVED IN A LITTLE HOUSE. SHE SLEPT ALL DAY.', 'AND ALL NIGHT TOO. THE END!'],
];

export class Home {
  constructor(W) { this.W = W; this.t = 0; this.sway = 0; this.shake = 0; this.smoke = 0; this.hearts = []; this.purring = 0; this.fire = W.fires.find((f) => f.peak === 3); this.fire.out = !this.mem.fire; this.top = inHut(0, 2.9, 6.75); }
  get mem() { return (this.W.mem.home ??= { nights: 0, tale: 0 }); }
  get cat() { const n = NAPS[this.mem.nights % NAPS.length]; return { p: inHut(n[0], n[1], n[2]), yaw: n[3] }; }
  spot(s) { if (s[0] !== 'cat') return { k: s[0], p: inHut(s[1], s[2]), up: s[4], text: s[5], s }; const c = this.cat; return { k: 'cat', p: c.p, up: s[4], text: s[5], s }; }
  /** What lies nearest to somebody's hands. */
  reach(h, p) {
    if (!p.home || h.state !== 'stand') return null; let best = null, n = 1e9; const f = h.fwd; for (const s of SPOTS) { const o = this.spot(s), dx = o.p[0] - h.p[0], dz = o.p[2] - h.p[2], d = hypot(dx, dz); if (d > s[3]) continue; const q = d - 0.45 * ((dx * f[0] + dz * f[2]) / (d || 1)); if (q < n && !(s[0] === 'bed' && this.taken(o, p))) { n = q; best = o; } } return best;
  }
  taken(o, p) { return this.W.crew.some((q) => q !== p && q.bed === o.s); }
  use(h, o) { const { W } = this, p = W.me; h.turning = h.spin = h.lit = h.wait = 0; h.want = h.hopWant = 0; h.v = [0, 0, 0]; W.solo(this[`_${o.k}`](h, p, o)); }
  /** The sabre lights the fire, just like on the mountain. */
  lit() { const { W } = this, f = this.fire; f.out = false; this.mem.fire = true; W.keep(); W.say('kindle', f.p); W.ears.cue('safe'); W.fx.ring(add(f.p, [0, 0.4, 0]), GLOW, 1.6); W.buzz(0.4, 120); for (let i = 0; i < 24; i++) W.fx.put({ p: add(f.p, [rr(-0.2, 0.2), rr(0.1, 0.4), rr(-0.2, 0)]), v: [rr(-0.6, 0.6), rr(1, 2.4), rr(-1.2, 0)], life: rr(0.5, 1.2), s: rr(0.015, 0.04), c: R() < 0.5 ? [1, 0.8, 0.4] : [1, 0.5, 0.15], k: 0, drag: 0.8, g: 0.6 }); W.news('HOME, SWEET HOME!', { low: true, sub: 'NOW SMOKE RISES FROM THE CHIMNEY' }); }

  // --- One thing after the other -------------------------------------------------------------------------------------------------------
  turn(h, to) { const a = atan2(to[0] - h.p[0], to[2] - h.p[2]); return (d) => { h.yaw = dampAngle(h.yaw, a, 12, d); }; }
  /** Standing in front of something, with both hands busy. */
  *busy(h, o, s, pose, each) { const face = this.turn(h, o.p); h.to('scene', { pose: (t) => pose(t), k: 9 }); for (let t = 0; t < s;) { const d = yield; t += d; face(d); each?.(t, d); } h.to('stand'); }
  /** Until somebody has had enough. */
  enough(p, t) { const q = p.q; return t > 0.5 && !!q && (['jump', 'hit', 'roll'].some((k) => q.tap.has(k)) || hypot(q.x, q.y) > 0.6); }
  heal(h, n) { const { W } = this; if (h.hp < h.most) { h.hp = min(h.most, h.hp + n); W.say('heart', h.p); } W.fx.rise(h.p, PINK, 12, 0.5); }
  /** A small heart rises from p. */
  love(p, s = 0.3) { this.hearts.push({ p: [...p], s, t: 0, a: rr(0, 6) }); }
  *_cocoa(h, p, o) { const { W } = this; let drunk = false; W.say('clink', h.p); yield* this.busy(h, o, 2.3, (t) => V.sip(t), (t) => { if (t > 1 && !drunk) { drunk = true; W.say('gulp', h.p); this.heal(h, 2); h.chill = 0; h.cosy = max(h.cosy, 75); h.fresh(0); h.pep = h.lungs; } if (R() < 0.2) W.fx.put({ p: add(h.p, [rr(-0.08, 0.08), 1.05, rr(-0.08, 0.08)]), v: [0, 0.4, 0], life: 0.8, s: 0.06, grow: 2, c: SNOW, a: 0.25, k: 3, m: true }); }); W.once('cocoa', 'MMMH, COCOA! IT KEEPS YOU WARM, EVEN UP ON THE PEAK.', { hold: 1 }); }
  *_cake(h, p, o) { const { W } = this; let n = 0; yield* this.busy(h, o, 1.8, (t) => V.sip(t * 1.6), (t) => { if (t > 0.4 + n * 0.4 && n < 3) { n++; W.say('munch', h.p); for (let i = 0; i < 4; i++) W.fx.put({ p: add(h.p, [rr(-0.1, 0.1), 0.95, rr(-0.1, 0.1)]), v: [rr(-0.8, 0.8), rr(0.4, 1.2), rr(-0.8, 0.8)], life: 0.6, s: 0.025, c: i % 2 ? [1, 0.6, 0.77] : [0.94, 0.8, 0.56], k: 4, g: 5, m: true }); if (n === 3) this.heal(h, 2); } }); W.once('cake', 'STRAWBERRY! AND THERE IS STILL SOME LEFT. IT MUST BE A MAGIC CAKE.', { hold: 1 }); }
  *_music(h, p, o) { const { W } = this; W.say('wind', o.p, 0.8, 1.3); yield* this.busy(h, o, 0.9, (t) => V.tinker(t)); this.plays = !this.plays; W.ears.music(null); W.tuneT = 0; W.loose = 0; if (this.plays) W.ears.music('lullaby'); }
  *_book(h, p, o) { const { W } = this, t = TALES[this.mem.tale++ % TALES.length]; W.keep(); W.say('page', o.p); h.to('scene', { pose: V.read, k: 8 }); const face = this.turn(h, inHut(0, 0.5)); for (const s of t) W.tell(s, { hold: 1.2 }); for (let n = 0; n < 60;) { const d = yield; n += d; face(d); if (!W.line && !W.queue.length) break; } h.to('stand'); }
  *_tree(h, p, o) { const { W } = this; this.shake = 1; W.say('star', o.p, 0.9); W.say('bell', o.p, 0.25, 2.2); W.fx.stars(add(o.p, [0, 2.1, 0]), 14); for (let i = 0; i < 14; i++) W.fx.put({ p: add(o.p, [rr(-0.5, 0.5), rr(0.6, 1.9), rr(-0.5, 0.5)]), v: [rr(-0.5, 0.5), rr(-0.2, 0.3), rr(-0.5, 0.5)], life: rr(1, 2), s: rr(0.02, 0.05), c: SNOW, k: 0, g: 0.9, drag: 1 }); yield* this.busy(h, o, 0.9, (t) => V.tinker(t * 1.5)); }
  *_toys(h, p, o) {
    const { W } = this, n = (this.toy = ((this.toy ?? -1) + 1) % 3); W.say('hop', o.p); yield* this.busy(h, o, 0.5, (t) => V.tinker(t)); const q = add(o.p, [0, 0.8, 0.1]);
    if (n === 0) { W.say('honk', o.p); W.fx.confetti(q, 50); } else if (n === 1) { W.say('whee', o.p); W.fx.stars(q, 22); for (let i = 0; i < 9; i++) W.fx.put({ p: [...q], v: [rr(-1, 1), rr(2, 4), rr(0.2, 1.6)], life: rr(2, 3.4), s: rr(0.1, 0.2), c: [[1, 0.35, 0.4], [1, 0.8, 0.25], [0.35, 0.75, 1]][i % 3], k: 0, g: 1.6, drag: 1.2, a: 0.9, m: true }); } else { W.say('bell', o.p, 0.4, 1.8); W.fx.petals(q, 40, [1, 0.6, 0.8]); } h.to('scene', { pose: V.cheer, k: 8 }); yield* W.wait(1); h.to('stand');
  }
  *_cat(h, p, o) { const { W } = this; let n = 0; this.purring = 3; W.say('purr', o.p); yield* this.busy(h, o, 2.6, V.stroke, (t) => { if (t > 0.4 + n * 0.5) { n++; this.love(add(o.p, [rr(-0.2, 0.2), 0.4, rr(-0.2, 0.2)])); } }); W.once('cat', 'SHE IS PURRING! SHE LIKES YOU.', { hold: 0.8 }); }
  *_chair(h, p, o) { const a = [...h.p]; h.p = add(o.p, [-0.16, 0, -0.14]); h.yaw = 228 * (PI / 180); h.to('scene', { pose: V.lounge, k: 8 }); this.W.say('hop', h.p, 0.4); for (let t = 0; !this.enough(p, t);) { t += yield; if (h.hp < h.most && t > 1.5 && !this.fire.out) { t = 0.6; this.heal(h, 1); } } h.p = a; h.to('stand'); }
  *_horse(h, p, o) {
    const a = [...h.p], { W } = this; let w = 0; this.rider = h; h.p = add(o.p, [0, 0.02, 0]); h.to('scene', { fly: true, pose: (t) => V.rider(t, this.sway), k: 12 }); W.say('hop', h.p, 0.5);
    for (let t = 0; !this.enough(p, t);) { const d = yield; t += d; const was = sin(w); w += d * 4.6; this.sway = min(1, t) * sin(w); if (was * sin(w) < 0) W.say('creak', o.p, 0.5, sin(w) > 0 ? 1.1 : 0.94); h.yaw = 205 * (PI / 180); h.p[1] = o.p[1] + 0.16 + 0.03 * cos(w); } this.rider = null; h.p = a; h.to('stand');
  }
  /** Good night. Alone one sleeps at once; two have to be tired at the same time. */
  *_bed(h, p, o) {
    const { W } = this, a = [...h.p], [, u] = o.s; p.bed = o.s; h.p = inHut(u, 1.62, 0.52); h.yaw = PI; h.to('scene', { fly: true, pose: (t) => V.slumber(t), k: 9 }); W.say('hop', h.p, 0.5); let ok = false, told = false;
    for (let t = 0, z = 0.8; ;) { const d = yield; t += d; if ((z -= d) < 0) { z = 0.9; W.fx.put({ p: inHut(u, 3.1, 1.1), v: [rr(0.1, 0.25), 0.4, -0.15], life: 1.7, s: 0.1, grow: 1, c: [0.8, 0.9, 1], k: 2, a: 0.7 }); } const all = W.crew.every((q) => q.bed); if (all && t > 1.5) { ok = true; break; } if (W.night) { ok = true; break; } if (!all && t > 1 && !told) { told = true; W.once('beds', 'THERE IS A SECOND BED. WHEN YOU ARE BOTH TIRED, THE NIGHT GOES BY!', { hold: 1 }); } if (t > 0.5 && this.enough(p, t)) break; }
    if (ok) { const first = !W.night; if (first) { W.night = true; W.ears.cue('eyes'); } W.veilTo = 1; yield* W.wait(1.5); if (first) { this.mem.nights++; const day = W.hour > 6 && W.hour < 17; W.hour = W.hourTo = day ? 21.4 : 8.4; W.slept = true; W.keep(); } h.hp = h.most; h.chill = 0; h.cosy = 75; h.pep = h.lungs; yield* W.wait(0.9); if (first) { W.veilTo = 0; W.night = false; W.news(W.hour > 17 ? 'GOOD EVENING!' : 'GOOD MORNING!', { low: true, sub: W.hour > 17 ? 'THE STARS ARE OUT' : 'WELL RESTED, AND THE SUN IS UP' }); } }
    p.bed = null; h.p = [a[0], HUT.y + 0.03, a[2]]; h.to('scene', { pose: V.stretch, k: 7 }); W.say('hop', h.p, 0.4); yield* W.wait(ok ? 1.2 : 0.2); h.to('stand');
  }

  // --- Every moment ----------------------------------------------------------------------------------------------------------------------
  step(dt) {
    const { W } = this, { fx } = W; this.t += dt; this.shake = max(0, this.shake - dt); this.purring = max(0, this.purring - dt); for (const q of this.hearts) q.t += dt; this.hearts = this.hearts.filter((q) => q.t < 1.5); if (!this.rider) this.sway = damp(this.sway, 0, 3, dt); let close = false, any = false;
    W.each((h, p) => {
      const was = p.home; if (flat(h.p, [HUT.x, 0, HUT.z]) < 60) close = true; p.home = room(h.p) || (was && near(h.p[0], h.p[2], 0.45) && h.p[1] < HUT.y + 2.6 ? was : 0); any ||= !!p.home; p.spot = p.playing && !W.fight && !p.sled ? this.reach(h, p) : null; if (W.busy || W.arena || !p.playing) return;
      if (p.home && !was && !W.line && !W.queue.length) W.once('home', 'KNOCK, KNOCK! NOBODY HOME? THERE IS A NOTE: COME IN AND MAKE YOURSELF AT HOME! GRANDMA GINGER.', { hold: 2 });
      if (p.home === 2 && this.fire.out && this.said && !W.line && !W.queue.length) W.once('hearth', 'THE FIREPLACE IS COLD. ONE STROKE OF YOUR SABRE WOULD HELP: {hit}', { hold: 1.5 }); if (p.home) this.said = (this.said ?? 0) + dt > 3; });
    if (this.plays && !any) { this.plays = false; if (W.ears.song === 'dream lullaby') W.ears.music(null); W.loose = 0; } if (this.plays && !W.ears.song) this.plays = false;
    if (close && !this.fire.out && (this.smoke -= dt) < 0) { this.smoke = 0.16; fx.put({ p: add(this.top, [rr(-0.1, 0.1), 0, rr(-0.1, 0.1)]), v: [W.wind[0] * 0.5 + rr(-0.1, 0.1), rr(0.8, 1.2), W.wind[1] * 0.5 + rr(-0.1, 0.1)], life: rr(2.6, 4), s: rr(0.16, 0.24), grow: 3.4, c: [0.86, 0.86, 0.92], a: 0.42, k: 3, in: 0.15, m: true }); }
    if (any && this.plays && R() < dt * 3) fx.put({ p: inHut(rr(-1.75, -1.35), rr(2.8, 3.1), 1.35), v: [rr(-0.2, 0.3), rr(0.4, 0.8), -0.2], life: 1.6, s: 0.08, c: [[1, 0.85, 0.4], [0.5, 0.85, 1], [1, 0.6, 0.8]][(R() * 3) | 0], k: 2, a: 0.9 });
  }
  draw({ put, lamps, night }) {
    for (const q of this.hearts) put('heart', add(q.p, [0.1 * sin(q.a + q.t * 3), 0.55 * q.t, 0]), q.s * step(0, 0.25, q.t) * step(1.5, 1.1, q.t) + 1e-3, qeuler(0, 200 + 40 * sin(q.a + q.t * 2), 0));
    const { W } = this, e = W.cam.eye; if (hypot(e[0] - HUT.x, e[2] - HUT.z) > 60) return; const c = this.cat; put('cat', c.p, 1 + 0.018 * sin(this.t * (this.purring > 0 ? 9 : 2)), qeuler(0, c.yaw, 0)); put('horse', add(inHut(5.2, -2.0), [0, 0.02, 0]), 1, qeuler(this.sway * 11, 205, 0)); put('xtree', inHut(1.6, 3.0), 1, qeuler(5 * this.shake * sin(this.t * 32), 0, 4 * this.shake * sin(this.t * 27)));
    if (W.me.home) { const r = [[-4.3, 0.4], [0, 0.6], [4.4, 0]][W.me.home - 1]; lamps.unshift({ p: inHut(r[0], r[1], 2.5), r: 7.5, c: [1.5 * (0.35 + 0.65 * night), 1.15 * (0.35 + 0.65 * night), 0.72 * (0.35 + 0.65 * night)] }); } }
}
