// The living village: every layer of scenery and everything that moves in it.
import { W, H } from '../art/village.js';
import { FRAMES, LEVELS } from '../art/people.js';
import { Snow, Particles, glow } from '../core/fx.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class Backdrop {
  constructor(art) {
    this.art = art;
    this.t = 0;
    this.far = new Snow(90, 0.15, W, H);
    this.mid = new Snow(80, 0.55, W, H);
    this.near = new Snow(26, 1, W, H);
    this.smoke = new Particles();
    this.stars = Array.from({ length: 26 }, () => ({ x: rand(0, W) | 0, y: rand(2, 170) | 0, p: rand(0, 6.3), s: rand(0.02, 0.06) }));
    this.walkers = [];
    [90, 290, 420, 500, 190, 380, undefined, 560].forEach((x, i) => this.spawn(i, x));
    this.meteor = null;
    this.drones = null;
    this.bolt = { a: 0, x: 200, next: 420 };
  }
  /** Send villager i across the street, optionally from a given place. */
  spawn(i, x) {
    const v = this.art.people[i], dir = Math.random() < 0.5 ? 1 : -1;
    this.walkers[i] = { v, dir, x: x ?? (dir > 0 ? -36 : W + 36), y: [336, 323, 328, 338, 332, 325, 340, 321][i], step: rand(0, 8), pause: 0, wait: x === undefined ? rand(60, 420) * (v.slides ? 4 : 1) : 0 };
  }
  update() {
    const t = ++this.t;
    this.far.update(t);
    this.mid.update(t);
    this.near.update(t);
    this.smoke.update();
    const { chimneys } = this.art.village, { stacks } = this.art.mountains;
    if (t % 9 === 0) for (const c of chimneys) this.smoke.add({ kind: 'smoke', x: c.x + rand(-2, 2), y: c.y, vy: -rand(0.22, 0.36), vx: rand(-0.05, 0.05), r: rand(2, 3.4), life: 190, a: 0.26, color: '#98a0c8' });
    if (t % 11 === 0) for (const c of stacks) this.smoke.add({ kind: 'smoke', x: c.x, y: c.y, vy: -rand(0.16, 0.26), r: rand(1.6, 2.6), life: 240, a: 0.5, color: '#1c0c24', wind: 0.0016 });

    this.walkers.forEach((w, i) => {
      if (w.wait > 0) { w.wait--; return; }
      // Now and then somebody stops to look at the sky
      if (w.pause > 0) { w.pause--; return; }
      if (w.v.slides) { if (t % 2 === 0) this.smoke.add({ kind: 'snow', x: w.x - w.dir * 10, y: w.y - 2, vx: -w.dir * rand(0, 0.8), vy: -rand(0.4, 1.3), r: 1, life: 18 }); } else if (Math.random() < 0.0012) w.pause = rand(50, 150);
      w.x += w.dir * w.v.speed;
      w.step += w.v.speed * 0.24;
      if (w.x < -40 || w.x > W + 40) this.spawn(i);
    });

    // Shooting star, enemy patrol, distant lightning: each on its own slow clock
    if (this.meteor) { this.meteor.x -= 5; this.meteor.y += 1.7; if (--this.meteor.life < 0) this.meteor = null; } else if (Math.random() < 0.0016) this.meteor = { x: rand(200, W), y: rand(4, 50), life: 34 };
    if (this.drones) { this.drones.x += 0.85; if (this.drones.x > W + 80) this.drones = null; } else if (Math.random() < 0.0022) this.drones = { x: -60, y: rand(158, 186) };
    if (--this.bolt.next < 0) this.bolt = { a: 1, x: rand(120, 420), next: rand(420, 900) };
    this.bolt.a *= 0.93;
  }

  drawSky(g) {
    const { art, t } = this;
    g.drawImage(art.sky, 0, 0);
    for (const s of this.stars) {
      const a = 0.5 + 0.5 * Math.sin(t * s.s + s.p);
      if (a < 0.45) continue;
      g.globalAlpha = a;
      g.fillStyle = '#ffffff';
      g.fillRect(s.x, s.y, 1, 1);
      if (a > 0.93) { g.globalAlpha = 0.5; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
    }
    g.globalAlpha = 1;
    if (this.meteor) for (let i = 0; i < 26; i++) { g.globalAlpha = (1 - i / 26) * Math.min(1, this.meteor.life / 12); g.fillStyle = i < 5 ? '#ffffff' : '#a8c8ff'; g.fillRect(this.meteor.x + i * 1.5, this.meteor.y - i * 0.5, 2, 1); }
    g.globalAlpha = 1;
    if (this.bolt.a > 0.03) glow(g, this.bolt.x, 214, 150, 0xc070ff, this.bolt.a * 0.5);
    this.tile(g, art.cloudsFar, t * 0.09, 104);
    this.tile(g, art.cloudsNear, t * 0.17, 142);

    // Searchlights sweep out from the fortress
    const { beam, lights } = art.mountains;
    g.globalCompositeOperation = 'lighter';
    for (const [k, sp] of [[0, 0.006], [2.4, 0.0047]]) {
      const a = -Math.PI / 2 + Math.sin(t * sp + k) * 0.85, grad = g.createRadialGradient(beam.x, beam.y + 22, 4, beam.x, beam.y + 22, 230);
      grad.addColorStop(0, 'rgba(255,110,70,0.34)');
      grad.addColorStop(1, 'rgba(255,60,60,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(beam.x, beam.y + 22);
      g.lineTo(beam.x + Math.cos(a - 0.07) * 240, beam.y + 22 + Math.sin(a - 0.07) * 240);
      g.lineTo(beam.x + Math.cos(a + 0.07) * 240, beam.y + 22 + Math.sin(a + 0.07) * 240);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    this.smoke.draw(g, ['smoke']);
    g.drawImage(art.mountains.canvas, 0, 0);
    const pulse = 0.34 + 0.16 * Math.sin(t * 0.035);
    for (const l of lights) glow(g, l.x, l.y, 9, 0xff3818, pulse);

    if (this.drones) for (const [dx, dy] of [[0, 0], [-22, 8], [-26, -7]]) {
      const x = Math.round(this.drones.x + dx), y = Math.round(this.drones.y + dy + Math.sin(t * 0.06 + dx) * 2);
      g.fillStyle = '#0c0818';
      g.fillRect(x, y, 11, 4);
      g.fillRect(x + 2, y - 2, 6, 8);
      g.fillStyle = '#4c3458';
      g.fillRect(x - 3 + (t & 2), y - 4, 14, 1);
      g.fillStyle = '#ff4020';
      g.fillRect(x + 8, y, 2, 2);
      glow(g, x + 9, y + 1, 7, 0xff3018, 0.45 + 0.3 * Math.sin(t * 0.2 + dx));
    }
    this.far.draw(g);
  }
  tile(g, img, offset, y) {
    const x = -Math.floor(offset % img.width);
    g.drawImage(img, x, y);
    if (x + img.width < W) g.drawImage(img, x + img.width, y);
  }

  drawVillage(g) {
    const { art, t } = this, { bulbs, streetLight } = art.village;
    g.drawImage(art.village.canvas, 0, 0);
    // The manor's cat watches the street from its warm window
    const blink = t % 260 < 8, tail = Math.round(Math.sin(t * 0.04) * 2);
    g.fillStyle = '#3c1c20';
    g.fillRect(14, 287, 9, 7);
    g.fillRect(12, 282, 8, 6);
    g.fillRect(12, 280, 2, 2);
    g.fillRect(18, 280, 2, 2);
    g.fillRect(23, 285 + tail, 2, 8 - tail);
    if (!blink) { g.fillStyle = '#c8f890'; g.fillRect(14, 284, 1, 1); g.fillRect(17, 284, 1, 1); }
    // Fairy lights chase each other, three colours at a time
    const beat = Math.floor(t / 26);
    for (const b of bulbs) {
      const on = (b.i + beat) % 3 !== 0;
      g.globalAlpha = on ? 1 : 0.28;
      g.fillStyle = `#${b.c.toString(16).padStart(6, '0')}`;
      g.fillRect(b.x, b.y, 2, 2);
      if (on) glow(g, b.x + 1, b.y + 1, 5, b.c, 0.55);
    }
    g.globalAlpha = 1;
    // Lamp heads, one with a tired bulb
    [[131, 250], [278, 252], [382, 252], [517, 250]].forEach(([x, y], i) => {
      const f = i === 2 && Math.sin(t * 0.7) * Math.sin(t * 0.093) > 0.72 ? 0.35 : 1;
      glow(g, x, y, 26, 0xffb850, (0.5 + 0.05 * Math.sin(t * 0.08 + i)) * f);
    });
    glow(g, 232, 203, 20, 0xffe070, 0.45 + 0.2 * Math.sin(t * 0.07));

    for (const w of [...this.walkers].sort((a, b) => a.y - b.y)) {
      if (w.wait > 0) continue;
      const lit = streetLight[Math.max(0, Math.min(W - 1, w.x | 0))], level = Math.min(LEVELS - 1, Math.round(lit * (LEVELS - 1)));
      const img = w.v.frames[level][w.pause > 0 ? 0 : Math.floor(w.step) % FRAMES], x = Math.round(w.x), y = Math.round(w.y);
      g.globalAlpha = 0.4;
      g.fillStyle = '#080618';
      g.fillRect(x - w.v.half, y - 1, w.v.half * 2, 2);
      g.fillRect(x - w.v.half + 2, y - 2, w.v.half * 2 - 4, 4);
      g.globalAlpha = 1;
      const mid = Math.floor(img.width / 2) - 1;
      if (w.dir > 0) g.drawImage(img, x - mid, y - 38);
      else { g.save(); g.translate(x + mid + 1, y - 38); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }
      if (w.v.lantern) glow(g, x + w.dir * 10, y - 12, 22, 0xffa840, 0.42 + 0.06 * Math.sin(t * 0.21));
    }
    this.smoke.draw(g, ['snow']);
    this.mid.draw(g);
  }
  drawFront(g) {
    g.drawImage(this.art.foreground, 0, 0);
    this.near.draw(g);
  }
}
