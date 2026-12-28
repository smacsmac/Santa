// Level select: a window onto each stop of the journey.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { saved } from '../core/save.js';
import { Particles, glow } from '../core/fx.js';
import { sprite } from '../stage/draw.js';
import { SANTA } from '../art/santa.js';
import { crewBoat } from '../stage/finale.js';

const CARD = { w: 268, h: 176, y: 62 }, cardX = (i) => 42 + i * 288;
const LEVELS = [{ tag: 'LEVEL 0', name: 'THE ESCAPE' }, { tag: 'LEVEL 1', name: 'THE BOAT', locked: true }];
const rowY = (i) => 268 + i * 24;

export class Levels {
  constructor(game) { this.game = game; this.fx = new Particles(); }
  enter() {
    this.t = 0;
    this.cursor = 0;
    this.row = 0;
    this.menu = false; // true while asking: continue or start again?
    this.deny = 0;
    this.picked = 0;
    this.boat = Object.assign(document.createElement('canvas'), { width: 240, height: 200 });
  }
  get rows() { return ['CONTINUE', 'NEW GAME']; }
  update(input) {
    const { game } = this, { sound } = game, t = ++this.t, p = input.pointer;
    this.fx.update();
    if (t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    if (this.deny > 0) this.deny--;
    if (this.picked) { if (++this.picked > 40) game.go('stage', this.menu && this.row === 0 ? { resume: saved().resume } : {}); return; }
    if (t < 12) return;
    const over = LEVELS.findIndex((_, i) => p.x > cardX(i) && p.x < cardX(i) + CARD.w && p.y > CARD.y && p.y < CARD.y + CARD.h);
    if (input.hit('back') || (p.tapped && p.y > 334 && p.x < 130)) { sound.play('move'); if (this.menu) this.menu = false; else game.go('select'); return; }
    if (this.menu) {
      const step = input.hit('down') || input.hit('up') ? 1 : 0, on = this.rows.findIndex((_, i) => Math.abs(p.x - 176) < 130 && Math.abs(p.y - rowY(i) - 7) < 12), was = this.row;
      if (step) this.row = 1 - this.row;
      if ((p.moved || p.tapped) && on >= 0) this.row = on;
      if (this.row !== was) sound.play('move');
      if (p.tapped && over === 1) { this.menu = false; this.cursor = 1; }
      if (input.hit('ok') || (p.tapped && on >= 0)) this.start();
      return;
    }
    const step = (input.hit('right') ? 1 : 0) - (input.hit('left') ? 1 : 0), was = this.cursor;
    if (step) this.cursor = (this.cursor + step + LEVELS.length) % LEVELS.length;
    if ((p.moved || p.tapped) && over >= 0) this.cursor = over;
    if (this.cursor !== was) { this.deny = 0; sound.play('move'); }
    if (!input.hit('ok') && !(p.tapped && over >= 0)) return;
    if (LEVELS[this.cursor].locked) { this.deny = 60; sound.play('deny'); return; }
    if (saved().resume) { this.menu = true; this.row = 0; sound.play('confirm'); } else this.start();
  }
  start() { this.picked = 1; this.game.sound.play('confirm'); this.game.sound.duck(0.35, 1.2); }
  draw(g) {
    const { t, cursor } = this, { bars, panels } = this.game.art;
    g.drawImage(bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    drawText(g, tr('CHOOSE YOUR LEVEL'), 320, 16, { size: 2, style: 'fire' });
    LEVELS.forEach((l, i) => {
      const on = i === cursor, x = cardX(i) + (on && this.deny > 40 ? Math.round(Math.sin(t * 1.9) * 3) : 0), y = CARD.y - (on ? 3 : 0), lit = on && (this.picked ? t % 6 < 3 : t % 22 < 14);
      g.fillStyle = '#08041a'; g.fillRect(x - 5, y - 5, CARD.w + 10, CARD.h + 10);
      g.fillStyle = on ? (lit ? '#ffc020' : '#ffffff') : '#3c4478'; g.fillRect(x - 4, y - 4, CARD.w + 8, CARD.h + 8);
      g.fillStyle = '#0c0820'; g.fillRect(x, y, CARD.w, CARD.h);
      g.save();
      g.beginPath(); g.rect(x, y, CARD.w, CARD.h); g.clip();
      if (this.game.levelArt?.art) this.view(g, i, x, y); else if (!l.locked) { drawText(g, tr('LOADING'), x + CARD.w / 2, y + 70, { style: 'dim' }); g.fillStyle = '#343c70'; g.fillRect(x + 84, y + 90, 100, 5); g.fillStyle = '#e83038'; g.fillRect(x + 84, y + 90, Math.round(100 * (this.game.levelArt?.progress ?? 0)), 5); }
      if (l.locked) { g.fillStyle = 'rgba(8,4,26,0.6)'; g.fillRect(x, y, CARD.w, CARD.h); g.drawImage(panels.lock, x + CARD.w / 2 - 20, y + 54, 40, 48); drawText(g, tr('COMING SOON'), x + CARD.w / 2, y + 116, { size: 2, style: on && this.deny ? 'red' : 'white' }); }
      g.fillStyle = 'rgba(8,4,26,0.7)'; g.fillRect(x, y + CARD.h - 34, CARD.w, 34);
      drawText(g, tr(l.tag), x + 10, y + CARD.h - 28, { align: 'left', style: 'steel' });
      drawText(g, tr(l.name), x + 10, y + CARD.h - 14, { align: 'left', style: on ? 'gold' : 'white' });
      g.restore();
    });
    if (this.menu) this.rows.forEach((s, i) => drawText(g, tr(s), cardX(0) + CARD.w / 2, rowY(i), { size: 2, style: i !== this.row ? 'steel' : this.picked ? (t % 6 < 3 ? 'gold' : 'white') : t % 22 < 14 ? 'gold' : 'white' }));
    drawText(g, tr(this.game.input.device === 'touch' ? 'BACK' : 'ESC: BACK'), 14, 346, { align: 'left', style: 'dim' });
  }
  /** A little of the level itself, moving behind the glass. */
  view(g, i, x, y) {
    const { t } = this, { art } = this.game.levelArt, party = this.game.party ?? { heroes: ['santa'] };
    if (i === 0) {
      const names = ['cells', 'hall', 'gears', 'frozen'], w = 480, cam = (t * 0.7) % (w * names.length);
      for (let k = 0; k <= names.length; k++) { const X = k * w - cam; if (X > -w && X < CARD.w) g.drawImage(art.rooms[names[k % names.length]], Math.round(x + X), y - 172); }
      glow(g, x + 130, y + 120, 90, 0xffb050, 0.25);
      party.heroes.forEach((kind, k) => { const set = art[kind === 'santa' ? 'santaJet' : 'princessJet']; sprite(g, set.run[Math.floor(t / 6 + k * 3) % set.run.length], x + 150 - k * 54, y + 138, false, SANTA.cx, SANTA.foot); });
    } else {
      g.drawImage(art.duskSky, 180, 60, CARD.w, 160, x, y, CARD.w, 160);
      g.drawImage(art.duskSea, 0, 0, CARD.w, 90, x, y + 96, CARD.w, 90);
      crewBoat(this.boat.getContext('2d'), { art }, t, { crew: [], heroes: [], mouse: false });
      g.drawImage(this.boat, x + 14, Math.round(y - 40 + Math.sin(t * 0.04) * 3));
    }
  }
}
