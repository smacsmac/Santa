// Objects of the level: pick-ups, crates, platforms, switches and hazards.
// Each has update(S) and draw(g, S); `gone` removes it, `key` is its place from
// back to front. S.p is the hero nearest to whatever is being updated; `cut` is
// what happens when a sabre goes through it.
import { sprite, turned, spot } from './draw.js';
import { glow } from '../core/fx.js';
import { slab } from '../art/props.js';
import { tr } from '../core/lang.js';
import { TURBO, LANE } from './player.js';

const near = (p, e, rx, up = 62, down = 10) => Math.abs(p.x - e.x) < rx && p.z - down < e.z && p.z + up > e.z;
const TAU = Math.PI * 2;

/** Striped peppermint; 50 of them mend a heart. */
export const candy = (x, z) => ({
  kind: 'candy', x, y: LANE, z, key: LANE,
  update(S) { if (near(S.p, this, 20)) { this.gone = true; S.candy(1); S.twinkle(this.x, this.y - this.z - 8); S.sound('candy'); } },
  draw(g, S) { const f = S.art.props.candy; spot(g, this.x, this.y, 10, 0.18); sprite(g, f[Math.floor(S.t / 6 + this.x * 0.02) % 6], this.x, this.y - this.z + Math.sin(S.t * 0.06 + this.x * 0.03) * 1.5); },
});
/** Hot cocoa: a few seconds of flying without limits. */
export const cocoa = (x, z) => ({
  kind: 'cocoa', x, y: LANE, z, key: LANE,
  update(S) {
    if (this.wait) { this.wait--; return; }
    if (near(S.p, this, 24, 66, 16)) { S.p.fuel = 100; S.p.turbo = TURBO; S.sound('fuel'); S.pop(tr('TURBO!'), this.x, this.y - this.z - 24); S.twinkle(this.x, this.y - this.z - 12); this.wait = 420; }
  },
  draw(g, S) { if (this.wait) return; const Y = this.y - this.z + Math.sin(S.t * 0.07) * 2; spot(g, this.x, this.y, 16, 0.2); glow(g, this.x, Y - 12, 24, 0xffa040, 0.35 + 0.1 * Math.sin(S.t * 0.1)); sprite(g, S.art.props.cocoa[Math.floor(S.t / 9) % 4], this.x, Y); },
});
export const fruit = (x, z, kind, vx = 0) => ({
  kind: 'fruit', x, y: LANE, z, vx, vz: 4.6, key: LANE + 1, age: 0,
  update(S) {
    this.age++;
    this.x += this.vx;
    this.vz -= 0.3;
    this.z += this.vz;
    if (this.z < 0 && !S.pitAt(this.x)) { this.z = 0; this.vz = this.vz < -2 ? -this.vz * 0.45 : 0; this.vx *= 0.6; }
    if (this.age > 22 && near(S.p, this, 24)) { this.gone = true; S.heal(this.x, this.y - this.z - 18); }
  },
  draw(g, S) { spot(g, this.x, this.y, 18, 0.35); glow(g, this.x, this.y - this.z - 10, 22, 0xffe080, 0.3); sprite(g, S.art.props.fruit[kind], this.x, this.y - this.z); },
});
/** Wooden crate: land on it, or roll into it, to break it open. */
export const crate = (x, z = 0, inside = 'fruit') => ({
  kind: 'crate', x, y: LANE, z, key: LANE, block: true, half: 20, high: 36,
  cut(S) { this.smash(S); },
  smash(S) {
    this.gone = true;
    S.sound('crack');
    for (let i = 0; i < 9; i++) S.bit(S.art.props.plank[i % 3], this.x + (Math.random() - 0.5) * 30, this.y - this.z - 14 - Math.random() * 20, (Math.random() - 0.5) * 5, -2 - Math.random() * 3.4, i);
    S.puff(this.x, this.y - this.z - 14, 6);
    if (inside === 'fruit') S.add(fruit(this.x, this.z + 8, Math.floor(this.x / 7) % 4, 0.5));
    else { S.candy(5); S.sound('candy'); for (let i = 0; i < 5; i++) S.bit(S.art.props.candy[i % 6], this.x, this.y - this.z - 20, (i - 2) * 1.1, -4 - Math.random() * 2, i); }
  },
  update(S) {
    const p = S.p;
    if (p.vz < 0 && Math.abs(p.x - this.x) < 28 && p.z < this.z + 38 && p.z > this.z + 16) { p.bounce(5.4); this.smash(S); return; }
    if (p.roll && Math.abs(p.x + p.way * 6 - this.x) < 36 && Math.abs(p.z - this.z) < 24) { S.shake(3); this.smash(S); }
  },
  draw(g, S) { spot(g, this.x, this.y - this.z - 1, 46, 0.4); sprite(g, S.art.props.crate[0], this.x, this.y - this.z + 6); },
});

