// Pirates coming up from behind: penguins in dinghies, propeller caps and
// rubber ducks, a floating prison, and the Captain, who wants his revenge.
import { SKIFF, JAIL, SHIP } from '../art/deck.js';
import { SANTA } from '../art/santa.js';
import { sprite } from '../stage/draw.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';
import { Ball, GX, urchin } from './guard.js';
import { VW, clamp } from './view.js';

const ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
/** Object.defineProperties keeps getters alive, which spreading would not. */
const base = (o) => Object.defineProperties({
  t: 0, age: 0, out: 0, hp: 1, x: -90, h: 0, throwing: 0, flash: 0, sink: 0,
  mid() { return [this.x, this.h + 34]; },
  struck(S2, power) {
    if (this.out) return;
    this.hp -= power; this.flash = 8;
    S2.sound('stomp');
    if (this.hp > 0) return;
    this.out = 1; this.vh = 3.4; this.spin = 0;
    S2.sound('honk'); S2.shake(2);
    S2.count('pirate'); S2.eat(5, true);
    const [x, h] = this.mid(S2); S2.say('+5', x + 10, h + 40);
  },
  toss(S2, o2 = {}) { const [x, h] = this.hand(S2); S2.sound('throw'); S2.balls.push(new Ball(S2, this, { x, h, ...o2 })); },
}, Object.getOwnPropertyDescriptors(o));
/** Two places on the water and two in the air; whoever comes takes a free one. */
const slot = (S, list, air) => list.find((x) => !S.foes.some((f) => !f.out && !!f.air === air && f.slot === x));
const crewman = (g, S, f, art, x, y) => {
  const name = f.out ? 'dizzy' : f.throwing > 0 && f.throwing < 34 ? 'throw' : f.glee > 0 ? 'cheer' : 'walk', set = S.art[art][name], img = set[Math.floor(f.age / 8) % set.length];
  if (f.out) { g.save(); g.translate(Math.round(x), Math.round(y - 30)); g.rotate(f.spin); g.drawImage(img, -img.width / 2, -img.height / 2); g.restore(); } else sprite(g, img, x, y);
};
/** hat: red throws one at a time, blue is tougher and throws two. */
export function raider(S, { hat = 'raider' } = {}) {
  const at = slot(S, [190, 80], false);
  if (at === undefined) return null;
  return base({
    kind: 'raider', slot: at, hat, hp: hat === 'bluer' ? 2 : 1, wait: S.hard ? 26 : 44, left: hat === 'bluer' ? 6 : 5,
    hand() { return [this.x + 6, this.h + 66]; },
    update(S2) {
      this.age++;
      this.h = S2.wave(this.x) + (this.slot < 120 ? 7 : 0);
      if (this.out) { this.out++; this.vh -= 0.17; this.lift = (this.lift ?? 0) + this.vh; this.spin -= 0.16; this.x -= 1.5; this.sink += 0.55; if (this.lift < -60 && !this.wet) { this.wet = true; S2.spray(this.x, 12); } if (this.out > 120) this.gone = true; return; }
      if (this.away) { this.x -= 2.2; if (this.x < -110) this.gone = true; return; }
      this.x = -90 + (this.slot + 90) * ease(++this.t / 80) + Math.sin(this.age * 0.03) * 5;
      if (this.t < 80 || S2.script || S2.lost) return;
      if (this.throwing > 0) { this.shot(S2); return; }
      if (--this.wait > 0) return;
      if (S2.boat.h < -60) { this.wait = 12; return; } // nobody to throw at
      this.throwing = S2.hard ? 40 : 52; this.ammo = S2.ammo(); S2.sound('honk');
    },
    shot(S2) {
      const n = --this.throwing, pair = this.hat === 'bluer' || (S2.hard && this.left % 3 === 0);
      if (n === 12) { this.toss(S2, this.ammo === 'spike' ? { kind: 'spike', arc: 20 } : { arc: this.left % 2 ? 18 : 58 }); this.ammo = null; }
      if (n > 0) return;
      if (pair && !this.again) { this.again = true; this.throwing = S2.hard ? 20 : 34; return; }
      this.again = false;
      this.wait = (S2.hard ? 48 : 84) + Math.random() * 34;
      if (--this.left <= 0) this.away = true;
    },
    draw(g, S2) {
      const { skiff } = S2.art, [back, front] = skiff[this.hat], x = this.x, y = S2.y(this.h - this.sink), dx = Math.round(x - SKIFF.cx), dy = Math.round(y - SKIFF.wl);
      g.drawImage(back, dx, dy);
      if (!this.out) crewman(g, S2, this, this.hat, x, dy + SKIFF.deck);
      g.drawImage(front, dx, dy);
      if (this.out) crewman(g, S2, this, this.hat, x + 6, dy + SKIFF.deck - (this.lift ?? 0));
      badge(g, S2, this, x + 4, y - 88);
    },
  });
}
function badge(g, S, f, x, y) {
  if (f.flash > 0) { f.flash--; glow(g, x, y + 50, 40, 0xffffff, 0.7); }
  if (f.out) return;
  if (f.throwing > 12) { if (f.ammo === 'spike') urchin(g, S, x + 6, y + 10); else S.bang(g, x, y); }
  if (f.hp > 1 && f.hp < 9) for (let i = 0; i < f.hp; i++) { g.fillStyle = '#08041a'; g.fillRect(Math.round(x - f.hp * 4 + i * 8), Math.round(y + 10), 7, 5); g.fillStyle = '#ff5060'; g.fillRect(Math.round(x - f.hp * 4 + i * 8) + 1, Math.round(y + 11), 5, 3); }
}
/** Hovers high above the wake and throws downwards. */
export function glider(S) {
  const at = slot(S, [90, 205], true);
  if (at === undefined) return null;
  return base({
    kind: 'glider', air: true, slot: at, wait: S.hard ? 30 : 50, left: 4, h: 190,
    mid() { return [this.x, this.h + 28]; }, hand() { return [this.x - 4, this.h + 52]; },
    update(S2) {
      this.age++;
      if (this.out) { this.out++; this.vh -= 0.15; this.h += this.vh; this.spin -= 0.2; this.x -= 1.6; if (this.h < -20) { this.gone = true; S2.spray(this.x, 14); S2.sound('splash'); } return; }
      this.h = (this.slot > 140 ? 184 : 150) + Math.sin(this.age * 0.05) * 9 + clamp(S2.boat.h, 0, 160) * 0.6;
      if (this.away) { this.x -= 2.6; this.h += 20; if (this.x < -90) this.gone = true; return; }
      this.x = -80 + (this.slot + 80) * ease(++this.t / 80) + Math.sin(this.age * 0.021) * 12;
      if (this.t < 80 || S2.script || S2.lost) return;
      if (this.throwing > 0) { if (--this.throwing === 12) this.toss(S2, { arc: 6 }); if (!this.throwing) { this.wait = (S2.hard ? 54 : 92) + Math.random() * 40; if (--this.left <= 0) this.away = true; } return; }
      if (--this.wait <= 0 && S2.boat.h > -60) { this.throwing = S2.hard ? 38 : 50; S2.sound('honk'); }
    },
    draw(g, S2) {
      const { glider: set } = S2.art, y = S2.y(this.h), img = this.throwing > 0 && this.throwing < 34 ? set.throw[0] : set.fly[Math.floor(this.age / 3) % 4];
      if (this.out) { crewman(g, S2, this, 'glider', this.x, y); return; }
      sprite(g, img, this.x, y);
      badge(g, S2, this, this.x, y - 76);
    },
  });
}
/** Straight at the stern on an inflatable duck: knock it away, or jump over it. */
export function duck(S) {
  return base({
    kind: 'duck', x: -80, speed: S.hard ? 3.5 : 2.5,
    update(S2) {
      this.age++;
      this.h = S2.wave(this.x);
      if (this.age === 8) S2.sound('quack');
      if (this.out) { this.out++; this.vh -= 0.16; this.lift = (this.lift ?? 0) + this.vh; this.spin -= 0.24; this.x -= 3; if (this.lift < 0 && this.out > 8) { this.gone = true; S2.spray(this.x, 16); S2.sound('splash'); } return; }
      this.x += this.speed;
      if (S2.t % 5 === 0) S2.bit(this.x - 40, 2, { vx: -1.5, vh: 1.4, r: 3, life: 18 });
      if (this.x > VW + 80) { this.gone = true; return; }
      const b = S2.boat, hull = this.x > GX - 58 && this.x < GX + 220;
      if (!hull || this.past) return;
      if (b.h > 26) { if (b.vh < 0 && b.h < 74) { b.vh = 4; b.hop = 0; S2.sound('boing'); S2.pop('BOING!'); this.struck(S2, 9); } return; }
      if (b.h < -46) return;
      if (this.x > GX + 40) return;
      this.past = true;
      if (b.boost > 0 || b.inv > 0) { this.struck(S2, 9); return; }
      this.struck(S2, 9); S2.hurt();
    },
    draw(g, S2) {
      const [back, front] = S2.art.skiff.duck, x = this.x, y = S2.y(this.h + (this.lift ?? 0)), dx = Math.round(x - SKIFF.cx), dy = Math.round(y - SKIFF.wl);
      if (this.out) { g.save(); g.translate(Math.round(x), Math.round(y - 30)); g.rotate(this.spin); g.drawImage(front, -SKIFF.cx, -SKIFF.wl + 18); g.restore(); return; }
      g.drawImage(back, dx, dy);
      const set = S2.art.raider.cheer; sprite(g, set[Math.floor(this.age / 8) % set.length], x - 10, dy + 104);
      g.drawImage(front, dx, dy);
      if (this.age < 70 && this.x < 40) S2.bang(g, 18, y - 76);
    },
  });
}
/** A prison on a raft, with a very angry knight in it. Every returned ball cracks the lock. */
export function prison(S) {
  const full = S.hard ? 6 : 4;
  return base({
    kind: 'prison', slot: 88, x: -180, hp: full, full, wait: 50, knight: true,
    mid() { return [this.x + JAIL.lock[0] - JAIL.cx, this.h + JAIL.wl - JAIL.lock[1]]; }, hand() { return [this.x + 62, this.h + 72]; },
    struck(S2, power) {
      if (this.out) return;
      this.hp = Math.max(0, this.hp - Math.min(2, power)); this.flash = 10; this.shook = 24; this.glee = 60;
      S2.sound('clunk'); S2.sound('crack'); S2.shake(4); S2.eat(2, true);
      if (this.hp > 0) { if (this.hp === Math.ceil(full / 2)) { S2.bubble = { who: 'cage', str: tr('KEEP GOING! THE LOCK IS BREAKING!'), t: 0 }; } return; }
      this.out = 1; S2.balls.length = 0; S2.count('pirate');
      S2.run('freed');
    },
    update(S2) {
      this.age++;
      this.h = S2.wave(this.x) * 0.7;
      if (this.shook) this.shook--;
      if (this.glee) this.glee--;
      if (this.away) { this.x -= 1.8; this.sink += 0.35; if (this.x < -200) this.gone = true; return; }
      this.x += (124 - this.x) * 0.024;
      if (this.out || S2.script || S2.lost || this.x < 104) return;
      if (this.throwing > 0) { this.shot(S2); return; }
      if (--this.wait <= 0 && S2.boat.h > -60) { this.throwing = S2.hard ? 38 : 50; this.n = (this.n ?? 0) + 1; this.ammo = S2.ammo(); S2.sound('honk'); }
    },
    shot(S2) {
      if (--this.throwing === 12) { this.toss(S2, this.ammo === 'spike' ? { kind: 'spike', arc: 20 } : { arc: this.n % 3 === 0 ? 60 : 14, kind: this.n % 4 === 3 ? 'coal' : 'snow', fast: this.n % 4 === 3 ? 1.2 : 1 }); this.ammo = null; }
      if (this.throwing > 0) return;
      if (S2.hard && this.n % 2 === 0 && !this.again) { this.again = true; this.throwing = 20; return; }
      this.again = false;
      this.wait = (S2.hard ? 30 : 56) + Math.random() * 24;
    },
    draw(g, S2) {
      const { jail, lock } = S2.art, x = Math.round(this.x + (this.shook ? Math.sin(this.shook * 1.4) * this.shook * 0.16 : 0)), y = Math.round(S2.y(this.h - this.sink)), dx = x - JAIL.cx, dy = y - JAIL.wl, open = this.out > 0;
      g.drawImage(jail[0], dx, dy);
      if (this.knight) { const set = S2.art[S2.third][this.glee || S2.script ? 'cheer' : 'idle']; sprite(g, set[Math.floor(this.age / 9) % set.length], dx + 62, dy + JAIL.floor, false, SANTA.cx, SANTA.foot); }
      g.drawImage(jail[open ? 2 : 1], dx, dy);
      if (!open) { const n = Math.min(3, Math.round(((this.full - this.hp) / this.full) * 3.4)); g.drawImage(lock[n], dx + JAIL.lock[0] - 26, dy + JAIL.lock[1] - 20); if (S2.t % 60 < 30) glow(g, dx + JAIL.lock[0] - 6, dy + JAIL.lock[1], 24, 0xffe080, 0.4); }
      if (this.flash > 0) { this.flash--; glow(g, dx + JAIL.lock[0], dy + JAIL.lock[1], 46, 0xffffff, 0.8); }
      if (!open) { crewman(g, S2, this, 'bluer', dx + JAIL.jailer[0] + 2, dy + JAIL.jailer[1]); if (this.throwing > 12) { const u = dx + JAIL.jailer[0] + 4, v = dy + JAIL.jailer[1] - 78; if (this.ammo === 'spike') urchin(g, S2, u, v + 4); else S2.bang(g, u, v); } }
    },
  });
}
// What the Captain has up his sleeve. [delay, where from ('high' and 'low' guns, or his own hand), what]
const PLANS = [
  [[[0, 'low']], [[0, 'hand', 'spike']], [[0, 'high']], [[0, 'hand', 'snow']], [[0, 'low'], [50, 'high']]],
  [[[0, 'high'], [34, 'low']], [[0, 'hand', 'spike'], [40, 'low']], [[0, 'hand', 'giant']], 'duck', [[0, 'hand', 'spike']], [[0, 'low'], [34, 'low']]],
  [[[0, 'high'], [30, 'hand', 'spike']], [[0, 'hand', 'giant'], [64, 'low']], 'duck', [[0, 'low'], [30, 'high'], [60, 'hand', 'spike']], [[0, 'high'], [26, 'high']], [[0, 'hand', 'spike'], [50, 'high']]],
];
/** Captain Icicle's ship, close behind, for the last time tonight. */
export function captain(S) {
  const full = S.hard ? 26 : 18;
  return base({
    kind: 'boss', name: 'CAPTAIN ICICLE', x: -150, slot: 204, full, left: full, shown: 100, clock: 0, turn: 0, queue: [], pose: 'walk', posed: 0, load: [0, 0],
    get hp() { return (100 * this.left) / this.full; },
    mid() { return this.aim ?? [this.x - 40, this.h + 96]; },
    hand() { return [this.x - 42, this.h + 178]; },
    gun(i) { return [this.x + SHIP.guns[i][0] - SHIP.bow, this.h + SHIP.wl - SHIP.guns[i][1]]; },
    struck(S2, power) {
      if (this.out) return;
      this.left = Math.max(0, this.left - Math.min(4, power)); this.flash = 10; this.flat = 10; this.act('dizzy', 26);
      S2.sound('stomp'); S2.sound('crack'); S2.shake(4); S2.eat(2, true);
      if (this.left) return;
      this.out = 1;
      for (const f of S2.foes) if (f !== this && !f.out) f.struck(S2, 9);
      S2.balls.length = 0;
      S2.run('home');
    },
    act(name, n) { this.pose = name; this.posed = n; },
    update(S2) {
      this.age++;
      this.h = S2.wave(60) * 0.6 + Math.sin(this.age * 0.024) * 2;
      if (this.flat > 0) this.flat--;
      this.shown += (this.hp - this.shown) * 0.06;
      if (this.posed > 0 && !--this.posed) this.pose = 'walk';
      for (const i of [0, 1]) if (this.load[i] > 0 && !--this.load[i]) this.fire(S2, i);
      if (this.away) { this.x -= 1.1; this.sink += 0.3; if (this.age % 8 === 0) { S2.puff(this.x - 40 - Math.random() * 120, 40 + Math.random() * 160, '#ffffff', 12); if (this.age % 24 === 0) S2.sound('crack'); } if (this.x < -140) this.gone = true; return; }
      this.x += (this.slot - this.x) * 0.02;
      if (this.out || S2.script || S2.lost || this.x < 184) return;
      for (const q of this.queue) q[0]--;
      while (this.queue[0]?.[0] <= 0) this.start(S2, this.queue.shift());
      if (this.queue.length || this.load[0] || this.load[1] || this.fling) { if (this.fling && !--this.fling) this.heave(S2); return; }
      if (S2.boat.h < -60 || ++this.clock < (S2.hard ? 34 : 62)) return;
      this.clock = 0;
      const plans = PLANS[this.hp > 66 ? 0 : this.hp > 33 ? 1 : 2], plan = plans[this.turn++ % plans.length];
      if (plan === 'duck') { S2.foes.push(duck(S2)); this.act('cheer', 60); S2.sound('laugh2'); return; }
      this.queue = plan.map(([d, ...rest]) => [d * (S2.hard ? 0.72 : 1), ...rest]);
    },
    start(S2, [, from, what]) {
      if (from === 'hand') { this.fling = S2.hard ? 34 : 46; this.what = what; if (what === 'spike') S2.tell('hop'); this.act('throw', this.fling + 14); S2.sound('laugh2'); return; }
      this.load[from === 'high' ? 0 : 1] = S2.hard ? 36 : 50; S2.sound('alert');
    },
    fire(S2, i) { if (this.out) return; const [x, h] = this.gun(i); S2.sound('launch'); S2.shake(3); S2.puff(x + 10, h, '#d8d0e8', 12); S2.balls.push(new Ball(S2, this.mark(i), { x: x + 8, h, kind: 'coal', arc: i ? 22 : -6 })); },
    heave(S2) { if (this.out) return; const [x, h] = this.hand(); S2.sound('throw'); S2.balls.push(new Ball(S2, this.mark(2), { x, h, kind: this.what, arc: this.what === 'snow' ? 34 : 20 })); },
    /** A returned ball goes back into the very gun it came from. */
    mark(i) { const me = this; return { get out() { return me.out; }, get gone() { return me.gone; }, mid() { return i < 2 ? me.gun(i) : [me.x - 82, me.h + 180]; }, struck: (S2, power) => me.struck(S2, power) }; },
    draw(g, S2) {
      const { prow, skipper } = S2.art, y = S2.y(this.h - this.sink), tilt = this.away ? Math.min(0.12, this.sink * 0.002) : Math.sin(this.age * 0.024) * 0.008;
      g.save();
      g.translate(Math.round(this.x), Math.round(y));
      if (Math.abs(tilt) > 0.01) g.rotate(-tilt);
      g.drawImage(prow[this.hp < 40 || this.out ? 1 : 0], -SHIP.bow, -SHIP.wl);
      const set = skipper[this.out ? 'dizzy' : this.pose] ?? skipper.walk, img = set[Math.floor(this.age / 9) % set.length];
      sprite(g, img, SHIP.deck[0] - SHIP.bow, SHIP.deck[1] - SHIP.wl + 8);
      if (this.fling > 0 && this.what === 'giant') g.drawImage(S2.art.props.snowball, SHIP.deck[0] - SHIP.bow + 23, SHIP.deck[1] - SHIP.wl - 61, 34, 34);
      if (this.fling > 0 && this.what === 'spike') urchin(g, S2, SHIP.deck[0] - SHIP.bow + 40, SHIP.deck[1] - SHIP.wl - 44);
      for (const i of [0, 1]) if (this.load[i]) { const [u, v] = SHIP.guns[i], k = this.load[i]; glow(g, u - SHIP.bow + 4, v - SHIP.wl, 30, 0xff6030, 0.5 + 0.5 * Math.sin(k * 0.5)); if (k % 8 < 5) S2.bang(g, u - SHIP.bow - 14, v - SHIP.wl - 26); }
      if (this.flash > 0) { this.flash--; glow(g, -30, -100, 100, 0xffffff, 0.6); }
      g.restore();
      if (this.fling > 12 && this.what !== 'spike') S2.bang(g, this.x + 2, y - 150);
    },
  });
}
