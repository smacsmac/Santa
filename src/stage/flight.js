// Out of the window and over the island: the heroes fly freely, the world scrolls.
import { sprite, turned, exhaust } from './draw.js';
import { glow, Particles } from '../core/fx.js';
import { tile } from './scenery.js';
import { SANTA } from '../art/santa.js';
import { HEROES } from './player.js';
import { tr } from '../core/lang.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WATER = 312;
function* rest(n) { for (let i = 0; i < n; i++) yield; }

export class Flight {
  constructor(S) {
    this.S = S;
    this.t = 0;
    this.fliers = S.team.map((h, i) => ({ h, x: 120 - i * 50, y: 150 + i * 60, vx: 3, vy: -1, inv: 90, spin: 0, cool: 0, down: 0, throttle: 0.6, dry: false }));
    this.p = this.fliers[0]; // whoever the thing being updated is closest to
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
    S.hint(tr('DIVE TO FILL THE TANK!'), 190);
    S.hint(S.how('roll'), 170);
    yield* sweets(12, 150, 50);
    // Over the palms
    palm(1, 215); yield* rest(95);
    bird(120); yield* rest(80);
    palm(0, 200); yield* rest(90);
    yield* sweets(6, 90, 0);
    palm(2, 180); yield* rest(80);
    cup(150); yield* rest(50);
    bird(100); yield* rest(90);
    palm(1, 190); yield* rest(90);
    palm(0, 230); yield* sweets(8, 170, 40);
    balloon(600); yield* rest(110);
    palm(2, 170); yield* rest(100);
    cup(200);
    // The jungle falls away: open sea
    this.over = 0;
    yield* sweets(10, 200, 60);
    for (let i = 0; i < 3; i++) { fish(500 + (i % 2) * 90); yield* rest(62); }
    bird(150, { amp: 55 }); yield* rest(120);
    for (const y of [100, 230]) bird(y); // a pair: straight through the middle
    yield* rest(110);
    cup(120);
    balloon(560, -0.9); yield* rest(90);
    yield* sweets(12, 160, 75, 8, 0.55);
    for (let i = 0; i < 4; i++) { fish(600 - i * 50, 8 + (i % 3)); yield* rest(56); }
    cup(180);
    for (let i = 0; i < 3; i++) { bird(170 + Math.sin(i * 2) * 80, { amp: 8 }); yield* rest(76); }
    this.over = 1;
    yield* rest(60);
    palm(2, 190); yield* rest(100);
    palm(0, 180); yield* sweets(10, 80, 14);
    bird(130, { amp: 40 }); yield* rest(110);
    this.landing = 1;
    S.shout = null;
    yield* rest(200);
  }
  update(c, c2) {
    const { S } = this, t = ++this.t;
    this.fx.update();
    this.canopy += clamp(this.over - this.canopy, -0.007, 0.007);
    if (!S.lost && this.course.next().done) { S.goto('beach'); return; }
    if (S.quest.hard && !this.landing && t > 420 && t % 260 === 0) this.add({ kind: 'bird', x: 690, y: 0, y0: clamp(this.fliers[0].y, 70, 260), amp: 26, vx: -4.4 }); // the hard way: somebody is always coming
    if (this.landing) this.landing++;
    if (this.landing === 2) S.sound('jet');
    for (const f of this.fliers) this.steer(f, f.h.second ? (f.h.ai ? this.tag(f) : c2) : c);
    S.game.sound.loop('burn', S.lost ? 0 : 0.4);
    for (const o of this.list) {
      o.t++;
      if (o.g) o.vy += o.g;
      o.x += o.vx;
      o.y = o.amp ? o.y0 + Math.sin(o.t * 0.055) * o.amp : o.y + o.vy;
      if (o.out) o.vy += 0.3; else for (const f of this.fliers) { this.touch(o, f); if (o.gone || o.out) break; }
    }
    this.list = this.list.filter((o) => !o.gone && o.x > -120 && o.y < 520 && o.y > -160);
    [this.p] = this.fliers;
  }
  /** The computer's hero keeps a little behind and above. */
  tag(f) { const l = this.fliers[0]; return { x: clamp((l.x - 62 - f.x) / 40, -1, 1), y: clamp((l.y + (l.y > 170 ? -58 : 58) - f.y) / 40, -1, 1) }; }
  steer(p, c) {
    const { S, t } = this, { h } = p;
    if (p.inv > 0) p.inv--;
    if (p.hurt > 0) p.hurt--;
    if (h.ache > 0) h.ache--;
    if (p.down) { // out of hearts: carried along until the other one has flown on for a while
      if (++p.down > 420) { p.down = 0; h.hearts = 3; p.inv = 120; S.sound('heal'); }
      const l = this.fliers.find((q) => q !== p); p.x += (l.x - 46 - p.x) * 0.05; p.y += (l.y + 6 - p.y) * 0.05;
      return;
    }
    // Barrel roll: untouchable for half a second, and it knocks penguins away
    if (p.cool > 0) p.cool--;
    if ((c.roll || c.slash) && !p.cool && !S.lost && !this.landing) { p.spin = 30; p.cool = 70; S.sound(h.saber !== null && c.slash ? 'swing' : 'tumble'); }
    if (p.spin > 0) p.spin--;
    // Climbing drinks fuel, diving gives it back: up and down like a swallow.
    // Run dry and the engine coughs; they glide until it has caught its breath
    const up = c.jump ? -1 : c.y ?? 0;
    h.cap = 100;
    if (!this.landing && !h.ai) h.fuel = clamp(h.fuel + (p.dry ? 0.8 : up < -0.2 ? up * 0.62 : up > 0.2 ? up * 1.1 : -0.05), 0, 100);
    h.breathing = !this.landing && !h.ai && h.fuel < 100 && (p.dry || up > 0.2);
    if (!p.dry && h.fuel <= 0) { p.dry = true; S.sound('deny'); S.puffAt(this.fx, p.x - 26, p.y + 10, 4); } else if (p.dry && h.fuel >= 26) { p.dry = false; p.vy = Math.min(p.vy, -1.6); S.sound('puff'); }
    const { dry } = p;
    p.vx += clamp((c.x ?? 0) * 3 - p.vx, -0.3, 0.3);
    p.vy += clamp((dry ? Math.max(0.6, up) : up) * (dry ? 1.7 : 2.9) + (S.lost ? 3 : 0) - p.vy, -0.3, 0.3);
    if (this.landing) { p.vy += 0.4; if (t % 9 < 4) S.puffAt(this.fx, p.x - 26, p.y, 2); }
    p.x = clamp(p.x + p.vx, 50, 560);
    p.y = Math.max(46, p.y + p.vy);
    const floor = this.landing || S.lost ? 460 : WATER - 14;
    if (p.y > floor) { p.y = floor; if (!this.landing && !S.lost) { p.vy = -6; S.sound('splash'); for (let i = 0; i < 16; i++) this.fx.add({ kind: 'snow', x: p.x + (Math.random() - 0.5) * 40, y: WATER, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, r: 2, life: 40 }); if (dry) { h.fuel = 45; this.hit(p, true); } } }
    p.throttle += clamp((dry || this.landing ? 0 : up < -0.2 ? 1 : up > 0.2 ? 0.3 : c.x > 0 ? 0.85 : 0.62) - p.throttle, -0.06, 0.1);
    if (!dry && t % 3 === 0) this.fx.add({ kind: 'spark', x: p.x - 52, y: p.y + 18, vx: -2.4 - Math.random() * 2, vy: 0.6 + Math.random(), r: 0.8, life: 18 + Math.random() * 14 });
    if (dry && t % 8 === 0) S.puffAt(this.fx, p.x - 30, p.y + 10, 1);
  }
  /** One thing in the air meets one hero. */
  touch(o, p) {
    const { S } = this, dx = o.x - p.x, dy = o.y - p.y;
    if (p.down) return;
    this.p = p;
    if (o.kind === 'candy') { if (Math.hypot(dx, dy) < 30) { o.gone = true; S.candy(1); S.sound('candy'); this.fx.add({ kind: 'spark', x: o.x, y: o.y, vy: -1, life: 20, r: 1 }); } } else if (o.kind === 'cocoa') { if (Math.hypot(dx, dy) < 34) { o.gone = true; for (const f of this.fliers) f.h.fuel = 100; S.sound('fuel'); } } else if (o.kind === 'palm') { if (Math.hypot(dx, dy * 1.3) < 34 || (Math.abs(dx) < 11 && dy < 0)) this.hit(p); } else {
      const by = o.kind === 'balloon' ? dy - 4 : dy, r = o.kind === 'fish' ? 19 : 22;
      if (Math.abs(dx) < r && Math.abs(by) < r + (o.kind === 'balloon' ? 18 : 0)) {
        // Dropping onto someone works in the air too
        if (p.spin && !S.lost) { o.out = true; o.vy = -4; o.vx = 3; S.sound('stomp'); S.candy(2); } else if (p.vy > 1.4 && by > 9 && !S.lost) { o.out = true; o.vy = -2; o.vx = 1; p.vy = -4; S.sound('stomp'); S.candy(2); } else this.hit(p);
      }
    }
  }
  hit(p, always) {
    const { S } = this;
    if (((p.inv > 0 || p.spin > 0) && !always) || S.lost || this.landing || p.h.ai) return;
    p.inv = 130;
    p.hurt = 26;
    p.vy = -2.6;
    S.lose(p.h);
    if (p.h.hearts <= 0 && !S.lost) p.down = 1;
  }
  head() { const [p] = this.fliers; return { x: p.x + 24, y: p.y - 44 }; }
  draw(g) {
    const { S, t } = this, { art } = S, k = 1 - this.canopy;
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
    this.fx.draw(g);
    for (const p of [...this.fliers].reverse()) {
      const set = art[`${HEROES[p.h.kind].art}Jet`], pose = p.hurt > 0 || S.lost ? set.hurt[0] : this.landing ? set.fall[1] : set.fly[Math.floor(t / 4) % 4];
      if (p.down) { g.fillStyle = 'rgba(150,210,255,0.3)'; g.beginPath(); g.arc(p.x, p.y, 44, 0, 7); g.fill(); sprite(g, set.apex[0], p.x, p.y + 36, false, SANTA.cx, SANTA.foot); g.strokeStyle = '#e8f8ff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 44, 0, 7); g.stroke(); continue; }
      if (p.inv > 0 && !(p.hurt > 0) && t % 8 < 4) g.globalAlpha = 0.35;
      if (p.spin > 0) sprite(g, set.roll[Math.floor((30 - p.spin) * 0.55) % 8], p.x - 4, p.y + 16, false, SANTA.cx, SANTA.foot);
      else { if (pose !== set.hurt[0] && p.throttle > 0.14) exhaust(g, S, set, this.landing ? 'fall' : 'fly', this.landing ? 1 : Math.floor(t / 4) % 4, p.x - 4, p.y + 40, 1, p.throttle * 3, t); sprite(g, pose, p.x - 4, p.y + 40, false, SANTA.cx, SANTA.foot); }
      g.globalAlpha = 1;
    }
  }
}
