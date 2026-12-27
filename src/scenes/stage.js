// The level: runs the world, the camera, the rules and the cut-scenes.
import { drawText, text } from '../core/font.js';
import { Particles, Snow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { Player, GROUND } from '../stage/player.js';
import { build, STARTS, VAULT, FACTORY, ARENA } from '../stage/level.js';
import { boulder } from '../stage/things.js';
import { STORY } from '../stage/story.js';
import { Flight } from '../stage/flight.js';
import { Finale, crewBoat } from '../stage/finale.js';
import { drawPlace } from '../stage/scenery.js';
import { drawHud, drawMessages, drawThumbs, drawPause, PAUSE_MENU, pauseRow } from '../stage/hud.js';
import { sprite, turned, bubble, bigText } from '../stage/draw.js';

const FULL = 5, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Stage {
  constructor(game) {
    this.game = game;
    this.snow = new Snow(46, 0.3, 640, 340);
  }
  // --- Starting and restarting -----------------------------------------------------------
  /** at: a star lamp from STARTS. Without `again` a new game begins. */
  enter({ at = 'cell', again = false } = {}) {
    this.clock = 0;
    this.pending = { at, again };
    this.ready = false;
    this.paused = false;
    this.game.levelArt.need();
  }
  leave() { this.game.sound.hush(); if (this.game.input) this.game.input.playing = false; }
  load({ at, again }) {
    const start = STARTS[at], { game } = this;
    if (!again) Object.assign(this, { sweets: 0, saved: new Set(), time: 0, checkpoint: at });
    Object.assign(this, {
      art: game.levelArt.art, ready: true, t: 0, hearts: FULL, ache: 0, zone: start.zone ?? 'fortress', ctl: {}, next: false,
      fx: new Particles(), flame: new Particles(), bits: [], pops: [], hints: [], bubble: null, shout: null, card: null, script: null, dark: 0, flash: 0, gate: 0, hole: false,
      lock: null, lost: 0, bossOn: false, boss: null, boat: null, pack: null, mouse: null, follow: null, ball: null, flight: null, finale: null, shakeSoft: 0, things: [], pits: [], rooms: [],
    });
    game.sound.hush();
    const p = this.p = new Player(start.x ?? 0, 304);
    p.jet = !!start.jet;
    p.fuel = start.jet ? 100 : 0;
    this.music(start.music);
    if (this.zone === 'finale') { this.finale = new Finale(this); return; }
    if (this.zone === 'flight') { this.flight = new Flight(this); this.checkpoint = 'flight'; return; }
    const w = build(this.zone, this);
    Object.assign(this, w, { full: w.right, depth: this.zone === 'island' ? -26 : -118 });
    p.safe = { x: p.x, y: p.y, z: 0, ground: GROUND };
    // Friends who are already free, and the jetpack once found, are not waiting any more
    this.things = this.things.filter((q) => !((q.kind === 'cage' || q.kind === 'button') && this.saved.has(q.n)));
    // Whatever lies behind the starting point has already happened
    this.things = this.things.filter((q) => q.kind !== 'cue' || q.x > p.x);
    for (const q of this.things) if (q.kind === 'star' && q.x < p.x) q.lit = true;
    if (this.zone === 'fortress') {
      if (start.jet) { this.right = this.full = ARENA.right; this.left = FACTORY - 200; } else { this.pack = this.add(jetpack(VAULT + 320)); }
      if (at === 'cell') this.right = 326; else this.gate = 999;
    } else this.boat = this.add(boat(this.boatX));
    this.cam = clamp(p.x - 240, this.left, this.right - 640);
    if (at === 'cell') this.cam = 0;
    if (start.script && !(again && at === 'cell' && this.time > 600)) this.run(start.script);
    else if (at === 'cell') { this.gate = 999; this.right = this.full; this.music('cells'); p.x = 200; p.safe.x = 200; }
  }
  goto(at) { this.checkpoint = at; this.pending = { at, again: true }; this.ready = false; }
  retry() { this.game.go('stage', { at: this.checkpoint, again: true }); }
  run(name) { this.script = STORY[name](this); this.ctl = {}; }

  // --- One tick --------------------------------------------------------------------------------
  update(input) {
    this.clock++;
    const { game } = this;
    if (!this.ready) {
      if (game.levelArt.art && (this.clock > 1 || this.pending.again)) this.load(this.pending); else return;
    }
    input.playing = !this.paused && !this.finale;
    if (this.finale) { this.finale.update(input); return; }
    if (this.paused) { this.menu(input); return; }
    if (this.lost) { this.losing(input); return; }
    if (input.hit('start') && !game.next) {
      if (this.script) { this.skip(); return; }
      this.paused = true; this.choice = 0; game.sound.play('move'); game.sound.hush(); return;
    }
    const s = input.stick;
    this.next = input.hit('ok') || input.hit('jump') || input.pointer.tapped;
    if (!this.script) this.ctl = { x: s.x, y: s.y, jump: input.down('jump'), press: input.hit('jump'), roll: input.hit('roll') };
    this.step();
  }
  step() {
    this.t++;
    if (!this.card) this.time++;
    if (this.card) this.card.t++;
    if (this.script) { if (this.script.next().done) { this.script = null; this.ctl = {}; this.p.pose = null; } if (!this.ready) return; } else if (this.hints[0]) { const h = this.hints[0]; if (++h.t > h.life) this.hints.shift(); }
    if (this.bubble && ++this.bubble.t > this.bubble.life) this.bubble = null;
    if (this.shout && ++this.shout.t > (this.shout.long ? 110 : 64)) this.shout = null;
    if (this.ache > 0) this.ache--;
    if (this.flight) { this.flight.update(this.ctl); return; }
    const p = this.p;
    for (const q of this.things) if (q.kind === 'platform') q.update(this);
    p.update(this, this.ctl);
    for (const q of this.things) if (q.kind !== 'platform' && !q.gone && (q.kind === 'cue' || q.kind === 'boulder' || q.kind === 'bars' || q === this.boss || Math.abs(q.x - p.x) < 760)) q.update(this);
    this.things = this.things.filter((q) => !q.gone);
    this.game.sound.loop('burn', p.thrust ? 0.8 : 0);
    if (this.follow) this.scamper(this.follow);
    this.fx.update();
    this.flame.update();
    for (const b of this.bits) { b.t++; b.x += b.vx; b.y += b.vy; b.vy += 0.24; }
    this.bits = this.bits.filter((b) => b.t < 90);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 70);
    this.snow.update(this.t, -p.vx * 0.3);
    // Camera leads a little in the direction of travel
    const lead = this.ball ? 340 : 270 - p.face * 26, want = this.lock ?? p.x - lead;
    this.cam += clamp((clamp(want, this.lock === null ? this.left : 0, this.full - 640) - this.cam) * 0.09, -5, 5);
  }
  /** The mouse trots along for a while. */
  scamper(m) { const p = this.p, d = p.x - 34 - m.x; m.y += clamp(p.y + 2 - m.y, -1, 1); m.key = m.y; m.run = Math.abs(d) > 6; if (m.run) { m.x += clamp(d, -2.9, 2.9); m.face = Math.sign(d); } if (this.pitAt(m.x)) m.hop = Math.min(26, (m.hop ?? 0) + 6); else m.hop = Math.max(0, (m.hop ?? 0) - 4); if (p.x > VAULT - 180) this.follow = null; }
  /** Play a cut-scene to its end at once. */
  skip() {
    const { sound } = this.game;
    sound.quiet = true;
    this.next = true;
    for (let i = 0; i < 5000 && this.script && this.ready; i++) this.step();
    sound.quiet = false;
    this.shout = null;
    this.flash = this.dark = 0;
    this.music(this.tune);
  }
  menu(input) {
    const { sound } = this.game, n = PAUSE_MENU.length, step = (input.hit('down') ? 1 : 0) - (input.hit('up') ? 1 : 0), p = input.pointer;
    const over = PAUSE_MENU.findIndex((_, i) => Math.abs(p.x - 320) < 150 && Math.abs(p.y - pauseRow(i) - 8) < 14), was = this.choice;
    if (step) this.choice = (this.choice + step + n) % n;
    if ((p.moved || p.tapped) && over >= 0) this.choice = over;
    if (this.choice !== was) sound.play('move');
    const pick = input.hit('ok') || (p.tapped && over >= 0);
    if (input.hit('back') || (input.hit('start') && !pick)) { this.paused = false; return; }
    if (!pick) return;
    sound.play('confirm');
    if (this.choice === 0) this.paused = false; else if (this.choice === 1) this.retry(); else this.game.go('title', { menu: true });
  }

  // --- Rules --------------------------------------------------------------------------------------
  pitAt(x) { return this.pits.find((q) => x > q.x + 4 && x < q.x + q.w - 4); }
  /** Highest surface at x that a fall from z0 to z1 would cross. With extra `cap`, the highest one below it. */
  support(x, z0, z1, cap = Infinity) {
    let best = null;
    for (const q of this.things) if (q.kind === 'platform' && x > q.x - 7 && x < q.x + q.w + 7 && z0 >= q.z - 4 && z1 <= q.z && q.z <= cap + 4 && (!best || q.z > best.z)) best = q;
    if (!best && z0 >= -4 && z1 <= 0 && !this.pitAt(x)) best = GROUND;
    return best;
  }
  danger(p) { return !!(this.pitAt(p.x - 24) || this.pitAt(p.x + 24)) && p.ground?.floor; }
  solid(p) {
    for (const q of this.things) if (q.block && p.z < q.z + 26 && p.z > q.z - 40 && Math.abs(p.y - q.y) < 12) { const d = p.x - q.x; if (Math.abs(d) < 27) { p.x = q.x + (d < 0 ? -27 : 27); p.vx = 0; } } else if (q.grate && q.z < p.z + p.tall && p.z < q.top) { const m = q.at(p.y), d = p.x - m; if (Math.abs(d) < 15) { p.x = m + (d < 0 ? -15 : 15); p.vx = 0; } }
  }
  /** Is there something just overhead, too low to stand up under? */
  low(p) { return this.things.some((q) => q.grate && q.z < p.z + 56 && q.z >= p.z + 26 && p.z < q.top && Math.abs(p.x - q.at(p.y)) < 24); }
  hurt(from) {
    const p = this.p;
    if (p.inv > 0 || this.script || this.lost) return;
    p.inv = 105;
    p.stun = 24;
    p.roll = 0;
    p.vz = 4.2;
    p.vx = (p.x < from ? -1 : 1) * 2.1;
    p.ground = null;
    p.squat = 0;
    this.lose();
  }
  lose() {
    this.hearts--;
    this.ache = 50;
    this.sound('ouch');
    this.game.shake(6);
    if (this.hearts <= 0) { this.lost = 1; this.music(null); this.game.sound.hush(); this.sting('over'); }
  }
  fell(p) {
    this.sound('splash');
    if (this.zone === 'island') this.splash(p.x, 320);
    if (this.script) { Object.assign(p, { x: p.safe.x, z: p.safe.z, ground: p.safe.ground, vz: 0 }); return; }
    if (p.inv < 60) this.lose(); // knocked into the hole: one heart is enough
    if (this.lost) return;
    Object.assign(p, { ...p.safe, vx: 0, vz: 0, inv: 120, stun: 0, squat: 0, roll: 0, pit: null });
    if (this.ball) this.ball.x = Math.min(this.ball.x, p.x - 330);
    this.cam = clamp(p.x - 300, this.left, this.full - 640);
  }
  heal(x, y) {
    if (this.hearts < FULL) { this.hearts++; this.sound('heal'); this.pops.push({ heart: true, x, y, t: 0 }); } else { this.candy(5); this.sound('candy'); }
    for (let i = 0; i < 8; i++) this.twinkle(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30);
  }
  candy(n) {
    const before = Math.floor(this.sweets / 50);
    this.sweets += n;
    if (Math.floor(this.sweets / 50) > before) this.heal(this.flight ? this.flight.p.x : this.p.x, this.flight ? this.flight.p.y - 30 : this.p.y - this.p.z - 70);
  }
  friend(n) { this.saved.add(n); this.sting('friend'); this.pop(tr('FRIEND SAVED!'), this.p.x, this.p.y - this.p.z - 84); this.candy(10); }
  /** An enemy is out of the game. */
  knock(e, reward) {
    if (e.kind === 'warden') return;
    Object.assign(e, { out: true, outAge: 0, vz: 4.4, vx: (e.x < this.p.x ? -1 : 1) * 2.1, alert: 0 });
    this.candy(reward);
    this.pop(`+${reward}`, e.x, e.y - e.z - 50);
    for (let i = 0; i < 6; i++) this.twinkle(e.x + (Math.random() - 0.5) * 26, e.y - e.z - 30 + (Math.random() - 0.5) * 24);
  }
  wardenDown() { this.run('beaten'); }
  startChase() { const b = this.ball = this.add(boulder(this.cam - 150, this.snowballStop)); return b; }
  chaseOver() {
    this.ball = null;
    this.shakeSoft = 0;
    this.music('cells');
    this.pop(tr('PHEW'), this.p.x, this.p.y - this.p.z - 84);
  }
  losing(input) {
    const n = ++this.lost, p = this.p;
    if (this.flight) { this.t++; this.flight.update({}); } else {
      p.manual = true;
      p.pose = n < 20 ? 'hurt' : 'down';
      p.t++;
      if (p.z > 0) p.z = Math.max(0, p.z - 5);
      p.pose4();
      this.fx.update();
    }
    if (n > 60 && (input.hit('ok') || input.hit('jump') || input.hit('start') || input.pointer.tapped)) { this.sound('confirm'); this.retry(); this.lost = 61; }
  }

  // --- Small services used by everything in the level --------------------------------------------------
  add(o) { this.things.push(o); return o; }
  sound(name) { this.game.sound.play(name); }
  sting(name) { this.game.sound.sting(name); }
  music(name) { this.tune = name; const { sound } = this.game; if (name) sound.playMusic(name); else sound.stopMusic(); }
  shake(n) { this.game.shake(n); }
  say(who, str, life) { this.bubble = { who, str, life, t: 0 }; }
  /** Advice at the top of the screen; `now` replaces whatever was there. */
  hint(str, life = 220, now = false) { if (now) this.hints = []; this.hints.push({ text: str, life, t: 0 }); }
  how(what) {
    const { device } = this.game.input, touch = device === 'touch';
    if (what === 'roll') return tr(touch ? 'SMALL BUTTON: ROLL' : device === 'pad' ? 'B: ROLL' : 'C: ROLL');
    return tr({ move: ['ARROWS: MOVE', 'LEFT THUMB: MOVE'], jump: ['SPACE: JUMP', 'BUTTON: JUMP'], fly: ['HOLD JUMP TO FLY', 'HOLD JUMP TO FLY'], soar: ['ARROWS: FLY', 'LEFT THUMB: FLY'] }[what][touch ? 1 : 0]);
  }
  pop(str, x, y) { this.pops.push({ str, x, y, t: 0 }); }
  bit(img, x, y, vx, vy, turn) { this.bits.push({ img, x, y, vx, vy, turn, t: 0 }); }
  shard(x, y) { this.fx.add({ kind: 'snow', x, y, vx: (Math.random() - 0.5) * 7, vy: -1 - Math.random() * 3, r: 2 + (Math.random() * 4 | 0), life: 70 }); }
  twinkle(x, y) { this.fx.add({ kind: 'spark', x, y, vx: (Math.random() - 0.5) * 1.4, vy: -0.4 - Math.random() * 1.2, r: 1.4, life: 26 }); }
  dust(x, y, n) { const sand = this.zone === 'island'; for (let i = 0; i < n; i++) this.fx.add({ kind: 'smoke', x: x + (Math.random() - 0.5) * 18, y: y - 1, vx: (Math.random() - 0.5) * 1.8, vy: -Math.random() * 0.4, r: 2, life: 22, a: 0.4, color: sand ? '#e0b878' : '#c0d0e8' }); }
  puffAt(fx, x, y, n) { for (let i = 0; i < n; i++) fx.add({ kind: 'smoke', x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 0.9, vy: -0.4 - Math.random() * 0.6, r: 3, life: 32, a: 0.45, color: '#d0d4e4' }); }
  puff(x, y, n) { this.puffAt(this.fx, x, y, n); }
  splash(x, y) { for (let i = 0; i < 12; i++) this.fx.add({ kind: 'snow', x: x + (Math.random() - 0.5) * 24, y, vx: (Math.random() - 0.5) * 2.6, vy: -1.6 - Math.random() * 3, r: 2, life: 36 }); }
  mark(g, x, y) { const c = text('!', { size: 2, style: 'red' }); g.drawImage(c, Math.round(clamp(x, this.cam + 16, this.cam + 624) - c.width / 2), Math.round(y - 8 - Math.abs(Math.sin(this.t * 0.25)) * 4)); }
  zzz(g, x, y) { drawText(g, 'Z', x, y, { style: 'steel' }); }
  starlet(g, x, y) { g.fillStyle = '#08041a'; g.fillRect((x | 0) - 3, (y | 0) - 1, 7, 3); g.fillRect((x | 0) - 1, (y | 0) - 3, 3, 7); g.fillStyle = '#ffe060'; g.fillRect((x | 0) - 2, y | 0, 5, 1); g.fillRect(x | 0, (y | 0) - 2, 1, 5); }

  // --- Drawing --------------------------------------------------------------------------------------------
  draw(g) {
    if (!this.ready) { this.drawLoading(g); return; }
    if (this.finale) { this.finale.draw(g); return; }
    if (this.flight) this.flight.draw(g); else this.drawWorld(g);
    if (!this.card && this.dark < 1) drawHud(g, this);
    if (!this.lost) drawMessages(g, this);
    if (this.dark > 0) { g.globalAlpha = Math.min(1, this.dark); g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash); g.fillStyle = '#fffbea'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    const b = this.bubble;
    if (b) { const h = b.who.head(); bubble(g, b.str, h.x - (this.flight ? 0 : Math.round(this.cam)), h.y, Math.floor(b.t * 0.7)); }
    if (this.card) this.drawCard(g);
    if (this.script && this.clock % 80 < 56) { const d = this.game.input.device; drawText(g, tr(d === 'pad' ? 'START: SKIP' : d === 'touch' ? '' : 'ENTER: SKIP'), 630, 346, { align: 'right', style: 'dim' }); }
    if (this.lost > 24) this.drawLost(g);
    if (this.paused) drawPause(g, this); else if (!this.lost) drawThumbs(g, this.game.input, this);
  }
  drawWorld(g) {
    const cam = Math.round(this.cam), j = this.shakeSoft && !this.game.calm && this.t % 4 < 2 ? 1 : 0;
    g.save();
    g.translate(0, j);
    drawPlace(g, this, cam);
    if (this.zone === 'fortress') this.snow.draw(g);
    g.translate(-cam, 0);
    const seen = this.things.filter((q) => q.kind !== 'cue' && q.x > cam - 330 && q.x < cam + 780);
    seen.push(this.p);
    seen.sort((a, b) => a.key - b.key);
    for (const q of seen) q.draw(g, this);
    this.fx.draw(g);
    for (const b of this.bits) turned(g, b.img, b.x, b.y, b.turn + b.t * 0.12);
    for (const q of this.pops) { const y = q.y - 26 * (1 - (1 - Math.min(1, q.t / 40)) ** 2); if (q.t > 54 && q.t % 4 < 2) continue; if (q.heart) g.drawImage(this.art.props.heart, Math.round(q.x - 10), Math.round(y - 10)); else drawText(g, q.str, clamp(q.x, cam + 70, cam + 570), y, { style: 'gold' }); }
    g.restore();
  }
  drawCard(g) {
    const { a, b, t } = this.card, k = Math.min(1, t / 40), out = Math.max(0, (t - 170) / 30);
    g.globalAlpha = Math.max(0, k - out);
    drawText(g, a, 320, 112, { size: 2, style: 'steel' });
    if (t > 34) { g.fillStyle = '#b81c20'; const w = Math.min(1, (t - 34) / 24) * 190; g.fillRect(320 - w, 140, w * 2, 2); bigText(g, b, 320, 158, 'fire', 2); }
    if (t > 80) drawText(g, tr('THREE DAYS BEFORE CHRISTMAS...'), 320, 224, { style: 'white' });
    g.globalAlpha = 1;
  }
  drawLost(g) {
    g.fillStyle = `rgba(8,4,26,${Math.min(0.6, (this.lost - 24) / 40)})`;
    g.fillRect(0, 0, 640, 360);
    bigText(g, tr('OH NO!'), 320, 120, 'fire', 2);
    if (this.lost > 60 && this.clock % 50 < 34) drawText(g, tr('TRY AGAIN'), 320, 190, { size: 2, style: 'gold' });
  }
  drawLoading(g) {
    g.fillStyle = '#05030c';
    g.fillRect(0, 0, 640, 360);
    if (this.clock < 12 || this.pending.again) return;
    drawText(g, tr('LOADING'), 320, 160, { style: 'steel' });
    g.fillStyle = '#343c70';
    g.fillRect(258, 178, 124, 8);
    g.fillStyle = '#e83038';
    g.fillRect(260, 180, Math.round(120 * this.game.levelArt.progress), 4);
  }
}

