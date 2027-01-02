// Under the mountain of ice cream: bats made of liquorice, a cellar full of jujubes, and a king who has eaten too much.
import { GLOWS } from './place.js';
import { SWEET, hold } from './hollow.js';
import { Jube, Bat, King, PINK, JUICE } from './jubes.js';
import { Jelly } from './sweets.js';
import * as V from './moves.js';
import { clamp, lerp, step, damp, add, mul, mad, mix3, norm, flat, qeuler } from './math.js';

const { sin, cos, min, hypot, atan2, PI } = Math, R = Math.random, rr = (a, b) => a + (b - a) * R();
const SHINE = { sugar: [2.7, 0.75, 1.6], shroom: [1.5, 0.6, 2.6], lantern: [2.9, 1.2, 1.0], lolly: [2.5, 1.5, 1.5] }, HALO = { sugar: [1, 0.35, 0.7], shroom: [0.6, 0.25, 1], lantern: [1, 0.4, 0.3], lolly: [1, 0.6, 0.6] };
/** [x, z, size, colour] */
const HOPPERS = [[159.9, -50.2, 1.15, 'jube2'], [165.6, -44.2, 1.15, 'jube'], [175.2, -37.4, 1.15, 'jube2'], [171.6, -41.4, 1.75, 'jube3'], [175.8, -44, 1.15, 'jube4'], [168.6, -36.6, 0.75, 'jube4']], SLEEPERS = [[147, -63.5], [151.6, -57.4], [149.6, -66], [146.4, -58.6]];
const SEAT = [171.2, -0.2], GATE = [181.1, -26.4], PAD = [182.2, -9.4], DOOR = [161.6, -90.5], PLAY = [158.4, -100.5], BREATH = 1.5;
const king = (s, o) => [s, { who: 'king', ...o }], CHAT = ['WATCH HOW HIGH I CAN HOP!', 'ONLY ONE ICE CREAM A DAY NOW. WELL... TWO.', 'MY JUJUBES SAY HELLO. BOUNCE ON THEM, THEY LOVE IT!'];
/** A cushion of jelly that stays where it is. */
class Cushion {
  constructor(W, [x, z], mesh, size, low) { Object.assign(this, { mesh, size, low, body: new Jelly(), p: [x, W.ground.heightAt(x, 5, z), z], sq: low, sqv: 0, t: 0, r: 0.4 * size, tall: 0.76 * size, W, yaw: 0, want: low }); }
  step(dt) { this.t += dt; for (let n = Math.ceil(dt / 0.017), t = dt / n; n > 0; n--) { this.sqv += ((this.want - this.sq) * 190 - this.sqv * 7) * t; this.sq = clamp(this.sq + this.sqv * t, 0.12, 1.6); } this.body.solve({ tall: this.sq, sway: [0.03 * sin(this.t * 1.3), 0.03 * cos(this.t * 1.7)], face: [0.08, 0.3 + 0.2 * sin(this.t * 1.6)] }, this.p, this.yaw, this.size); }
}

export class Candy {
  constructor(W) {
    this.W = W; this.stage = W.mem.sweet ?? 0; this.t = 0; this.hall = SWEET.throne; this.glows = GLOWS.filter((g) => g[0] > 0).map(([x, z, k, s]) => ({ p: [x, this.floor(x, z), z], k, s }));
    for (const [x, z, size, dye] of HOPPERS) W.foes.push(new Jube(W, { x, z, size, dye })); for (const [x, z] of SLEEPERS) W.foes.push(new Bat(W, { x, z }));
    const y = this.floor(...SEAT) + 1.24; this.king = new King(W, { x: PLAY[0], z: PLAY[1], seat: [SEAT[0], y, SEAT[1]] }); W.foes.push(this.king); this.plug = new Cushion(W, GATE, 'jube2', 0.01, 1); this.plug.shut = 0; this.plug.yaw = atan2(SWEET.throne[0] - GATE[0], SWEET.throne[1] - GATE[1]); this.pad = new Cushion(W, PAD, 'jube3', 2.9, 0.4); this.pad.yaw = -1.6; if (this.stage) { this.loose(); for (const { hero: h } of W.team) this.feed(h); }
  }
  /** Is whoever is meant just now in here? */
  get in() { return this.W.me.inside === 2; }
  /** The king is happy: nobody in here is angry any more. */
  get tame() { return this.stage > 0; }
  floor(x, z) { return this.W.ground.heightAt(x, 5, z); }
  feed(h) { h.lungs = BREATH; h.pep = BREATH; }
  /** He plays outside now, where there is grass. */
  loose() { const K = this.king; K.grow(0.95); K.p = [PLAY[0], this.floor(...PLAY), PLAY[1]]; K.v = [0, 0, 0]; K.up = false; K.to('small'); }
  keepIn(p) { if (hypot(p[0] - this.hall[0], p[2] - this.hall[1]) < 30) hold(p, 0.9); }
  /** Is it worth drawing? Nobody sees through a mountain. */
  shows(f, eye) { return f.state === 'small' || this.in || hypot(eye[0] - SWEET.mouth[0], eye[2] - SWEET.mouth[1]) < 24; }

