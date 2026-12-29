// The boat sails for the horizon... and something surfaces behind it.
import { drawText } from '../core/font.js';
import { bigText, plate, sprite } from './draw.js';
import { tile } from './scenery.js';
import { SANTA } from '../art/santa.js';
import { HEROES } from './player.js';
import { glow } from '../core/fx.js';
import { tr } from '../core/lang.js';

const ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;

export class Finale {
  constructor(S) {
    this.S = S;
    this.t = 0;
    this.boat = document.createElement('canvas');
    this.boat.width = 240;
    this.boat.height = 200;
  }
  update(input) {
    const t = ++this.t, { S } = this;
    if (t === 620) S.sound('splash');
    if (t === 700) S.sound('alert');
    if (t === 900) S.sting('win');
    if (t > 960 && (input.hit('ok') || input.hit('start') || input.hit('jump') || input.pointer.tapped)) S.game.go('levels', { at: 1 }); // the boat is waiting
  }
  draw(g) {
    const { S, t } = this, { art } = S, k = ease(Math.min(1, t / 1000));
    g.drawImage(art.duskSky, 0, 0);
    tile(g, art.duskPuffs, t * 0.12, 30);
    tile(g, art.duskPuffs, t * 0.2 + 400, 70);
    tile(g, art.duskSea, t * 0.25, 212);
    // The sun's path on the water
    g.globalCompositeOperation = 'lighter';
    for (let y = 214; y < 360; y += 4) { const d = (y - 212) / 148, w = 16 + d * 90 + Math.sin(y * 1.7 + t * 0.09) * (6 + d * 16); g.fillStyle = `rgba(255,190,90,${0.34 - d * 0.2})`; g.fillRect(Math.round(430 - w / 2 + Math.sin(y * 0.9 + t * 0.05) * 6), y, Math.round(w), 2); }
    g.globalCompositeOperation = 'source-over';
    crewBoat(this.boat.getContext('2d'), S, t);
    const s = lerp(1, 0.1, k), x = lerp(210, 430, k), y = lerp(330, 220, k) + Math.sin(t * 0.04) * 3 * s;
    g.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 7; i++) { const q = (t * 0.6 + i * 14) % 98; g.fillRect(Math.round(x - (70 + q * 1.4) * s), Math.round(y + (2 + q * 0.2) * s), Math.max(1, Math.round((18 - q * 0.1) * s)), Math.max(1, Math.round(2 * s))); }
    g.drawImage(this.boat, Math.round(x - 118 * s), Math.round(y - 176 * s), Math.round(240 * s), Math.round(200 * s));
    // A visitor in the foreground
    if (t > 600) {
      const up = Math.min(1, (t - 600) / 90), px = 96 + Math.max(0, t - 760) * 0.22, py = 352 - up * 34 + Math.sin(t * 0.05) * 2;
      g.save(); g.beginPath(); g.rect(0, 0, 640, 340); g.clip();
      sprite(g, art.props.periscope, px, py + 40);
      g.restore();
      g.fillStyle = '#ffd0a0';
      for (let i = -2; i < 3; i++) g.fillRect(Math.round(px - 16 + i * 5), 339 + Math.abs(i), 12, 2);
      if (t > 690) glow(g, px + 14, py - 18, 20, 0xff4030, 0.5 + 0.3 * Math.sin(t * 0.15));
    }
    if (t > 780) {
      bigText(g, tr('TO BE CONTINUED...'), 320, 40 - Math.max(0, 810 - t) * 3, 'gold', 1);
      const n = S.saved.size, rows = [[tr('CANDY'), String(S.sweets)], [tr('FRIENDS'), `${n} / 5`], [tr('TIME'), clock(S.time)]];
      if (t > 860) {
        plate(g, 214, 76, 212, 72, 0.6);
        rows.forEach(([a, b], i) => { if (t > 860 + i * 25) { drawText(g, a, 230, 86 + i * 20, { align: 'left', style: 'steel' }); drawText(g, b, 410, 86 + i * 20, { align: 'right', style: i === 1 && n === 5 ? 'gold' : 'white' }); } });
        if (n === 5 && t > 950 && t % 40 < 28) drawText(g, tr('PERFECT!'), 320, 156, { style: 'gold' });
      }
      if (S.quest.first && t > 940) { // what this journey has opened up
        plate(g, 160, 176, 320, 40, 0.66);
        drawText(g, tr('PRINCESS UNLOCKED!'), 320, 184, { style: 'gold' });
        drawText(g, tr('2-PLAYER GAME UNLOCKED!'), 320, 200, { style: 'gold' });
      }
      if (t > 1000 && t % 64 < 42) drawText(g, tr('PRESS START'), 320, 342, { style: 'gold' });
    }
    if (t < 50) { g.globalAlpha = 1 - t / 50; g.fillStyle = '#05030c'; g.fillRect(0, 0, 640, 360); g.globalAlpha = 1; }
  }
}
const clock = (ticks) => `${Math.floor(ticks / 3600)}:${String(Math.floor(ticks / 60) % 60).padStart(2, '0')}`;

/** The boat with its passengers, drawn on a small canvas of its own. */
export function crewBoat(g, S, t, b = { crew: [...S.saved], heroes: S.quest.heroes, mouse: S.quest.first }) {
  const { art } = S;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, 240, 200);
  b.crew.forEach((n, i) => { const f = art.elves[n].cheer; sprite(g, f[(Math.floor(t / 7) + i) % 4], 92 + i * 24, 134); });
  b.heroes.forEach((kind, i) => sprite(g, art[`${HEROES[kind].art}Jet`].cheer[(Math.floor(t / 14) + i) % 2], 40 + i * 36, 140, false, SANTA.cx, SANTA.foot));
  g.drawImage(art.props.boat, 4, 2);
  if (b.mouse) sprite(g, art.mouse.walk[0], 206, 126);
}