/** The jetpack on its pedestal, under a light. */
const jetpack = (x) => ({
  kind: 'pack', x, y: 292, z: 0, key: 292, lift: 0, glow: 0, update() {},
  draw(g, S) {
    const y = 252 - this.lift + Math.sin(S.t * 0.05) * 2 * this.glow;
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = `rgba(255,232,170,${0.1 + 0.05 * Math.sin(S.t * 0.04) + this.glow * 0.1})`;
    g.beginPath(); g.moveTo(x - 14, 0); g.lineTo(x + 14, 0); g.lineTo(x + 52, 290); g.lineTo(x - 52, 290); g.fill();
    g.globalCompositeOperation = 'source-over';
    sprite(g, S.art.props.pack, this.x, y);
    if (S.t % 14 === 0) S.twinkle(this.x + (Math.random() - 0.5) * 44, y - Math.random() * 50);
  },
});
/** The way home. */
const boat = (x) => ({
  kind: 'boat', x, y: 326, z: 0, key: 330, crew: [], update() {},
  draw(g, S) {
    this.c ??= Object.assign(document.createElement('canvas'), { width: 240, height: 200 });
    crewBoat(this.c.getContext('2d'), S, S.t, this);
    g.drawImage(this.c, Math.round(this.x - 120), Math.round(330 - 178 + Math.sin(S.t * 0.04) * 3));
    g.fillStyle = '#e8fff8';
    for (let i = 0; i < 9; i++) g.fillRect(Math.round(this.x - 88 + i * 20 + Math.sin(S.t * 0.06 + i) * 4), 336 + (i % 2), 13, 2);
  },
});
