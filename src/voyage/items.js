// What the boat meets on its way: things to dodge, to jump, to fly under, and to eat.
import { laneX } from './view.js';
import { comer as stamp } from './stamp.js';
import { glow } from '../core/fx.js';

// hi: how high the boat must be to clear it; lo: how low to pass beneath it; shot: a snowball breaks it
const KINDS = {
  i: { name: 'ice', hi: 17, deep: 26, solid: true, shot: true, foot: 12 }, c: { name: 'cane', hi: 12, deep: 18, solid: true, foot: 10 }, m: { name: 'mine', hi: 18, deep: 20, solid: true, shot: true, foot: 14, bob: 3 },
  B: { name: 'berg', hi: 999, deep: 30, solid: true, foot: 16 }, T: { name: 'tentacle', hi: 999, deep: 20, solid: true, shot: true, foot: 14 },
  g: { name: 'garland', lo: 37, hi: 130, deep: 14, solid: true, foot: 13 }, s: { name: 'gull', lo: 34, hi: 110, deep: 16, solid: true, shot: true, h: 40, foot: 12 },
  w: { name: 'swell', deep: 10, foot: 22 },
  r: { name: 'ramp', foot: 12, deep: 24 }, u: { name: 'cocoa', foot: 14, deep: 36, bob: 2 }, p: { name: 'gift', h: 44, shot: true, foot: 0, bob: 5 }, h: { name: 'heart', h: 10, foot: 0, bob: 4 }, o: { name: 'mint', h: 9, foot: 0, bob: 2 }, O: { name: 'treat', h: 10, foot: 0, bob: 4 },
};
const HALF = { ice: 50, cane: 52, mine: 44, berg: 48, tentacle: 42, garland: 52, gull: 46 };

export function item(c, lane, at, o = {}) {
  const k = KINDS[c];
  return { ...k, c, lane, x: laneX(lane), at, h: k.h ?? 0, t: Math.floor((at * 7 + lane * 13) % 97), pick: Math.floor(at / 150) % 3, size: 1, ...o, update, draw, mid, struck };
}
/** Mints that show the way over an obstacle. */
export const over = (lane, at, top = 38) => [-130, -50, 50, 130].map((d, i) => item('o', lane, at + d, { h: i % 3 ? top : top * 0.62 }));

