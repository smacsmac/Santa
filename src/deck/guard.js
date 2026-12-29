// Whoever stands at the stern: snowballs fly in from the left, and one well-timed
// stroke sends them home. The easy way forgives a lot; the hard way wants the
// right moment. The knight's shield catches what the sword misses.
import { SANTA } from '../art/santa.js';
import { SIDE } from '../art/deck.js';
import { HEROES, bladeOf } from '../stage/heroes.js';
import { drawSaber, tint } from '../stage/saber.js';
import { sprite } from '../stage/draw.js';
import { glow } from '../core/fx.js';
import { BX } from './view.js';

const SWING = 16;
// bite: ticks in which a stroke can hit; reach: how many ticks before it lands a ball can be hit;
// rest: before the next stroke after a miss; spot: the perfect moment; shield: how long it needs after a hit
const EASY = { bite: 14, reach: 22, rest: 17, spot: [3, 11], shield: 45, skill: 0.97 }, HARD = { bite: 7, reach: 12, rest: 32, spot: [2, 7], shield: 115, skill: 0.88 };
export const GX = BX + SIDE.guard[0] - SIDE.cx;

export class Guard {
  constructor() { Object.assign(this, { swing: 0, stroke: 0, cool: 0, want: 0, tired: 0, clang: 0, combo: 0, best: 0, x: 0, y: 0, z: 0, face: -1, blade: 1, saber: 5, glint: 0 }); }
  rule(S) { return S.hard ? HARD : EASY; }
  /** Where the balls are heading: [screen x, height]. */
  at(S) { return [GX - 12, S.boat.h + 70]; }
  strike(S) {
    this.swing = SWING; this.stroke++; this.want = 0; this.cool = this.rule(S).rest;
    S.sound(HEROES[S.heroes[1]].sword ? 'swish' : 'swing');
  }
  update(S, press) {
    const R = this.rule(S);
    for (const k of ['swing', 'cool', 'want', 'tired', 'clang', 'glint']) if (this[k] > 0) this[k]--;
    if (press) this.want = 7;
    if (S.solo && !S.script) this.think(S, R);
    if (this.want && !this.cool && S.boat.sore < 10) this.strike(S);
    const age = SWING - this.swing;
    if (!this.swing || age > R.bite) return;
    for (const b of S.balls) if (b.state === 'in' && b.left <= R.reach) this.hit(S, b, age <= 1 && b.left >= R.spot[0] && b.left <= R.spot[1]);
    for (const f of S.foes) if (f.kind === 'duck' && !f.out && f.x > GX - 92 && f.x < GX + 26 && S.boat.h < 60 && S.boat.h > -46) { f.struck(S, 9); this.cool = Math.min(this.cool, 5); S.shake(3); }
  }
  /** The computer's hand on the sabre. */
  think(S, R) {
    const next = S.balls.filter((b) => b.state === 'in').sort((a, b) => a.left - b.left)[0], skill = S.boat.hearts < 3 ? 1 : R.skill;
    if (next) { next.plan ??= Math.random() < skill ? (Math.random() < (S.hard ? 0.3 : 0.16) ? 4 + Math.random() * 3 : 12 + Math.random() * 6 - (S.hard ? 4 : 0)) : -1; if (next.left <= next.plan) this.want = 3; }
    const d = S.foes.find((f) => f.kind === 'duck' && !f.out && f.x > GX - 80 && f.x < GX);
    if (d) { d.plan ??= Math.random() < skill; if (d.plan) this.want = 3; }
  }
  hit(S, b, perfect) {
    this.cool = Math.min(this.cool, 5);
    this.combo++; this.best = Math.max(this.best, this.combo);
    S.count('back');
    b.turn(S, perfect);
    S.sound('parry'); if (perfect) S.sound('star');
    const [x, h] = [b.x, b.h];
    for (let i = 0; i < (perfect ? 18 : 9); i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 2.6; S.fx.add({ kind: 'spark', x, y: S.y(h), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6, life: 22 }); }
    if (perfect) { S.pops = S.pops.filter((q) => !q.cheer); S.say('PERFECT!', GX - 10, S.boat.h + 132, true); S.eat(1, true); this.glint = 14; } else S.eat(1, true);
    if (this.combo % 5 === 0) { S.eat(5, true); S.say(`${this.combo} X`, GX - 46, S.boat.h + 112); S.sound('heal'); }
  }
  /** One got through. Returns true when the shield was in the way. */
  meet(S) {
    const R = this.rule(S);
    if (HEROES[S.heroes[1]].shield && !this.tired && S.boat.sore < 10) { this.tired = R.shield; this.clang = 16; S.sound('clunk'); return true; }
    this.combo = 0;
    if (S.boat.inv <= 0) S.hurt();
    return false;
  }
  draw(g, S, x, y) {
    const look = S.heroes[1], set = S.art[`${look}Jet`], { boat, t } = S, knight = HEROES[look].shield, age = SWING - this.swing;
    let name = knight ? 'guard' : 'idle', i = Math.floor(t / 9);
    if (boat.sore > 6) name = 'hurt'; else if (this.swing) { name = this.stroke % 2 ? 'cut' : 'lift'; i = age < 3 ? 0 : age < 5 ? 1 : age < 8 ? 2 : 3; } else if (boat.cheer) name = 'cheer';
    const list = set[name], n = i % list.length, hand = set.hands[name]?.[n];
    this.x = x; this.y = y; this.saber = bladeOf(look, 1);
    if (knight && this.tired && !this.swing && this.tired % 8 < 3) glow(g, x - 16, y - 34, 26, 0xa0c0ff, 0.4);
    sprite(g, list[n], x - (this.clang ? -2 : 0), y, true, SANTA.cx, SANTA.foot);
    if (hand && name !== 'cheer') drawSaber(g, S, this, x - (hand[0] - SANTA.cx), y + hand[1] - SANTA.foot, hand[2], age);
    if (this.glint) glow(g, x - 40, y - 40, 60, tint(this.saber, t), this.glint / 14);
  }
}

