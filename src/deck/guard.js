// Whoever stands at the stern: snowballs fly in from the left, and one well-timed
// stroke sends them home. The easy way forgives a lot; the hard way wants the
// right moment. The knight's shield catches what the sword misses. But no blade
// stops a sea urchin: those have to be jumped, by the guard or by the whole boat.
import { SANTA } from '../art/santa.js';
import { SIDE } from '../art/deck.js';
import { HEROES, bladeOf, suit } from '../stage/heroes.js';
import { drawSaber, tint } from '../stage/saber.js';
import { sprite } from '../stage/draw.js';
import { glow } from '../core/fx.js';
import { BX } from './view.js';

const SWING = 16, LEAP = 3.7;
// bite: ticks in which a stroke can hit; reach: how many ticks before it lands a ball can be hit;
// rest: before the next stroke after a first, second and third miss in a row; spot: the perfect moment;
// shield: how long it needs after a hit; fall: how soon a leap is over; gap: between a snowball and an urchin
const EASY = { bite: 12, reach: 19, rest: [22, 42, 68], spot: [3, 10], shield: 45, fall: 0.2, gap: 46, skill: 0.97 }, HARD = { bite: 7, reach: 12, rest: [30, 44, 64], spot: [2, 7], shield: 115, fall: 0.25, gap: 30, skill: 0.88 };
export const GX = BX + SIDE.guard[0] - SIDE.cx;