  // --- What becomes of them --------------------------------------------------------------------------------------------------------------
  /** There were two more in the big one. */
  halves(f) { for (const s of [-1, 1]) { const b = new Jube(this.W, { x: f.p[0], z: f.p[2], size: 1.05, dye: s < 0 ? 'jube' : 'jube3', imp: f.imp }), a = f.yaw + s * 1.6; b.home = [...f.home]; b.p[1] = f.p[1] + 0.3; b.to('hurt'); b.hop(a, 3.6, 5); this.W.foes.push(b); } }
  /** Pieces of a king. */
  crumble(K) { const W = this.W, n = W.duo ? 4 : 3, off = R() * PI; W.say('plop', K.p, 1.3, 0.6); W.say('boing', K.p, 1, 0.9); W.fx.pop(add(K.p, [0, K.tall * 0.6, 0]), PINK, 2.6); W.shake(0.4, K.p); for (let i = 0; i < n; i++) { const a = off + (i / n) * PI * 2, b = new Jube(W, { x: K.p[0] + sin(a) * K.r * 0.7, z: K.p[2] + cos(a) * K.r * 0.7, size: 0.8, dye: ['jube', 'jube4', 'jube2', 'jube3'][i], imp: true }); b.home = [this.hall[0], 0, this.hall[1]]; b.p[1] = K.p[1] + K.tall * 0.6; b.to('hurt'); b.hop(a, rr(3.6, 5), rr(4.6, 6)); b.calm = rr(1.5, 3); W.foes.push(b); } W.once('pieces', 'HE IS FALLING APART! AND EVERY TIME HE GETS FASTER...', { hold: 1 }); }
  clean(loud) { const W = this.W; for (const f of W.foes) if (f.imp && !f.gone) { if (loud) { W.fx.pop(add(f.p, [0, 0.4, 0]), JUICE[f.mesh], 1); W.say('plop', f.p, 0.8, 1.4); } f.to('gone'); } W.foes = W.foes.filter((f) => !f.imp); this.king.gums = []; }
  /** They were not strong enough this time. */
  lost() { const K = this.king; K.tired = min(3, K.tired + 1); K.reset(); this.clean(); this.plug.shut = 0; }

