// Character select: six slanted portraits, one hero ready for action.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { Particles, glow } from '../core/fx.js';
import { PANEL } from '../art/roster.js';

const X0 = 12, Y0 = 56;
const px = (i) => X0 + i * PANEL.w;
/** Which panel is under a point? */
const at = (x, y) => {
  if (y < Y0 || y > Y0 + PANEL.h) return -1;
  const i = Math.floor((x - X0 - 3 - PANEL.skew * (1 - (y - Y0) / PANEL.h)) / PANEL.w);
  return i >= 0 && i < 6 ? i : -1;
};

export class Select {
  constructor(game) {
    this.game = game;
    this.fx = new Particles();
  }
  enter() {
    this.t = 0;
    this.cursor = 0;
    this.deny = 0;
    this.chosen = 0;
  }
  update(input) {
    const { sound } = this.game, t = ++this.t;
    this.fx.update();
    if (t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    if (this.deny > 0) this.deny--;
    if (this.chosen) { if (++this.chosen > 128) this.game.go('stage'); return; }
    if (t < 26) return;
    if (input.hit('back')) { sound.play('move'); this.game.go('title', { menu: true }); return; }
    const step = (input.hit('right') ? 1 : 0) - (input.hit('left') ? 1 : 0);
    if (step) this.move((this.cursor + step + 6) % 6);
    const p = input.pointer, over = at(p.x, p.y);
    if ((p.moved || p.tapped) && over >= 0) this.move(over);
    if (p.tapped && p.y > 334 && p.x < 130) { sound.play('move'); this.game.go('title', { menu: true }); return; }
    if (input.hit('ok') || (p.tapped && over >= 0)) {
      if (this.cursor > 0) { this.deny = 40; sound.play('deny'); return; }
      this.chosen = 1;
      sound.duck(0.35, 1.6);
      sound.play('confirm');
      sound.play('laugh');
    }
  }
  move(i) {
    if (i === this.cursor) return;
    this.cursor = i;
    this.deny = 0;
    this.game.sound.play('move');
  }
  draw(g) {
    const { t, cursor, chosen } = this, { panels, bars } = this.game.art;
    // Slanted bars sliding behind the line-up
    g.drawImage(bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    drawText(g, tr('CHOOSE YOUR HERO'), 320, 13, { size: 2, style: 'fire' });

    const order = [0, 1, 2, 3, 4, 5].filter((i) => i !== cursor).concat(cursor);
    for (const i of order) {
      // Panels drop in one after the other
      const k = Math.min(1, Math.max(0, (t - i * 3) / 14)), slide = Math.round((1 - k) ** 3 * (i % 2 ? 330 : -330));
      const on = i === cursor, jolt = on && this.deny > 26 ? Math.round(Math.sin(this.deny * 1.9) * 3) : 0;
      const x = px(i) + jolt, y = Y0 + slide - (on ? 4 : 0);
      g.drawImage(panels.faces[i], x, y);
      if (!on && t > 30) { g.globalAlpha = i ? 0.25 : 0.5; g.drawImage(panels.shade, x, y); g.globalAlpha = 1; }
      if (i > 0) {
        drawText(g, '?', x + 63, y + 92, { size: 2, style: on ? 'gold' : 'dim' });
        g.drawImage(panels.lock, x + 42, y + 176);
      }
      if (on && i === 0) this.glint(g, x, y);
      if (on && chosen && chosen < 44) { g.globalAlpha = chosen < 8 ? 0.9 : (Math.floor(chosen / 5) % 2) * 0.28; g.drawImage(panels.white, x, y); g.globalAlpha = 1; }
      // The chosen frame blinks through hot colours
      const b = chosen ? Math.floor(t / 3) % 4 : Math.floor(t / 7) % 4;
      g.drawImage(on ? panels.borders.blink[b] : panels.borders.idle, x, y);
    }
    if (t > 24) {
      // Player tag above the cursor
      drawText(g, '1P', px(cursor) + PANEL.w / 2 + PANEL.skew, Y0 - 15 + Math.round(Math.sin(t * 0.13) * 2), { style: t % 22 < 14 ? 'gold' : 'white' });
      this.plate(g);
    }
  }
  /** Light catching the goggles every few seconds. */
  glint(g, x, y) {
    const s = (this.t + 60) % 170;
    if (s > 22) return;
    const a = Math.sin((s / 22) * Math.PI), gx = x + 86, gy = y + 40, r = Math.round(a * 11);
    glow(g, gx, gy, 20, 0xffe8b0, a);
    g.fillStyle = '#ffffff';
    g.fillRect(gx - r, gy, r * 2 + 1, 1);
    g.fillRect(gx, gy - r, 1, r * 2 + 1);
    g.fillRect(gx - 1, gy - 1, 3, 3);
  }
  plate(g) {
    const { cursor, chosen, t } = this;
    if (chosen) { if (chosen % 10 < 7) drawText(g, tr('SANTA IS READY!'), 320, 292, { size: 2, style: 'gold' }); } else {
      drawText(g, cursor ? '? ? ?' : 'SANTA', 320, 286, { size: 2, style: cursor ? 'dim' : 'red' });
      drawText(g, tr(cursor ? 'LOCKED' : 'JETPACK - SNOWBALL CANNON'), 320, 311, { style: this.deny > 0 && t % 8 < 4 ? 'red' : 'steel' });
    }
    if (!chosen) drawText(g, tr('ESC: BACK'), 14, 344, { align: 'left', style: 'dim' });
  }
}
