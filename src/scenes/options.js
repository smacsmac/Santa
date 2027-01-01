// Options: language, sound, and a way to begin the story again.
import { drawText } from '../core/font.js';
import { tr, language, setLanguage } from '../core/lang.js';
import { forget } from '../core/save.js';
import { flush } from '../core/log.js';
import { drawArrow } from './title.js';

const rowY = (i) => 146 + i * 32;

export class Options {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; this.cursor = 0; this.erase = 0; }
  rows() { return [`${tr('LANGUAGE')}: ${language() === 'fr' ? 'FRANÇAIS' : 'ENGLISH'}`, `${tr('SOUND')}: ${tr(this.game.sound.muted ? 'OFF' : 'ON')}`, tr(['ERASE PROGRESS', 'SURE? PRESS AGAIN', 'ERASED'][this.erase]), tr('DIARY'), tr('BACK')]; }
  update(input) {
    const { sound } = this.game;
    this.game.backdrop.update();
    if (++this.t < 12) return;
    const step = (input.hit('down') ? 1 : 0) - (input.hit('up') ? 1 : 0), p = input.pointer, over = [0, 1, 2, 3, 4].find((i) => Math.abs(p.x - 320) < 190 && Math.abs(p.y - rowY(i) - 8) < 15), was = this.cursor;
    if (step) this.cursor = (this.cursor + step + 5) % 5;
    if ((p.moved || p.tapped) && over !== undefined) this.cursor = over;
    if (this.cursor !== was) { sound.play('move'); if (this.erase < 2) this.erase = 0; }
    if (input.hit('back')) { this.close(); return; }
    const turn = this.cursor < 2 && (input.hit('left') || input.hit('right'));
    if (!(input.hit('ok') || turn || (p.tapped && over !== undefined))) return;
    if (this.cursor === 4) { this.close(); return; }
    if (this.cursor === 3) { sound.play('confirm'); flush(); location.href = 'log.html'; return; } // for grown-ups: what happened, and a copy of the farms
    if (this.cursor === 2) { if (this.erase < 2 && ++this.erase === 2) forget(); sound.play(this.erase === 2 ? 'confirm' : 'deny'); return; } // asked twice, so nobody does it by accident
    if (this.cursor === 0) setLanguage(language() === 'fr' ? 'en' : 'fr'); else sound.toggleMute();
    sound.play('confirm');
  }
  close() { this.game.sound.play('move'); this.game.go('title', { menu: true }); }
  draw(g) {
    const { backdrop } = this.game;
    backdrop.drawSky(g);
    backdrop.drawVillage(g);
    backdrop.drawFront(g);
    g.fillStyle = 'rgba(8,4,26,0.62)';
    g.fillRect(0, 0, 640, 360);
    drawText(g, tr('OPTIONS'), 320, 90, { size: 2, style: 'fire' });
    this.rows().forEach((s, i) => {
      const on = i === this.cursor;
      drawText(g, s, 320, rowY(i), { size: 2, style: !on ? 'steel' : this.t % 22 < 14 ? 'gold' : 'white' });
      if (on) drawArrow(g, 296 - s.length * 8 - Math.round(Math.sin(this.t * 0.14) * 2), rowY(i) + 1);
    });
  }
}
