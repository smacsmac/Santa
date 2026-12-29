// The heroes' boat: three lanes, a jetpack for an outboard motor, and two sailors.
import { laneX, LANE, BOW } from './view.js';
import { HULL, BACK, MOUNT, LEANS, AIMS } from '../art/crew.js';
import { FLAMES } from '../art/santa.js';
import { glow } from '../core/fx.js';
import { sprite } from '../stage/draw.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LIFTOFF = 3.2, PULL = 0.17, HOLD = 13, RUSH = 240;

export class Boat {
  constructor(S) {
    Object.assign(this, { lane: 1, x: 0, vx: 0, h: 0, vh: 0, boost: 0, inv: 0, sore: 0, hearts: S.full, ache: 0, burn: 0, hop: 0, want: 0, lean: 0, cheer: 0, side: 1, kick: 0, t: 0, high: false, spin: 1 });
  }
  /** One lane over; a second press while still turning counts too. */
  steer(S, d) {
    const to = clamp(this.lane + d, 0, 2);
    if (to === this.lane) { this.vx += d * 2.4; return; }
    this.lane = to;
    S.sound('swish');
    for (let i = 0; i < 7; i++) S.bit3(this.x - d * 34, 2, -20 + Math.random() * 60, { vx: -d * (1 + Math.random() * 2.4), vh: 1 + Math.random() * 2, vz: 0, r: 3, color: '#ffffff', life: 24 });
  }
  jump(S) {
    if (this.h > 0) return false;
    this.vh = LIFTOFF; this.h = 0.1; this.hop = HOLD; this.want = 0; this.high = false;
    S.sound('jump'); S.sound('puff');
    this.spray(S, 14);
    return true;
  }
  launch(S) { this.vh = 5.5; this.h = 1; this.hop = 0; this.high = true; S.sound('boing'); S.sound('fuel'); S.pop('WHEE!'); this.spray(S, 18); }
  /** Up on the back of a wave: higher for whoever helps. */
  surf(S) { this.vh = Math.max(this.vh, 2.7); this.h = Math.max(this.h, 0.5); this.hop = 0; this.high = false; S.sound('surge'); S.view.dip = -4; this.spray(S, 12); }
  spray(S, n) { for (let i = 0; i < n; i++) S.bit3(this.x + (Math.random() - 0.5) * 80, 1, -46 + Math.random() * 90, { vx: (Math.random() - 0.5) * 5, vh: 1 + Math.random() * 3, vz: 0, r: 2 + Math.random() * 3, color: i % 3 ? '#ffffff' : '#b8ecf8', life: 30 }); }
  update(S, ctl) {
    this.t++;
    if (ctl.left) this.steer(S, -1);
    if (ctl.right) this.steer(S, 1);
    if (ctl.press) this.want = 9; else if (this.want) this.want--;
    if (this.want && this.sore < 12) this.jump(S);
    const to = laneX(this.lane), pull = clamp((to - this.x) * 0.2, -11, 11);
    this.vx += (pull - this.vx) * 0.42;
    this.x += this.vx;
    this.lean += (clamp(this.vx / 7.5, -1, 1) - this.lean) * 0.3;
    this.burn = 0;
    if (this.h > 0 || this.vh > 0) {
      if (this.hop > 0) { this.hop--; if (ctl.jump) { this.vh = LIFTOFF; this.burn = 1; } else { this.hop = 0; this.vh -= PULL; } } else this.vh -= PULL;
      this.h += this.vh;
      if (this.h <= 0) { this.h = this.vh = 0; S.sound('splash'); this.spray(S, 20); this.high = false; S.view.dip = 3; }
    }
    if (this.boost > 0) { this.boost--; if (S.t % 2 === 0) S.bit3(this.x + (Math.random() - 0.5) * 24, 12, -70, { vx: (Math.random() - 0.5) * 2, vh: Math.random(), vz: -2, r: 4, color: ['#ffe060', '#ff9030', '#ffffff'][S.t % 3], life: 18 }); if (!this.boost) S.sound('door'); }
    for (const k of ['inv', 'sore', 'ache', 'cheer', 'kick']) if (this[k] > 0) this[k]--;
    // Wake
    if (this.h < 2) for (const d of [-1, 1]) if ((S.t + d) % 2) S.bit3(this.x + d * (36 + Math.random() * 6), 1, 20 - Math.random() * 60, { vx: d * (0.8 + Math.random() * 0.9), vh: 0.5 + Math.random() * 0.8, vz: 0, r: 2 + Math.random() * 2.4, color: '#ffffff', life: 26 });
  }
  /** Bottom centre of the boat on the screen. */
  at(S) { const [x, y, s] = S.view.at(this.x, this.h, 0); return [Math.round(x + (this.sore ? Math.sin(this.sore * 0.9) * this.sore * 0.12 : 0)), Math.round(y + (this.h > 1 ? 0 : Math.sin(S.t * 0.07) * 1.6)), s]; }
  get frame() { return clamp(Math.round(((this.lean + 1) / 2) * (LEANS - 1)), 0, LEANS - 1); }
  muzzle(S) { const [x, y] = this.at(S), m = S.art.hull[this.frame], L = S.art.launcher[0][S.gun.turn]; return [x + m.mount[0] * this.side + L.x, y + m.mount[1] + L.y]; }
  draw(g, S) {
    if (this.spin === 1) { this.paint(g, S); return; }
    const [x] = this.at(S);
    g.save(); g.translate(x, 0); g.scale(Math.max(0.03, this.spin), 1); g.translate(-x, 0);
    this.paint(g, S);
    g.restore();
  }
  paint(g, S) {
    const { art } = S, [x, y] = this.at(S), f = this.frame, H = art.hull[f], [one, two] = S.heroes, gun = S.gun, t = S.t;
    const [, wy] = S.view.at(this.x, 0, 0);
    if (this.h > 2) { g.globalAlpha = 0.3 - this.h * 0.0016; g.fillStyle = '#081038'; g.beginPath(); g.ellipse(x, wy + 4, 46 - this.h * 0.14, 17 - this.h * 0.06, 0, 0, 7); g.fill(); g.globalAlpha = 1; } else this.froth(g, S, x, y);
    if (this.inv && this.inv % 8 < 3 && !S.script) return;
    g.drawImage(H.canvas, x - HULL.cx, y - HULL.cy);
    // The gunner steps to whichever side leaves the launcher a free view
    const wantSide = gun.turn < AIMS / 2 - 1 ? -1 : gun.turn > AIMS / 2 ? 1 : Math.sign(this.side) || 1;
    this.side += clamp(wantSide - this.side, -0.14, 0.14);
    const pose = (kind, name) => { const list = art.crew[kind][name]; return list[Math.floor(t / 9) % list.length]; }, hurt = this.sore > 6, up = this.h > 6;
    const back = this.kick > 0 ? 1 : 0, L = art.launcher[back][gun.turn], mx = x + Math.round(H.mount[0] * this.side), my = y + H.mount[1];
    const gx = x + Math.round(H.gun[0] * this.side), gy = y + H.gun[1] + back * 2;
    const crew = () => sprite(g, pose(two, hurt ? 'ouch' : this.cheer ? 'cheer' : back ? 'kick' : up ? 'air' : 'gun'), gx, gy, this.side < 0, BACK.cx, BACK.foot);
    if (this.side > 0 !== gun.turn < 3) { g.drawImage(L.canvas, mx - MOUNT.x, my - MOUNT.y); crew(); } else { crew(); g.drawImage(L.canvas, mx - MOUNT.x, my - MOUNT.y); }
    if (gun.ready) glow(g, mx + L.x, my + L.y, 26, 0x90e0ff, 0.6 + 0.3 * Math.sin(t * 0.2));
    const hx = x + H.helm[0], hy = y + H.helm[1];
    g.drawImage(art.wheel[Math.abs(Math.round(this.lean * 8 + 40)) % 5], hx - 26, hy - 46);
    g.drawImage(pose(one, hurt ? 'ouch' : this.cheer ? 'cheer' : up ? 'air' : this.lean < -0.3 ? 'left' : this.lean > 0.3 ? 'right' : 'helm'), hx - BACK.cx, hy - BACK.foot);
    // The motor
    const tx = x + H.tail[0], ty = y + H.tail[1], size = this.boost > 0 ? 3 : this.burn || this.vh > 2.4 ? 2 : up ? 0 : 1, fl = art.flames[size][clamp(2 + Math.round(this.lean * 2), 0, FLAMES.leans - 1)][Math.floor(t / 3) % 4];
    glow(g, tx, ty + 24, 30 + size * 10, 0xff8030, 0.5);
    g.drawImage(fl.canvas, tx - fl.x, ty + 20 - fl.y);
    g.drawImage(art.outboard[one], tx - 24, ty - 38);
  }
  /** White water around the hull. */
  froth(g, S, x, y) {
    const t = S.t, k = Math.min(1.5, S.speed / 9), l = this.lean * 9;
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 15; i++) {
      const u = i / 14, w = 27 + u * 20, yy = y - 36 + u * 68, a = 3 + 5 * (0.5 + 0.5 * Math.sin(i * 1.9 - t * 0.42)) * k;
      g.globalAlpha = 0.9;
      g.fillRect(Math.round(x - w - a + l * (1 - u)), Math.round(yy), Math.round(a + 5), 2 + (i & 1));
      g.fillRect(Math.round(x + w - 5 + l * (1 - u)), Math.round(yy), Math.round(a + 5), 2 + (i & 1));
    }
    for (let i = 0; i < 9; i++) { const u = (i * 0.111 + t * 0.021 * k) % 1, w = 16 + u * 26 + Math.sin(i * 5) * 5; g.globalAlpha = 0.85 * (1 - u); g.fillRect(Math.round(x - w + Math.sin(i * 7) * 8), Math.round(y + 24 + u * 46), Math.round(w * 2), 2); }
    g.globalAlpha = 1;
  }
}
export { LANE, BOW };
