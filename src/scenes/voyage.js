// Level 1, first half: across the sea at sunset. Player one steers from lane to
// lane, player two (or the computer) keeps the pirates away with the snow launcher.
import { drawText } from '../core/font.js';
import { Particles, glow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { keep } from '../core/save.js';
import { bubble, bigText, spot } from '../stage/draw.js';
import { drawMessages, drawPause, PAUSE_MENU, pauseRow } from '../stage/hud.js';
import { View, FAR, near, HOR } from '../voyage/view.js';
import { Sea } from '../voyage/sea.js';
import { chart, BOSS, SECTIONS } from '../voyage/course.js';
import { partner, next, owned } from '../stage/heroes.js';
import { roles, aboard, ashore } from '../voyage/roles.js';
import { place, over } from '../voyage/items.js';
import { raider, duck, chaser, galleon, lane2 } from '../voyage/pirates.js';
import { Gunner } from '../voyage/gunner.js';
import { Boat, RUSH } from '../voyage/boat.js';
import { comer, glide } from '../voyage/stamp.js';
import { TALE } from '../voyage/tale.js';
import { drawVoyageHud, drawVoyageThumbs, drawTally } from '../voyage/hud.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const GAUZE = 480; // from one sheet of mist to the next
const BULBS = [[-39, 6, 0xf04048], [-46, -14, 0xf8d040], [-44, -34, 0x48b860], [-32, -52, 0x48a0e8], [39, 6, 0x48b860], [46, -14, 0x48a0e8], [44, -34, 0xf04048], [32, -52, 0xf8d040], [0, 12, 0xf8d040], [-22, 11, 0x48a0e8], [22, 11, 0xf04048]];

export class Voyage {
  constructor(game) { this.game = game; }
  /** at: which gate to start from; `resume` is a journey put away earlier. */
  enter({ at = 0, again = false, resume = null } = {}) {
    const party = this.game.party ?? { players: 1, heroes: ['santa'] };
    if (!again || !this.heroes) {
      const heroes = [...party.heroes];
      if (heroes.length < 2) heroes.push(partner(heroes[0]));
      this.enroll(party, heroes);
      Object.assign(this, { players: party.players, hard: !!party.hard, sweets: 0, time: 0, tally: { pirate: 0, gift: 0 }, told: new Set() });
      if (resume) { Object.assign(this, { sweets: resume.sweets, time: resume.time, tally: { ...resume.tally } }); at = resume.v ? resume.at : [0, 1, 1, 2, 3][resume.at] ?? 0; for (const k of ['lanes', 'jump', 'low', 'cocoa', 'fly']) this.told.add(k); }
    }
    this.pending = { at, again: again || !!resume };
    this.clock = 0;
    this.ready = this.paused = false;
    this.game.levelArt.need();
  }
  /** Everybody to their place: from here on, heroes[0] steers and heroes[1] defends the boat. */
  enroll(party, heroes) { Object.assign(this, roles(party)); this.heroes = aboard(heroes, this.who); }
  leave() { this.game.sound.hush(); const { input } = this.game; if (input) input.playing = input.armed = input.aiming = false; }
  load({ at, again }) {
    this.route ??= {}; this.sea ??= new Sea(); this.view ??= new View();
    const c = this.chart = (this.route[this.hard] ??= chart(this.hard)), { input } = this.game;
    this.full = this.hard ? 4 : 5;
    Object.assign(this, {
      art: this.game.levelArt.art, ready: true, t: 0, section: at, far: c.starts[at], items: [], foes: [], coals: [], bits3: [], shores: [], gates: [], pops: [], hints: [], fish: [],
      fx: new Particles(), script: null, bubble: null, greet: 0, quiet: 0, card: null, shout: null, boss: null, bossOn: false, lost: 0, flash: 0, dark: 0, leaving: 0, whip: 0, yaw: 0, speed: 0, next: false, held: {}, mouse: 0, idle: 0, k: 0, seed: 0,
    });
    this.view.x = 0;
    this.gun = new Gunner();
    this.boat = new Boat(this);
    this.boat.z = 0;
    this.solo = this.players < 2; // the computer looks after the launcher until somebody joins
    this.items2 = c.list.filter((q) => q.at >= this.far && !q.event); this.events = c.list.filter((q) => q.at >= this.far && q.event); this.coast = c.shores.filter((q) => q.at > this.far - 200);
    this.gates = c.starts.slice(1).map((z, i) => ({ at: z, n: i + 1, lit: z <= this.far })).filter((q) => q.at > this.far);
    this.k = this.goal;
    this.air = { mist: 0, storm: 0 }; this.bolt = 0;
    if (SECTIONS[at]?.air) this.air[SECTIONS[at].air] = 1;
    this.speed = this.cruise;
    input.part(this.players > 1);
    this.game.sound.hush();
    this.music(at === BOSS ? 'captain' : SECTIONS[at].tune);
    if (at === 0 && !again) this.run('cast'); else { this.boat.inv = 90; this.shout = { text: tr(SECTIONS[at]?.name ?? 'GO!'), t: 0, long: true }; }
    if (at === BOSS) this.meet();
  }
  /** How low the sun should be by now. */
  get goal() { return this.leaving || (this.boss && this.boss.out) ? 1 : 0.86 * Math.min(1, this.far / this.chart.end) + (this.boss ? 0.09 * (1 - this.boss.hp / 100) : 0); }
  get cruise() { return (this.hard ? 9.6 : 8.4) * (1 + Math.min(3, this.section) * 0.045); }
  get gunner() { return !this.solo; }
  get clockText() { const s = Math.floor(this.time / 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  run(name) { this.script = TALE[name](this); this.hints = []; }

  // --- One tick -------------------------------------------------------------------------------------
  update(input) {
    this.clock++;
    const { game } = this;
    if (!this.ready) { if (game.levelArt.art && (this.clock > 1 || this.pending.again)) this.load(this.pending); else return; }
    input.playing = input.aiming = !this.paused && !this.script && !this.lost;
    input.armed = true;
    input.choosy = owned().length > 1;
    for (const i of [0, 1]) if (!this.paused && input.hit('swap', this.seat[i]) && !(i && this.solo)) this.trade(i);
    if (this.paused) { this.menu(input); return; }
    this.next = input.hit('ok') || input.hit('jump') || input.pointer.tapped;
    if (this.lost) { this.losing(); return; }
    if (input.hit('start') && !game.next) { if (this.script) { this.skip(); return; } this.paused = true; this.choice = 0; game.sound.play('move'); game.sound.hush(); return; }
    // Player two may take the launcher, or leave it to the computer, at any moment
    const [helm, gun] = this.seat, c2 = input.ctl(gun), busy = input.busy(gun) || c2.x || c2.y || input.aims.length;
    if (this.solo && input.busy(gun) && !this.script) { this.solo = false; this.idle = 0; this.sound('confirm'); this.pop('PLAYER 2!'); this.tell('gun', true); }
    this.idle = busy ? 0 : this.idle + 1;
    if (!this.solo && this.players < 2 && this.idle > 1500) this.solo = true;
    this.step(this.script ? {} : this.taps(input.ctl(helm), 0), this.solo || this.script ? null : this.taps(c2, 1), input);
  }
  /** Lanes are changed by pressing, not by holding. */
  taps(c, role) {
    const { input } = this.game, seat = this.seat[role], thumb = input.seatOf('touch') === seat ? input.touch.stick : null, swipe = this.swipe(thumb), up = thumb ? c.y < -0.95 && Math.abs(c.x) < 0.6 : c.y < -0.6, up0 = this.held[role];
    this.held[role] = up;
    return { ...c, left: input.hit('left', seat) || swipe < 0, right: input.hit('right', seat) || swipe > 0, jump: c.jump || up, press: c.press || (up && !up0), fire: c.slash || c.roll || (role === 1 && c.press) };
  }
  /** One lane for each swipe, however long; a pause or a turn starts the next one. */
  swipe(s) {
    if (!s) return 0;
    const w = this.thumb?.of === s ? this.thumb : (this.thumb = { of: s, from: s.x0, x: s.x0, dir: 0, still: 0 }), d = s.x - w.from;
    if (w.dir) { if ((s.x - w.x) * w.dir > 0.6) { w.from = s.x; w.still = 0; } else if (++w.still > 5) { w.dir = 0; w.from = s.x; } }
    w.x = s.x;
    if (Math.abs(d) < 14 || Math.sign(d) === w.dir) return 0;
    w.dir = Math.sign(d); w.from = s.x; w.still = 0;
    return w.dir;
  }
  step(one, two, input) {
    this.t++;
    if (this.card) this.card.t++; else if (!this.script) this.time++;
    if (this.script) { if (this.script.next().done) { this.script = null; if (this.section === 0) this.shout = { text: tr(SECTIONS[0].name), t: 0, long: true }; } if (!this.ready || this.game.scene !== this) return; } else if (this.hints[0]) { const h = this.hints[0]; if (++h.t > h.life) this.hints.shift(); }
    if (this.bubble) this.bubble.t++;
    if (this.shout && ++this.shout.t > (this.shout.long ? 110 : 64)) this.shout = null;
    if (this.flash > 0) this.flash -= 0.05;
    const { boat, view } = this;
    // Speed: full ahead, slower after a bump, and very fast on cocoa
    const want = this.cruise * (boat.boost > 0 ? 1.75 : boat.sore > 0 ? 0.62 : 1) * (this.boss && !this.boss.out && !boat.boost ? 0.9 : 1);
    this.speed += (want - this.speed) * 0.05;
    this.far += this.speed;
    this.k += clamp(this.goal - this.k, -0.002, 0.0012);
    for (const n of ['mist', 'storm']) this.air[n] += clamp((SECTIONS[this.section]?.air === n ? 1 : 0) - this.air[n], -0.007, 0.005);
    // Lightning, a long way off
    if (this.bolt > 0) this.bolt--; else if (this.air.storm > 0.8 && this.t % 97 === 0 && Math.random() < 0.24) { this.bolt = 26; this.boltX = 60 + Math.random() * 520; this.sound('thunder'); }
    boat.update(this, one);
    view.x += (boat.x * 0.46 - view.x) * 0.12;
    const u = this.far * 0.00019;
    view.bend = Math.cos(u) * 0.42 * Math.min(1, this.far / 3000); view.turn = Math.sin(u) * 96 + (this.yaw ?? 0);
    view.dip = (view.dip ?? 0) * 0.86;
    view.bob = this.game.calm ? 0 : Math.round(Math.sin(this.t * 0.028) * (1.5 + this.air.storm * 5) + view.dip - Math.min(4, boat.h * 0.04));
    if (!this.lost) this.spawn();
    for (const q of [...this.items, ...this.foes, ...this.coals]) if (!q.gone) q.update(this);
    if (this.boss?.gone) this.boss = null;
    if (this.greet && !--this.greet) { this.bubble = { who: 'boss', str: tr('HAND OVER ALL YOUR CANDY!'), t: 0 }; this.sound('laugh2'); }
    if (this.bubble && !this.script && this.bubble.t > 170) { this.bubble = null; this.tell('ports'); }
    for (const list of ['items', 'foes', 'coals']) this[list] = this[list].filter((q) => !q.gone);
    this.sail();
    this.gun.update(this, two, this.solo && one.fire, this.touches(input));
    this.fx.update();
    for (const b of this.bits3) { b.t++; b.x += b.vx; b.h += b.vh; b.vh -= 0.16; b.z += b.vz - this.speed * (b.still ? 0 : 0.8); if (b.h < 0) { b.h = 0; b.vh = 0; } }
    this.bits3 = this.bits3.filter((b) => b.t < b.life && b.z > -130);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 70);
    this.game.sound.loop('surf', 0.5 + Math.min(0.5, this.speed / 30));
    this.game.sound.loop('burn', boat.boost > 0 ? 0.9 : boat.burn ? 0.8 : 0.16);
  }
  /** Fingers and the mouse on the picture: throw a snowball there. */
  touches(input) {
    if (!input || this.script) return [];
    const list = (input.aims ?? []).map(([x, y]) => [x, y, false]), p = input.pointer;
    if (p.mouse) { if (p.tapped) { this.mouse = 1200; list.push([p.x, p.y, false]); } else if (this.mouse > 0 && p.moved) list.push([p.x, p.y, true]); }
    if (this.mouse > 0) this.mouse--;
    return list;
  }
  /** Whatever comes over the horizon next. */
  spawn() {
    const { far, items2, events } = this;
    while (items2.length && items2[0].at - far < FAR) {
      const { at, c, lane } = items2.shift(), low = c.toLowerCase();
      if (c === '^') this.items.push(place('o', lane, at, { h: 74 })); else if ('ICM'.includes(c)) { this.items.push(place(low, lane, at)); for (const q of over(lane, at)) this.items.push(q); } else this.items.push(place(c, lane, at));
    }
    while (events.length && events[0].at - far < (events[0].event === 'hint' ? 620 : 900)) {
      const e = events.shift();
      if (e.event === 'hint') this.tell(e.arg); else if (e.event === 'arch') this.shores.push({ at: e.at + 400, kind: 'arch', x: 0 }); else if (this.foes.filter((f) => !f.out).length < (this.hard ? 3 : 2)) { this.foes.push({ raider, duck, chaser }[e.event](this, e.event === 'raider' ? { hat: e.arg } : undefined)); this.tell('pirates'); }
    }
    // Somebody at the launcher wants something to aim at
    this.quiet = this.foes.some((f) => !f.out) ? 0 : this.quiet + 1;
    if (this.gunner && SECTIONS[this.section] && this.quiet > (this.hard ? 170 : 260) && this.told.has('pirates') && !this.gates.some((q) => q.at - far < 900)) { this.quiet = 0; const { duty } = SECTIONS[this.section]; this.foes.push(duty[Math.floor(Math.random() * duty.length)] === 'duck' ? duck(this) : raider(this, { hat: this.section > 1 && Math.random() < 0.4 ? 'blue' : 'red' })); }
    while (this.coast.length && this.coast[0].at - far < 3400) this.shores.push(this.coast.shift());
    if (this.boss && !this.boss.out && this.t % 26 === 0 && this.boss.z < 700 && Math.floor(this.t / 160) % 2) { this.lure = this.t % 160 < 26 ? Math.floor(Math.random() * 3) : this.lure ?? 1; this.items.push(place('o', this.lure, far + this.boss.z - 30, { h: 40, falls: 14, drop: 2.4 })); } // sweets trickle out of the pirates' hold
    if (this.boss && !this.boss.out && this.boss.z < 700 && this.t % 1100 === 700) this.items.push(place('p', Math.floor(Math.random() * 3), far + 900));
    if (this.t % 620 === 300 && !SECTIONS[this.section]?.air) { const side = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 3; i++) this.fish.push({ x: side * (215 + i * 62), z: 40 + i * 120, t: -i * 18, side }); }
  }
  sail() {
    for (const q of this.shores) q.z = q.at - this.far;
    this.shores = this.shores.filter((q) => q.z > -330);
    for (const q of this.fish) q.t++;
    this.fish = this.fish.filter((q) => q.t < 130);
    for (const q of this.gates) {
      q.z = q.at - this.far;
      if (!q.lit && q.z < 0) { q.lit = true; this.reach(q.n); }
    }
    this.gates = this.gates.filter((q) => q.z > -200);
  }
  /** Through a gate: remember it, and patch up the hull. */
  reach(n) {
    this.section = n;
    this.sting('friend');
    this.pop('CHECKPOINT');
    if (this.boat.hearts < this.full) { this.boat.hearts++; this.sound('heal'); }
    keep({ voyage: { v: 2, at: n, sweets: this.sweets, time: this.time, tally: { ...this.tally } } });
    if (n === BOSS) this.meet(); else { this.shout = { text: tr(SECTIONS[n].name), t: 0, long: true }; this.music(SECTIONS[n].tune); }
  }
  /** The Captain appears. */
  meet() { this.music('captain'); this.boss = galleon(this); this.foes.push(this.boss); this.bossOn = true; this.sound('horn'); this.shout = { text: tr('CAPTAIN ICICLE'), t: 0 }; this.greet = 150; }
  /** Play the scene to its end at once. */
  skip() {
    const { sound } = this.game;
    sound.quiet = true;
    this.next = true;
    for (let i = 0; i < 4000 && this.script && !this.game.next; i++) { this.step({}, null, null); if (this.card?.rows) break; }
    sound.quiet = false;
    if (!this.card?.rows) this.card = null;
    this.bubble = null; this.dark = 0;
    this.music(this.tune);
  }
  menu(input) {
    const { sound } = this.game, n = PAUSE_MENU.length, step = (input.hit('down') ? 1 : 0) - (input.hit('up') ? 1 : 0), p = input.pointer, was = this.choice;
    const on = PAUSE_MENU.findIndex((_, i) => Math.abs(p.x - 320) < 150 && Math.abs(p.y - pauseRow(i) - 8) < 14);
    if (step) this.choice = (this.choice + step + n) % n;
    if ((p.moved || p.tapped) && on >= 0) this.choice = on;
    if (this.choice !== was) sound.play('move');
    const pick = input.hit('ok') || (p.tapped && on >= 0);
    if (input.hit('back') || (input.hit('start') && !pick)) { this.paused = false; return; }
    if (!pick) return;
    sound.play('confirm');
    if (this.choice === 0) this.paused = false; else if (this.choice === 1) this.retry(); else this.game.go('title', { menu: true });
  }
  /** Somebody on board would rather be somebody else. */
  trade(role) {
    if (this.script || this.lost || this.t < (this.swapped ?? 0)) return;
    const { heroes } = this, looks = next(heroes[role], { look: heroes[1 - role], ai: role === 0 && this.solo });
    if (!looks) { this.sound('deny'); return; }
    this.swapped = this.t + 20;
    heroes[role] = looks[0]; heroes[1 - role] = looks[1];
    const { party } = this.game, [x, y] = this.berth(role);
    if (party) party.heroes = ashore(heroes, this.who, party.heroes.length);
    this.sound('pop'); this.sound('star');
    for (let i = 0; i < 22; i++) { const a = i * 0.57; this.fx.add({ kind: 'spark', x: x + Math.cos(a) * 26, y: y - 56 + Math.sin(a) * 34, vx: Math.cos(a) * 2.2, vy: Math.sin(a) * 2.2, r: 1.8, life: 30 }); }
  }
  /** Where this player's hero is on the screen. */
  berth() { return this.boat.at(this); }
  how(what) { const { device } = this.game.input; return what === 'swap' ? tr(device === 'touch' ? 'PURPLE BUTTON: CHANGE HERO' : device === 'pad' ? 'BACK OR LB: CHANGE HERO' : 'TAB: CHANGE HERO') : ''; }
  retry() { this.game.go('voyage', { at: this.section, again: true }); }

  // --- Rules ------------------------------------------------------------------------------------------
  hurt() {
    const b = this.boat;
    if (b.inv > 0 || b.boost > 0 || this.script || this.lost) return;
    b.hearts--; b.ache = 50; b.inv = 120; b.sore = 34;
    this.sound('ouch'); this.shake(8); this.flash = 0.35;
    if (b.hearts > 0) return;
    this.lost = 1;
    this.music(null);
    this.game.sound.hush();
    this.sting('over');
  }
  losing() {
    const n = ++this.lost, b = this.boat;
    this.t++;
    b.sore = 20; b.inv = 0; b.h = -Math.min(34, n * 0.4);
    this.speed *= 0.96; this.far += this.speed;
    for (const q of [...this.items, ...this.foes]) if (!q.gone && q !== this.boss) { q.z = q.at === undefined ? q.z : q.at - this.far; q.age !== undefined && q.age++; }
    for (const q of this.shores) q.z = q.at - this.far;
    this.fx.update();
    if (n > 60 && this.next) { this.sound('confirm'); this.retry(); this.lost = 61; }
  }
  eat(q) {
    const b = this.boat, [x, y] = this.view.at(q.x, q.h + 10, Math.max(-20, q.z));
    if (q.name === 'heart') { this.heal(); return; }
    const n = q.name === 'treat' ? 5 : 1;
    this.sweets += n;
    this.sound('candy');
    if (n > 1) this.pops.push({ str: `+${n}`, x, y: y - 10, t: 0 });
    this.gun.feed(this, n);
    for (let i = 0; i < 4 + n; i++) this.fx.add({ kind: 'spark', x: x + (Math.random() - 0.5) * 16, y: y + (Math.random() - 0.5) * 16, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.6, r: 1.6, life: 20 });
    void b;
  }
  heal() { const b = this.boat; if (b.hearts < this.full) { b.hearts++; this.sound('heal'); const [x, y] = b.at(this); this.pops.push({ heart: true, x, y: y - 90, t: 0 }); } else { this.sweets += 5; this.gun.feed(this, 5); this.sound('candy'); this.pop('+5'); } }
  /** Cocoa in the tank. */
  rush() { this.boat.boost = RUSH; this.sound('ignite'); this.sound('fuel'); this.shout = { text: tr('TURBO!'), t: 0 }; this.shake(5); }
  unwrap(q) { const what = this.boat.hearts < this.full ? 0 : q.pick % 2 ? 1 : 2; if (what === 0) this.heal(); else if (what === 1) this.rush(); else { this.sweets += 10; this.gun.feed(this, 10); this.sound('star'); this.pop('+10'); } }
  reward(q, n) { this.sweets += n; this.gun.feed(this, Math.min(3, n)); const [x, y] = q.mid(this); this.pops.push({ str: `+${n}`, x, y: y - 14, t: 0 }); }
  count(what) { this.tally[what]++; }

  // --- Small services -----------------------------------------------------------------------------------
  sound(name) { this.game.sound.play(name); }
  sting(name) { this.game.sound.sting(name); }
  music(name) { this.tune = name; const { sound } = this.game; if (name) sound.playMusic(name); else sound.stopMusic(); }
  shake(n) { this.game.shake(n); }
  pop(str, up = 128) { const [x, y] = this.boat.at(this); this.pops.push({ str: tr(str), x, y: y - up, t: 0 }); }
  /** Advice, once per journey. */
  tell(key, again = false) {
    if (this.told.has(key) && !again) return;
    this.told.add(key);
    const { i, L, touch } = this.tools();
    const TEXT = {
      lanes: ['ARROWS: CHANGE LANE', 'LEFT / RIGHT: CHANGE LANE', 'LEFT THUMB: CHANGE LANE', '4 OR 6: CHANGE LANE'], jump: ['SPACE: JUMP! HOLD IT TO GO HIGHER', 'A: JUMP! HOLD IT TO GO HIGHER', 'RED BUTTON: JUMP! HOLD IT TO GO HIGHER', '0: JUMP! HOLD IT TO GO HIGHER'],
      low: 'DO NOT JUMP: STAY LOW!', cocoa: 'HOT COCOA: FULL SPEED, SMASH EVERYTHING!', fly: 'TAKE THE RAMP!', giant: 'NEXT PIRATE GETS A GIANT SNOWBALL!', ports: 'HIT THE CANNONS WHEN THEY OPEN!',
      pirates: this.solo || touch ? ['PIRATES! X: SNOWBALL STRAIGHT AHEAD', 'PIRATES! X: SNOWBALL STRAIGHT AHEAD', 'PIRATES! TOUCH THEM TO THROW A SNOWBALL'] : this.hard ? (L === 'NUMPAD' ? 'PLAYER 2: 8 4 5 6 TO AIM, 0 TO FIRE!' : 'PLAYER 2: AIM, THEN FIRE!') : L === 'NUMPAD' ? 'PLAYER 2: 4 OR 6 FOR THE LANE, 0 TO FIRE!' : 'PLAYER 2: CHOOSE A LANE AND FIRE!',
    };
    TEXT.gun = TEXT.pirates;
    const s = TEXT[key];
    if (s) { if (key === 'ports' || key === 'giant') this.hints = []; this.hints.push({ text: this.named(tr(Array.isArray(s) ? s[i] : s)), life: 230, t: 0 }); }
  }
  /** i: which buttons whoever steers has in hand (keys, gamepad, screen, numbers); L: those of the other one. */
  tools() {
    const { input } = this.game, [helm, gun] = this.seat, i = this.players > 1 ? { KEYBOARD: 0, GAMEPAD: 1, TOUCH: 2, NUMPAD: 3 }[input.label(helm)] : { keys: 0, pad: 1, touch: 2 }[input.device], L = input.label(gun);
    return { i, L, touch: L === 'TOUCH' || (i === 2 && L === 'NUMPAD') };
  }
  /** Advice for the one who defends the boat, who may well be player one. */
  named(str) { return this.who[1] ? str : str.replace('PLAYER 2', 'PLAYER 1').replace('JOUEUR 2', 'JOUEUR 1'); }
  bit3(x, h, z, o) { if (this.bits3.length < 420) this.bits3.push({ x, h, z, t: 0, vx: 0, vh: 0, vz: 0, r: 3, life: 30, color: '#ffffff', ...o }); }
  burst(x, h, z, n, color = '#ffffff') { for (let i = 0; i < n; i++) this.bit3(x + (Math.random() - 0.5) * 40, h + (Math.random() - 0.5) * 30, z - 6, { vx: (Math.random() - 0.5) * 8, vh: Math.random() * 4.4, vz: this.speed * 0.8 + (Math.random() - 0.5) * 3, r: 5 + Math.random() * 6, color, life: 40 }); }
  spot(g, x, y, w, a) { spot(g, x, y, Math.max(6, Math.round(w / 3) * 3), a); }
  chevron(g, x, y, w, c) { g.fillStyle = c; const n = Math.max(2, Math.round(w)); for (let i = 0; i < n; i++) { const h = Math.max(1, Math.round(w * 0.16)); g.fillRect(Math.round(x - i), Math.round(y - (n - i) * 0.42), 1, h); g.fillRect(Math.round(x + i), Math.round(y - (n - i) * 0.42), 1, h); } }
  /** A red button of a warning. */
  bang(g, x, y, k = 1, w = 640) {
    x = Math.round(clamp(x, 16, w - 16)); y = Math.round(y - Math.abs(Math.sin(this.t * 0.22)) * 4 * k);
    for (const [r, c] of [[10, '#08041a'], [9, '#ffffff'], [7.5, '#f02840']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); }
    g.fillStyle = '#ffffff'; g.fillRect(x - k, y - 5 * k, 2 * k, 6 * k); g.fillRect(x - k, y + 3 * k, 2 * k, 2 * k);
  }

  // --- Drawing --------------------------------------------------------------------------------------------
  draw(g) {
    if (!this.ready) { this.drawLoading(g); return; }
    const { boat, view, art } = this;
    this.sea.draw(g, view, art, this.far, this.t, this.k, this.air);
    if (this.bolt > 12) this.drawBolt(g);
    this.gun.lay(g, this);
    for (const q of this.coals) q.ring?.(g, this);
    for (const f of this.foes) if (f.warn > 0 && !f.out) lane2(g, this, f.lane, 0.34, '255,60,70', 30);
    // Everything on the water, the farthest first; the boat takes its place in the row
    const row = [];
    const first = Math.ceil((this.far - 90) / 130) * 130;
    for (let at = first; at - this.far < 1900; at += 130) row.push({ z: at - this.far, buoy: at });
    for (const list of [this.shores, this.items, this.foes, this.coals, this.gates, this.fish]) for (const q of list) if (q.z !== undefined && q.z > -300) row.push(q);
    row.push({ z: boat.z || 0, boat: true });
    // The mist stands still on the water like everything else: thin far away, thin close by
    if (this.air.mist > 0.02) for (let z = GAUZE - (this.far % GAUZE); z < FAR; z += GAUZE) { const w = Math.min(1, (z - 240) / GAUZE, (FAR - z) / GAUZE); if (w > 0) row.push({ z, veil: w }); }
    row.sort((a, b) => b.z - a.z);
    for (const q of row) if (q.veil) this.sea.veil(g, view, q.z, (1 - 0.5 ** q.veil) * this.air.mist); else if (q.boat) { this.drawBits(g, true); this.drawBoat(g); } else if (q.buoy !== undefined) this.drawBuoys(g, q); else if (q.kind && q.at !== undefined) this.drawShore(g, q); else if (q.n) this.drawGate(g, q); else if (q.side) this.drawFish(g, q); else q.draw(g, this);
    this.drawBits(g, false);
    if (boat.boost > 0 && !this.game.calm) this.drawRush(g);
    if (this.air.storm > 0.02) this.drawRain(g);
    if (this.whip > 0) this.drawWhip(g);
    // Evening light over everything, then the lamps
    g.globalCompositeOperation = 'multiply'; g.fillStyle = this.sea.light; g.fillRect(0, 0, 640, 360); g.globalCompositeOperation = 'source-over';
    if (this.k > 0.35 && !boat.z && !this.lost) { const [x, y] = boat.at(this), a = (this.k - 0.35) * 1.1, c = Math.cos(boat.lean * 0.3), s = Math.sin(boat.lean * 0.3); for (const [i, [u, v, col]] of BULBS.entries()) if ((this.t + i * 11) % 70 < 56) glow(g, x + u * c - v * s, y + v * c + u * s, 11, col, a); }
    for (const f of this.foes) if (f.warn > 0 && !f.out && this.t % 24 < 17) this.bang(g, view.at(f.x, 0, -60)[0], 332, 2);
    this.gun.draw(g, this);
    this.fx.draw(g);
    for (const q of this.pops) { const y = q.y - 26 * (1 - (1 - Math.min(1, q.t / 40)) ** 2); if (q.t > 54 && q.t % 4 < 2) continue; if (q.heart) g.drawImage(art.props.heart, Math.round(q.x - 10), Math.round(y - 10)); else drawText(g, q.str, clamp(q.x, 70, 570), y, { style: 'gold' }); }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    if (!this.card && !this.leaving && !this.whip) drawVoyageHud(g, this);
    if (!this.lost) drawMessages(g, this, 37);
    if (this.bubble) { const { who, str, t } = this.bubble, [x, y] = boat.at(this), h = who === 'boss' ? (this.boss ? this.boss.head(this) : [320, 90]) : who === 'gun' ? [x - 13, y - 116] : [x + 4, y - 76]; bubble(g, str, clamp(h[0], 20, 620), h[1], Math.floor(t * 0.8)); }
    if (this.card) drawTally(g, this);
    if (this.dark > 0) { g.globalAlpha = Math.min(1, this.dark); g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; if (this.card?.title && this.dark > 0.3) drawTally(g, this); }
    if (this.script && this.clock % 80 < 56) { const d = this.game.input.device; drawText(g, this.card?.rows ? (this.card.t > 230 ? tr('PRESS START') : '') : tr(d === 'pad' ? 'START: SKIP' : d === 'touch' ? '' : 'ENTER: SKIP'), 630, 346, { align: 'right', style: 'dim' }); }
    if (this.lost > 24) { g.fillStyle = `rgba(8,4,26,${Math.min(0.6, (this.lost - 24) / 40)})`; g.fillRect(0, 0, 640, 360); bigText(g, tr('OH NO!'), 320, 120, 'fire', 2); if (this.lost > 60 && this.clock % 50 < 34) drawText(g, tr('TRY AGAIN'), 320, 190, { size: 2, style: 'gold' }); }
    if (this.paused) drawPause(g, this); else if (!this.lost && !this.script) drawVoyageThumbs(g, this);
  }
  /** Life-size at z = 0; for the scenes it can come closer or sail away. */
  drawBoat(g) {
    const { boat } = this, z = boat.z;
    if (this.lost) { const y = boat.at(this)[1] + boat.h; g.save(); g.beginPath(); g.rect(0, 0, 640, y + 26); g.clip(); boat.draw(g, this); g.restore(); return; }
    if (!z) { boat.draw(g, this); return; }
    const c = (this.cut ??= Object.assign(document.createElement('canvas'), { width: 640, height: 360 })), q = c.getContext('2d'), s = near(z), [X, Y] = this.view.at(boat.x, 0, z), [x, y] = boat.at(this);
    q.clearRect(0, 0, 640, 360);
    q.imageSmoothingEnabled = false;
    boat.draw(q, this);
    g.drawImage(c, x - 100, y - 170, 200, 244, Math.round(X - 100 * s), Math.round(Y - 170 * s), Math.round(200 * s), Math.round(244 * s));
  }
  drawBits(g, ahead) {
    for (const b of this.bits3) {
      if (b.z > 0 !== ahead) continue;
      const [x, y, s] = this.view.at(b.x, b.h, b.z), r = Math.max(1, Math.round(b.r * s));
      g.globalAlpha = Math.min(1, 1.6 * (1 - b.t / b.life));
      g.fillStyle = b.color;
      g.fillRect(Math.round(x - r / 2), Math.round(y - r / 2), r, r);
    }
    g.globalAlpha = 1;
  }
  drawBuoys(g, q) { for (const [x, i] of [[-156, 0], [-52, 1], [52, 1], [156, 0]]) { const [X, Y, s] = this.view.at(x, Math.sin(this.t * 0.06 + q.buoy + x) * 1.6, q.z); if (s > 0.15) comer(g, this.art.buoy[i], X, Y + 6 * s, s * 0.8); } }
  drawShore(g, q) { if (q.kind === 'arch') { const [X, Y, s] = this.view.at(0, 0, q.z); if (s > 0.1) glide(g, this.art.arch, X, Y + 14 * s, s * 1.12); return; } const img = this.art.shore[q.kind], [X, Y, s] = this.view.at(q.x, q.kind === 'whale' ? Math.sin(this.t * 0.03 + q.at) * 5 : 0, q.z); glide(g, img, X, Y + 18 * s, s * 1.15); if (q.kind === 'tower' && this.k > 0.4) glow(g, X, Y - 210 * s, Math.max(10, Math.round(s * 10) * 8), 0xffe080, 0.7 * (0.6 + 0.4 * Math.sin(this.t * 0.05))); }
  /** Rain on the wind, and a flash far away. */
  drawRain(g) {
    const { t } = this, a = this.air.storm;
    g.strokeStyle = `rgba(200,220,255,${0.34 * a})`; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < 90; i++) { const v = 9 + (i % 4) * 2, x = 700 - ((i * 97.3 + t * v * 0.45) % 760), y = ((i * 53.7 + t * v) % 400) - 30, l = 9 + (i % 4) * 4; g.moveTo(x, y); g.lineTo(x - l * 0.45, y + l); }
    g.stroke();
    if (this.bolt > 18 && !this.game.calm) { g.fillStyle = `rgba(220,228,255,${(this.bolt - 18) * 0.02})`; g.fillRect(0, 0, 640, 360); }
  }
  drawBolt(g) {
    let x = this.boltX, y = 0; const H = HOR + this.view.bob;
    glow(g, x, H - 30, 90, 0xc0d0ff, 0.5);
    g.strokeStyle = '#f4f8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; y < H; i++) { x += Math.sin(this.boltX * 7 + i * 2.3) * 13; y += 11 + (i % 3) * 4; g.lineTo(Math.round(x), Math.min(H, y)); }
    g.stroke();
  }
  drawGate(g, q) { const [X, Y, s] = this.view.at(0, 0, q.z); if (s > 0.1) glide(g, this.art.gate[q.z < 260 ? 1 : 0], X, Y + 14 * s, s); }
  drawFish(g, q) { if (q.t < 0) return; const u = (q.t % 65) / 65, [X, Y, s] = this.view.at(q.x, Math.sin(u * Math.PI) * 58 - 6, q.z), a = Math.cos(u * Math.PI) * -0.7; if (u < 0.1 || u > 0.9) this.bit3(q.x, 2, q.z, { vx: (Math.random() - 0.5) * 3, vh: 2, r: 3, life: 18, still: true }); g.save(); g.translate(Math.round(X), Math.round(Y)); g.rotate(a * 0.9); const w = 108 * s * 0.8; g.drawImage(this.art.dolphin[0], -w / 2, -w * 0.29, w, w * 0.574); g.restore(); }
  /** Streaks past the ears at full speed. */
  drawRush(g) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const a = i * 2.399, u = ((i * 0.37 + this.t * 0.035) % 1) ** 1.8, d0 = 120 + u * 330, d1 = d0 + 20 + u * 70; g.strokeStyle = `rgba(255,255,255,${0.1 + u * 0.3})`; g.lineWidth = 1 + u * 1.6; g.beginPath(); g.moveTo(320 + Math.cos(a) * d0, 170 + Math.sin(a) * d0 * 0.66); g.lineTo(320 + Math.cos(a) * d1, 170 + Math.sin(a) * d1 * 0.66); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  }
  /** The camera races round: nothing but streaks. */
  drawWhip(g) {
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const y = (i * 83.7) % 360, w = 120 + ((i * 57) % 260), x = 700 - ((i * 211 + this.t * (46 + (i % 5) * 9)) % 1000), a = this.whip * (0.1 + (i % 4) * 0.07); g.fillStyle = ['rgba(255,190,140,', 'rgba(255,240,220,', 'rgba(190,150,255,'][i % 3] + a + ')'; g.fillRect(Math.round(x), Math.round(y), w, 1 + (i % 3)); }
    g.globalCompositeOperation = 'source-over';
  }
  drawLoading(g) {
    g.fillStyle = '#05030c';
    g.fillRect(0, 0, 640, 360);
    if (this.clock < 12 || this.pending.again) return;
    drawText(g, tr('LOADING'), 320, 160, { style: 'steel' });
    g.fillStyle = '#343c70'; g.fillRect(258, 178, 124, 8);
    g.fillStyle = '#e83038'; g.fillRect(260, 180, Math.round(120 * this.game.levelArt.progress), 4);
  }
}