/** Platform; `move` = { x, z, period, phase } makes it travel. */
export const platform = (kind, x, w, z, move, y = LANE - 16) => ({
  kind: 'platform', x, x0: x, w, z, z0: z, y, move, dx: 0, key: y, // sorted by its back edge: walkers underneath pass in front and stay visible
  update(S) {
    if (move) {
      const a = Math.sin((S.t / move.period + (move.phase ?? 0)) * TAU), nx = this.x0 + (move.x ?? 0) * a;
      this.dx = nx - this.x;
      this.x = nx;
      this.z = this.z0 + (move.z ?? 0) * a;
    }
  },
  draw(g, S) {
    const img = slab(kind, w), X = Math.round(this.x), Y = Math.round(this.y - this.z);
    if (!S.pitAt(this.x + w / 2)) { g.globalAlpha = 0.22; g.fillStyle = '#04040c'; g.fillRect(X + 4, this.y + 4, w - 8, 18); g.globalAlpha = 1; }
    if (kind === 'girder') { g.fillStyle = '#2c3040'; for (const q of [14, w - 16]) g.fillRect(X + q, 0, 2, Y + 4); } // hangs on chains
    else if (kind === 'ledge' || kind === 'stone') { for (const q of [12, w - 24]) { g.fillStyle = kind === 'stone' ? '#2c2418' : '#1c2440'; g.fillRect(X + q, Y + 34, 12, this.z + 2); g.fillStyle = kind === 'stone' ? '#6c5c38' : '#34406c'; g.fillRect(X + q + 2, Y + 34, 5, this.z); } } else if (kind === 'float') { glow(g, X + w / 2, Y + 44, 34, 0x40e8d0, 0.3 + 0.1 * Math.sin(S.t * 0.08)); } else { g.fillStyle = '#4c2e1c'; for (const q of [8, w - 14]) { g.fillRect(X + q, Y + 30, 6, this.z + 40); } g.fillStyle = '#a87848'; for (const q of [9, w - 13]) g.fillRect(X + q, Y + 30, 2, this.z + 36); }
    g.drawImage(img, X - 2, Y - 2);
  },
});
/** Star lamp: lights up when passed, and that is where Santa restarts. */
export const star = (id, x) => ({
  kind: 'star', id, x, y: 271, z: 0, key: 271,
  update(S) { if (!this.lit && S.lead.x > x - 6) { this.lit = true; if (S.checkpoint !== id) { S.reach(id); S.sound('star'); S.pop(tr('CHECKPOINT'), x, 190); for (let i = 0; i < 12; i++) S.twinkle(x + (Math.random() - 0.5) * 40, 232 + (Math.random() - 0.5) * 40); } } },
  draw(g, S) { spot(g, x, this.y, 22); if (this.lit) glow(g, x, this.y - 36, 46, 0xffc850, 0.55 + 0.12 * Math.sin(S.t * 0.08)); sprite(g, S.art.props.lantern[this.lit ? 1 : 0], x, this.y); },
});
/** A friend behind bars, and the button that lets them out. */
export const cage = (n, x, z = 0, y = 276) => ({
  kind: 'cage', n, x, y, z, key: y, lift: 0, state: 'shut', age: 0,
  update(S) {
    this.age++;
    if (this.state === 'open') {
      this.lift += 0.4 + this.lift * 0.05;
      if (this.age > 110) this.state = 'run';
    } else if (this.state === 'run') { this.x += 2.6; if (z && !S.support(this.x, 999, -999, this.z + 4)?.z) this.z = Math.max(0, this.z - 5); if (this.x > S.cam + 720) this.gone = true; }
  },
  free(S) { this.state = 'open'; this.age = 0; S.friend(n); S.say(this, tr('THANK YOU!'), 100); },
  head() { return { x: this.x, y: this.y - this.z - 52 }; },
  draw(g, S) {
    const e = S.art.elves[n], run = this.state === 'run', X = Math.round(this.x), Y = Math.round(this.y - this.z);
    spot(g, X, Y, 54, 0.35);
    const f = this.state === 'shut' ? e.idle[0] : run ? e.run[Math.floor(this.age / 5) % 6] : e.cheer[Math.floor(this.age / 6) % 4];
    sprite(g, f, X, Y + 2);
    if (!run && this.lift < 400) sprite(g, S.art.props.cage, X, Y + 8 - this.lift);
  },
});
export const button = (n, x, z = 0, y = LANE - 1) => ({
  kind: 'button', x, y, z, key: y - 14,
  update(S) {
    const p = S.p;
    if (this.on || Math.abs(p.x - x) > 22 || Math.abs(p.z - z) > 9) return;
    this.on = true;
    S.sound('door');
    S.things.find((t) => t.kind === 'cage' && t.n === n)?.free(S);
  },
  draw(g, S) { if (!this.on) glow(g, x, y - z - 8, 26, 0xff4040, 0.3 + 0.15 * Math.sin(S.t * 0.12)); sprite(g, S.art.props.button[this.on ? 1 : 0], x, y - z + 4); },
});
/** Beach umbrella: a trampoline. */
export const parasol = (x, y = LANE) => ({
  kind: 'parasol', x, y, z: 0, key: y - 8, squash: 0,
  update(S) {
    const p = S.p;
    if (this.squash) this.squash--;
    if (p.vz < 0 && Math.abs(p.x - x) < 46 && p.z < 82 && p.z > 58) { p.bounce(9.2); this.squash = 14; S.sound('boing'); }
  },
  draw(g, S) { if (!S.pitAt(x)) spot(g, x, y, 60, 0.35); sprite(g, S.art.props.parasol[this.squash > 5 ? 1 : 0], x, y + 4); },
});

