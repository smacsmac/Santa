// Level select: a window onto each stop of the journey.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { saved } from '../core/save.js';
import { Particles, glow } from '../core/fx.js';
import { sprite } from '../stage/draw.js';
import { SANTA } from '../art/santa.js';
import { Boat } from '../voyage/boat.js';
import { Gunner } from '../voyage/gunner.js';
import { Sea } from '../voyage/sea.js';
import { View } from '../voyage/view.js';
import { stamp } from '../voyage/stamp.js';
import { partner } from '../stage/heroes.js';
import { FIRST } from './deck.js';
import { WALKER } from '../art/walkers.js';

const CARD = { w: 268, h: 176, y: 62 };
const LEVELS = [{ tag: 'LEVEL 0', name: 'THE ESCAPE', go: 'stage', saved: 'resume' }, { tag: 'LEVEL 1', name: 'THE BOAT', go: 'voyage', saved: 'voyage' }, { tag: 'LEVEL 2', name: 'CHRISTMAS TOWN', go: 'town', saved: 'town', dear: true }];
const SHIFT = [0, 146, 292];
const rowY = (i) => 268 + i * 24;

export class Levels {
  constructor(game) { this.game = game; this.fx = new Particles(); }
  enter({ at = 0 } = {}) {
    this.t = 0;
    this.cursor = at;
    this.pan = SHIFT[at];
    this.sure = false; // a farm is not thrown away by a single press
    this.row = 0;
    this.menu = false; // true while asking: continue or start again?
    this.picked = 0;
    this.glass = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
    this.trip = null;
  }
  get rows() { return this.sure ? ['KEEP MY FARM', 'START ALL OVER'] : ['CONTINUE', 'NEW GAME']; }
  x(i) { return Math.round(42 + i * 288 - this.pan); }
  update(input) {
    const { game } = this, { sound } = game, t = ++this.t, p = input.pointer;
    this.fx.update();
    if (t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    this.pan += (SHIFT[this.cursor] - this.pan) * 0.16;
    if (this.picked) { if (++this.picked > 40) { const l = LEVELS[this.cursor]; const resume = this.menu && this.row === 0 ? saved()[l.saved] : null; game.go(resume?.v && resume.at >= FIRST ? 'deck' : l.go, resume ? { resume } : {}); } return; }
    if (t < 12) return;
    const over = LEVELS.findIndex((_, i) => p.x > this.x(i) && p.x < this.x(i) + CARD.w && p.y > CARD.y && p.y < CARD.y + CARD.h);
    if (input.hit('back') || (p.tapped && p.y > 334 && p.x < 130)) { sound.play('move'); if (this.sure) { this.sure = false; this.row = 0; } else if (this.menu) this.menu = false; else game.go('select'); return; }
    if (this.menu) {
      const step = input.hit('down') || input.hit('up') ? 1 : 0, on = this.rows.findIndex((_, i) => Math.abs(p.x - this.x(this.cursor) - CARD.w / 2) < 130 && Math.abs(p.y - rowY(i) - 7) < 12), was = this.row;
      if (step) this.row = 1 - this.row;
      if ((p.moved || p.tapped) && on >= 0) this.row = on;
      if (this.row !== was) sound.play('move');
      if (p.tapped && over >= 0 && over !== this.cursor) { this.menu = this.sure = false; this.cursor = over; return; }
      if (!input.hit('ok') && !(p.tapped && on >= 0)) return;
      if (this.sure && !this.row) { this.sure = false; sound.play('confirm'); } else if (this.row && LEVELS[this.cursor].dear && !this.sure) { this.sure = true; this.row = 0; sound.play('deny'); } else this.start();
      return;
    }
    const step = (input.hit('right') ? 1 : 0) - (input.hit('left') ? 1 : 0), was = this.cursor;
    if (step) this.cursor = (this.cursor + step + LEVELS.length) % LEVELS.length;
    if (p.tapped && over >= 0 && over !== this.cursor) { this.cursor = over; sound.play('move'); return; }
    if (p.moved && p.mouse && over >= 0 && Math.abs(SHIFT[this.cursor] - this.pan) < 2) this.cursor = over;
    if (this.cursor !== was) sound.play('move');
    if (!input.hit('ok') && !(p.tapped && over >= 0)) return;
    if (saved()[LEVELS[this.cursor].saved]) { this.menu = true; this.row = 0; sound.play('confirm'); } else this.start();
  }
  start() { this.picked = 1; this.game.sound.play('confirm'); this.game.sound.duck(0.35, 1.2); }
  draw(g) {
    const { t, cursor } = this, { bars } = this.game.art;
    g.drawImage(bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    drawText(g, tr('CHOOSE YOUR LEVEL'), 320, 16, { size: 2, style: 'fire' });
    LEVELS.forEach((l, i) => {
      if (this.x(i) > 650 || this.x(i) < -CARD.w - 10) return;
      const on = i === cursor, x = this.x(i), y = CARD.y - (on ? 3 : 0), lit = on && (this.picked ? t % 6 < 3 : t % 22 < 14);
      g.fillStyle = '#08041a'; g.fillRect(x - 5, y - 5, CARD.w + 10, CARD.h + 10);
      g.fillStyle = on ? (lit ? '#ffc020' : '#ffffff') : '#3c4478'; g.fillRect(x - 4, y - 4, CARD.w + 8, CARD.h + 8);
      g.fillStyle = '#0c0820'; g.fillRect(x, y, CARD.w, CARD.h);
      g.save();
      g.beginPath(); g.rect(x, y, CARD.w, CARD.h); g.clip();
      if (this.game.levelArt?.art) this.view(g, i, x, y); else { drawText(g, tr('LOADING'), x + CARD.w / 2, y + 70, { style: 'dim' }); g.fillStyle = '#343c70'; g.fillRect(x + 84, y + 90, 100, 5); g.fillStyle = '#e83038'; g.fillRect(x + 84, y + 90, Math.round(100 * (this.game.levelArt?.progress ?? 0)), 5); }
      g.fillStyle = 'rgba(8,4,26,0.7)'; g.fillRect(x, y + CARD.h - 34, CARD.w, 34);
      drawText(g, tr(l.tag), x + 10, y + CARD.h - 28, { align: 'left', style: 'steel' });
      drawText(g, tr(l.name), x + 10, y + CARD.h - 14, { align: 'left', style: on ? 'gold' : 'white' });
      g.restore();
    });
    if (this.sure) drawText(g, tr('START AGAIN? THIS FARM WILL BE GONE!'), 320, 318, { style: 'red' });
    if (!this.menu) for (const [d, on] of [[-1, cursor > 0], [1, cursor < LEVELS.length - 1]]) if (on) { g.fillStyle = t % 40 < 26 ? '#ffd048' : '#fff8d0'; for (let i = 0; i < 9; i++) g.fillRect(320 + d * (308 - i), 150 - i, 1, i * 2 + 1); }
    if (this.menu) this.rows.forEach((s, i) => drawText(g, tr(s), this.x(cursor) + CARD.w / 2, rowY(i), { size: 2, style: i !== this.row ? 'steel' : this.picked ? (t % 6 < 3 ? 'gold' : 'white') : t % 22 < 14 ? 'gold' : 'white' }));
    drawText(g, tr(this.game.input.device === 'touch' ? 'BACK' : 'ESC: BACK'), 14, 346, { align: 'left', style: 'dim' });
    const { hard } = this.game.party ?? {};
    drawText(g, tr(hard ? 'HARD' : 'STANDARD'), 626, 346, { align: 'right', style: hard ? 'red' : 'gold' });
  }
  /** A little of the level itself, moving behind the glass. */
  view(g, i, x, y) {
    const { t } = this, { art } = this.game.levelArt, party = this.game.party ?? { heroes: ['santa'] };
    if (i === 0) {
      const names = ['cells', 'hall', 'gears', 'frozen'], w = 480, cam = (t * 0.7) % (w * names.length);
      for (let k = 0; k <= names.length; k++) { const X = k * w - cam; if (X > -w && X < CARD.w) g.drawImage(art.rooms[names[k % names.length]], Math.round(x + X), y - 172); }
      glow(g, x + 130, y + 120, 90, 0xffb050, 0.25);
      party.heroes.forEach((kind, k) => { const set = art[`${kind}Jet`]; sprite(g, set.run[Math.floor(t / 6 + k * 3) % set.run.length], x + 150 - k * 54, y + 138, false, SANTA.cx, SANTA.foot); });
    } else if (i === 2) this.town(g, art, x, y, party); else { // the boat, weaving down its three lanes
      const T = (this.trip ??= this.cast(art, party)), q = this.glass.getContext('2d'), { boat } = T;
      T.t++; T.far += 7;
      if (t % 90 === 40) boat.lane = [0, 1, 2, 1][Math.floor(t / 90) % 4];
      boat.update(T, t % 180 === 100 ? { press: true, jump: true } : { jump: true });
      T.view.x += (boat.x * 0.5 - T.view.x) * 0.1;
      if (t % 2 || !T.drawn) { // half as often is plenty behind glass
        T.drawn = true;
        q.imageSmoothingEnabled = false;
        T.sea.draw(q, T.view, art, T.far, T.t, 0.62);
        for (const [n, kind] of ['palm', 'whale', 'tower', 'palm'].entries()) { const z = 1700 - ((T.far + n * 460) % 1840), [X, Y, s] = T.view.at(n % 2 ? 330 : -330, 0, z); stamp(q, art.shore[kind], X, Y, s); }
        boat.draw(q, T);
        q.globalCompositeOperation = 'multiply'; q.fillStyle = T.sea.light; q.fillRect(0, 0, 640, 360); q.globalCompositeOperation = 'source-over';
      }
      g.drawImage(this.glass, 0, 30, 640, 330, x - 60, y - 22, 384, 198);
    }
  }
  /** A corner of the farm. */
  town(g, art, x, y, party) {
    const { t } = this, a = art.town, put = (q, X, Y) => g.drawImage(q.img, Math.round(x + X - q.x), Math.round(y + Y - q.y)), hero = (look, dir, pose, X, Y) => g.drawImage(art.walk[look][dir][pose], Math.round(x + X - WALKER.cx), Math.round(y + Y - WALKER.foot));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) { const soil = j > 5 && j < 8 && i > 7 && i < 13, set = art.land[soil ? 'soil' : j === 5 ? 'path' : 'snow']; g.drawImage(set.length > 15 ? set[(i % 4) + (j % 4) * 4] : set[(i * 7 + j * 3) % set.length], x + i * 20 - 6, y + j * 20); }
    put(a.fir1, 20, 60); put(a.fir0, 232, 74); put(a.fir3, 186, 66); put(a.igloo, 94, 92);
    for (let i = 0; i < 5; i++) for (const j of [0, 1]) put(a.crop[Math.min(4, 2 + ((i + j) % 3))], 164 + i * 20, 138 + j * 20);
    const u = (t * 0.6) % 330, far = u < 165 ? u : 330 - u;
    hero(party.heroes[0], 's', ['a', 'stand', 'b', 'stand'][Math.floor(t / 8) % 4], u < 165 ? 30 + far : 30 + far, 122);
    put(a.fir2, 8, 156); put(a.stone0, 60, 150);
    glow(g, x + 94, y + 84, 26, 0xffa850, 0.35);
  }
  /** Just enough of a voyage to look at. */
  cast(art, party) {
    const none = () => {}, heroes = [...party.heroes], T = { art, t: 0, far: 0, speed: 8, hard: false, full: 5, foes: [], items: [], boss: null, sea: new Sea(), view: new View(), sound: none, bit3: none, pop: none, shake: none };
    if (heroes.length < 2) heroes.push(partner(heroes[0]));
    return Object.assign(T, { heroes, gun: new Gunner(), boat: new Boat(T) });
  }
}
