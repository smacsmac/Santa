// Options: the door exists, the room is still empty.
import { drawText } from '../core/font.js';

export class Options {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; }
  update(input) {
    this.game.backdrop.update();
    if (++this.t < 12) return;
    if (input.hit('back') || input.hit('ok') || input.pointer.tapped) {
      this.game.sound.play('move');
      this.game.go('title', { menu: true });
    }
  }
  draw(g) {
    const { backdrop } = this.game;
    backdrop.drawSky(g);
    backdrop.drawVillage(g);
    backdrop.drawFront(g);
    g.fillStyle = 'rgba(8,4,26,0.62)';
    g.fillRect(0, 0, 640, 360);
    drawText(g, 'OPTIONS', 320, 90, { size: 2, style: 'fire' });
    drawText(g, 'NOTHING HERE YET', 320, 168, { style: 'steel' });
    if (this.t % 44 < 30) drawText(g, 'BACK', 320, 238, { size: 2, style: 'gold' });
  }
}