export class Guard {
  constructor() { Object.assign(this, { swing: 0, stroke: 0, cool: 0, want: 0, up: 0, vu: 0, spring: 0, empty: 0, struck: true, puffed: 0, tired: 0, clang: 0, combo: 0, best: 0, x: 0, y: 0, z: 0, face: -1, blade: 1, saber: 5, glint: 0 }); }
  rule(S) { return S.hard ? HARD : EASY; }
  /** Where the balls are heading: [screen x, height]. */
  at(S) { return [GX - 12, S.boat.h + 70]; }
  strike(S) {
    // Hacking away at nothing costs more breath each time
    this.empty = this.struck ? 0 : this.empty + 1; this.struck = false;
    this.swing = SWING; this.stroke++; this.want = 0; this.cool = this.rule(S).rest[Math.min(2, this.empty)];
    if (this.empty >= 2) { this.empty = 1; this.puffed = this.cool; }
    S.sound(HEROES[S.heroes[1]].sword ? 'swish' : 'swing');
  }
  /** Up and over, while something with spikes goes by underneath. */
  leap(S) { this.vu = LEAP; this.up = 0.1; this.spring = 0; this.swing = 0; S.sound('jump'); }
  update(S, press, jump) {
    const R = this.rule(S);
    for (const k of ['swing', 'cool', 'want', 'spring', 'puffed', 'tired', 'clang', 'glint']) if (this[k] > 0) this[k]--;
    this.calm = this.cool ? 0 : (this.calm ?? 0) + 1; if (this.calm > 40) this.struck = true; // breath comes back
    if (this.puffed === 34) S.say('PHEW!', GX - 8, S.boat.h + 128);
    if (press) this.want = 7;
    if (jump) this.spring = 7;
    if (S.solo && !S.script) this.think(S, R);
    if (this.up > 0) { this.up += this.vu; this.vu -= R.fall; if (this.up <= 0) { this.up = this.vu = 0; S.sound('land'); } }
    if (this.spring && !this.up && S.boat.sore < 10) this.leap(S);
    if (this.want && !this.cool && !this.up && S.boat.sore < 10) this.strike(S);
    const age = SWING - this.swing;
    if (!this.swing || age > R.bite) return;
    for (const b of S.balls) if (b.state === 'in' && b.kind !== 'spike' && b.left <= R.reach) this.hit(S, b, age <= 1 && b.left >= R.spot[0] && b.left <= R.spot[1]);
    for (const f of S.foes) if (f.kind === 'duck' && !f.out && f.x > GX - 92 && f.x < GX + 26 && S.boat.h < 60 && S.boat.h > -46) { f.struck(S, 9); this.struck = true; this.empty = this.puffed = 0; this.cool = Math.min(this.cool, 5); S.shake(3); }
  }
  /** The computer's hand on the sabre. */
  think(S, R) {
    const next = S.balls.filter((b) => b.state === 'in' && b.kind !== 'spike').sort((a, b) => a.left - b.left)[0], skill = S.boat.hearts < 3 ? 1 : R.skill;
    if (next) { next.plan ??= Math.random() < skill ? (Math.random() < (S.hard ? 0.3 : 0.16) ? 4 + Math.random() * 3 : 12 + Math.random() * 6 - (S.hard ? 4 : 0)) : -1; if (next.left <= next.plan) this.want = 3; }
    // Urchins are up to whoever steers, unless jumping would be a bad idea for the boat just now
    const spike = S.balls.find((b) => b.kind === 'spike' && b.state === 'in');
    if (spike) { spike.mine ??= S.boat.hearts < 2 || S.items.some((q) => q.name === 'gull' && !q.hitOnce && q.x > BX - 80 && q.x < BX + 340); if (spike.mine && spike.left < 9 && S.boat.h < 24) this.spring = 2; }
    const d = S.foes.find((f) => f.kind === 'duck' && !f.out && f.x > GX - 80 && f.x < GX);
    if (d) { d.plan ??= Math.random() < skill; if (d.plan) this.want = 3; }
  }
  hit(S, b, perfect) {
    this.cool = Math.min(this.cool, 5); this.struck = true; this.empty = this.puffed = 0;
    this.combo++; this.best = Math.max(this.best, this.combo);
    S.count('back');
    b.turn(S, perfect);
    S.sound('parry'); if (perfect) S.sound('star');
    const [x, h] = [b.x, b.h];
    for (let i = 0; i < (perfect ? 18 : 9); i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 2.6; S.fx.add({ kind: 'spark', x, y: S.y(h), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6, life: 22 }); }
    if (perfect) { S.pops = S.pops.filter((q) => !q.cheer); S.say('PERFECT!', GX - 10, S.boat.h + 132, true); S.eat(1, true); this.glint = 14; } else S.eat(1, true);
    if (this.combo % 5 === 0) { S.eat(5, true); S.say(`${this.combo} X`, GX - 46, S.boat.h + 112); S.sound('heal'); }
  }
  /** An urchin arrives. True when nobody is where it lands. */
  dodge(S) {
    const { boat } = S;
    if (this.up < 9 && boat.h < 22 && boat.dome < 0.5) { this.combo = 0; if (boat.inv <= 0) S.hurt(); return false; }
    this.combo++; this.best = Math.max(this.best, this.combo);
    S.count('hop'); S.eat(2, true); S.say('HOP!', GX - 6, boat.h + this.up + 128);
    return true;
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
    const look = S.heroes[1], set = suit(S.art, look), { boat, t } = S, knight = HEROES[look].shield, age = SWING - this.swing;
    let name = knight ? 'guard' : 'idle', i = Math.floor(t / 9);
    if (boat.sore > 6) name = 'hurt'; else if (this.swing) { name = this.stroke % 2 ? 'cut' : 'lift'; i = age < 3 ? 0 : age < 5 ? 1 : age < 8 ? 2 : 3; } else if (this.up) name = this.vu > 0 ? 'rise' : 'fall'; else if (this.puffed) { name = 'crouch'; i = 0; } else if (boat.cheer) name = 'cheer';
    y -= Math.round(this.up);
    const list = set[name], n = i % list.length, hand = set.hands[name]?.[n];
    this.x = x; this.y = y; this.saber = bladeOf(look, S.who[1]);
    if (knight && this.tired && !this.swing && this.tired % 8 < 3) glow(g, x - 16, y - 34, 26, 0xa0c0ff, 0.4);
    sprite(g, list[n], x - (this.clang ? -2 : 0), y, true, SANTA.cx, SANTA.foot);
    if (hand && name !== 'cheer') drawSaber(g, S, this, x - (hand[0] - SANTA.cx), y + hand[1] - SANTA.foot, hand[2], age);
    if (this.glint) glow(g, x - 40, y - 40, 60, tint(this.saber, t), this.glint / 14);
  }
}

