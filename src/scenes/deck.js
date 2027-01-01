// Level 1, second half: the same boat from the side, through the night. Player one
// jumps and dives; player two stands at the stern and sends everything back that
// the pirates throw.
import { Voyage } from './voyage.js';
import { drawText } from '../core/font.js';
import { Particles, glow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { keep } from '../core/save.js';
import { bubble, bigText, sprite } from '../stage/draw.js';
import { drawMessages, drawPause } from '../stage/hud.js';
import { drawTally } from '../voyage/hud.js';
import { partner, owned, base, KINDS } from '../stage/heroes.js';
import { SANTA } from '../art/santa.js';
import { VW, VH, NEAR, WL, BX, clamp, lerp } from '../deck/view.js';
import { Night } from '../deck/night.js';
import { Raft } from '../deck/boat.js';
import { Guard, GX } from '../deck/guard.js';
import { raider, glider, duck, prison, captain } from '../deck/foes.js';
import { put, arrows } from '../deck/items.js';
import { lay, scene, SECTIONS } from '../deck/course.js';
import { TALE } from '../deck/tale.js';
import { drawDeckHud, drawDeckThumbs, HOP_PAD } from '../deck/hud.js';

export const FIRST = 4; // saved journeys count on from the four gates of the first half

export class Deck extends Voyage {
  /** at: section to start from; flip: straight out of the first half; resume: a journey put away earlier. */
  enter({ at = 0, again = false, flip = false, resume = null } = {}) {
    const party = this.game.party ?? { players: 1, heroes: ['santa'] };
    if (!again || !this.heroes) {
      const heroes = [...party.heroes];
      if (heroes.length < 2) heroes.push(partner(heroes[0]));
      const from = resume ?? { sweets: 0, time: 0, tally: {} };
      this.enroll(party, heroes);
      Object.assign(this, { players: party.players, hard: !!party.hard, sweets: from.sweets, time: from.time, tally: { pirate: 0, gift: 0, back: 0, hop: 0, ...from.tally }, told: new Set() });
      if (resume && !flip) at = clamp(resume.at - FIRST, 0, 3);
    }
    this.pending = { at, again: again || !!resume, flip };
    this.clock = 0;
    this.ready = this.paused = false;
    this.game.levelArt.need();
    if (flip && this.game.levelArt.art) this.load(this.pending);
  }
  load({ at, flip }) {
    const { input } = this.game;
    this.full = this.hard ? 4 : 5;
    this.night ??= new Night();
    Object.assign(this, {
      art: this.game.levelArt.art, ready: true, t: 0, section: at, far: 0, items: [], foes: [], balls: [], bits: [], bubbles: [], pops: [], hints: [], falling: [], fx: new Particles(),
      script: null, bubble: null, card: null, shout: null, boss: null, bossOn: false, lost: 0, flash: 0, dark: 0, next: false, held: {}, idle: 0, quiet: 0, heave: 0, cam: 0, tilt: 0, whip: 0, look: 0, aurora: at === 3 ? 0.8 : 0, drift: false, wish: false, leaper: null, over: false, thumb: null, pitched: 0, spiked: false,
    });
    this.aboard = at > 1; // the third sailor sits in a cage until somebody opens it, on every journey
    this.guard = new Guard();
    this.boat = new Raft(this);
    this.solo = this.players < 2;
    this.night.isles.clear();
    this.chapter(at);
    this.k = SECTIONS[at].hour[0];
    this.speed = this.cruise;
    input.part(this.players > 1);
    this.game.sound.hush();
    this.music(SECTIONS[at].tune);
    if (flip) { this.run('arrive'); this.script.next(); this.cam = 110; } else { this.boat.inv = 90; this.boat.fresh = true; this.title(); }
  }
  title() { this.shout = { text: tr(SECTIONS[this.section].name), t: 0, long: true }; }
  chapter(n) { this.section = n; this.from = this.far; const { list, end } = lay(n, this.hard, this.far); this.items2 = list; this.end = end; this.over = false; }
  get cruise() { return (this.hard ? 3.9 : 3.2) * (1 + this.section * 0.03); }
  /** The third sailor stays in the picture as whoever nobody is playing. */
  get mate() { return this.aboard ? this.third : null; }
  /** The knight, or somebody else when he is at the helm himself. */
  get third() { const used = this.heroes.map(base); return ['knight', ...KINDS].find((k) => !used.includes(k)); }
  /** How much of this stretch is behind us, 0 to 1. */
  get progress() { return this.section === 1 ? (this.cage ? 0.5 + 0.5 * (1 - this.cage.hp / this.cage.full) : 0.5 * clamp((this.far - this.from) / 3000, 0, 1)) : clamp((this.far - this.from) / (this.end - this.from), 0, 1); }
  get cage() { return this.foes.find((f) => f.kind === 'prison'); }
  run(name) { this.script = TALE[name](this); this.hints = []; }
  /** Height above the water to a line on the screen. */
  y(h) { return WL + this.cam - h; }
  wave(x) { const u = x + this.far; return (2.4 * Math.sin(u * 0.021 + this.t * 0.045) + 1.5 * Math.sin(u * 0.047 - this.t * 0.06)) * (this.drift ? 0.7 : 1); }

  // --- One tick -------------------------------------------------------------------------------------
  update(input) {
    super.update(input);
    if (this.ready) { input.armed = false; input.aiming = false; }
  }
  taps(c, role) {
    const { input } = this.game, seat = this.seat[role], was = this.held[role] ?? {}, up = c.y < -0.6, down = c.y > 0.6;
    this.held[role] = { up, down };
    // On a touch screen the whole left side is the sabre
    const s = input.touch.stick, tap = !!s && this.thumb !== s;
    if (role === 0) this.thumb = s;
    const hop = tap && this.players > 1 && Math.hypot(s.x0 - HOP_PAD.x, s.y0 - HOP_PAD.y) < HOP_PAD.r + 10, press = c.press || (up && !was.up);
    // The second player jumps with the jump button, or up; every other button is the sabre
    const any = role === 1 && !press && input.busy(seat) && !['swap', 'start', 'jump', 'up', 'down'].some((a) => input.hit(a, seat));
    return { ...c, jump: c.jump || up, press, down, dive: c.roll || (down && !was.down), fire: role ? any : c.slash || (tap && !hop), hop: role ? press : hop, help: role === 0 && tap };
  }
  step(one, two) {
    this.t++;
    if (this.card) this.card.t++; else if (!this.script) this.time++;
    if (this.script) { if (this.script.next().done) { this.script = null; this.title(); } if (!this.ready || this.game.scene !== this) return; } else if (this.hints[0]) { const h = this.hints[0]; if (++h.t > h.life) this.hints.shift(); }
    if (this.bubble) { this.bubble.t++; if (!this.script && this.bubble.t > 170) this.bubble = null; }
    if (this.shout && ++this.shout.t > (this.shout.long ? 110 : 64)) this.shout = null;
    if (this.flash > 0) this.flash -= 0.05;
    const { boat, guard } = this, [k0, k1] = SECTIONS[this.section].hour;
    this.speed += (this.cruise * (this.drift ? 0.3 : boat.boost > 0 ? 1.8 : boat.sore > 0 ? 0.62 : 1) - this.speed) * 0.05;
    this.far += this.speed;
    this.k += clamp((this.script && this.drift ? 1 : k0 + (k1 - k0) * this.progress) - this.k, -0.002, 0.0016);
    this.aurora += clamp((this.section === 3 || (this.section === 2 && this.progress > 0.45) ? 0.85 : 0) - this.aurora, 0, 0.003);
    if (!this.lost) this.spawn();
    boat.bed = boat.roof = null;
    for (const q of this.items) q.update(this);
    if (this.script) boat.bed = boat.roof = null;
    if (!this.tilt || !this.script) boat.update(this, one);
    for (const f of this.foes) f.update(this);
    guard.update(this, !!two?.fire || (!!one.fire && (this.solo || (one.help && this.players > 1))), !!two?.hop || !!one.hop);
    for (const b of this.balls) if (!b.gone) b.update(this);
    if (this.boss?.gone) this.boss = null;
    for (const list of ['items', 'foes', 'balls']) this[list] = this[list].filter((q) => !q.gone);
    // The picture follows the boat up and down
    this.heave *= 0.86;
    const h = boat.h, want = lerp(this.look + (h < 0 ? h * 0.2 : h < 90 ? h * 0.15 : 13 + (h - 90) * 0.6) - this.heave, 110, this.tilt);
    this.cam += (want - this.cam) * (this.tilt ? 1 : 0.14);
    this.fx.update();
    for (const b of this.bits) { b.t++; b.x += b.vx - this.speed * 0.3; b.h += b.vh; b.vh -= 0.16; if (b.h < -4 && b.vh < 0) { b.vh *= 0.8; b.vx *= 0.9; } }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (const b of this.bubbles) { b.h += 0.7 + b.r * 0.1; b.x += Math.sin(b.t++ * 0.12 + b.r) * 0.4 - this.speed * 0.5; }
    this.bubbles = this.bubbles.filter((b) => b.h < 0 && b.x > -10);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 70);
    if (this.wish ? this.t % 60 === 0 : this.k > 0.7 && this.t % 420 === 100) this.falling.push({ x: 240 + Math.random() * 760, y: 130 + Math.random() * 170, t: 0 });
    for (const s of this.falling) s.t++;
    this.falling = this.falling.filter((s) => s.t < 48);
    this.game.sound.loop('surf', boat.h < -30 ? 0.25 : 0.5 + Math.min(0.4, this.speed / 14));
    this.game.sound.loop('burn', boat.boost > 0 ? 0.9 : boat.burn ? 0.8 : boat.h < -20 ? 0.05 : 0.16);
  }
  /** Things come over the edge on the right; pirates and good advice come when their word is reached. */
  spawn() {
    const { far, items2 } = this;
    while (items2.length && items2[0].at - far < (items2[0].event ? 400 : VW - BX + 130)) {
      const q = items2.shift();
      if (!q.event) { this.items.push(q); continue; }
      if (q.event === 'hint') this.tell(q.arg); else this.call(q.event);
    }
    if (this.script) return;
    // While something big is going on, the sea keeps coming
    const { loop } = SECTIONS[this.section];
    if (loop) { if (!items2.length && far > this.end - 1100) { const words = loop.slice(0, 5 + Math.min(this.turns = (this.turns ?? 0) + 1, 9)), x = this.end, n = scene(items2, words[Math.floor(Math.random() * words.length)], x, this.hard ? 1.16 : 1, this.hard); items2.sort((a, b) => a.at - b.at); this.end = x + n + (this.hard ? 150 : 260); } } else if (!items2.length && !this.over && far > this.end - 660) { this.over = true; this.items.push(put('pole', this.end, { n: this.section + 1 })); }
    // Whoever stands at the stern should never be bored
    this.quiet = this.foes.some((f) => !f.out && !f.away) || this.balls.length ? 0 : this.quiet + 1;
    if (this.quiet > (this.hard ? 90 : 170) && !this.over && this.section !== 3 && this.far - this.from > 1500) { this.quiet = 0; this.call(['raider', 'glider', 'raider', 'duck'][Math.floor(Math.random() * (this.section ? 4 : 3))]); }
  }
  /** What the next pirate has in hand: snow, or now and then an urchin, never two in a row. */
  ammo() {
    const dry = ++this.pitched - (this.last ?? 0);
    if (this.pitched < 4 || dry < 2 || (dry < 4 && Math.random() > (this.hard ? 0.55 : 0.48))) return 'snow';
    this.last = this.pitched; this.tell('hop');
    return 'spike';
  }
  call(name) {
    const f = { raider, glider, duck, prison, captain, bluer: () => raider(this, { hat: 'bluer' }) }[name](this);
    if (!f) return;
    this.foes.push(f);
    if (name === 'prison') { for (const o of this.foes) if (o !== f && !o.out) o.away = true; this.sound('horn'); this.bubble = { who: 'cage', str: tr('HELP! OVER HERE!'), t: 0 }; this.tell('lock'); } else if (name === 'captain') { this.boss = f; this.bossOn = true; this.sound('horn'); this.bubble = { who: 'boss', str: tr('TONIGHT, YOUR CANDY IS MINE!'), t: -60 }; }
  }
  /** Past a lantern. */
  reach(n) { this.pop('CHECKPOINT'); this.sting('friend'); this.pass(n); this.title(); }
  pass(n) {
    if (this.boat.hearts < this.full) { this.boat.hearts++; this.sound('heal'); }
    this.chapter(n);
    this.music(SECTIONS[n].tune);
    keep({ voyage: { v: 2, at: FIRST + n, sweets: this.sweets, time: this.time, tally: { ...this.tally } } });
  }
  retry() { this.told.delete('hop'); this.game.go('deck', { at: this.section, again: true }); }
  /** Home for the night. */
  finish() { keep({ boat: true, knight: true, voyage: null }); }
  skip() {
    const { sound } = this.game;
    sound.quiet = true;
    this.next = true;
    for (let i = 0; i < 4000 && this.script && !this.game.next; i++) { this.step({}, null, null); if (this.card?.rows) break; }
    sound.quiet = false;
    if (!this.card?.rows) this.card = null;
    this.bubble = null; this.dark = 0; this.tilt = this.whip = 0;
    this.music(this.tune);
  }

  // --- Rules ------------------------------------------------------------------------------------------
  /** Words above the crew. */
  pop(str) { this.say(str, BX, this.boat.h + 158); }
  berth(role) { const [x, y] = this.boat.at(this); return [x + (role ? -68 : 24), y]; }
  hurt() { const was = this.boat.hearts; super.hurt(); if (this.boat.hearts < was) this.guard.combo = 0; }
  losing() {
    const n = ++this.lost, b = this.boat;
    this.t++;
    b.sore = 20; b.inv = 0; b.lean += (0.16 - b.lean) * 0.03; b.h = Math.max(-128, b.h - 1.1); b.dome = Math.min(1, b.dome + 0.05);
    if (n % 5 === 0) this.fizz(BX + (Math.random() - 0.5) * 150, b.h + 20 + Math.random() * 40);
    this.cam += (b.h * 0.2 - this.cam) * 0.1;
    this.speed *= 0.95; this.far += this.speed;
    for (const q of this.items) q.x = BX + q.at - this.far;
    this.fx.update();
    for (const p of this.bubbles) { p.h += 1; p.t++; }
    this.bubbles = this.bubbles.filter((p) => p.h < 0);
    if (n > 60 && this.next) { this.sound('confirm'); this.retry(); this.lost = 61; }
  }
  eat(n, quiet = false) { this.sweets += n; if (!quiet) this.sound('candy'); }
  heal() { const b = this.boat; if (b.hearts < this.full) { b.hearts++; this.sound('heal'); this.pops.push({ heart: true, x: BX, y: this.y(b.h + 110), t: 0 }); } else { this.eat(5); this.pop('+5'); } }
  unwrap(q) { if (this.boat.hearts < this.full) this.heal(); else if (q.i % 2) this.rush(); else { this.eat(10); this.sound('star'); this.pop('+10'); } }

  // --- Small services -----------------------------------------------------------------------------------
  say(str, x, h, cheer = false) { this.pops.push({ str: tr(str), x, y: this.y(h), t: 0, cheer }); }
  tell(key, again = false) {
    if (this.told.has(key) && !again) return;
    this.told.add(key);
    const { i, L, touch } = this.tools();
    const back = this.solo ? ['X: SEND THE SNOWBALLS BACK!', 'X: SEND THE SNOWBALLS BACK!', 'TOUCH THE LEFT SIDE: SEND THEM BACK!'] : touch ? 'PLAYER 2: GREEN BUTTON SENDS THEM BACK!' : { NUMPAD: 'PLAYER 2: ENTER OR + SENDS THEM BACK!', GAMEPAD: 'PLAYER 2: X SENDS THEM BACK!', KEYBOARD: 'PLAYER 2: X SENDS THEM BACK!' }[L];
    const hop = this.solo ? 'URCHINS CANNOT BE HIT: JUMP OVER THEM!' : touch ? 'URCHINS! PLAYER 2: PURPLE BUTTON TO JUMP' : { NUMPAD: 'URCHINS! PLAYER 2: 0 TO JUMP', GAMEPAD: 'URCHINS! PLAYER 2: A TO JUMP', KEYBOARD: 'URCHINS! PLAYER 2: SPACE TO JUMP' }[L];
    const s = {
      jump: ['SPACE: JUMP! HOLD IT TO GO HIGHER', 'A: JUMP! HOLD IT TO GO HIGHER', 'RED BUTTON: JUMP! HOLD IT TO GO HIGHER', '0: JUMP! HOLD IT TO GO HIGHER'], dive: ['DOWN ARROW: DIVE UNDER THE ICE!', 'DOWN: DIVE UNDER THE ICE!', 'BLUE BUTTON: DIVE UNDER THE ICE!', '5: DIVE UNDER THE ICE!'],
      guard: back, gun: back, hop, lock: 'SEND THE BALLS BACK TO BREAK THE LOCK!', cocoa: 'HOT COCOA: FULL SPEED, SMASH EVERYTHING!',
    }[key];
    if (s) { if (key === 'lock') this.hints = []; this.hints[key === 'hop' ? 'unshift' : 'push']({ text: this.named(tr(Array.isArray(s) ? s[i] : s)), life: 230, t: 0 }); }
  }
  bit(x, h, o) { if (this.bits.length < 340) this.bits.push({ x, h, t: 0, vx: 0, vh: 0, r: 3, life: 30, color: '#ffffff', ...o }); }
  fizz(x, h, r = 2 + Math.random() * 3) { if (h < -4 && this.bubbles.length < 90) this.bubbles.push({ x, h, r, t: 0 }); }
  /** Water thrown up at x. */
  spray(x, n, up = 4) { const w = x === BX ? 170 : 50; for (let i = 0; i < n; i++) this.bit(x + (Math.random() - 0.5) * w, 1, { vx: (Math.random() - 0.5) * 4, vh: 1.4 + Math.random() * up, r: 2 + Math.random() * 3, color: i % 3 ? '#ffffff' : '#a8dcf4', life: 40 }); }
  puff(x, h, color, n) { for (let i = 0; i < n; i++) this.bit(x + (Math.random() - 0.5) * 20, h + (Math.random() - 0.5) * 20, { vx: (Math.random() - 0.5) * 6 + 1, vh: Math.random() * 3.6 - 0.6, r: 3 + Math.random() * 5, color, life: 30 }); }

  // --- Drawing --------------------------------------------------------------------------------------------
  /** The world is painted on a larger canvas than the rest of the game, so more of it fits; see render() in main.js. */
  get wide() { return this.ready ? (this.big ??= this.canvas()) : null; }
  canvas() { const c = Object.assign(document.createElement('canvas'), { width: VW, height: VH }); this.pen = c.getContext('2d', { alpha: false }); this.pen.imageSmoothingEnabled = false; return c; }
  /** From a place in the world to the same place on the sheet of glass above it. */
  up(x, y) { return [x / NEAR, y / NEAR]; }
  world() {
    const { boat, art, night, game } = this, g = (this.wide, this.pen), z = 1 + (NEAR - 1) * this.tilt, q = game.quake * 1.2;
    // Coming out of the turn, the camera is still as close as it was in the first half
    g.setTransform(z, 0, 0, z, Math.round((VW / 2) * (1 - z)), Math.round((VH / 2) * (1 - z)));
    if (q > 0) g.translate(Math.round((Math.random() - 0.5) * q), Math.round((Math.random() - 0.5) * q));
    night.lamps.length = 0;
    night.draw(g, this);
    const late = this.foes.filter((f) => f.kind !== 'duck'), back = (n) => n === 'coral' || n === 'chest' || n === 'pole' || n === 'berg';
    for (const f of late) if (!f.air) f.draw(g, this);
    for (const i of this.items) if (back(i.name)) i.draw(g, this);
    for (const f of late) if (f.air) f.draw(g, this);
    boat.draw(g, this);
    if (this.leaper) { const { x, h, a } = this.leaper, set = art[`${this.third}Jet`].roll; sprite(g, set[Math.floor(a / 3) % set.length], x, this.y(h), false, SANTA.cx, SANTA.foot); }
    for (const i of this.items) if (!back(i.name)) i.draw(g, this);
    for (const f of this.foes) if (f.kind === 'duck') f.draw(g, this);
    this.drawBits(g);
    night.front(g, this);
    // Night over everything, then whatever gives light of its own
    g.globalCompositeOperation = 'multiply'; g.fillStyle = night.light; g.fillRect(-20, -20, VW + 40, VH + 40); g.globalCompositeOperation = 'source-over';
    for (const [x, y, r, c, a] of night.lamps) glow(g, x, y, r, c, a);
    if (!this.lost) boat.shine(g, this, 0.45 + this.k * 0.4);
    for (const b of this.balls) b.draw(g, this);
    this.fx.draw(g);
    if (!this.hard && !this.script && !this.lost) arrows(g, this);
  }
  /** A sign over something that is about to happen; large enough to read from here. */
  bang(g, x, y) { super.bang(g, x, y, 1.4, VW); }
  draw(g) {
    if (!this.ready) { this.drawLoading(g); return; }
    const { boat, art } = this;
    this.world();
    if (this.whip > 0) this.drawWhip(g);
    if (boat.boost > 0 && !this.game.calm) this.drawDash(g);
    for (const q of this.pops) { const [x, y0] = this.up(q.x, q.y), y = y0 - 22 * (1 - (1 - Math.min(1, q.t / 40)) ** 2); if (q.t > 54 && q.t % 4 < 2) continue; if (q.heart) g.drawImage(art.props.heart, Math.round(x - 10), Math.round(y - 10)); else drawText(g, q.str, clamp(x, 60, 580), clamp(y, 44, 340), { style: q.cheer ? 'fire' : 'gold', size: q.cheer ? 2 : 1 }); }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    if (!this.card && !this.drift && !this.tilt) drawDeckHud(g, this);
    if (!this.lost) drawMessages(g, this, 37);
    if (this.bubble && this.bubble.t >= 0) this.speak(g);
    if (this.card) drawTally(g, this);
    if (this.dark > 0) { g.globalAlpha = Math.min(1, this.dark); g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; if (this.card?.title && this.dark > 0.3) drawTally(g, this); }
    if (this.script && !this.tilt && this.clock % 80 < 56) { const d = this.game.input.device; drawText(g, this.card?.rows ? (this.card.t > 250 ? tr('PRESS START') : '') : tr(d === 'pad' ? 'START: SKIP' : d === 'touch' ? '' : 'ENTER: SKIP'), 630, 346, { align: 'right', style: 'dim' }); }
    if (this.lost > 24) { g.fillStyle = `rgba(8,4,26,${Math.min(0.6, (this.lost - 24) / 40)})`; g.fillRect(0, 0, 640, 360); bigText(g, tr('OH NO!'), 320, 120, 'fire', 2); if (this.lost > 60 && this.clock % 50 < 34) drawText(g, tr('TRY AGAIN'), 320, 190, { size: 2, style: 'gold' }); }
    if (this.paused) drawPause(g, this); else if (!this.lost && !this.script) drawDeckThumbs(g, this);
  }
  speak(g) {
    const { who, str, t } = this.bubble, y = this.y(this.boat.h), { cage, boss } = this;
    const [u, v] = who === 'boss' ? [boss ? Math.max(24, boss.x - 82) : 60, boss ? this.y(boss.h + 240) : 100] : who === 'cage' ? [cage ? cage.x - 20 : 80, cage ? this.y(cage.h + 122) : 140] : who === 'gun' ? [GX + 2, y - 122] : who === 'mate' ? [BX - 18, y - 112] : [BX + 26, y - 114];
    const [x, w] = this.up(u, v);
    bubble(g, str, clamp(x, 20, 620), w, Math.floor(t * 0.8));
  }
  drawBits(g) {
    for (const b of this.bits) { const r = Math.max(1, Math.round(b.r * (1 - (b.t / b.life) * 0.5))); g.globalAlpha = Math.min(1, 1.6 * (1 - b.t / b.life)); g.fillStyle = b.color; g.fillRect(Math.round(b.x - r / 2), Math.round(this.y(b.h) - r / 2), r, r); }
    g.globalAlpha = 0.8; g.strokeStyle = '#d8f4ff'; g.lineWidth = 1;
    for (const b of this.bubbles) { const x = Math.round(b.x), y = Math.round(this.y(b.h)), r = Math.round(b.r); if (r < 3) { g.fillStyle = '#d8f4ff'; g.fillRect(x, y, r, r); } else { g.beginPath(); g.arc(x + 0.5, y + 0.5, r, 0, 7); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - r + 2, 2, 1); } }
    g.globalAlpha = 1;
  }
  drawDash(g) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const y = 40 + ((i * 47.3) % 290), x = 680 - ((i * 131 + this.t * (16 + (i % 4) * 5)) % 800), w = 40 + (i % 5) * 22; g.fillStyle = `rgba(255,255,255,${0.08 + (i % 4) * 0.06})`; g.fillRect(Math.round(x), Math.round(y), w, 1 + (i % 2)); } g.globalCompositeOperation = 'source-over'; }
}
