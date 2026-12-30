// The end of the evening. A browser only lets a page close a window that was
// opened for it; anywhere else we say good night and leave the lights on.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';

export class Goodbye {
  constructor(game) { this.game = game; }
  enter() {
    this.t = 0;
    const { sound } = this.game;
    sound.hush(); sound.stopMusic(); sound.sting('lullaby');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  update(input) {
    this.game.backdrop.update();
    if (++this.t === 90) window.close();
    if (this.t > 100 && input.any) { this.game.sound.play('jet'); this.game.go('title', { menu: true }); }
  }
  draw(g) {
    const { t } = this, { backdrop, art } = this.game, k = Math.min(1, t / 90);
    backdrop.drawSky(g); backdrop.drawVillage(g); backdrop.drawFront(g);
    g.fillStyle = `rgba(8,4,26,${0.68 * k})`; g.fillRect(0, 0, 640, 360);
    g.drawImage(art.hero.frames[Math.floor(t / 9) % 6], 464, Math.round(146 + Math.sin(t * 0.045) * 4));
    if (t < 20) return;
    drawText(g, tr('SEE YOU SOON!'), 300, 118, { size: 2, style: 'fire' });
    drawText(g, tr('EVERYTHING IS SAVED.'), 300, 152, { style: 'gold' });
    if (t < 110) return;
    drawText(g, tr('YOU CAN CLOSE THIS WINDOW NOW.'), 300, 170, { style: 'white' });
    if (t % 64 < 42) drawText(g, tr('OR PRESS A BUTTON TO GO ON PLAYING'), 300, 204, { style: 'steel' });
  }
}