// --- Hazards -----------------------------------------------------------------------------------------
/** Something loose overhead: it trembles, then falls. */
export const faller = (kind, x, top = 224) => ({
  kind, x, y: LANE, z: top, key: LANE, state: 0, age: 0, vz: 0, half: 8, high: 30,
  cut(S) { if (this.state) this.burst(S); },
  burst(S) {
    this.gone = true;
    if (S.pitAt(x) && this.z <= 0) return;
    S.sound('crack');
    for (let i = 0; i < 9; i++) S.fx.add({ kind: 'snow', x: x + (Math.random() - 0.5) * 14, y: this.y - Math.max(0, this.z) - 6, vx: (Math.random() - 0.5) * 3.4, vy: -1 - Math.random() * 2.4, r: 2 + (i % 2), life: 34 });
    if (kind === 'coconut') S.bit(S.art.props.coconut, x, this.y - Math.max(0, this.z) - 10, 1.4, -3.4, 0);
  },
  update(S) {
    const p = S.p;
    this.age++;
    if (this.state === 0 && p.x > x - 84 && p.x < x + 30) { this.state = 1; this.age = 0; }
    if (this.state === 1 && this.age > 42) this.state = 2;
    if (this.state !== 2) return;
    this.vz -= 0.3;
    this.z += this.vz;
    const hit = S.team.find((h) => !h.globe && Math.abs(h.x - x) < 17 && this.z < h.z + h.tall && this.z > h.z - 6);
    if (hit?.does.shield && hit.guard) { hit.blocks(S, x + hit.face); this.burst(S); return; } // held overhead just in time
    if (hit) S.hurt(x, hit);
    if (this.z <= 0) this.burst(S);
  },
  draw(g, S) {
    const j = this.state === 1 ? Math.round(Math.sin(this.age * 1.7) * 2) : 0;
    if (this.state) spot(g, x, this.y, 26, 0.2 + (0.3 * (top - this.z)) / top + (this.state === 1 ? 0.1 * Math.sin(this.age * 0.6) : 0));
    sprite(g, S.art.props[kind], x + j, this.y - this.z);
  },
});
/** Great candy press. Safe while it rises; watch the shadow. */
export const press = (x, period = 190, phase = 0) => ({
  kind: 'press', x, y: LANE + 18, z: 150, key: LANE + 22, pr: period, ph: phase,
  update(S) {
    const c = (S.t + phase) % period, was = this.z;
    this.shake = c > period - 92 && c < period - 52;
    this.z = c < 60 ? c * 2.5 : c < period - 52 ? 150 : c < period - 40 ? 150 - 150 * ((c - period + 52) / 12) ** 2 : 0;
    const falling = this.z < was - 1;
    for (const p of S.team) if (!p.globe && Math.abs(p.x - x) < 44) {
      if (falling && this.z < p.z + p.tall + 2 && this.z > p.z - 30) S.hurt(x, p);
      else if (this.z < p.z + p.tall + 2) { p.x = x + (p.x < x ? -44 : 44); p.vx = 0; }
    }
    if (was > 0 && this.z === 0 && Math.abs(x - S.cam - 320) < 380) { S.sound('slam'); S.shake(5); for (const d of [-1, 1]) for (let i = 0; i < 5; i++) S.fx.add({ kind: 'smoke', x: x + d * 34, y: this.y - 4, vx: d * (1 + Math.random() * 1.6), vy: -Math.random() * 0.6, r: 3, life: 30, a: 0.35, color: '#c0c8d8' }); }
  },
  draw(g, S) {
    const img = S.art.props.stamper, X = Math.round(x - 38 + (this.shake ? Math.sin(S.t * 1.6) * 1.6 : 0)), Y = Math.round(this.y - this.z - 216);
    g.globalAlpha = 0.18 + 0.3 * (1 - this.z / 150); g.fillStyle = '#04040c'; g.fillRect(x - 32, 276, 64, 50); g.globalAlpha = 1;
    if (this.shake && S.t % 8 < 4) { g.globalAlpha = 0.25; g.fillStyle = '#ff3030'; g.fillRect(x - 32, 276, 64, 50); g.globalAlpha = 1; }
    if (Y > 0) g.drawImage(img, 0, 0, 76, 160, X, Y - 160, 76, 160);
    g.drawImage(img, X, Y);
  },
});
/** The giant snowball. */
export const boulder = (x, stop) => ({
  kind: 'boulder', x, y: 302, z: 0, vz: 0, key: 300, a: 0,
  update(S) {
    const p = S.lead, d = p.x - this.x;
    if (this.fall) {
      this.vz -= 0.4; this.z += this.vz; this.x += 1.2;
      if (this.z < -170 && !this.boom) { this.boom = true; S.sound('slam'); S.sound('splash'); S.shake(16); }
      if (this.z < -340) { this.gone = true; S.chaseOver(); }
      return;
    }
    const v = d > 640 ? 3.4 : 2 + Math.max(0, Math.min(1, (d - 150) / 190)) * 0.6;
    this.x += v;
    this.a += v / 66;
    S.shakeSoft = d < 420 ? 1 : 0;
    S.game.sound.loop('roll', Math.max(0, Math.min(1, 1.35 - d / 420)));
    if (S.t % 3 === 0) S.fx.add({ kind: 'snow', x: this.x - 40 + Math.random() * 60, y: 330, vx: -1 + Math.random() * 2, vy: -1.6 - Math.random() * 1.6, r: 2, life: 30 });
    for (const t of S.things) if (Math.abs(t.x - this.x) < 60 && !t.gone) { if (t.block || t.grate) t.smash(S); else if (t.foe && !t.out) S.knock(t, 3); }
    for (const h of S.team) if (!h.globe && Math.abs(h.x - this.x) < 58 && h.z < 118 && !h.inv) { S.hurt(this.x, h); if (h === p) this.x -= 230; }
    if (this.x > stop) { this.fall = true; S.game.sound.loop('roll', 0); }
  },
  draw(g, S) { if (!this.fall) spot(g, this.x, 318, 128, 0.45); const f = S.art.props.boulder; sprite(g, f[Math.floor((this.a / TAU) * 10) % 10], this.x, 330 - this.z); },
});
/** One bar of the cell door; ten in a row cross the floor. */
export const bar = (x, y, S) => ({
  kind: 'bar', x: x + (y - 304) * 0.3, y, z: 0, key: y,
  update() { if (S.gate > 0 && this.z < 230) this.z += Math.min(2.4, S.gate * 0.04); },
  draw(g) {
    const X = Math.round(this.x), Y = Math.round(y - this.z), t = 34;
    for (const [c, dx, w] of [['#0a0c1c', -1, 6], ['#4c5c88', 0, 4], ['#a8bce0', 1, 1]]) { g.fillStyle = c; g.fillRect(X + dx, Math.min(t, Y - 1), w, Math.max(0, Y - t)); }
  },
});
const GRATES = { temple: ['#201408', '#a88038', '#ffe08c'], prison: ['#0a0c1c', '#4c5c88', '#a8bce0'], works: ['#3c0c18', '#f0ece4', '#ffffff'], bamboo: ['#2c200c', '#b08c38', '#ecd47c'] };
/**
 * Half-closed gate across the whole floor: too low to walk under, just right for a roll.
 * With a `period` it also slams shut and opens again. `top` is how high it reaches.
 */
