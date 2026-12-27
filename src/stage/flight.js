// Out of the window and over the island: Santa flies freely, the world scrolls.
import { sprite, turned } from './draw.js';
import { glow, Particles } from '../core/fx.js';
import { tile } from './scenery.js';
import { SANTA } from '../art/santa.js';
import { tr } from '../core/lang.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WATER = 312;
function* rest(n) { for (let i = 0; i < n; i++) yield; }

export class Flight {
  constructor(S) {
    this.S = S;
    this.t = 0;
    this.p = { x: 120, y: 150, vx: 3, vy: -1, inv: 90, spin: 0, cool: 0, face: 1 };
    this.list = [];
    this.fx = new Particles();
    this.canopy = 1; // 1: over the jungle, 0: over open water
    this.over = 1;
    this.course = this.plan();
  }
  add(o) { this.list.push({ t: 0, vx: -3.2, vy: 0, ...o }); }
  // --- What comes, and when ---
  *plan() {
    const { S } = this, sweets = (n, y, amp, gap = 9, f = 0.45) => (function* (F) { for (let i = 0; i < n; i++) { F.add({ kind: 'candy', x: 670, y: y + Math.sin(i * f) * amp }); yield* rest(gap); } }(this));
    const bird = (y, o = {}) => this.add({ kind: 'bird', x: 690, y, y0: y, amp: 0, vx: -4, ...o }), cup = (y) => this.add({ kind: 'cocoa', x: 670, y });
    const palm = (i, y) => this.add({ kind: 'palm', x: 760, y, i }), balloon = (x, vy = -0.75) => this.add({ kind: 'balloon', x, y: 400, vx: -1.9, vy });
    const fish = (x, h = 8.4) => this.add({ kind: 'fish', x, y: 330, vx: -2.4, vy: -h, g: 0.17 });
    S.say(this, tr('WHAT? IT IS SUMMER HERE!'), 130);
    yield* rest(110);
    S.hint(S.how('soar'), 150);
    S.hint(S.how('roll'), 170);
    yield* sweets(12, 150, 50);
    // Over the palms
    palm(1, 215); yield* rest(75);
    bird(120); yield* rest(50);
    palm(0, 190); yield* rest(70);
    palm(2, 160); yield* sweets(5, 90, 0);
    yield* rest(40);
    cup(150);
    for (const y of [90, 160, 230]) bird(y);
    yield* rest(90);
    palm(1, 170); bird(80, { amp: 24 }); yield* rest(85);
    palm(0, 230); yield* sweets(8, 170, 40);
    balloon(560); yield* rest(50); balloon(640); yield* rest(40);
    palm(2, 150); bird(250); yield* rest(100);
    cup(200);
    // The jungle falls away: open sea
    this.over = 0;
    yield* sweets(10, 200, 60);
    for (let i = 0; i < 4; i++) { fish(500 + (i % 2) * 90); yield* rest(38); }
    bird(130, { amp: 55 }); yield* rest(60); bird(200, { amp: 55 }); yield* rest(70);
    for (const [x, y] of [[0, 170], [44, 130], [44, 210], [88, 90], [88, 250]]) bird(y, { x: 690 + x });
    yield* rest(130);
    cup(120);
    for (let i = 0; i < 3; i++) { balloon(470 + i * 90, -0.9); yield* rest(24); }
    yield* sweets(12, 160, 75, 8, 0.55);
    for (let i = 0; i < 6; i++) { fish(620 - i * 50, 8 + (i % 3)); if (i % 2) bird(100 + i * 18, { amp: 16 }); yield* rest(40); }
    yield* rest(40);
    cup(180);
    for (let i = 0; i < 8; i++) { bird(170 + Math.sin(i * 0.8) * 95, { amp: 8 }); yield* rest(34); }
    this.over = 1;
    yield* rest(60);
    palm(2, 180); balloon(600); yield* rest(80);
    palm(0, 150); yield* sweets(10, 80, 14);
    palm(1, 200); bird(130, { amp: 40 }); yield* rest(90);
    this.landing = 1;
    S.shout = null;
    yield* rest(200);
  }
  update(c) {
    const { S, p } = this, t = ++this.t;
    this.fx.update();
    this.canopy += clamp(this.over - this.canopy, -0.007, 0.007);
    if (!S.lost && this.course.next().done) { S.goto('beach'); return; }
    if (p.inv > 0) p.inv--;
    if (p.hurt > 0) p.hurt--;
    // No ground to rest on up here: the cups matter. An empty tank means sinking
    if (!this.landing) S.p.fuel = Math.max(0, S.p.fuel - 0.12);
    // Barrel roll: untouchable for half a second, and it knocks penguins away
    if (p.cool > 0) p.cool--;
    if (c.roll && !p.cool && !S.lost && !this.landing) { p.spin = 30; p.cool = 84; S.sound('tumble'); }
    if (p.spin > 0) p.spin--;
    const dry = S.p.fuel <= 0, up = c.jump ? -1 : c.y ?? 0;
    p.vx += clamp((c.x ?? 0) * 3 - p.vx, -0.3, 0.3);
    p.vy += clamp((dry ? Math.max(0.6, up) : up) * 2.9 + (S.lost ? 3 : 0) - p.vy, -0.3, 0.3);
    if (this.landing) { p.vy += 0.4; if (t % 9 < 4) S.puffAt(this.fx, p.x - 26, p.y, 2); if (this.landing++ === 1) S.sound('jet'); }
    p.x = clamp(p.x + p.vx, 50, 560);
    p.y = Math.max(46, p.y + p.vy);
    const floor = this.landing || S.lost ? 460 : WATER - 14;
    if (p.y > floor) { p.y = floor; if (!this.landing && !S.lost) { p.vy = -6; S.sound('splash'); for (let i = 0; i < 16; i++) this.fx.add({ kind: 'snow', x: p.x + (Math.random() - 0.5) * 40, y: WATER, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, r: 2, life: 40 }); if (dry) { S.p.fuel = 45; this.hit(true); } } }
    const power = dry ? 0 : 0.75 + (c.x > 0 ? 0.2 : 0);
    if (power && t % 2 === 0) this.fx.jet(p.x - 12, p.y - 5, -1.5, 0.55, power);
    S.game.sound.loop('burn', S.lost || dry ? 0 : 0.35 + 0.25 * Math.max(0, c.x ?? 0));

    for (const o of this.list) {
      o.t++;
      if (o.g) o.vy += o.g;
      o.x += o.vx;
      o.y = o.amp ? o.y0 + Math.sin(o.t * 0.055) * o.amp : o.y + o.vy;
      if (o.out) { o.vy += 0.3; continue; }
      const dx = o.x - p.x, dy = o.y - p.y;
      if (o.kind === 'candy') { if (Math.hypot(dx, dy) < 30) { o.gone = true; S.candy(1); S.sound('candy'); this.fx.add({ kind: 'spark', x: o.x, y: o.y, vy: -1, life: 20, r: 1 }); } } else if (o.kind === 'cocoa') { if (Math.hypot(dx, dy) < 34) { o.gone = true; S.p.fuel = 100; S.sound('fuel'); } } else if (o.kind === 'palm') { if (Math.hypot(dx, dy * 1.3) < 36 || (Math.abs(dx) < 12 && dy < 0)) this.hit(); } else {
        const by = o.kind === 'balloon' ? dy - 4 : dy, r = o.kind === 'fish' ? 20 : 24;
        if (Math.abs(dx) < r && Math.abs(by) < r + (o.kind === 'balloon' ? 18 : 0)) {
          // Dropping onto someone works in the air too
          if (p.spin && !S.lost) { o.out = true; o.vy = -4; o.vx = 3; S.sound('stomp'); S.candy(2); } else if (p.vy > 1.4 && by > 9 && !S.lost) { o.out = true; o.vy = -2; o.vx = 1; p.vy = -4; S.sound('stomp'); S.candy(2); } else this.hit();
        }
      }
    }
    this.list = this.list.filter((o) => !o.gone && o.x > -120 && o.y < 520 && o.y > -160);
  }
  hit(always) {
    const { S, p } = this;
    if (((p.inv > 0 || p.spin > 0) && !always) || S.lost || this.landing) return;
    p.inv = 110;
    p.hurt = 26;
    p.vy = -2.6;
    S.lose();
  }
  head() { return { x: this.p.x + 24, y: this.p.y - 44 }; }
  draw(g) {
    const { S, p, t } = this, { art } = S, k = 1 - this.canopy;
    g.drawImage(art.daySky, 0, 0);
    tile(g, art.puffs, t * 0.35, 40);
    tile(g, art.isles, t * 0.7, 95);
    tile(g, art.sea, t * 1.6, 212);
    if (t < 420) { const s = Math.min(1, 1.05 - t * 0.0006); g.globalAlpha = 1; g.drawImage(art.fortress, Math.round(-70 - t * 1.05), Math.round(100 + k * 160), 360 * s, 260 * s); }
    tile(g, art.nearPuffs, t * 2.1, 6);
    if (this.canopy > 0.01) { tile(g, art.jungleFar, t * 2.2, 214 + k * 160); tile(g, art.jungleNear, t * 3.2, 262 + k * 130); }
    for (let i = 0; i < 9; i++) { const x = 640 - ((t * 5 + i * 97) % 760), y = 40 + ((i * 53) % 240); g.globalAlpha = 0.22; g.fillStyle = '#ffffff'; g.fillRect(x, y, 26, 1); }
    g.globalAlpha = 1;
    for (const o of this.list) {
      if (o.kind === 'candy') sprite(g, art.props.candy[Math.floor(o.t / 6) % 6], o.x, o.y + 9);
      else if (o.kind === 'cocoa') { glow(g, o.x, o.y, 30, 0xffa040, 0.45); sprite(g, art.props.cocoa[Math.floor(o.t / 9) % 4], o.x, o.y + 15); } else if (o.kind === 'palm') { const q = art.palms[o.i]; g.drawImage(q.canvas, Math.round(o.x - q.ax), Math.round(o.y - 62)); for (let y = Math.round(o.y - 62) + q.canvas.height - 6; y < 360; y += 27) g.drawImage(q.canvas, q.ax - 12, q.canvas.height - 33, 24, 27, Math.round(o.x) - 12, y, 24, 27); } else if (o.kind === 'bird') { const f = art.flyer; if (o.out) turned(g, f.dizzy[Math.floor(o.t / 5) % 4], o.x, o.y, o.t * 0.2); else sprite(g, f.fly[Math.floor(o.t / 3) % 4], o.x, o.y + 27, true); } else if (o.kind === 'fish') turned(g, art.fish.walk[Math.floor(o.t / 5) % 2], o.x, o.y, clamp(o.vy * 0.14, -1.2, 1.2)); else if (o.kind === 'balloon') { sprite(g, art.props.balloon, o.x, o.y + 14); if (o.out) turned(g, art.guard.dizzy[0], o.x, o.y + 34, o.t * 0.2); else sprite(g, art.guard.jump[0], o.x, o.y + 62, true); }
    }
    glow(g, p.x - 18, p.y - 2, 36, 0xff8030, 0.5);
    this.fx.draw(g);
    if (p.inv > 0 && !(p.hurt > 0) && t % 8 < 4) g.globalAlpha = 0.35;
    const set = art.santaJet, pose = p.hurt > 0 || S.lost ? set.hurt[0] : this.landing ? set.fall[1] : set.fly[Math.floor(t / 4) % 4];
    if (p.spin > 0) sprite(g, set.roll[Math.floor((30 - p.spin) * 0.55) % 8], p.x - 4, p.y + 16, false, SANTA.cx, SANTA.foot);
    else sprite(g, pose, p.x - 4, p.y + 40, false, SANTA.cx, SANTA.foot);
    g.globalAlpha = 1;
  }
}