  // --- One moment --------------------------------------------------------------------------------------------------------------------------
  step(dt) {
    const W = this.W, { fx } = W, [mx, mz] = SWEET.mouth; this.t += dt; this.near = W.crew.some(({ hero: h }) => hypot(h.p[0] - mx, h.p[2] - mz) < 110); if (!this.near) return; const any = W.crew.some((p) => p.inside === 2), G = this.plug; G.size = damp(G.size, G.shut ? 6.2 : 0.01, G.shut ? 5 : 8, dt); if (G.size > 0.1) G.step(dt); if (this.tame) this.pad.step(dt);
    W.each((h, p) => { if (!p.playing && h.state !== 'air') return; this.leapOn(h); if (p.playing) this.story(h, p); });
    for (const g of this.glows) if (any && R() < dt * 0.9 && W.crew.some((p) => p.inside === 2 && hypot(g.p[0] - p.hero.p[0], g.p[2] - p.hero.p[2]) < 26)) fx.put({ p: add(g.p, [rr(-0.5, 0.5), rr(0.3, 1.6) * g.s, rr(-0.5, 0.5)]), v: [rr(-0.1, 0.1), rr(0.1, 0.35), rr(-0.1, 0.1)], life: rr(1.5, 3.2), s: rr(0.015, 0.035), c: HALO[g.k], k: 0, a: 0.8, in: 0.3 });
    if (!any && R() < dt * 2.2) fx.put({ p: [mx + rr(-1.4, 1.4), SWEET.mouth[3] + rr(0.4, 3), mz + rr(-1, 1)], v: [rr(-0.3, 0.3), rr(0.1, 0.4), -rr(0.7, 1.5)], life: rr(3, 5), s: rr(0.03, 0.06), c: [1, 0.55, 0.78], k: R() < 0.3 ? 2 : 0, a: 0.9, drag: 0.15, in: 0.3 }); // it smells of strawberries
  }
  /** Whoever comes down on something soft goes up again. */
  leapOn(h) {
    if (h.v[1] > -1.5 || !['air', 'glide', 'flip', 'soar'].includes(h.state)) return; const W = this.W, on = (b, tall) => flat(h.p, b.p) < b.r + 0.34 && h.p[1] < b.p[1] + tall + 0.16 && h.p[1] > b.p[1] + tall * 0.35; if (this.tame && on(this.pad, 1)) { this.pad.sqv = -12; h.v[1] = 14; h.to('air', {}); h.air = 0; h.twice = false; W.say('boing', h.p, 1, 0.8); return; }
    for (const f of W.foes) if (f.bounce && f.state !== 'gone' && f.state !== 'fly' && !(f.kind === 'king' && ['throne', 'awake', 'beaten'].includes(f.state)) && on(f, f.tall * clamp(f.sq, 0.4, 1.1))) { f.bounce(h); return; }
  }
  story(h, p) {
    const W = this.W, K = this.king, d = (q) => hypot(h.p[0] - q[0], h.p[2] - q[1]), free = !W.busy && !W.leaving && W.stage === 'play'; if (!free || h.state === 'down') return; const here = p.inside === 2;
    if (!this.tame && here && K.state === 'throne' && d(this.hall) < 11.4) { W.act(this.meeting()); return; }
    if (!p.spot && !p.sled && h.state === 'stand') { if (this.tame && here && d(PAD) < 2.1) p.spot = { p: this.pad.p, up: 1.7, text: 'BOING! TO THE DOOR', use: () => W.solo(this.fling()) }; else if (K.state === 'small' && flat(K.p, h.p) < 2.3) p.spot = { p: K.p, up: 1.35, text: 'TALK', use: () => { const s = CHAT[(this.chat = ((this.chat ?? -1) + 1) % CHAT.length)]; W.hush(); W.tell(...king(s, { hold: 1 })); K.hop(K.yaw, 0, 5.5); K.wait = 1.4; W.say('boing', K.p, 0.5, 1.5); } }; }
    if (W.line || W.fight || W.arena || !W.mem.seen || !W.known) return; if (!here) { if (!this.tame && d([SWEET.gap[0], SWEET.gap[1]]) < 20 && h.p[1] < 20) W.once('sniff', 'SNIFF, SNIFF... STRAWBERRY? THERE IS A DOOR IN THE MOUNTAIN!', { hold: 1.5 }); return; }
    if (this.tame) { if (d(SWEET.cellar) < 10) W.once('tame', 'THEY ONLY WANT TO PLAY NOW. BOUNCE AS MUCH AS YOU LIKE!', { hold: 1 }); return; }
    if (d(SWEET.den) < 12 && W.foes.some((f) => f.kind === 'bat' && f.state === 'sleep')) W.once('bats', 'LIQUORICE BATS! THEY ARE ASLEEP. HOLD {guard}, AND GO ON TIPTOE!', { hold: 2 }); if (W.foes.some((f) => f.kind === 'jube' && !f.gone && flat(f.p, h.p) < 8)) W.once('hoppers', 'JUJUBES! THEY HOP, THEY WOBBLE... AND YOU CAN BOUNCE ON THEM!', { hold: 1.6 }); if (d(SWEET.gate) < 4) W.once('snore', 'SOMEBODY IS SNORING IN THERE. SOMEBODY BIG.', { hold: 1 });
  }
  /** Where Ember should lead us. */
  goal() { const at = ([x, z]) => ({ p: [x, this.floor(x, z), z] }), h = this.W.hero, z = h.p[2]; if (!this.in) return this.tame ? null : at(SWEET.mouth); if (this.tame) return at(z > -27 ? PAD : z > -50 ? [158, -51.5] : z > -56 ? [154.5, -57.5] : z > -71 ? [157, -72] : DOOR); return at(z < -71 ? [156, -68.5] : z < -50.5 ? [160.4, -48.5] : z < -29 ? [181.5, -27] : SEAT); }