export const grate = (x, theme = 'prison', period = 0, phase = 0, top = 999) => {
  const GAP = 31, G = {
    kind: 'grate', grate: true, x, y: 304, z: GAP, key: 0, top, slip: phase,
    at: (y) => x + (y - 304) * 0.3,
    smash(S) { this.gone = true; S.sound('crack'); S.shake(6); for (let i = 0; i < 9; i++) S.bit(S.art.props.plank[i % 3], x + (Math.random() - 0.5) * 30, 300 - Math.random() * 120, 1 + Math.random() * 4, -2 - Math.random() * 3, i); },
    update(S) {
      if (!period) return;
      const was = this.z;
      if (this.z >= 27 && S.team.some((p) => p.roll && Math.abs(p.x - x) < 60)) { this.slip--; return; } // never on top of anyone
      const c = (((S.t + this.slip) % period) + period) % period, shut = period * 0.64;
      this.z = c < shut ? GAP : c < shut + 9 ? GAP * (1 - (c - shut) / 9) : c < period - 34 ? 0 : GAP * ((c - period + 34) / 34);
      this.shiver = c > shut - 26 && c < shut;
      if (was > 0 && this.z === 0 && Math.abs(x - S.cam - 320) < 330) { S.sound('land'); S.shake(2); }
    },
    draw() {},
  };
  const bars = Array.from({ length: 10 }, (_, i) => 264 + i * 8).map((y, i) => ({
    kind: 'bars', x: G.at(y), y, z: 0, key: y, update() { if (G.gone) this.gone = true; },
    draw(g, S) {
      const X = Math.round(this.x + (G.shiver ? Math.sin(S.t * 1.7) : 0)), foot = Math.round(y - G.z), head = Math.max(theme === 'bamboo' ? 0 : 34, Math.round(y - top)), C = GRATES[theme], post = theme === 'bamboo' && (i === 0 || i === 9);
      g.globalAlpha = 0.34; g.fillStyle = '#04040c'; g.fillRect(X - 3, y - 2, 12, 7); g.globalAlpha = 1;
      const end = post ? y : foot, h = Math.max(0, end - head);
      for (const [c, dx, w] of [[C[0], -1, 6], [C[1], 0, 4], [C[2], 1, 1]]) { g.fillStyle = c; g.fillRect(X + dx, head, w, h); }
      if (theme === 'works') { g.fillStyle = '#e03048'; for (let q = foot - 10; q > head; q -= 12) { g.fillRect(X, q, 2, 6); g.fillRect(X + 2, q - 2, 2, 6); } } else if (theme === 'bamboo') { g.fillStyle = C[0]; for (let q = end - 14 - (i % 3) * 5; q > head; q -= 22) g.fillRect(X, q, 4, 1); }
      // Warning rail along the lower edge
      g.fillStyle = '#140c1c'; g.fillRect(X - 2, foot - 13, 8, 10); g.fillStyle = i % 2 ? '#f8c030' : '#282038'; g.fillRect(X - 1, foot - 12, 7, 8); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(X - 1, foot - 12, 7, 1);
      if (theme === 'bamboo') { g.fillStyle = C[0]; g.fillRect(X - 2, head + 6, 8, 6); g.fillStyle = C[1]; g.fillRect(X - 1, head + 7, 7, 4); }
    },
  }));
  return [G, ...bars];
};
/** Sprites that only decorate: palms, hut, boat. */
export const decor = (x, y, paint, key = y) => ({ kind: 'decor', x, y, z: 0, key, update() {}, draw(g, S) { paint(g, S, x, y); } });
