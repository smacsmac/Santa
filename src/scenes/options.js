// Options: language, sound, and a way to begin the story again.
import { drawText } from '../core/font.js';
import { tr, language, setLanguage } from '../core/lang.js';
import { forget, saved, keep } from '../core/save.js';
import { glow } from '../core/fx.js';
import { flush } from '../core/log.js';
import { drawArrow } from './title.js';

const rowY = (i) => 128 + i * 31, KEYS = ['language', 'sound', 'plum', 'erase', 'diary', 'back'];

export class Options {
  constructor(game) { this.game = game; }
  enter() { this.t = 0; this.cursor = 0; this.erase = 0; }
  /** Plum can come along without anybody having to fall asleep first: not every machine can dream. Once she has been found for real, she stays. */
  rows() { const { elf } = saved(); return [`${tr('LANGUAGE')}: ${language() === 'fr' ? 'FRANÇAIS' : 'ENGLISH'}`, `${tr('SOUND')}: ${tr(this.game.sound.muted ? 'OFF' : 'ON')}`, `${tr('PLUM THE ELF')}: ${tr(!elf ? 'STILL LOCKED' : elf === 'gift' ? 'UNLOCKED' : 'FOUND!')}`, tr(['ERASE PROGRESS', 'SURE? PRESS AGAIN', 'ERASED'][this.erase]), tr('DIARY'), tr('BACK')]; }
  about() { const { elf, princess } = saved(); return KEYS[this.cursor] !== 'plum' ? '' : elf && !princess ? 'FREE THE PRINCESS FIRST, THEN CHOOSE HER WITH 1P OR 2P' : elf === true ? 'SHE CAME BACK FROM THE DREAM, AND SHE IS HERE TO STAY' : elf ? 'NOW CHOOSE HER WITH 1P OR 2P' : 'SHE IS LOST IN THE 3D DREAM. THIS BRINGS HER BACK RIGHT AWAY'; }
  update(input) {
    const { sound } = this.game, n = KEYS.length;
    this.game.backdrop.update();
    if (++this.t < 12) return;
    const step = (input.hit('down') ? 1 : 0) - (input.hit('up') ? 1 : 0), p = input.pointer, over = KEYS.findIndex((_, i) => Math.abs(p.x - 320) < 210 && Math.abs(p.y - rowY(i) - 8) < 15), was = this.cursor;
    if (step) this.cursor = (this.cursor + step + n) % n;
    if ((p.moved || p.tapped) && over >= 0) this.cursor = over;
    if (this.cursor !== was) { sound.play('move'); if (this.erase < 2) this.erase = 0; }
    if (input.hit('back')) { this.close(); return; }
    const key = KEYS[this.cursor], turn = this.cursor < 3 && (input.hit('left') || input.hit('right'));
    if (!(input.hit('ok') || turn || (p.tapped && over >= 0))) return;
    if (key === 'back') { this.close(); return; }
    if (key === 'diary') { sound.play('confirm'); flush(); location.href = 'log.html'; return; } // for grown-ups: what happened, and a copy of the farms
    if (key === 'erase') { if (this.erase < 2 && ++this.erase === 2) forget(); sound.play(this.erase === 2 ? 'confirm' : 'deny'); return; } // asked twice, so nobody does it by accident
    if (key === 'plum') { const { elf } = saved(); if (elf === true) { sound.play('deny'); return; } keep({ elf: elf ? false : 'gift' }); this.lit = this.t; sound.play(elf ? 'move' : 'force'); return; }
    if (key === 'language') setLanguage(language() === 'fr' ? 'en' : 'fr'); else sound.toggleMute();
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
    drawText(g, tr('OPTIONS'), 320, 78, { size: 2, style: 'fire' });
    this.rows().forEach((s, i) => {
      const on = i === this.cursor;
      drawText(g, s, 320, rowY(i), { size: 2, style: !on ? 'steel' : this.t % 22 < 14 ? 'gold' : 'white' });
      if (on) drawArrow(g, 296 - s.length * 8 - Math.round(Math.sin(this.t * 0.14) * 2), rowY(i) + 1);
    });
    const flash = this.lit ? 1 - (this.t - this.lit) / 40 : 0;
    if (flash > 0) glow(g, 320, rowY(2) + 8, 190, 0x58c8ff, flash * 0.7);
    if (this.about()) drawText(g, tr(this.about()), 320, 328, { style: 'white' });
  }
}