  // --- His Majesty -------------------------------------------------------------------------------------------------------------------------
  *meeting() {
    const W = this.W, h = W.hero, { cam, fx } = W, K = this.king, again = this.greeted, S = K.seat, go = norm([this.hall[0] - S[0], 0, this.hall[1] - S[2]]), at = mad(S, go, 9.4), a = atan2(go[0], go[2]), round = (w, r, y, up, fov = 0.8, drift = 0.05) => (t) => ({ eye: add(K.p, [sin(a + w + t * drift) * r, y, cos(a + w + t * drift) * r]), to: add(K.p, [0, up, 0]), fov });
    W.filmTo = 1; W.ears.music(null); h.turning = h.spin = 0; h.v = [0, 0, 0]; h.lit = 0; h.wait = 0; h.p = [at[0], this.floor(at[0], at[2]), at[2]]; h.yaw = a + PI; h.to('scene', { pose: (t) => V.idle(t), k: 8 }); K.to('throne', { yaw: a }); K.yaw = a; this.greeted = true;
    cam.play(round(0.5, 6.6, 1.5, 1.2), true); W.say('snore', K.p, 1.2); yield* W.wait(1.3); if (!again) { yield* W.talk('IS THAT... A PUDDING? WITH A CROWN?'); W.say('snore', K.p, 1.2, 1.1); yield* W.wait(0.9); } K.to('awake', { look: [1.3, 0.8], yaw: a }); K.sqv = 9; W.say('notice', K.p, 1, 0.7); fx.ring(add(K.p, [0, 2, 0]), PINK, 2); yield* W.wait(0.7); cam.play(round(-0.32, 5.4, 0.9, 1.5, 0.76), true); K.o.look = [1, 0.4]; yield* W.talk(king(again ? 'YOU AGAIN? THE DOOR STAYS SHUT!' : 'WHO IS STANDING ON MY SUGAR?'));
    if (!again) { cam.play(round(0.28, 4.9, 1.9, 1.6, 0.72), true); yield* W.talk(king('I AM THE JUJUBE KING! I ATE HALF A MOUNTAIN OF ICE CREAM, AND NOW I AM TOO BIG FOR MY OWN DOOR.')); cam.play((t) => ({ eye: add(h.p, [sin(h.yaw + 0.6) * 2.6, 0.9, cos(h.yaw + 0.6) * 2.6]), to: add(h.p, [0, 1.05, 0]), fov: 0.72 }), true); h.to('scene', { pose: (t) => ({ ...V.idle(t), head: [-4, 0, 8 * sin(t * 1.4)], face: [1.1, 0.6, 0.3] }), k: 8 }); yield* W.wait(0.9); cam.play(round(-0.5, 6.2, 1.2, 1.5, 0.78), true); yield* W.talk(king('AND IF I CANNOT GO OUT AND PLAY, NOBODY CAN!')); }
    this.plug.shut = 1; W.say('boing', this.plug.p, 1, 0.55); W.ears.music('hall'); const from = [...K.p], to = mad(S, go, 4.4); to[1] = this.floor(to[0], to[2]); K.to('awake', { look: [1.1, 1.3], yaw: a, want: 0.5 }); cam.play((t) => ({ eye: add(mad(S, go, 11.5), [go[2] * 3.4, 1.5 - S[1] + to[1], -go[0] * 3.4]), to: add(mix3(from, to, 0.6), [0, 1.6, 0]), fov: 0.86 }), true); yield* W.wait(0.5); K.o.want = 1.2; K.o.free = true; W.say('jump', K.p, 1, 0.6); for (let t = 0; t < 0.85;) { const d = yield; t += d; const u = clamp(t / 0.85); K.p = mix3(from, to, u); K.p[1] += 4 * 3.4 * u * (1 - u); } K.p = [...to]; K.o.free = false; K.o.want = 1; K.sqv = -11; W.say('slam', K.p); W.say('squish', K.p, 1.2, 0.6); cam.shake(0.6); fx.dust(K.p, 26, [0, 0, 0]); fx.drops(K.p, PINK, 26, 2.4); fx.wave(K.p, PINK, 6); W.buzz(0.7, 200);
    if (!again) { W.card = { s: 'THE JUJUBE KING', t: 0, end: 3, style: 'fire', y: 252 }; yield* W.wait(2); } else yield* W.wait(0.6); h.draw(); W.arena = { at: this.hall, r: 14, foe: K }; W.task = null; K.hp = K.most; if (K.tired) K.hp = K.most * (1 - 0.15 * K.tired); K.calm = 1.3; K.to('stand'); h.to('stand'); cam.behind(h); cam.pitch = 0.28; cam.play(null, true); W.filmTo = 0; W.once('king', 'WHEN HE COMES DOWN: JUMP OVER THE WAVE! THEN HE IS FLAT, AND IT IS YOUR TURN!', { hold: 2.4 });
  }
  /** Air goes out of a king. */
  *crowned() {
    const W = this.W, h = W.hero, { cam, fx } = W, K = this.king; W.arena = null; W.peace = true; W.ears.music(null); W.waves = []; h.safe = 9; yield* W.wait(1.3); W.tempo = 1; W.tempoT = 0; this.clean(true); this.plug.shut = 0; W.filmTo = 1; h.turning = h.spin = 0; h.v = [0, 0, 0]; h.lit = 0; h.wait = 0;
    K.p = mix3(K.p, [this.hall[0], K.p[1], this.hall[1]], 0.35); K.p[1] = this.floor(K.p[0], K.p[2]); const c = [...K.p], go = norm([h.p[0] - c[0], 0, h.p[2] - c[2]]), at = mad(c, go, 3); hold(at); h.p = [at[0], this.floor(at[0], at[2]), at[2]]; h.yaw = atan2(-go[0], -go[2]); h.to('scene', { pose: (t) => V.idle(t), k: 8 }); const a = atan2(go[0], go[2]), view = (w, r, y, up, fov = 0.76) => (t) => ({ eye: add(c, [sin(a + w + t * 0.04) * r, y, cos(a + w + t * 0.04) * r]), to: add(c, [0, up, 0]), fov });
    K.up = false; K.v = [0, 0, 0]; K.to('awake', { look: [0.3, 0.9], yaw: a, want: 0.7 }); cam.play(view(0.6, 7, 1.9, 1.1, 0.86), true); yield* W.wait(1); const s0 = K.size; for (let i = 1; i <= 4; i++) { K.o.want = 1.25; K.o.look = [1.3, 1.3]; yield* W.wait(0.34); K.grow(lerp(s0, 0.95, i / 4)); K.o.want = 1; K.sqv = -7; W.say('plop', c, 1.2, 0.55 + i * 0.25); W.say('breath', c, 1, 1 + i * 0.1); fx.pop(add(c, [0, K.tall * 0.7, 0]), PINK, 1.2 + 0.3 * (4 - i)); cam.shake(0.14); } cam.play(view(0.45, 3.1, 0.75, 0.62, 0.74), true); K.o.look = [1.25, 0.9]; yield* W.wait(0.8); yield* W.talk(king('OH! THE FLOOR IS SO CLOSE. AND I FEEL SO... LIGHT?'));
    W.ears.cue('safe'); K.hop(a, 0, 5); K.o.free = true; W.say('boing', c, 0.8, 1.4); cam.play(view(-0.5, 3.4, 0.9, 0.75, 0.78), true); K.o.look = [1, 1]; yield* W.talk(king('I AM SMALL! I FIT THROUGH THE DOOR! I CAN GO OUT AND PLAY AGAIN!')); K.hop(a, 0, 5); W.say('boing', c, 0.8, 1.5); yield* W.talk(king('THANK YOU! HERE, A SPOON OF ROYAL JELLY. BUT ONLY ONE! BELIEVE ME.'));
    const side = [go[2], 0, -go[0]], mid = mix3(h.p, c, 0.5), jar = add(c, [0, 1.1, 0]); cam.play((t) => ({ eye: add(mid, add(mul(side, 4.6), [0, 1.2, 0])), to: add(mid, [0, 0.95, 0]), fov: 0.78 }), true); for (let t = 0; t < 1;) { const d = yield; t += d; const q = mix3(jar, add(h.p, [0, 1, 0]), step(0, 1, t)); q[1] += sin(clamp(t) * PI) * 0.9; for (let i = 0; i < 2; i++) fx.trail(q, [1, 0.8, 0.3]); fx.put({ p: q, life: 0.08, s: 0.34, c: [1, 0.82, 0.35], k: 0, a: 1, in: 0.01 }); }
    this.stage = W.mem.sweet = 1; W.keep(); for (const p of W.team) this.feed(p.hero); W.say('gulp', h.p); W.say('star', h.p); W.ears.cue('shard'); fx.ring(add(h.p, [0, 1, 0]), [0.4, 1, 0.5], 2.2); fx.rise(h.p, [0.5, 1, 0.5], 26, 0.8); fx.confetti(add(mid, [0, 1.6, 0]), 50); W.home.love(add(h.p, [0, 1.7, 0]), 1); h.to('scene', { pose: (t) => ({ ...V.cheer(t), face: [1, 1, 1] }), k: 9 }); W.news('A BIGGER RING OF STRENGTH!', { end: 4.4, low: true, sub: 'CLIMB HIGHER, RUN LONGER, PUSH MORE OFTEN' }); yield* W.wait(3.4);
    const out = norm([GATE[0] - c[0], 0, GATE[1] - c[2]]), b = atan2(out[0], out[2]); K.o.yaw = b; cam.play((t) => ({ eye: add(mad(c, out, -3.6), [0, 2, 0]), to: add(mad(c, out, 3 + t * 1.5), [0, 0.8, 0]), fov: 0.8 }), true); h.to('scene', { pose: (t) => ({ ...V.cheer(t * 0.5) }), k: 7 }); W.tell(...king('LAST ONE OUTSIDE IS A SOUR GUMDROP!', { hold: 0.6 })); for (let t = 0, n = 0; t < 2.6;) { const d = yield; t += d; if (!K.up && t > n) { K.hop(b, 4.6, 4.4); n = t + 0.1; } hold(K.p, 0.4); } this.loose();
    W.peace = false; h.to('stand'); cam.behind(h); cam.play(null); W.filmTo = 0; W.task = null; for (const p of W.crew) p.hero.hp = p.hero.most; W.ears.music(W.mem.done ? 'aurora' : 'wander'); W.tell('LOOK, AN ORANGE CUSHION! I THINK IT IS A SHORTCUT...', { hold: 1.5 }); W.guide = 10;
  }
  /** From the cushion to the door, in one go. */
  *fling() {
    const W = this.W, h = W.hero, { cam, fx } = W, P = this.pad, A = [P.p[0], P.p[1] + 0.95, P.p[2]], B = [SWEET.mouth[0], this.floor(...SWEET.mouth) + 1.2, SWEET.mouth[1] - 1], C = [DOOR[0], this.floor(...DOOR), DOOR[1] - 1.5]; W.filmTo = 1; h.turning = h.spin = 0; h.v = [0, 0, 0]; h.lit = 0; h.to('scene', { pose: (t, s) => (s < 0.45 ? V.land(1) : V.cheer(t)), k: 16, fly: true }); const from = [...h.p]; cam.play(() => ({ eye: [P.p[0] - 4.6, P.p[1] + 1.5, P.p[2] - 2.6], to: add(h.p, [0, 0.6, 0]), fov: 0.84 })); W.say('hop', h.p); P.want = 0.24;
    for (let t = 0; t < 0.7;) { const d = yield; t += d; const u = clamp(t / 0.4); h.p = mix3(from, A, u); h.p[1] += u < 1 ? 3 * u * (1 - u) : -0.5 * step(0, 0.3, t - 0.4); } P.want = P.low; P.sqv = 15; W.say('boing', P.p, 1.2, 0.7); W.say('whee', P.p); W.buzz(0.6, 160); fx.pop(A, [1, 0.62, 0.2], 1.6); for (let t = 0; t < 0.55;) { const d = yield; t += d; h.p = add(A, [0, 15 * t, 0]); h.spin = 720 * t; }
    h.yaw = atan2(C[0] - B[0], C[2] - B[2]); h.p = [...B]; cam.play(() => ({ eye: [C[0] + 2.6, C[1] + 1.5, C[2] - 5.5], to: add(h.p, [0, 0.6, 0]), fov: 0.86 }), true); W.say('whee', B); fx.pop(B, PINK, 1.6); for (let t = 0; t < 0.95;) { const d = yield; t += d; const u = clamp(t / 0.95); h.p = mix3(B, C, u); h.p[1] += 4 * 2.6 * u * (1 - u); h.spin = 360 * step(0, 0.9, u); if (R() < d * 50) fx.trail(h.p, PINK); } h.spin = 0; h.p = [...C]; W.say('land', C); fx.dust(C, 12, [0, 0, 0]); h.to('scene', { pose: (t) => V.land(0.6), k: 20 }); yield* W.wait(0.3); h.to('stand'); h.safe = 1; cam.behind(h); cam.play(null, true); W.filmTo = 0;
  }

