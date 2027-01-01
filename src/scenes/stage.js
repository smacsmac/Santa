// The level: runs the world, the camera, the rules and the cut-scenes.
import { drawText, text } from '../core/font.js';
import { Particles, Snow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { saved, keep } from '../core/save.js';
import { Player, GROUND, FULL } from '../stage/player.js';
import { build, STARTS, VAULT, FACTORY, ARENA } from '../stage/level.js';
import { boulder } from '../stage/things.js';
import { STORY } from '../stage/story.js';
import { Flight } from '../stage/flight.js';
import { Finale, crewBoat } from '../stage/finale.js';
import { drawPlace } from '../stage/scenery.js';
import { strike, think, ride, riding, drawRide, equip, trade } from '../stage/team.js';
import { partner, owned } from '../stage/heroes.js';
import { SABERS } from '../stage/saber.js';
import { drawHud, drawMessages, drawThumbs, drawPause, drawPicker, pickerAt, PAUSE_MENU, pauseRow } from '../stage/hud.js';
import { sprite, turned, bubble, bigText } from '../stage/draw.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Stage {
  constructor(game) {
    this.game = game;
    this.snow = new Snow(46, 0.3, 640, 340);
  }
  // --- Starting and restarting -----------------------------------------------------------
  /**
   * at: a star lamp from STARTS. Without `again` a new game begins, with the heroes
   * in game.party. `resume` is a journey that was put away earlier.
   */
  enter({ at = 'cell', again = false, resume = null } = {}) {
    this.clock = 0;
    this.pending = { at, again };
    if (resume && saved().princess) { // the party may have changed since then, and she is not in her cell any more
      const party = this.game.party, heroes = [...party.heroes], inside = resume.quest.first && STARTS[resume.at].zone === 'temple';
      if (heroes.length < 2) heroes.push(partner(heroes[0]));
      resume = { ...resume, at: inside ? 'outside' : resume.at, quest: { ...resume.quest, players: party.players, heroes, saber: true } };
    }
    if (resume) { Object.assign(this, { quest: { ...resume.quest, hard: !!this.game.party?.hard }, sweets: resume.sweets, saved: new Set(resume.saved), time: resume.time, checkpoint: resume.at }); this.pending = { at: resume.at, again: true, slow: true }; }
    this.ready = false;
    this.paused = false;
    this.game.levelArt.need();
  }
  leave() { this.game.sound.hush(); const { input } = this.game; if (input) { input.playing = input.armed = false; } }
  /** Who sets out, and with what. Until the princess is free the story is told in full. */
  begin(at) {
    const start = STARTS[at], first = !saved().princess, party = this.game.party ?? { players: 1, heroes: ['santa'] }, heroes = [...party.heroes];
    if (heroes.length < 2 && (!first || start.duo)) heroes.push(partner(heroes[0]));
    this.quest = { first, players: party.players, heroes, jet: !first || !!start.jet, saber: !first || !!start.saber, hard: !!party.hard };
    Object.assign(this, { sweets: 0, saved: new Set(), time: 0, checkpoint: at });
  }
  load({ at, again }) {
    const start = STARTS[at], { game } = this;
    if (!again) this.begin(at);
    const { quest } = this;
    Object.assign(this, {
      art: game.levelArt.art, ready: true, t: 0, zone: start.zone ?? 'fortress', ctl: {}, ctl2: {}, next: false, freeze: 0,
      fx: new Particles(), flame: new Particles(), bits: [], pops: [], hints: [], bubble: null, shout: null, card: null, script: null, picker: null, dark: 0, flash: 0, gate: 0, hole: false,
      lock: null, lost: 0, bossOn: false, boss: null, boat: null, pack: null, mouse: null, follow: null, ball: null, flight: null, finale: null, shakeSoft: 0, things: [], pits: [], rooms: [],
    });
    game.sound.hush();
    this.team = [];
    for (const kind of quest.heroes) this.enlist(kind, start.x ?? 0);
    this.p = this.team[0];
    this.music(start.music);
    if (this.zone === 'finale') { this.finale = new Finale(this); return; }
    if (this.zone === 'flight') { this.flight = new Flight(this); this.reach('flight'); return; }
    const w = build(this.zone, this), p = this.p;
    Object.assign(this, w, { full: w.right, depth: this.zone === 'island' ? -26 : -118 });
    for (const h of this.team) h.safe = { x: p.x, z: 0, ground: GROUND };
    // Friends who are already free are not waiting any more, and whatever lies
    // behind the starting point has already happened
    this.things = this.things.filter((q) => !((q.kind === 'cage' || q.kind === 'button') && this.saved.has(q.n)) && !(q.kind === 'cue' && q.x <= p.x) && !(q.once && q.x < p.x) && !(q.foe && q !== this.boss && q.x < p.x + 60));
    for (const q of this.things) if (q.kind === 'star' && q.x < p.x) q.lit = true;
    if (this.zone === 'fortress') {
      if (start.jet) { this.right = this.full = ARENA.right; this.left = FACTORY - 200; } else if (quest.first) this.pack = this.add(jetpack(VAULT + 320)); else this.right = this.full = ARENA.right;
      if (at === 'cell') this.right = 326; else this.gate = 999;
    } else if (this.zone === 'island') this.boat = this.add(boat(this.boatX));
    this.cam = clamp(p.x - 240, this.left, this.right - 640);
    if (at === 'cell') this.cam = 0;
    if (!quest.first && this.people.some((h) => h.does.twice)) this.hint(tr('JUMP AGAIN IN THE AIR: A FLIP!'), 240);
    if (start.script && !(again && at === 'cell' && this.time > 600)) this.run(start.script);
    else if (at === 'cell') { this.gate = 999; this.right = this.full; this.music('cells'); for (const h of this.team) h.x = h.safe.x = 200; }
  }
  /** One more hero joins. The second one is played by the computer until someone picks up the controls. */
  enlist(kind, x) {
    const h = new Player(x - this.team.length * 34, kind), { input } = this.game;
    equip(this, h);
    h.second = this.team.length > 0;
    h.ai = h.second && this.quest.players < 2;
    h.idle = 0;
    this.team.push(h);
    if (h.second) input.part(this.quest.players > 1); else if (this.quest.heroes.length < 2) input.join();
    return h;
  }
  /** A star lamp: remember it, also for the next visit. */
  reach(at) {
    this.checkpoint = at;
    keep({ resume: { at, quest: this.quest, sweets: this.sweets, saved: [...this.saved], time: this.time } });
  }
  goto(at) { this.reach(at); this.pending = { at, again: true }; this.ready = false; }
  retry() { this.game.go('stage', { at: this.checkpoint, again: true }); }
  /** Start a cut-scene. Player one leads it; nobody is left behind. */
  run(name) {
    const lead = this.team[0], at = this.p;
    if (lead && at && Math.abs(lead.x - at.x) > 200) Object.assign(lead, { x: at.x - 20, z: 0, ground: GROUND });
    for (const h of this.team) { if (h.globe) Object.assign(h, { x: at.x - 30, z: 0, ground: GROUND, globe: null, hearts: Math.max(3, h.hearts) }); h.mute = h.hold = h.leap = 0; }
    this.p = lead;
    this.script = STORY[name](this);
    this.ctl = {};
  }
  /** Whoever things should happen around: player one, unless they are floating about. */
  get lead() { return this.team.find((h) => !h.globe) ?? this.team[0]; }
  /** Heroes with a person behind them, on their feet. */
  get people() { const a = this.team.filter((h) => !h.ai && !h.globe); return a.length ? a : [this.lead]; }
  get front() { return this.people.reduce((a, b) => (b.x > a.x ? b : a)); }
  get hearts() { return this.team[0].hearts; }
  set hearts(v) { this.team[0].hearts = v; }

  // --- One tick --------------------------------------------------------------------------------
  update(input) {
    this.clock++;
    const { game } = this;
    if (!this.ready) {
      if (game.levelArt.art && (this.clock > 1 || this.pending.again)) this.load(this.pending); else return;
    }
    input.playing = !this.paused && !this.finale;
    input.armed = this.team[0].saber !== null;
    input.choosy = owned().length > 1;
    if (this.finale) { this.finale.update(input); return; }
    if (this.paused) { this.menu(input); return; }
    if (this.lost) { this.losing(input); return; }
    this.next = input.hit('ok') || input.hit('jump') || input.pointer.tapped;
    if (input.hit('start') && !game.next) {
      if (this.picker) this.next = true; else if (this.script) { this.skip(); return; } else { this.paused = true; this.choice = 0; game.sound.play('move'); game.sound.hush(); return; }
    }
    if (this.picker) this.choose(input);
    const two = this.team[1];
    if (two) { // a second player may take over, or hand back, at any moment
      if (two.ai && input.busy(1)) { two.ai = false; two.idle = 0; this.sound('confirm'); if (!this.flight) this.pop(tr('PLAYER 2!'), two.x, two.y - two.z - 100); }
      const c = input.ctl(1);
      two.idle = c.x || c.y || c.jump || c.roll || c.slash ? 0 : two.idle + 1;
      if (!two.ai && this.quest.players < 2 && two.idle > 1500) two.ai = true;
      this.ctl2 = c;
    }
    if (!this.script) { this.ctl = input.ctl(0); for (const h of this.team) if (!h.ai && input.hit('swap', h.second ? 1 : 0)) trade(this, h); }
    this.step();
  }
  step() {
    if (this.freeze > 0) { this.freeze--; this.fx.update(); return; } // the blink after a big hit
    this.t++;
    if (!this.card) this.time++;
    if (this.card) this.card.t++;
    if (this.script) { if (this.script.next().done) { this.script = null; this.ctl = {}; for (const h of this.team) h.pose = null; } if (!this.ready) return; } else if (this.hints[0]) { const h = this.hints[0]; if (++h.t > h.life) this.hints.shift(); }
    if (this.bubble && ++this.bubble.t > this.bubble.life) this.bubble = null;
    if (this.shout && ++this.shout.t > (this.shout.long ? 110 : 64)) this.shout = null;
    if (this.flight) { this.flight.update(this.ctl, this.ctl2); return; }
    for (const q of this.things) if (q.kind === 'platform') q.update(this);
    for (const h of this.team) {
      this.p = h;
      if (h.globe) { riding(this, h); continue; }
      if (!h.manual && !this.script && this.team[1] && h !== this.front && !h.ai && h.x < this.cam - 24) { ride(this, h, 'late'); continue; } // left behind
      h.update(this, h.second ? (h.ai || this.script ? think(this, h) : this.ctl2) : this.ctl);
    }
    const mid = this.lead.x;
    for (const q of this.things) {
      if (q.kind === 'platform' || q.gone || !(q.kind === 'cue' || q.kind === 'boulder' || q.kind === 'bars' || q === this.boss || Math.abs(q.x - mid) < 760)) continue;
      this.p = this.near(q);
      q.update(this);
    }
    this.p = this.script ? this.team[0] : this.lead;
    const { p } = this;
    this.things = this.things.filter((q) => !q.gone);
    this.game.sound.loop('burn', Math.max(...this.team.map((h) => (h.jet ? h.burn : 0))) * 0.8);
    this.game.sound.loop('hum', this.team.some((h) => h.blade > 0.5) ? 0.6 : 0);
    if (this.follow) this.scamper(this.follow);
    this.fx.update();
    this.flame.update();
    for (const b of this.bits) { b.t++; b.x += b.vx; b.y += b.vy; b.vy += 0.24; }
    this.bits = this.bits.filter((b) => b.t < 90);
    for (const q of this.pops) q.t++;
    this.pops = this.pops.filter((q) => q.t < 70);
    this.snow.update(this.t, -p.vx * 0.3);
    // Camera leads a little in the direction of travel; with two players it keeps both in sight, the one in front first
    const who = this.people, f = this.front, mean = who.reduce((a, h) => a + h.x, 0) / who.length;
    const want = this.lock ?? (who.length > 1 ? Math.max(mean - 310, f.x - 500) : f.x - (this.ball ? 340 : 270 - f.face * 26));
    this.cam += clamp((clamp(want, this.lock === null ? this.left : 0, this.full - 640) - this.cam) * 0.09, -5, 5);
    if (who.length > 1 && !this.script) for (const h of who) if (h.x > this.cam + 622) { h.x = this.cam + 622; h.vx = Math.min(0, h.vx); }
  }
  /** The hero closest to something, preferring one who is on their feet. */
  near(q) { const list = this.team.filter((h) => !h.globe); return list.length < 2 ? list[0] ?? this.team[0] : Math.abs(list[1].x - q.x) + Math.abs(list[1].z - q.z) * 0.5 < Math.abs(list[0].x - q.x) + Math.abs(list[0].z - q.z) * 0.5 ? list[1] : list[0]; }
  strike(p, tick) { strike(this, p, tick); }
  /** The mouse trots along for a while. */
  scamper(m) { const p = this.p, d = p.x - 34 - m.x; m.run = Math.abs(d) > 6; if (m.run) { m.x += clamp(d, -2.9, 2.9); m.face = Math.sign(d); } if (this.pitAt(m.x)) m.hop = Math.min(26, (m.hop ?? 0) + 6); else m.hop = Math.max(0, (m.hop ?? 0) - 4); if (p.x > VAULT - 180) this.follow = null; }
  /** Colour picker: left and right, or the pointer on a blade. */
  choose(input) {
    const k = this.picker, step = (input.hit('right') ? 1 : 0) - (input.hit('left') ? 1 : 0), n = SABERS.length, was = k.i, over = input.pointer.moved || input.pointer.tapped ? pickerAt(input.pointer.x, input.pointer.y) : -1;
    if (step) k.i = (k.i + step + n) % n;
    if (over >= 0) k.i = over;
    // A finger lights a blade first; a second touch on the same one takes it
    if (input.device === 'touch') this.next = input.pointer.tapped && over >= 0 && over === was; else if (input.pointer.tapped && over < 0) this.next = false;
    if (k.i !== was) { this.sound('move'); this.sound('swing'); }
  }
  /** Play a cut-scene to its end at once. */
  skip() {
    const { sound } = this.game;
    sound.quiet = true;
    this.next = true;
    for (let i = 0; i < 5000 && this.script && this.ready && !this.picker; i++) this.step();
    sound.quiet = false;
    this.shout = null;
    if (!this.picker) this.flash = this.dark = 0;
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
  /** Too close to a hole to be put back here after a fall. */
  danger(p) { return !!p.ground?.floor && [-60, -30, 30, 60].some((d) => this.pitAt(p.x + d)); }
  /** Crates, doors and gates stop whoever walks into them. */
  solid(p) {
    for (const q of this.things) if (q.block && p.z < q.z + (q.stop ?? 26) && p.z > q.z - 40) { const d = p.x - q.x, w = (q.wide ?? 13) + 14; if (Math.abs(d) < w) { p.x = q.x + (d < 0 ? -w : w); p.vx = 0; } } else if (q.grate && q.z < p.z + p.tall && p.z < q.top) { const d = p.x - q.x; if (Math.abs(d) < 15) { p.x = q.x + (d < 0 ? -15 : 15); p.vx = 0; } }
  }
  /** Is there something just overhead, too low to stand up under? */
  low(p) { return this.things.some((q) => q.grate && q.z < p.z + 56 && q.z >= p.z + 26 && p.z < q.top && Math.abs(p.x - q.x) < 24); }
  hurt(from, p = this.p) {
    if (p.inv > 0 || p.globe || p.leap || this.script || this.lost) return;
    Object.assign(p, { inv: 130, stun: 22, roll: 0, swing: 0, vz: 4.2, vx: (p.x < from ? -1 : 1) * 2.1, ground: null, squat: 0 });
    this.lose(p);
  }
  /** One heart less. The computer's hero never runs out; a person goes into a snow globe while the other plays on. */
  lose(p = this.p) {
    if (p.ai) { this.sound('pop'); return; }
    p.hearts--;
    p.ache = 50;
    this.sound('ouch');
    this.game.shake(6);
    if (p.hearts > 0) return;
    if (this.team.some((h) => h !== p && !h.ai && h.hearts > 0)) { if (!this.flight) ride(this, p, 'hearts'); return; }
    this.lost = 1;
    this.music(null);
    this.game.sound.hush();
    this.sting('over');
  }
  /** Down a hole: back to firm ground, with a moment to let go of the stick. */
  fell(p) {
    this.sound('splash');
    if (this.zone === 'island') this.splash(p.x, 320);
    const back = { x: p.safe.x, z: p.safe.z, ground: p.safe.ground, vx: 0, vz: 0, stun: 0, squat: 0, roll: 0, swing: 0, leap: 0, pit: null, buffer: 0, want: 0 };
    if (this.script) { Object.assign(p, back); return; }
    if (p.ai) { ride(this, p, 'late'); return; }
    if (p.inv < 60) this.lose(p); // knocked into the hole: one heart is enough
    if (this.lost || p.globe) return;
    Object.assign(p, back, { inv: 170, hold: 42, mute: Math.sign(p.ctl.x ?? 0), muted: 150 });
    for (let i = 0; i < 14; i++) this.twinkle(p.x + (Math.random() - 0.5) * 40, p.y - p.z - Math.random() * 70);
    if (this.ball) this.ball.x = Math.min(this.ball.x, p.x - 420);
    if (this.people.length < 2) this.cam = clamp(p.x - 300, this.left, this.full - 640);
  }
  heal(x, y) {
    const p = this.p.ai ? this.lead : this.p;
    if (p.hearts < FULL) { p.hearts++; this.sound('heal'); this.pops.push({ heart: true, x, y, t: 0 }); } else { this.candy(5); this.sound('candy'); }
    for (let i = 0; i < 8; i++) this.twinkle(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30);
  }
  candy(n) {
    const before = Math.floor(this.sweets / 50);
    this.sweets += n;
    if (Math.floor(this.sweets / 50) > before) { const f = this.flight?.p; this.heal(f ? f.x : this.p.x, f ? f.y - 30 : this.p.y - this.p.z - 70); }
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
    const n = ++this.lost;
    if (this.flight) { this.t++; this.flight.update({}, {}); } else {
      for (const p of this.team) {
        Object.assign(p, { manual: true, globe: null, pose: p.ai ? 'crouch' : n < 20 ? 'hurt' : 'down' });
        p.t++;
        if (p.z > 0) p.z = Math.max(0, p.z - 5);
        p.pose4();
      }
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
    if (what === 'roll') return tr(touch ? 'BLUE BUTTON: ROLL' : device === 'pad' ? 'B: ROLL' : 'C: ROLL');
    if (what === 'pick') return tr(touch ? 'TOUCH IT TWICE' : device === 'pad' ? 'LEFT / RIGHT, THEN A' : 'ARROWS, THEN SPACE');
    if (what === 'swap') return tr(touch ? 'PURPLE BUTTON: CHANGE HERO' : device === 'pad' ? 'BACK OR LB: CHANGE HERO' : 'TAB: CHANGE HERO');
    if (what === 'slash') return tr(touch ? 'GREEN BUTTON: SABRE' : 'X: SABRE');
    return tr({ move: ['ARROWS: MOVE', 'LEFT THUMB: MOVE'], jump: [device === 'pad' ? 'A: JUMP' : 'SPACE: JUMP', 'BUTTON: JUMP'], fly: ['HOLD JUMP TO FLY', 'HOLD JUMP TO FLY'], soar: ['ARROWS: FLY', 'LEFT THUMB: FLY'] }[what][touch ? 1 : 0]);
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
    if (!this.lost && !this.picker) drawMessages(g, this);
    if (this.dark > 0) { g.globalAlpha = Math.min(1, this.dark); g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    if (this.flash > 0) { g.globalAlpha = Math.min(1, this.flash); g.fillStyle = '#fffbea'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    const b = this.bubble;
    if (b) { const h = b.who.head(); bubble(g, b.str, h.x - (this.flight ? 0 : Math.round(this.cam)), h.y, Math.floor(b.t * 0.7)); }
    if (this.picker) drawPicker(g, this);
    if (this.card) this.drawCard(g);
    if (this.script && !this.picker && this.clock % 80 < 56) { const d = this.game.input.device; drawText(g, tr(d === 'pad' ? 'START: SKIP' : d === 'touch' ? '' : 'ENTER: SKIP'), 630, 346, { align: 'right', style: 'dim' }); }
    if (this.lost > 24) this.drawLost(g);
    if (this.paused) drawPause(g, this); else if (!this.lost && !this.script) drawThumbs(g, this.game.input, this);
  }
  drawWorld(g) {
    const cam = Math.round(this.cam), j = this.shakeSoft && !this.game.calm && this.t % 4 < 2 ? 1 : 0;
    g.save();
    g.translate(0, j);
    drawPlace(g, this, cam);
    if (this.zone === 'fortress') this.snow.draw(g);
    g.translate(-cam, 0);
    const seen = this.things.filter((q) => q.kind !== 'cue' && q.x > cam - 330 && q.x < cam + 780);
    seen.push(...this.team.filter((h) => !h.globe));
    seen.sort((a, b) => a.key - b.key);
    for (const q of seen) q.draw(g, this);
    for (const h of this.team) if (h.globe) drawRide(g, this, h);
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
    if (this.clock < 12 || (this.pending.again && !this.pending.slow)) return;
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
  kind: 'boat', x, y: 326, z: 0, key: 330, crew: [], heroes: [], update() {},
  draw(g, S) {
    this.c ??= Object.assign(document.createElement('canvas'), { width: 240, height: 200 });
    crewBoat(this.c.getContext('2d'), S, S.t, this);
    g.drawImage(this.c, Math.round(this.x - 120), Math.round(330 - 178 + Math.sin(S.t * 0.04) * 3));
    g.fillStyle = '#e8fff8';
    for (let i = 0; i < 9; i++) g.fillRect(Math.round(this.x - 88 + i * 20 + Math.sin(S.t * 0.06 + i) * 4), 336 + (i % 2), 13, 2);
  },
});
