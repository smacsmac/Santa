// The heroes' boat from the side: it jumps on its jetpack, and under a dome of
// glass it dives like a submarine.
import { SIDE, DOME } from '../art/deck.js';
import { SANTA } from '../art/santa.js';
import { sprite } from '../stage/draw.js';
import { suit } from '../stage/heroes.js';
import { glow } from '../core/fx.js';
import { BX, DEEP, clamp } from './view.js';

// Hold the button and the jet carries the boat up, then lets it hang in the air for a while
const LIFTOFF = 3.3, PULL = 0.13, HOLD = 18, HANG = 60, SINK = 0.7;
/** How far the hull and the crew reach: bottom, top, top of the glass, half the length (for bumping, and for being stung). */
export const BODY = { low: -14, top: 80, dome: 118, long: 60, slim: 50 };

export class Raft {
  constructor(S) { Object.assign(this, { h: 0, vh: 0, hop: 0, hang: 0, want: 0, sub: 0, dome: 0, burn: 0, boost: 0, inv: 0, sore: 0, ache: 0, cheer: 0, hearts: S.full, lean: 0, leap: false, spin: 1, bed: null, roof: null, x: BX, ride: 0 }); }
  get dry() { return this.h > 0 || this.vh > 0; }
  jump(S) { this.vh = LIFTOFF; this.h = Math.max(this.h, 0) + 0.1; this.hop = HOLD; this.hang = HANG; this.want = 0; this.leap = false; S.sound('jump'); S.sound('puff'); S.spray(BX, 14); }
  /** From the nose of a whale. */
  launch(S) { this.vh = 8.6; this.h = 1; this.hop = 0; this.ride = 60; S.sound('boing'); S.sound('fuel'); S.sound('surge'); S.pop('WHEE!'); S.spray(BX, 30, 7); }
  update(S, ctl) {
    if (ctl.press) this.want = 9; else if (this.want) this.want--;
    if (ctl.dive) { if (this.h > -20) S.sound('dive'); this.sub = 30; this.hop = 0; } else if (this.sub) this.sub--;
    const down = ctl.down || this.sub > 0, on = this.bed !== null && this.h <= this.bed + 0.6;
    this.burn = 0;
    if (this.want && this.sore < 12) { if (on || (this.h >= -6 && this.vh <= 0.6 && this.h <= 1)) this.jump(S); else if (this.h < -6) { this.sub = 0; this.leap = true; this.vh = Math.max(this.vh, 2.6); } }
    if (this.h > 0 || (this.vh > 0 && this.h >= 0)) {
      if (this.hop > 0 && !down) { this.hop--; if (ctl.jump || this.hop > HOLD - 6) { this.vh = LIFTOFF; this.burn = 1; } else { this.hop = 0; this.vh -= PULL; } } else this.vh -= PULL * (down ? 2.6 : 1);
      if (this.vh < -SINK && ctl.jump && this.hang > 0 && !down && !this.ride) { this.hang--; this.vh = -SINK; this.burn = 1; }
      if (down && this.vh > 0 && !this.ride) this.vh *= 0.8;
      this.h += this.vh;
      if (this.h <= 0) { S.sound('splash'); S.spray(BX, 22); if (down) { this.h = -1; this.vh *= 0.6; this.sub = Math.max(this.sub, 12); } else { this.h = this.vh = 0; S.heave = 3; } }
    } else {
      if (down && this.vh <= 2.6) this.vh += (-5.6 - this.vh) * 0.16; else if (this.h < 0) this.vh = Math.min(4.6, this.vh + 0.24); else this.vh = 0;
      this.h += this.vh;
      if (this.h < DEEP) { this.h = DEEP; this.vh = Math.max(0, this.vh); }
      if (this.h >= 0 && this.vh > 0) { // up again: a leap for whoever wants one
        S.sound('splash'); S.spray(BX, this.vh > 3 ? 24 : 10);
        if (this.leap || ctl.jump) { this.h = 0.1; this.vh = 3.6; this.hop = 10; this.hang = HANG; this.leap = false; S.sound('puff'); } else if (this.vh > 3) { this.h = 0.1; this.vh = 1.5; this.hop = 0; } else this.h = this.vh = 0;
      }
    }
    // Ice overhead, or something solid underneath
    if (this.roof !== null && this.h > this.roof) { this.h += (this.roof - this.h) * 0.3; this.vh = Math.min(0, this.vh); if (S.t % 4 === 0) S.fizz(BX + 40 - Math.random() * 100, this.h + 84); }
    if (this.bed !== null && this.h < this.bed) { this.h = this.bed - this.h < 1 ? this.bed : this.h + (this.bed - this.h) * 0.4; this.vh = Math.max(0, this.vh); this.hop = Math.min(this.hop, 0); if (this.h > 0 && S.t % 2) S.bit(BX - 60 + Math.random() * 120, this.h - 12, { vx: -3, vh: 1 + Math.random(), r: 2, color: '#d8f4ff', life: 18 }); }
    if (this.ride) this.ride--;
    if (this.boost > 0 && !--this.boost) S.sound('door');
    for (const k of ['inv', 'sore', 'ache', 'cheer']) if (this[k] > 0) this[k]--;
    this.dome = clamp(this.dome + (this.h < -4 || (down && this.h < 4) ? 0.12 : -0.08), 0, 1);
    if (!this.inv) this.fresh = false; // no blinking while setting out
    this.lean += (clamp(this.h > 0 || this.h < -3 ? -this.vh * 0.045 : 0, -0.2, 0.2) - this.lean) * 0.16;
    // The jet leaves fire above the water and bubbles below
    const [x, y] = this.tail(S);
    if (this.h < -20) { if (S.t % 4 === 0) S.fizz(x - 8, this.h + 8, 2 + Math.random() * 3); } else if (S.t % (this.boost ? 1 : 3) === 0) S.fx.add({ kind: 'spark', x, y: y + (Math.random() - 0.5) * 6, vx: -2 - Math.random() * 2, vy: (Math.random() - 0.5), r: 1.4, life: 16 });
    if (this.h > -3 && this.h < 3) for (const d of [-1, 1]) if ((S.t + d) % 3 === 0) S.bit(d < 0 ? BX - 100 : BX + 88, 2, { vx: d < 0 ? -2 - Math.random() * 2 : 0.4 - Math.random() * 2, vh: 1 + Math.random() * 1.6, r: 2 + Math.random() * 2, life: 24 });
  }
  /** Middle of the boat at the waterline, on the screen. */
  at(S) { const float = clamp(1 - Math.abs(this.h) / 24, 0, 1); return [Math.round(this.x + (this.sore ? Math.sin(this.sore * 0.9) * this.sore * 0.12 : 0)), Math.round(S.y(this.h + float * S.wave(BX) * 0.8) + (this.h < -20 ? Math.sin(S.t * 0.05) * 1.5 : 0))]; }
  tail(S) { const [x, y] = this.at(S); return [x + SIDE.tail[0] - SIDE.cx, y + SIDE.tail[1] - SIDE.wl]; }
  draw(g, S) {
    if (this.inv && this.inv % 8 < 3 && !this.fresh && !S.script) return;
    const { art, t, heroes } = S, [x, y] = this.at(S), { side } = art, at = ([u, v]) => [u - SIDE.cx, v - SIDE.wl], hurt = this.sore > 6;
    g.save();
    g.translate(x, y);
    if (Math.abs(this.lean) > 0.012) g.rotate(this.lean);
    if (this.spin !== 1) g.scale(this.spin, 1);
    // The jet, blowing straight back
    const [tx, ty] = at(SIDE.tail), size = this.h < -20 ? 0 : this.boost > 0 ? 3 : this.burn ? 2 : this.h > 4 ? 0 : 1, fl = art.flames[size][2][Math.floor(t / 3) % 4];
    glow(g, tx - 14, ty, 30 + size * 10, 0xff8030, this.h < -20 ? 0.3 : 0.5);
    g.save(); g.translate(tx + 1, ty); g.rotate(Math.PI / 2); g.drawImage(fl.canvas, -fl.x, -fl.y); g.restore();
    g.drawImage(side.back, -SIDE.cx, -SIDE.wl);
    const one = suit(art, heroes[0]), pose = hurt ? 'hurt' : this.cheer ? 'cheer' : this.h > 10 ? (this.vh > 0 ? 'rise' : 'fall') : this.dome > 0.5 ? 'crouch' : 'idle', list = one[pose], [hx, hy] = at(SIDE.helm);
    if (S.mate) { const set = art[S.mate], p = set[this.cheer || this.h > 30 ? 'cheer' : 'idle'], [mx, my] = at(SIDE.mate); sprite(g, p[Math.floor(t / 9 + 3) % p.length], mx, my, false, SANTA.cx, SANTA.foot); }
    S.guard.draw(g, S, ...at(SIDE.guard));
    sprite(g, list[Math.floor(t / (pose === 'idle' ? 9 : 7)) % (pose === 'crouch' ? 1 : list.length)], hx, hy, false, SANTA.cx, SANTA.foot);
    const [wx, wy] = at(SIDE.wheel);
    g.drawImage(side.wheel[Math.floor(Math.abs(this.lean * 60 + t * 0.05)) % 6], wx - 12, wy - 42);
    g.drawImage(side.hull, -SIDE.cx, -SIDE.wl);
    if (this.dome > 0) { g.globalAlpha = this.dome; const k = 1 - (1 - this.dome) ** 2, h = Math.round(DOME.h * k); g.drawImage(side.dome, 2 - DOME.cx, 66 - SIDE.wl - Math.round(110 * k), DOME.w, h); g.globalAlpha = 1; }
    g.restore();
  }
  /** Coloured bulbs in the dark. */
  shine(g, S, a) { if (this.spin < 0.9) return; const [x, y] = this.at(S), c = Math.cos(this.lean), s = Math.sin(this.lean); for (const [i, [u, v]] of SIDE.bulbs.entries()) if ((S.t + i * 13) % 70 < 56) { const X = u - SIDE.cx, Y = v - SIDE.wl; glow(g, x + X * c - Y * s, y + X * s + Y * c, 13, [0xf04048, 0xf8d040, 0x48d870, 0x48a0f8][i % 4], a); } }
}