const swing = (q) => (q.bob ? Math.sin(q.t * 0.07) * q.bob : 0);
function update(S) {
  this.t++;
  const b = S.boat, was = this.z ?? this.at - S.far;
  if (this.name === 'gull') this.at -= 2.2;
  if (this.falls) { this.falls--; this.h = Math.max(0, this.h - this.drop); this.at += S.speed * 0.4; }
  this.z = this.at - S.far;
  if (this.gone) return;
  if (this.z < (this.name === 'swell' ? -70 : -260)) { this.gone = true; return; }
  if (this.home) { // a present on its way down to the crew
    this.home++;
    const u = Math.min(1, this.home / 34);
    this.at = S.far + this.from[2] * (1 - u);
    this.x = this.from[0] + (b.x - this.from[0]) * u;
    this.h = this.from[1] + (b.h + 34 - this.from[1]) * u + Math.sin(u * Math.PI) * 50;
    if (u >= 1) { this.gone = true; S.unwrap(this); }
    return;
  }
  const small = this.name === 'mint' || this.name === 'treat' || this.name === 'heart';
  if (small && b.boost > 0 && this.z < 330 && this.z > -40) { this.x += (b.x - this.x) * 0.16; this.h += (b.h + 10 - this.h) * 0.16; } // sweets are drawn along at full speed
  const front = 44 + (this.deep ?? 16), back = -46 - (this.deep ?? 16) * 0.4;
  if (Math.min(was, this.z) > front || Math.max(was, this.z) < back) return;
  const dx = Math.abs(this.x - b.x);
  if (small) { if (dx < 60 && Math.abs(this.h - b.h - 8) < 34) { this.gone = true; S.eat(this); } return; }
  if (this.name === 'cocoa') { if (dx < 60 && b.h < 46) { this.gone = true; S.rush(this); } return; }
  if (this.name === 'swell') { if (b.h < 14 && this.z < 20 && !this.used) { this.used = true; b.surf(S); } return; }
  if (this.name === 'ramp') { if (dx < 50 && b.h < 8 && this.z < 24 && !this.used) { this.used = true; b.launch(S); } return; }
  if (!this.solid || dx > HALF[this.name]) return;
  if (this.lo !== undefined ? b.h > this.lo && b.h < this.hi : b.h < this.hi) {
    if (b.boost > 0) { this.smash(S); return; }
    if (b.inv <= 0) { this.smash(S, true); S.hurt(); }
  }
}
/** Broken by the boat or by a snowball. */
function smash(S, sore = false) {
  this.gone = true;
  S.sound(this.name === 'ice' || this.name === 'berg' ? 'glass' : this.name === 'mine' || this.name === 'gull' ? 'pop' : 'crack');
  const c = { ice: '#dff6ff', berg: '#dff6ff', cane: '#f04050', mine: '#8048a8', tentacle: '#e05890', garland: '#307c48', gull: '#ffffff' }[this.name];
  for (let i = 0; i < 16; i++) S.bit3(this.x + (Math.random() - 0.5) * 70, this.h + 8 + Math.random() * 30, this.z, { vx: (Math.random() - 0.5) * 5, vh: 1.5 + Math.random() * 3.4, vz: 3 + Math.random() * 6, r: 3 + Math.random() * 4, color: i % 3 ? c : '#ffffff', life: 46 });
  if (!sore) S.shake(2);
}
/** Where a snowball should go. */
function mid(S) { const tall = { berg: 60, tentacle: 74, gift: 62, gull: 20, mine: 26, ice: 20 }[this.name] ?? 14; return [...S.view.at(this.x, this.h + tall + swing(this), this.z), tall]; }
function struck(S) {
  if (this.name === 'gift') { this.home = 1; this.shot = false; this.from = [this.x, this.h + 20, this.z]; S.sound('pop'); S.count('gift'); return; }
  this.smash(S);
  S.reward(this, 2);
}
function draw(g, S) {
  const { art } = S, a = art[this.name], [X, Y, s] = S.view.at(this.x, 0, this.z), t = this.t;
  if (s < 0.09) return;
  let img = a[0];
  if (this.name === 'ice' || this.name === 'treat' || this.name === 'gift') img = a[this.pick]; else if (a.length > 1) img = a[Math.floor(t / (this.name === 'gull' ? 4 : 7)) % a.length];
  const up = (this.h + swing(this)) * s;
  if (this.h > 6) S.spot(g, X, Y, 34 * s, 0.26);
  if (this.name === 'cocoa' || this.name === 'heart') glow(g, X, Y - up - 28 * s, Math.max(8, Math.round(9 * s) * 6), this.name === 'heart' ? 0xff5070 : 0xffb040, 0.55 + 0.2 * Math.sin(t * 0.12));
  if (this.name === 'cocoa') for (let i = 0; i < 3; i++) { const [x2, y2, s2] = S.view.at(this.x, 0, this.z + 60 + ((i * 60 + t * 2) % 180)); g.globalAlpha = 0.7; S.chevron(g, x2, y2, 26 * s2, '#ffd860'); g.globalAlpha = 1; }
  if (this.home) { stamp(g, art.gift[this.pick], X, Y - up + 60 * s, s * 0.9); return; }
  const k = this.name === 'mint' || this.name === 'treat' || this.name === 'heart' ? 1.1 : 1;
  stamp(g, img, X, Y - up + this.foot * s, s * k * this.size);
}
item.smash = smash;
/** Every item can break. */
export const place = (...a) => Object.assign(item(...a), { smash });
