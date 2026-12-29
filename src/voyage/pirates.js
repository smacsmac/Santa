// Penguins under a black flag. Dinghies throw coal, ducks charge down a lane,
// and the Captain waits at the end with a ship of his own.
import { laneX, near } from './view.js';
import { stamp } from './stamp.js';
import { place } from './items.js';
import { SHIP } from '../art/pirates.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3;
/** A lane without another pirate in it, preferring the one asked for. */
function room(S, want) { const taken = S.foes.filter((f) => !f.out && f !== S.boss).map((f) => f.lane), free = [0, 1, 2].filter((i) => !taken.includes(i)); return free.includes(want) ? want : free.length ? free[Math.floor(Math.random() * free.length)] : want; }
const base = (S, look, o) => ({
  foe: true, look, h: 0, t: 0, age: 0, out: 0, hp: 1, mode: 'idle', tall: 62, size: 1, foot: 12,
  mid(S2) { return [...S2.view.at(this.x, this.h + this.tall * this.size, this.z), 46]; },
  struck(S2, big) {
    if (this.out) return;
    this.hp -= big ? 9 : 1;
    this.flash = 10;
    S2.sound('stomp');
    S2.burst(this.x, this.h + 50, this.z, 14);
    if (this.hp > 0) return;
    this.out = 1;
    this.mark = null;
    S2.sound('honk');
    S2.reward(this, 5);
    S2.count('pirate');
  },
  /** Knocked out: full of snow, going round in circles, and sinking. */
  sink(S2) { this.out++; this.z -= S2.speed * 0.5; this.x += Math.sin(this.out * 0.13) * 1.4; if (this.out % 6 === 0) S2.bit3(this.x + (Math.random() - 0.5) * 50, 2, this.z, { vx: 0, vh: 1.4, vz: 0, r: 4, color: '#ffffff', life: 24 }); if (this.out > 110 || this.z < -200) this.gone = true; },
  draw(g, S2) {
    const { art } = S2, set = art.pirates[this.look], list = this.out ? set.out : set[this.mode] ?? set.idle, img = list[Math.floor(this.age / 9) % list.length], [X, Y, s] = S2.view.at(this.x, 0, this.z), up = (this.h + Math.sin(this.age * 0.08) * 2) * s, deep = this.out ? this.out * 1.15 * s : 0;
    if (s < 0.09) return;
    const wide = 58 * s;
    g.fillStyle = '#ffffff'; g.globalAlpha = 0.75;
    for (let i = 0; i < 4; i++) g.fillRect(Math.round(X - wide * (0.8 + 0.12 * Math.sin(this.age * 0.2 + i))), Math.round(Y - 2 + i * 3 * s), Math.round(wide * 1.6), 1);
    g.globalAlpha = 1;
    if (deep) { g.save(); g.beginPath(); g.rect(0, 0, 640, Y + 3); g.clip(); }
    stamp(g, img, X, Y - up + this.foot * s + deep, s * this.size);
    if (deep) g.restore();
    if (this.flash > 0) { this.flash--; glow(g, X, Y - 50 * s, 40, 0xffffff, 0.7); }
    if (this.hp > 1) for (let i = 0; i < this.hp; i++) { g.fillStyle = '#08041a'; g.fillRect(Math.round(X - this.hp * 4 + i * 8), Math.round(Y - 158 * s), 7, 5); g.fillStyle = '#ff5060'; g.fillRect(Math.round(X - this.hp * 4 + i * 8) + 1, Math.round(Y - 158 * s) + 1, 5, 3); }
    if (this.mode === 'aim' && !this.out) S2.bang(g, X, Y - 150 * s);
  },
  ...o,
});
/** Sails ahead of the boat and lobs coal at it. Leaves when it runs out. */
export function raider(S, { hat = 'red', from = null } = {}) {
  const side = Math.random() < 0.5 ? -1 : 1, lane = from?.lane ?? room(S, side < 0 ? 0 : 2), deep = 270 + (S.foes.length % 3) * 62;
  return base(S, hat, {
    kind: 'raider', lane, x: from?.x ?? side * 640, z: from?.z ?? 900, x0: from?.x ?? side * 640, z0: from?.z ?? 900, deep, wait: S.hard ? 50 : 80, left: S.hard ? 5 : 4, hp: hat === 'blue' ? 2 : 1, phase: 'in', clock: 0,
    update(S2) {
      this.age++;
      if (this.out) { this.sink(S2); return; }
      this.clock++;
      const to = laneX(this.lane);
      if (this.phase === 'in') { const k = ease(this.clock / 90); this.x = this.x0 + (to - this.x0) * k; this.z = this.z0 + (this.deep - this.z0) * k; if (this.clock >= 90) this.phase = 'hold'; return; }
      if (this.phase === 'away') { this.z += 7; this.x += Math.sign(this.x || 1) * 3; if (this.z > 1500) this.gone = true; return; }
      this.x += clamp((to - this.x) * 0.08, -4, 4);
      this.z += clamp(this.deep - this.z, -2, 2);
      if (S2.script || S2.lost) return;
      if (this.mode === 'idle') { if (--this.wait <= 0) { this.mode = 'aim'; this.wait = S2.hard ? 34 : 46; S2.sound('honk'); } } else if (--this.wait <= 0) {
        this.mode = 'idle';
        this.wait = (S2.hard ? 78 : 118) + Math.random() * 40;
        S2.sound('throw');
        S2.coals.push(coal(this, Math.random() < 0.72 ? S2.boat.lane : this.lane));
        if (--this.left <= 0) { this.phase = 'away'; return; }
        if (Math.random() < 0.55) this.lane = room(S2, Math.floor(Math.random() * 3));
      }
    },
  });
}
/** Comes tearing down a lane on an inflatable duck. */
export function duck(S, lane = Math.random() < 0.6 ? S.boat.lane : Math.floor(Math.random() * 3)) {
  return base(S, 'duck', {
    kind: 'duck', lane, x: laneX(lane), z: S.boss ? 420 : 1700, tall: 46,
    update(S2) {
      this.age++;
      if (this.out) { this.sink(S2); return; }
      const b = S2.boat, was = this.z;
      this.z -= S2.speed * 0.5 + (S2.hard ? 5 : 3.6);
      this.x = laneX(this.lane) + Math.sin(this.age * 0.09) * 9;
      if (was > 900 && this.z <= 900) S2.sound('quack');
      if (this.z < -240) this.gone = true;
      if (this.z > 62 || this.z < -52 || Math.abs(this.x - b.x) > 54) return;
      if (b.h > 20 && b.vh < 0) { b.vh = 4.3; S2.sound('boing'); this.struck(S2, true); S2.pop('BOING!'); return; } // land on it!
      if (b.h > 42) return;
      if (b.boost > 0) { this.struck(S2, true); return; }
      if (b.inv <= 0) { this.struck(S2, true); S2.hurt(); }
    },
  });
}
/** Sneaks up from behind, dashes past, then turns round to throw coal. */
export function chaser(S) {
  const lane = room(S, S.boat.lane);
  return base(S, 'red', {
    kind: 'chaser', lane, x: laneX(lane), z: -300, mode: 'back', warn: 96,
    update(S2) {
      this.age++;
      if (this.out) { this.sink(S2); return; }
      if (this.warn > 0) { if (this.warn % 24 === 0) S2.sound('alert'); if (this.warn === 95) S2.sound('horn'); this.warn--; this.z = -300 + (96 - this.warn) * 1.2; return; }
      const b = S2.boat;
      this.z += S2.hard ? 7.4 : 6;
      if (Math.abs(this.z) < 74 && Math.abs(this.x - b.x) < 62 && b.h < 34) { if (b.boost > 0) this.struck(S2, true); else if (b.inv <= 0) { S2.hurt(); this.struck(S2, true); } }
      if (this.z > 300) { this.gone = true; S2.foes.push(raider(S2, { from: this })); }
    },
  });
}
/** A lump of coal in the air; a ring on the water shows where it comes down. */
function coal(from, lane, o = {}) {
  return {
    x0: from.x, z0: from.z, h0: o.h0 ?? 70, x: from.x, z: from.z, h: 70, lane, t: 0, T: 64, ...o,
    update(S) {
      this.t++;
      const k = this.t / this.T;
      this.x = this.x0 + (laneX(this.lane) - this.x0) * k;
      this.z = this.z0 * (1 - k);
      this.h = this.h0 * (1 - k) + 4 * 96 * k * (1 - k);
      if (k < 1) return;
      this.gone = true;
      S.sound('splash');
      const b = S.boat, hit = Math.abs(b.x - laneX(this.lane)) < 54 && b.h < 30;
      for (let i = 0; i < 12; i++) S.bit3(this.x + (Math.random() - 0.5) * 30, 2, 0, { vx: (Math.random() - 0.5) * 4, vh: 2 + Math.random() * 3, vz: 0, r: 3, color: hit ? '#302c44' : '#ffffff', life: 30 });
      if (hit && b.boost <= 0) S.hurt();
    },
    /** Drawn flat on the water, under everything else. */
    ring(g, S) { target(g, S, this.lane, this.t / this.T); },
    draw(g, S) { const [X, Y, s] = S.view.at(this.x, this.h, this.z); stamp(g, S.art.coal, X, Y, s * 0.9, 0.5, 0.5); },
  };
}
/** Where something is about to land. k: 0 to 1, how soon. */
export function target(g, S, lane, k, z = 0) {
  const [X, Y, s] = S.view.at(laneX(lane), 0, z), r = (62 - 22 * k) * s;
  g.lineWidth = 3; g.strokeStyle = S.t % 8 < 4 ? '#ff4050' : '#ffd0c0'; g.globalAlpha = 0.45 + 0.55 * k;
  g.beginPath(); g.ellipse(X, Y, r, r * 0.42, 0, 0, 7); g.stroke();
  g.beginPath(); g.ellipse(X, Y, r * 0.45, r * 0.19, 0, 0, 7); g.stroke();
  g.globalAlpha = 1;
}
/** A big ball of coal rolling down a lane. Dodge it or jump. */
const roller = (S, lane) => ({
  lane, x: laneX(lane), z: 410, t: 0,
  update(S2) {
    this.t++;
    this.z -= S2.hard ? 8.6 : 7.2;
    const b = S2.boat;
    if (this.t % 3 === 0) S2.bit3(this.x + (Math.random() - 0.5) * 40, 2, this.z, { vx: (Math.random() - 0.5) * 2, vh: 1.4 + Math.random(), vz: 0, r: 4, color: '#ffffff', life: 20 });
    if (this.z < -220) this.gone = true;
    if (Math.abs(this.z) < 56 && Math.abs(b.x - this.x) < 52 && b.h < 26) { this.gone = true; S2.burst(this.x, 20, this.z, 10, '#302c44'); if (b.boost <= 0) S2.hurt(); }
  },
  ring(g, S2) { if (this.z > 0) lane2(g, S2, this.lane, 0.24); },
  draw(g, S2) { const [X, Y, s] = S2.view.at(this.x, 22 + Math.abs(Math.sin(this.t * 0.16)) * 12, this.z); S2.spot(g, X, S2.view.at(this.x, 0, this.z)[1], 60 * s, 0.4); g.save(); g.translate(Math.round(X), Math.round(Y)); g.rotate(-this.t * 0.2); const w = 62 * s; g.drawImage(S2.art.coal, -w / 2, -w / 2, w, w); g.restore(); },
});
/** Tint a whole lane, as a warning. */
export function lane2(g, S, lane, a, color = '255,60,70', far = 380) {
  const x = laneX(lane), pts = [[x - 48, far], [x + 48, far], [x + 48, -90], [x - 48, -90]].map(([u, z]) => S.view.at(u, 0, z));
  g.fillStyle = `rgba(${color},${a * (0.7 + 0.3 * Math.sin(S.t * 0.4))})`;
  g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill();
}