const SPIKE = 46; // it comes in low, at the level of the guard's knees
/** The same grumpy urchin that floats in the water. */
export function urchin(g, S, x, y, spin = 0) { glow(g, x, y, 34, 0xc070ff, 0.5); g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(spin); const img = S.art.deep.mine[Math.floor(S.t / 14) % 2]; g.drawImage(img, -21, -22, 42, 44); g.restore(); }
/** Something thrown at the boat. from: whoever threw it. o: { x, h, kind: 'snow' | 'coal' | 'giant' | 'spike', arc, fast } */
export class Ball {
  constructor(S, from, { x, h, kind = 'snow', arc = 26, fast = 1 }) {
    const [gx] = S.guard.at(S), v = (S.hard ? 4.2 : 3) * fast * (kind === 'giant' ? 0.62 : kind === 'spike' ? 0.8 : 1);
    Object.assign(this, { from, kind, x, h, x0: x, h0: h, arc, t: 0, T: Math.max(26, (gx - x) / v), state: 'in', spin: 0, vx: 0, vh: 0, r: kind === 'giant' ? 20 : kind === 'spike' ? 17 : 11, power: kind === 'giant' ? 3 : 1 });
    // Nobody can strike and jump at the same time: an urchin keeps its distance from the rest
    const { gap } = S.guard.rule(S), others = S.balls.filter((b) => b.state === 'in' && (b.kind === 'spike' || kind === 'spike')).map((b) => b.left).sort((a, b) => a - b);
    for (const left of others) if (Math.abs(left - this.T) < gap) this.T = left + gap;
  }
  get left() { return this.T - this.t; }
  /** Homeward bound. */
  turn(S, perfect) { this.state = 'back'; this.perfect = perfect; if (perfect) this.power++; this.fly = perfect ? 11 : 8; this.hue = S.guard.saber; }
  update(S) {
    this.spin += this.state === 'back' ? -0.4 : 0.16;
    if (this.state === 'in') {
      this.t++;
      const spike = this.kind === 'spike', k = Math.min(1, this.t / this.T), [gx, gh] = spike ? [GX - 6, SPIKE] : S.guard.at(S);
      this.x = this.x0 + (gx - this.x0) * k;
      this.h = this.h0 + (gh - this.h0) * k + this.arc * 4 * k * (1 - k);
      if (this.h < -6) { this.gone = true; S.sound('splash'); S.spray(this.x, 8); for (let i = 0; i < 6; i++) S.fizz(this.x + Math.random() * 14, -10 - Math.random() * 16); return; }
      if (k < 1) return;
      if (spike) {
        // Over the crew, under the keel, or off the glass
        if (!S.guard.dodge(S)) { this.gone = true; S.puff(this.x, this.h, '#8050c0', 14); } else if (S.boat.h >= 22) { this.state = 'off'; this.vx = 3.4; this.vh = 0.6; } else { this.state = 'off'; this.vx = S.boat.dome < 0.5 ? 3.7 : -2.4; this.vh = 5.3; S.sound(S.boat.dome < 0.5 ? 'boing' : 'clunk'); }
        return;
      }
      if (S.guard.meet(S)) { this.state = 'off'; this.vx = -2.6 - Math.random(); this.vh = 3.4; } else { this.gone = true; S.puff(this.x, this.h, this.kind === 'coal' ? '#302c44' : '#ffffff', 14); }
    } else if (this.state === 'back') {
      const f = this.from.out || this.from.gone ? null : this.from, [tx, th] = f ? f.mid(S) : [this.x - 200, this.h + 60], dx = tx - this.x, dh = th - this.h, d = Math.hypot(dx, dh) || 1;
      this.x += (dx / d) * this.fly; this.h += (dh / d) * this.fly;
      if (S.t % 2 === 0) S.fx.add({ kind: 'spark', x: this.x, y: S.y(this.h), vx: 0.6, vy: (Math.random() - 0.5), r: 1.8, life: 14 });
      if (f && d < 16 + this.r) { this.gone = true; f.struck(S, this.power, this); S.puff(this.x, this.h, this.kind === 'coal' ? '#302c44' : '#ffffff', 12); }
    } else { this.vh -= this.kind === 'spike' ? 0.16 : 0.2; this.x += this.vx; this.h += this.vh; if (this.h < -4) { this.gone = true; S.spray(this.x, 6); } }
    if (this.x < -60 || this.h > 480) this.gone = true;
  }
  draw(g, S) {
    const x = Math.round(this.x), y = Math.round(S.y(this.h)), r = this.r;
    if (this.kind === 'spike') { urchin(g, S, x, y, this.spin); return; }
    const img = this.kind === 'coal' ? S.art.coal : S.art.props.snowball;
    if (this.state === 'back') glow(g, x, y, r + 16, tint(this.hue, S.t), 0.8); else if (this.state === 'in' && this.left < S.guard.rule(S).reach && !S.hard) glow(g, x, y, r + 14, 0xffffff, 0.45); // now!
    g.save(); g.translate(x, y); g.rotate(this.spin); g.drawImage(img, -r, -r, r * 2, r * 2); g.restore();
  }
}
