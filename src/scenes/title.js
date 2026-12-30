// Splash screen: logo, Santa hovering over the village, main menu.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { saved, keep } from '../core/save.js';
import { Particles, glow } from '../core/fx.js';
import { HERO_NOZZLE, HERO_JET_DIR } from '../art/hero.js';

const LOGO = { x: 74, y: 2 };
const HOVER = { x: 464, y: 146 };
const ITEMS = [
  { label: '1P GAME', go: 'select', with: { players: 1 } },
  { label: '2P GAME', go: 'select', with: { players: 2 }, get locked() { return !saved().princess; } }, // it takes two heroes
  { label: 'OPTIONS', go: 'options' },
  { label: 'QUIT', go: 'goodbye' },
];
/** Asked next, once the number of players is known. */
const WAYS = [{ label: 'STANDARD', hard: false, about: 'FOR EVERYBODY' }, { label: 'HARD', hard: true, about: 'MORE PENGUINS!' }];
const rowY = (i) => 170 + i * 22;
// Intro timing, in 60ths of a second
const T_SANTA = 24, T_JET = 62, T_LAND = 78, T_READY = 150;

const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class Title {
  constructor(game) {
    this.game = game;
    this.fx = new Particles();
    this.t = 0;
    this.cursor = 0;
    this.mode = 'press'; // 'press' waits for the first key, then 'menu'
  }
  enter({ menu = false } = {}) {
    if (menu) { this.mode = 'menu'; this.t = Math.max(this.t, T_READY); this.game.sound.playMusic(); }
    this.deny = 0;
    this.picked = 0;
    this.way = null; // 0 or 1 while asking how difficult it should be
    this.game.input?.join();
  }
  update(input) {
    const { game } = this, t = ++this.t;
    game.backdrop.update();
    this.fx.update();
    if (this.deny > 0) this.deny--;

    if (t === T_LAND) {
      game.sound.play('slam');
      game.shake(12);
      for (let i = 0; i < 90; i++) this.fx.add({ kind: 'snow', x: 100 + Math.random() * 430, y: 100 + Math.random() * 46, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, r: 1 + (Math.random() * 2 | 0), life: 40 + Math.random() * 40 });
    }
    const s = this.santa();
    if (s.visible && t % 3 === 0) this.fx.add({ kind: 'spark', x: s.x + HERO_NOZZLE.x + HERO_JET_DIR.x * 30, y: s.y + HERO_NOZZLE.y + HERO_JET_DIR.y * 30, vx: HERO_JET_DIR.x * (2 + Math.random() * 2), vy: HERO_JET_DIR.y * 2 + (Math.random() - 0.5) * 2, r: 1, life: 22 + Math.random() * 20 });

    if (this.picked) { if (++this.picked > 34) { const it = ITEMS[this.cursor]; game.go(it.go, it.with && { ...it.with, hard: WAYS[this.way].hard }); } return; }

    if (this.mode === 'press') {
      if (!input.any) return;
      if (t < T_READY) this.t = T_READY; // an impatient first press skips the entrance
      this.mode = 'menu';
      game.sound.playMusic();
      game.sound.play('jet');
      return;
    }
    const step = (input.hit('down') ? 1 : 0) - (input.hit('up') ? 1 : 0);
    if (this.way !== null) { this.ask(input, step); return; }
    if (step) this.select((this.cursor + step + ITEMS.length) % ITEMS.length);
    const p = input.pointer, over = ITEMS.findIndex((_, i) => Math.abs(p.x - 320) < 92 && Math.abs(p.y - rowY(i) - 7) < 12);
    if ((p.moved || p.tapped) && over >= 0) this.select(over);
    if (input.hit('ok') || (p.tapped && over >= 0)) this.choose();
  }
  select(i) {
    if (i === this.cursor) return;
    this.cursor = i;
    this.deny = 0;
    this.game.sound.play('move');
  }
  choose() {
    const it = ITEMS[this.cursor];
    if (it.locked) { this.deny = 130; this.game.sound.play('deny'); return; }
    this.game.sound.play('confirm');
    if (it.with) this.way = saved().hard ? 1 : 0; else this.picked = 1;
  }
  /** Standard or hard? */
  ask(input, step) {
    const p = input.pointer, { sound } = this.game, was = this.way, row = [0, 1, 2].find((i) => Math.abs(p.x - 320) < 110 && Math.abs(p.y - rowY(i) - 7) < 12) ?? -1;
    if (step) this.way = 1 - this.way;
    if ((p.moved || p.tapped) && row > 0) this.way = row - 1;
    if (this.way !== was) sound.play('move');
    if (input.hit('back') || (p.tapped && row === 0)) { this.way = null; sound.play('move'); return; }
    if (!input.hit('ok') && !(p.tapped && row > 0)) return;
    keep({ hard: WAYS[this.way].hard });
    sound.play('confirm');
    this.picked = 1;
  }
  /** Santa roars in from the top right, then hovers over the rooftops. */
  santa() {
    const k = ease((this.t - 84) / 62), t = this.t;
    return {
      visible: this.t > 84,
      x: Math.round(HOVER.x + (1 - k) * 260 + Math.sin(t * 0.021) * 3),
      y: Math.round(HOVER.y - (1 - k) * 150 + Math.sin(t * 0.045) * 4),
      power: k < 1 ? 1.35 : 1 + 0.12 * Math.sin(t * 0.31),
    };
  }
  draw(g) {
    const { game, t } = this, { art, backdrop } = game;
    backdrop.drawSky(g);
    backdrop.drawVillage(g);
    this.drawLogo(g);

    const s = this.santa();
    if (s.visible) {
      const { hero } = art, nx = s.x + HERO_NOZZLE.x, ny = s.y + HERO_NOZZLE.y, f = hero.flames[s.power > 1.2 ? 1 : 0][Math.floor(t / 4) % 6];
      glow(g, nx + HERO_JET_DIR.x * 22, ny + HERO_JET_DIR.y * 22, 58, 0xff7820, 0.5 + 0.1 * Math.sin(t * 0.9));
      this.fx.draw(g, ['spark']);
      g.drawImage(f.canvas, Math.round(nx - f.x), Math.round(ny - f.y));
      g.drawImage(hero.frames[Math.floor(t / 9) % 6], s.x, s.y);
      // Three stars keep him company
      for (const [i, [x, y]] of [[142, 14], [156, 54], [150, 106]].entries()) if (Math.sin(t * 0.05 + i * 2) > -0.86) g.drawImage(hero.star, s.x + x, Math.round(s.y + y + Math.sin(t * 0.06 + i * 2.1) * 3));
    }
    this.fx.draw(g, ['snow', 'smoke']);
    if (t >= T_READY) this.drawMenu(g);
    backdrop.drawFront(g);
    if (t < 24) { g.globalAlpha = 1 - t / 24; g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
    if (t >= T_LAND && t < T_LAND + 12) { g.globalAlpha = 0.5 * (1 - (t - T_LAND) / 12); g.fillStyle = '#ffe8c0'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
  }
  drawLogo(g) {
    const { t } = this, { logo } = this.game.art;
    if (t > T_JET) {
      // Zooms towards the screen like a Mode 7 effect, then lands
      const k = Math.min(1, (t - T_JET) / (T_LAND - T_JET)), z = 1 + (1 - k) ** 2 * 3.4, w = logo.jetpack.width * z, h = logo.jetpack.height * z;
      g.globalAlpha = Math.min(1, k * 2);
      g.drawImage(logo.jetpack, Math.round(LOGO.x + 243 - (243 * w) / logo.jetpack.width), Math.round(LOGO.y + 98 - (98 * h) / logo.jetpack.height), Math.round(w), Math.round(h));
      g.globalAlpha = 1;
    }
    if (t > T_SANTA) {
      const k = Math.min(1, (t - T_SANTA) / 26), drop = -80 * (1 - k) ** 2 + (k < 1 ? 0 : Math.max(0, 5 - Math.abs(t - T_SANTA - 31)) * -1);
      g.drawImage(logo.santa, LOGO.x, Math.round(LOGO.y + drop));
    }
    // A glint runs over the chrome
    const s = (t - 170) % 380;
    if (t > 170 && s < 74) {
      const q = this.game.scratch, c = q.canvas;
      q.globalCompositeOperation = 'copy';
      q.drawImage(logo.shine, 0, 0);
      q.globalCompositeOperation = 'source-in';
      const x = -60 + s * 8, grad = q.createLinearGradient(x, 0, x + 60, 24);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.85)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      q.fillStyle = grad;
      q.fillRect(0, 0, c.width, c.height);
      g.drawImage(c, LOGO.x, LOGO.y);
    }
  }
  drawMenu(g) {
    const { t } = this;
    if (this.mode === 'press') {
      if (t % 64 < 42) drawText(g, tr('PRESS START'), 320, 175, { size: 2, style: 'gold' });
      return;
    }
    if (this.way !== null) { // the choice just made stays on top
      const head = tr(ITEMS[this.cursor].label);
      drawText(g, head, 320, rowY(0), { size: 2, style: 'gold' });
      for (const s of [-1, 1]) { g.fillStyle = '#ffc030'; g.fillRect(320 + s * (head.length * 8 + 26) - 12, rowY(0) + 7, 24, 2); }
      WAYS.forEach((w, i) => {
        const on = i === this.way, y = rowY(i + 1), lit = on && (this.picked ? this.picked % 6 < 3 : t % 22 < 14), label = tr(w.label);
        drawText(g, label, 320, y, { size: 2, style: !on ? 'steel' : lit ? (w.hard ? 'red' : 'gold') : 'white' });
        if (on) drawArrow(g, Math.min(244, 300 - label.length * 8) - Math.round(Math.sin(t * 0.14) * 2), y + 1);
      });
      g.fillStyle = 'rgba(8,4,26,0.72)'; g.fillRect(196, 242, 248, 16);
      drawText(g, tr(WAYS[this.way].about), 320, 246, { style: 'gold' });
      return;
    }
    ITEMS.forEach((it, i) => {
      const on = i === this.cursor, y = rowY(i);
      // The highlighted line blinks, faster once it is chosen
      const lit = on && (this.picked ? this.picked % 6 < 3 : t % 22 < 14);
      const shake = on && this.deny > 112 ? Math.round(Math.sin(this.deny * 1.7) * 3) : 0;
      const label = tr(it.label), half = label.length * 8;
      drawText(g, label, 320 + shake, y, { size: 2, style: on ? (it.locked ? (lit ? 'red' : 'dim') : lit ? 'gold' : 'white') : it.locked ? 'dim' : 'steel' });
      if (it.locked) g.drawImage(this.game.art.panels.lock, 326 + half + shake, y - 5);
      if (on) { const dx = Math.round(Math.sin(t * 0.14) * 2); drawArrow(g, Math.min(244, 300 - half) - dx, y + 1); }
    });
    if (this.deny > 0) {
      g.fillStyle = 'rgba(8,4,26,0.82)';
      g.fillRect(196, 258, 248, 16);
      drawText(g, tr('SAVE THE PRINCESS FIRST!'), 320, 262, { style: 'gold' });
    }
  }
}

/** Menu cursor: a little candy arrow. */
export function drawArrow(g, x, y) {
  for (const [c, o] of [['#08041a', 1], ['#ffc030', 0]]) {
    g.fillStyle = c;
    for (let i = 0; i < 7; i++) g.fillRect(x + i * 1.5 - o, y + i - o, 3 + o * 2, 13 - i * 2 + o * 2);
  }
  g.fillStyle = '#fff4b0';
  g.fillRect(x + 1, y + 2, 1, 9);
}