const K = 1.08; // the ship, in lanes: one gun port each
export function galleon(S) {
  const full = S.hard ? 18 : 14;
  return {
    foe: true, kind: 'boss', name: 'CAPTAIN ICICLE', x: 0, z: 2300, h: 0, lane: 1, age: 0, clock: 0, volley: 0, left: full, full, shown: 100, out: 0, hold: 470, pose: 'idle', posed: 0,
    ports: [0, 1, 2].map((i) => ({ lane: i, state: 'shut', t: 0, ship: true })),
    get hp() { return (100 * this.left) / this.full; },
    act(name, n) { this.pose = name; this.posed = n; },
    port(i, S2) { const [px, py] = SHIP.ports[i]; return [this.x + px * K, -py * K + Math.sin(this.age * 0.04) * 3, this.z, S2]; },
    update(S2) {
      this.age++;
      if (this.flat > 0) this.flat--;
      this.shown += (this.hp - this.shown) * 0.06;
      if (this.posed > 0 && !--this.posed) this.pose = 'idle';
      if (this.out) { this.beaten(S2); return; }
      if (this.z > this.hold) { this.z += Math.max(-13, (this.hold - this.z) * 0.03 - 0.3); return; }
      this.x = Math.sin(this.age * 0.012) * 16;
      for (const q of this.ports) if (q.state !== 'shut') { q.t++; this.load(S2, q); }
      if (S2.script || S2.lost || this.ports.some((q) => q.state !== 'shut')) return;
      if (++this.clock < (S2.hard ? 62 : 92)) return;
      this.clock = 0;
      this.volley++;
      const weak = this.left < this.full * 0.6;
      if (this.volley % 4 === 0) { this.drop(S2); return; }
      if (this.volley % 5 === 0) { S2.foes.push(duck(S2)); S2.sound('quack'); this.act('cheer', 60); return; }
      const n = (S2.hard ? 2 : 1) + (weak ? 1 : 0), order = [0, 1, 2].sort(() => Math.random() - 0.5).slice(0, n);
      for (const [k, i] of order.entries()) Object.assign(this.ports[i], { state: 'open', t: -k * 26 });
      this.act('aim', 90);
    },
    load(S2, q) {
      const slow = S2.hard ? 74 : 104;
      if (q.t === 1) S2.sound('door');
      if (q.t === 24) q.state = 'load';
      if (q.t === slow - 26) S2.sound('alert');
      if (q.t < slow) return;
      q.state = 'shut';
      S2.sound('launch');
      S2.shake(3);
      const [x, h, z] = this.port(q.lane, S2);
      S2.burst(x, h, z, 12, '#d8d0e8');
      S2.coals.push(roller(S2, q.lane));
    },
    /** Things over the stern: urchins in two lanes, or a boom across all three. */
    drop(S2) {
      this.act('cheer', 80);
      S2.sound('laugh2');
      const boom = Math.random() < 0.5, free = Math.floor(Math.random() * 3);
      for (let i = 0; i < 3; i++) if (boom || i !== free) S2.items.push(place(boom ? 'c' : 'm', i, S2.far + this.z - 20, { h: 60, falls: 26, drop: 2.6 }));
    },
    /** One snowball into an open port, or a giant one anywhere. */
    struck(S2, big, q) {
      if (this.out || this.z > this.hold + 60) return;
      const n = big ? 3 : 1;
      if (!big && (!q || q.state === 'shut')) { S2.sound('clunk'); return; }
      this.left = Math.max(0, this.left - n);
      this.flat = 10;
      S2.sound('stomp');
      S2.sound('crack');
      S2.shake(4);
      for (const w of big ? this.ports : [q]) { if (w.state !== 'shut') { const [x, h, z] = this.port(w.lane, S2); S2.burst(x, h, z, 18); } w.state = 'shut'; w.t = 0; }
      this.act('out', 40);
      S2.reward({ mid: () => this.head(S2) }, n * 2);
      if (this.left) return;
      this.out = 1;
      for (const f of S2.foes) if (f !== this && !f.out) f.struck(S2, true);
      S2.coals.length = 0;
      S2.run('beaten');
    },
    head(S2) { return S2.view.at(this.x, 210, this.z); },
    mid(S2) { return [...S2.view.at(this.x, 90, this.z), 60]; },
    beaten(S2) {
      const n = ++this.out;
      this.pose = 'out';
      if (n % 9 === 0 && n < 170) { S2.burst(this.x + (Math.random() - 0.5) * 260, 40 + Math.random() * 180, this.z, 16); S2.sound(n % 27 ? 'stomp' : 'crack'); S2.shake(4); }
      if (n > 130) { this.z -= 3.4 * Math.min(1, (n - 130) / 60); this.x += (430 - this.x) * 0.018; }
      if (this.z < -300) this.gone = true;
    },
    draw(g, S2) {
      const { art } = S2, [X, Y, s] = S2.view.at(this.x, Math.sin(this.age * 0.04) * 3, this.z), k = s * K, tilt = this.out ? Math.min(0.09, this.out * 0.0006) * Math.sin(this.out * 0.05) + 0.03 : Math.sin(this.age * 0.02) * 0.008;
      if (s < 0.1) return;
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.8;
      for (let i = 0; i < 5; i++) { const w = 128 * k * (1 + 0.06 * Math.sin(this.age * 0.17 + i * 2)); g.fillRect(Math.round(X - w), Math.round(Y - 1 + i * 4 * s), Math.round(w * 2), Math.max(1, Math.round(2 * s))); }
      g.globalAlpha = 1;
      g.save();
      g.translate(Math.round(X), Math.round(Y));
      if (Math.abs(tilt) > 0.012) g.rotate(tilt);
      stamp(g, art.galleon[this.out > 40 ? 1 : 0], 0, (SHIP.h - SHIP.foot) * k, k);
      const list = art.chief[this.pose] ?? art.chief.idle;
      stamp(g, list[Math.floor(this.age / 9) % list.length], SHIP.deck[0] * k, (SHIP.deck[1] + 10) * k, k);
      for (const q of this.ports) { const i = q.state === 'shut' ? 0 : q.t < 10 ? 1 : q.state === 'open' ? 2 : q.t % 10 < 5 ? 3 : 2, [px, py] = SHIP.ports[q.lane]; stamp(g, art.ports[i], px * k, (py - 1) * k, k, 0.5, 0.5); }
      g.restore();
      for (const q of this.ports) if (q.state === 'load') { const [x, h, z] = this.port(q.lane, S2), [u, v] = S2.view.at(x, h, z); glow(g, u, v, 24, 0xff6030, 0.5 + 0.4 * Math.sin(q.t * 0.4)); }
    },
  };
}
/** Open gun ports, as things to aim at. */
export const openings = (S) => { const b = S.boss; return !b || b.out || b.z > b.hold + 60 ? [] : b.ports.filter((q) => q.state !== 'shut' && q.t > 4).map((q) => ({ foe: true, port: q, lane: q.lane, z: b.z, x: laneX(q.lane), age: q.t, mid: () => { const [x, h, z] = b.port(q.lane, S); return [...S.view.at(x, h, z), 34]; }, struck: (S2, big) => b.struck(S2, big, q), get out() { return q.state === 'shut'; } })); };
export { near, tr };
