// Placeholder for stage 1: Santa is airborne, the level itself comes next.
import { drawText } from '../core/font.js';
import { Particles, Snow, glow } from '../core/fx.js';
import { HERO_W, HERO_NOZZLES, HERO_JET_DIR } from '../art/hero.js';

export class Stage {
  constructor(game) {
    this.game = game;
    this.fx = new Particles();
    this.snow = new Snow(120, 0.9, 640, 360);
  }
  enter() { this.t = 0; this.game.sound.play('jet'); }
  update(input) {
    const t = ++this.t;
    this.fx.update();
    this.snow.update(t, -5);
    const s = this.santa();
    // He flies to the right here, so the exhaust is mirrored
    for (const n of HERO_NOZZLES) this.fx.jet(s.x + HERO_W - n.x, s.y + n.y, -HERO_JET_DIR.x * 1.5, HERO_JET_DIR.y * 0.8, 1.15);
    if (t > 60 && (input.hit('ok') || input.hit('back') || input.pointer.tapped)) this.game.go('title', { menu: true });
  }
  santa() {
    const k = 1 - (1 - Math.min(1, this.t / 70)) ** 3;
    return { x: Math.round(-160 + k * 405 + Math.sin(this.t * 0.02) * 10), y: Math.round(150 + Math.sin(this.t * 0.05) * 7) };
  }
  draw(g) {
    const { art, backdrop } = this.game, t = this.t, s = this.santa();
    g.drawImage(art.sky, 0, 0);
    backdrop.tile(g, art.cloudsFar, t * 1.2, 150);
    backdrop.tile(g, art.cloudsFar, t * 2 + 200, 196);
    backdrop.tile(g, art.cloudsNear, t * 3, 226);
    backdrop.tile(g, art.cloudsNear, t * 4.2 + 500, 252);
    backdrop.tile(g, art.cloudsNear, t * 6 + 300, 280);
    glow(g, s.x + 28, s.y + 96, 64, 0xff7820, 0.45);
    this.fx.draw(g);
    g.save();
    g.translate(s.x + HERO_W, s.y);
    g.scale(-1, 1);
    g.drawImage(art.hero, 0, 0);
    g.restore();
    this.snow.draw(g);
    drawText(g, 'STAGE 1', 320, 62, { size: 2, style: 'fire' });
    drawText(g, 'COMING SOON', 320, 92, { style: 'white' });
    if (t > 60 && t % 60 < 40) drawText(g, 'PRESS START', 320, 336, { style: 'gold' });
  }
}