/** Something thrown at the boat. from: whoever threw it. o: { x, h, kind: 'snow' | 'coal' | 'giant', arc, fast } */
export class Ball {
  constructor(S, from, { x, h, kind = 'snow', arc = 26, fast = 1 }) {
    const [gx] = S.guard.at(S), v = (S.hard ? 3.9 : 2.8) * fast * (kind === 'giant' ? 0.62 : 1);
    Object.assign(this, { from, kind, x, h, x0: x, h0: h, arc, t: 0, T: Math.max(26, (gx - x) / v), state: 'in', spin: 0, vx: 0, vh: 0, r: kind === 'giant' ? 17 : 9, power: kind === 'giant' ? 3 : 1 });
  }
  get left() { return this.T - this.t; }
  /** Homeward bound. */
  turn(S, perfect) { this.state = 'back'; this.perfect = perfect; if (perfect) this.power++; this.fly = perfect ? 11 : 8; this.hue = S.guard.saber; }
  update(S) {
    this.spin += this.state === 'back' ? -0.4 : 0.16;
    if (this.state === 'in') {
      this.t++;
      const k = Math.min(1, this.t / this.T), [gx, gh] = S.guard.at(S);
      this.x = this.x0 + (gx - this.x0) * k;
      this.h = this.h0 + (gh - this.h0) * k + this.arc * 4 * k * (1 - k);
      if (this.h < -6) { this.gone = true; S.sound('splash'); S.spray(this.x, 8); for (let i = 0; i < 6; i++) S.fizz(this.x + Math.random() * 14, -10 - Math.random() * 16); return; }
      if (k < 1) return;
      if (S.guard.meet(S)) { this.state = 'off'; this.vx = -2.6 - Math.random(); this.vh = 3.4; } else { this.gone = true; S.puff(this.x, this.h, this.kind === 'coal' ? '#302c44' : '#ffffff', 14); }
    } else if (this.state === 'back') {
      const f = this.from.out || this.from.gone ? null : this.from, [tx, th] = f ? f.mid(S) : [this.x - 200, this.h + 60], dx = tx - this.x, dh = th - this.h, d = Math.hypot(dx, dh) || 1;
      this.x += (dx / d) * this.fly; this.h += (dh / d) * this.fly;
      if (S.t % 2 === 0) S.fx.add({ kind: 'spark', x: this.x, y: S.y(this.h), vx: 0.6, vy: (Math.random() - 0.5), r: 1.8, life: 14 });
      if (f && d < 16 + this.r) { this.gone = true; f.struck(S, this.power, this); S.puff(this.x, this.h, this.kind === 'coal' ? '#302c44' : '#ffffff', 12); }
    } else { this.vh -= 0.2; this.x += this.vx; this.h += this.vh; if (this.h < -4) { this.gone = true; S.spray(this.x, 6); } }
    if (this.x < -60 || this.h > 420) this.gone = true;
  }
  draw(g, S) {
    const x = Math.round(this.x), y = Math.round(S.y(this.h)), r = this.r, img = this.kind === 'coal' ? S.art.coal : S.art.props.snowball;
    if (this.state === 'back') glow(g, x, y, r + 16, tint(this.hue, S.t), 0.8); else if (this.state === 'in' && this.left < S.guard.rule(S).reach && !S.hard) glow(g, x, y, r + 14, 0xffffff, 0.45); // now!
    g.save(); g.translate(x, y); g.rotate(this.spin); g.drawImage(img, -r, -r, r * 2, r * 2); g.restore();
  }
}