  // --- The picture -------------------------------------------------------------------------------------------------------------------------
  /** At most `n` lamps, the nearest ones; they fade before another one takes their place. */
  lamps(n) {
    const h = this.W.hero, L = this.glows.map((g) => ({ p: add(g.p, [0, 1.5 + 1.1 * g.s, 0]), r: 9 + 5 * g.s, c: mul(SHINE[g.k], 0.7 + 0.7 * g.s), d: hypot(g.p[0] - h.p[0], g.p[2] - h.p[2]) + 2 - g.s * 2 })); if (hypot(h.p[0] - this.hall[0], h.p[2] - this.hall[1]) < 16) L.push({ p: [this.hall[0], this.hall[3] + 7.5, this.hall[1]], r: 24, c: [2.6, 1.5, 2.2], d: -9 }); L.sort((a, b) => a.d - b.d); const edge = L[n]?.d ?? 99;
    return L.slice(0, n).map((l) => ({ p: l.p, r: l.r, c: mul(l.c, clamp((edge - l.d) / 3.5) * clamp((34 - l.d) / 8)) }));
  }
  draw({ put, people, one }) {
    if (!this.in && hypot(this.W.cam.eye[0] - SWEET.mouth[0], this.W.cam.eye[2] - SWEET.mouth[1]) > 30) return; if (this.in) { if (this.plug.size > 0.1) people.push({ mesh: this.plug.mesh, body: this.plug.body, flash: [0, 0] }); if (this.tame) people.push({ mesh: this.pad.mesh, body: this.pad.body, flash: [0, 0] }); }
    for (const g of this.king.gums) if (g.p) put(g.k, g.p, g.s, qeuler(g.t * 400, g.t * 200, 0), 0.25); for (const g of this.glows) one(add(g.p, [0, { lantern: 1.9, lolly: 2 }[g.k] * g.s || 0.7 * g.s, 0]), (g.k === 'lantern' ? 0.8 : 1.3) * g.s, HALO[g.k], 0.12 + 0.03 * sin(this.t * 1.7 + g.p[0]), 0);
  }
}
