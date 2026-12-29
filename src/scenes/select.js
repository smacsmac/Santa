// Character select: six slanted portraits. One player or two, each with a cursor,
// and a sabre whose colour can be changed once it has been found.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { saved, keep } from '../core/save.js';
import { Particles, glow } from '../core/fx.js';
import { PANEL } from '../art/roster.js';
import { SABERS, rod } from '../stage/saber.js';

const X0 = 12, Y0 = 52, KINDS = ['santa', 'princess'], NAMES = ['SANTA', 'PRINCESS'];
const px = (i) => X0 + i * PANEL.w;
/** Which panel is under a point? */
const at = (x, y) => {
  if (y < Y0 || y > Y0 + PANEL.h) return -1;
  const i = Math.floor((x - X0 - 3 - PANEL.skew * (1 - (y - Y0) / PANEL.h)) / PANEL.w);
  return i >= 0 && i < 6 ? i : -1;
};
const open = (i) => i === 0 || (i === 1 && saved().princess);

export class Select {
  constructor(game) {
    this.game = game;
    this.fx = new Particles();
  }
  enter({ players = this.players ?? 1, hard = this.hard ?? false } = {}) {
    this.t = 0;
    this.hard = hard;
    this.players = players;
    this.cursors = Array.from({ length: players }, (_, i) => ({ at: i, deny: 0, ready: 0, why: '' }));
    this.leaving = 0;
    const { input } = this.game;
    if (players > 1) input.part(true); else input.join();
  }
  update(input) {
    const { sound } = this.game, t = ++this.t;
    this.fx.update();
    if (t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    for (const c of this.cursors) { if (c.deny > 0) c.deny--; if (c.ready) c.ready++; }
    if (this.cursors.every((c) => c.ready > 74)) { this.game.party = { players: this.players, hard: this.hard, heroes: this.cursors.map((c) => KINDS[c.at]) }; this.game.go('levels'); return; }
    if (t < 26) return;
    const p = input.pointer;
    if (p.tapped && p.y > 334 && p.x < 130) { this.back(); return; }
    // The mouse or a finger speaks for whoever has not chosen yet
    const free = this.cursors.find((c) => !c.ready), over = at(p.x, p.y);
    if (free && (p.moved || p.tapped) && over >= 0) this.move(free, over);
    if (free && p.tapped) { if (over >= 0) this.choose(free); else if (p.y > 300 && saved().princess) this.paint(free, 1); }
    for (const [i, c] of this.cursors.entries()) {
      const seat = this.players > 1 ? i : undefined;
      if (input.hit('back', seat)) { if (c.ready && this.players > 1) { c.ready = 0; sound.play('move'); } else if (!c.ready) this.back(); return; }
      if (c.ready) continue;
      const step = (input.hit('right', seat) ? 1 : 0) - (input.hit('left', seat) ? 1 : 0), turn = (input.hit('up', seat) ? 1 : 0) - (input.hit('down', seat) ? 1 : 0);
      if (step) this.move(c, (c.at + step + 6) % 6);
      if (turn && saved().princess && open(c.at)) this.paint(c, turn);
      if (input.hit('ok', seat)) this.choose(c);
    }
  }
  back() { this.game.sound.play('move'); this.game.go('title', { menu: true }); }
  move(c, i) {
    if (i === c.at) return;
    c.at = i;
    c.deny = 0;
    this.game.sound.play('move');
  }
  /** Next colour for this hero's sabre. */
  paint(c, d) {
    if (!open(c.at)) return;
    const kind = KINDS[c.at], n = SABERS.length;
    keep({ colors: { ...saved().colors, [kind]: (saved().colors[kind] + d + n) % n } });
    this.game.sound.play('move');
    this.game.sound.play('swing');
  }
  choose(c) {
    const { sound } = this.game, taken = this.cursors.some((q) => q !== c && q.ready && q.at === c.at);
    if (!open(c.at) || taken) { c.deny = 40; c.why = taken ? 'ALREADY TAKEN' : 'LOCKED'; sound.play('deny'); return; }
    c.ready = 1;
    sound.duck(0.35, 1.6);
    sound.play('confirm');
    sound.play(c.at ? 'star' : 'laugh');
  }
  draw(g) {
    const { t, cursors } = this, { panels, bars } = this.game.art, duo = this.players > 1;
    // Slanted bars sliding behind the line-up
    g.drawImage(bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    drawText(g, tr(duo ? 'CHOOSE YOUR HEROES' : 'CHOOSE YOUR HERO'), 320, 11, { size: 2, style: 'fire' });

    const who = (i) => cursors.filter((c) => c.at === i), order = [0, 1, 2, 3, 4, 5].sort((a, b) => who(a).length - who(b).length);
    for (const i of order) {
      // Panels drop in one after the other
      const k = Math.min(1, Math.max(0, (t - i * 3) / 14)), slide = Math.round((1 - k) ** 3 * (i % 2 ? 330 : -330));
      const here = who(i), on = here.length > 0, c = here[0], jolt = here.some((q) => q.deny > 26) ? Math.round(Math.sin(t * 1.9) * 3) : 0;
      const x = px(i) + jolt, y = Y0 + slide - (on ? 4 : 0);
      g.drawImage(open(i) ? panels.faces[i] : panels.dark[i], x, y);
      if (!on && t > 30) { g.globalAlpha = i ? 0.25 : 0.5; g.drawImage(panels.shade, x, y); g.globalAlpha = 1; }
      if (!open(i)) {
        drawText(g, '?', x + 63, y + 92, { size: 2, style: on ? 'gold' : 'dim' });
        g.drawImage(panels.lock, x + 42, y + 176);
      }
      if (on && open(i)) this.glint(g, x + (i ? 62 : 49), y + 44);
      if (on && c.ready && c.ready < 44) { g.globalAlpha = c.ready < 8 ? 0.9 : (Math.floor(c.ready / 5) % 2) * 0.28; g.drawImage(panels.white, x, y); g.globalAlpha = 1; }
      // The chosen frame blinks through hot colours; the second player's through cool ones
      const b = Math.floor(t / (here.some((q) => q.ready) ? 3 : 7)) % 4, set = c === cursors[1] || (here.length > 1 && t % 28 < 14) ? panels.borders.cool : panels.borders.blink;
      g.drawImage(on ? set[b] : panels.borders.idle, x, y);
    }
    if (t < 24) return;
    // Player tags above the cursors
    for (const [i, c] of cursors.entries()) {
      const both = duo && cursors[0].at === cursors[1].at ? (i ? 22 : -22) : 0;
      drawText(g, `${i + 1}P`, px(c.at) + PANEL.w / 2 + PANEL.skew + both, Y0 - 14 + Math.round(Math.sin(t * 0.13 + i * 2) * 2), { style: t % 22 < 14 ? (i ? 'steel' : 'gold') : 'white' });
    }
    for (const [i, c] of cursors.entries()) this.plate(g, c, duo ? 170 + i * 300 : 320, i);
    const touch = this.game.input.device === 'touch';
    drawText(g, tr(touch ? 'BACK' : 'ESC: BACK'), 14, 346, { align: 'left', style: 'dim' });
    if (saved().princess) drawText(g, tr(touch ? 'TOUCH THE SABRE: COLOUR' : 'UP / DOWN: SABRE COLOUR'), 626, 346, { align: 'right', style: 'dim' });
  }
  /** Light catching the star and the jewel every few seconds. */
  glint(g, gx, gy) {
    const s = (this.t + 60) % 170;
    if (s > 22) return;
    const a = Math.sin((s / 22) * Math.PI), r = Math.round(a * 11);
    glow(g, gx, gy, 20, 0xffe8b0, a);
    g.fillStyle = '#ffffff';
    g.fillRect(gx - r, gy, r * 2 + 1, 1);
    g.fillRect(gx, gy - r, 1, r * 2 + 1);
    g.fillRect(gx - 1, gy - 1, 3, 3);
  }
  /** Name, what they can do, and their sabre. */
  plate(g, c, x, i) {
    const { t, players, game } = this, free = open(c.at), y = 272;
    if (players > 1) drawText(g, `${i + 1}P - ${tr(game.input.label(i))}`, x, y - 1, { style: i ? 'steel' : 'gold' });
    const top = players > 1 ? y + 12 : y + 5;
    if (c.ready) { if (c.ready % 10 < 7 || c.ready > 60) drawText(g, players > 1 || c.at ? tr('READY!') : tr('SANTA IS READY!'), x, top, { size: 2, style: 'gold' }); } else drawText(g, free ? tr(NAMES[c.at]) : '? ? ?', x, top, { size: 2, style: free ? (c.at ? 'gold' : 'red') : 'dim' });
    const line = c.deny ? tr(c.why) : !free ? tr(c.at === 1 ? 'SAVE THE PRINCESS FIRST!' : 'LOCKED') : c.at ? tr('JUMPS HIGHER') : saved().princess ? tr('JETPACK - LIGHT SABRE') : tr('JETPACK');
    drawText(g, line, x, top + 22, { style: c.deny && t % 8 < 4 ? 'red' : 'steel' });
    if (!free || !saved().princess) return;
    const color = saved().colors[KINDS[c.at]], sy = top + 41;
    for (const [q, w] of [[-52, 18]]) { g.fillStyle = '#08041a'; g.fillRect(x + q - 1, sy - 4, w + 2, 9); g.fillStyle = '#b8c8dc'; g.fillRect(x + q, sy - 3, w, 7); g.fillStyle = '#282c40'; for (let k = 3; k < w; k += 4) g.fillRect(x + q + k, sy - 3, 1, 7); }
    rod(g, x - 32, sy, 0, 84, color, t);
    const d = Math.sin(t * 0.14) * 1.5;
    g.fillStyle = '#ffe890';
    if (!c.ready) for (let k = 0; k < 5; k++) { g.fillRect(Math.round(x - 68 - k), Math.round(sy - 8 + k - d), k * 2 + 1, 1); g.fillRect(Math.round(x - 68 - k), Math.round(sy + 8 - k + d), k * 2 + 1, 1); }
  }
}
