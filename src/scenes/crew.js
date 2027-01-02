// Before the boat leaves with two players: who steers, and who keeps the pirates
// away? One box for each job, and it only starts once there is somebody in both.
import { drawText } from '../core/font.js';
import { tr } from '../core/lang.js';
import { Particles, glow } from '../core/fx.js';
import { sprite } from '../stage/draw.js';
import { HEROES, bladeOf, suit } from '../stage/heroes.js';
import { drawSaber } from '../stage/saber.js';
import { SANTA } from '../art/santa.js';
import { WALKER } from '../art/walkers.js';
import { HULL, BACK, MOUNT, AIMS } from '../art/crew.js';
import { SIDE } from '../art/deck.js';
import { roles } from '../voyage/roles.js';

const BOX = { w: 220, h: 240, y: 42, x: [18, 402] }, VIEW = { h: 150, y: 20 }, TOKEN = 56;
const inside = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
const COLOR = ['#ffc020', '#58b8ff'];

export class Crew {
  constructor(game) { this.game = game; this.fx = new Particles(); }
  /** to: 'voyage' or 'deck'; params: what that scene should be told. */
  enter({ to = 'voyage', params = {} } = {}) {
    const { game } = this, { party } = game;
    game.levelArt?.need();
    Object.assign(this, { to, params, t: 0, picked: 0, looks: party.heroes, hands: [{}, {}], spoke: false });
    // Whoever has done this before finds their icon where it was
    const was = party.crew && roles(party).who;
    this.cursors = [0, 1].map((i) => ({ at: was ? was.indexOf(i) : -1, ready: 0, deny: 0, why: '', x: 0, y: 0 }));
    for (const [i, c] of this.cursors.entries()) [c.x, c.y] = this.spot(i, c.at);
    game.input.part(true);
  }
  sound(name) { this.game.sound.play(name); }
  get night() { return this.to === 'deck'; }
  /** Top left corner of the icon of player i: in the middle, or in one of the boxes. */
  spot(i, at) { return at < 0 ? [320 - TOKEN / 2, 78 + i * 92] : [BOX.x[at] + 36 + i * 92, BOX.y + VIEW.y + VIEW.h + 11]; }
  update(input) {
    const p = input.pointer;
    this.t++;
    this.fx.update();
    if (this.t % 3 === 0) this.fx.add({ kind: 'spark', x: Math.random() * 640, y: 364, vx: (Math.random() - 0.5) * 0.8, vy: -1.2 - Math.random() * 1.8, r: 1, life: 60 + Math.random() * 60 });
    for (const [i, c] of this.cursors.entries()) { const [x, y] = this.spot(i, c.at); c.x += (x - c.x) * 0.24; c.y += (y - c.y) * 0.24; if (c.deny) c.deny--; if (c.ready) c.ready++; }
    if (this.picked) { if (++this.picked > 30) this.cast(); return; }
    if (this.t < 12) return;
    if (this.cursors.every((c) => c.ready > 30)) { this.picked = 1; this.game.sound.duck(0.35, 1.2); this.sound('bells'); return; }
    if (input.hit('back') || (p.tapped && p.y > 334 && p.x < 130)) { if (!this.undo()) this.back(); return; }
    // A finger or the mouse speaks for whoever has not chosen yet
    const free = this.cursors.find((c) => !c.ready), over = p.tapped ? BOX.x.findIndex((x) => inside(p, x, BOX.y, BOX.w, BOX.h)) : -1;
    if (free && over >= 0) { free.at = over; this.take(free); return; }
    for (const [i, c] of this.cursors.entries()) {
      const m = input.menu(this.hands[i], i);
      if (i && (m.dx || m.dy || m.ok || m.no)) this.spoke = true;
      if (m.no) { if (c.ready) { c.ready = 0; this.sound('move'); } else if (c.at >= 0) { c.at = -1; this.sound('move'); } else this.back(); return; }
      if (c.ready) continue;
      if (m.dx) { const was = c.at; c.at = m.dx < 0 ? (c.at === 1 ? -1 : 0) : c.at === 0 ? -1 : 1; if (c.at !== was) { c.deny = 0; this.sound('move'); } }
      if (m.ok) this.take(c);
    }
  }
  /** Escape takes back the last word before it leaves. */
  undo() { const c = this.cursors.filter((q) => q.ready).sort((a, b) => a.ready - b.ready)[0]; if (!c) return false; c.ready = 0; this.sound('move'); return true; }
  back() { this.sound('move'); this.game.go('levels', { at: 1 }); }
  take(c) {
    const mate = this.cursors.find((q) => q !== c), why = c.at < 0 ? 'LEFT OR RIGHT?' : mate.ready && mate.at === c.at ? 'ALREADY TAKEN!' : null;
    if (why) { c.deny = 60; c.why = why; this.sound('deny'); return; }
    c.ready = 1; c.deny = 0; this.sound('confirm'); this.sound(c.at ? (this.night ? 'swing' : 'pop') : 'star');
  }
  /** Everybody to their place. Two people sharing one screen have only one set of buttons, whoever is who. */
  cast() {
    const { game } = this, { input, party } = game, who = [0, 1].map((job) => this.cursors.findIndex((c) => c.at === job)), shared = input.last === 'touch' && !this.spoke && !input.padOf(1);
    party.crew = { who, seat: shared ? [0, 1] : who };
    game.go(this.to, this.params);
  }

  // --- The picture ----------------------------------------------------------------------------------------------------
  draw(g) {
    const { t, cursors, looks } = this, { input } = this.game, art = this.game.levelArt?.art, same = cursors[0].at >= 0 && cursors[0].at === cursors[1].at;
    g.drawImage(this.game.art.bars, -((t * 0.6) % 80 | 0), 0);
    this.fx.draw(g);
    drawText(g, tr('WHO DOES WHAT?'), 320, 13, { size: 2, style: 'fire' });
    for (const job of [0, 1]) this.box(g, art, job);
    if (t < 6) return;
    cursors.forEach((c, i) => this.token(g, art, c, i));
    cursors.forEach((c, i) => drawText(g, `${i + 1}P - ${tr(HEROES[looks[i]].name)} - ${tr(input.label(i))}`, i ? 480 : 160, 292, { style: i ? 'steel' : 'gold' }));
    const go = cursors.every((c) => c.ready);
    drawText(g, tr(go ? 'ALL ABOARD!' : same ? 'ONLY ONE PLAYER IN EACH BOX!' : input.device === 'touch' ? 'EACH PLAYER TOUCHES A BOX' : 'LEFT OR RIGHT: CHOOSE A BOX - GREEN BUTTON: READY'), 320, 314, { style: go ? 'fire' : same ? (t % 30 < 20 ? 'red' : 'white') : 'white' });
    drawText(g, tr(input.device === 'touch' ? 'BACK' : 'ESC: BACK'), 14, 346, { align: 'left', style: 'dim' });
  }
  box(g, art, job) {
    const { t, cursors } = this, here = cursors.map((c, i) => ({ c, i })).filter(({ c }) => c.at === job), boss = here.find(({ c }) => c.ready) ?? here[0], jolt = here.some(({ c }) => c.deny > 46) ? Math.round(Math.sin(t * 1.9) * 3) : 0, x = BOX.x[job] + jolt, y = BOX.y;
    g.fillStyle = '#08041a'; g.fillRect(x - 5, y - 5, BOX.w + 10, BOX.h + 10);
    g.fillStyle = !boss ? '#5c64a0' : boss.c.ready || t % 22 < 14 ? COLOR[boss.i] : '#ffffff'; g.fillRect(x - 4, y - 4, BOX.w + 8, BOX.h + 8);
    g.fillStyle = '#1a1440'; g.fillRect(x, y, BOX.w, BOX.h);
    g.fillStyle = job ? '#2c64b8' : '#b83040'; g.fillRect(x, y, BOX.w, VIEW.y);
    drawText(g, tr(job ? (this.night ? 'DEFEND THE BOAT' : 'AIM AND FIRE') : 'STEER THE BOAT'), x + BOX.w / 2, y + 6, { style: 'white' });
    g.save(); g.beginPath(); g.rect(x, y + VIEW.y, BOX.w, VIEW.h); g.clip(); g.translate(x, y + VIEW.y);
    this.sky(g);
    if (!art) drawText(g, tr('LOADING'), BOX.w / 2, 70, { style: 'white' }); else { const look = boss && this.looks[boss.i]; if (this.night) this.stern(g, art, job, look, boss?.i ?? 0); else this.deck(g, art, job, look); }
    g.restore();
    // Two places for two icons, though only one of them may stay
    for (const i of [0, 1]) { const [X, Y] = this.spot(i, job); g.fillStyle = '#0c0828'; g.fillRect(X + jolt - 2, Y - 2, TOKEN + 4, TOKEN + 4); g.fillStyle = '#241c50'; g.fillRect(X + jolt, Y, TOKEN, TOKEN); drawText(g, `${i + 1}P`, X + jolt + TOKEN / 2, Y + 24, { style: 'dim' }); }
  }
  sky(g) {
    const { t, night } = this, c = night ? ['#0c1040', '#182060', '#2c3888', '#4858a8'] : ['#5888d8', '#88a8e0', '#f0b8a0', '#ffd890'];
    c.forEach((q, i) => { g.fillStyle = q; g.fillRect(0, i * 19, BOX.w, 19); });
    g.fillStyle = night ? '#ffffff' : '#fff4c0'; if (night) for (let i = 0; i < 26; i++) { if ((t + i * 23) % 90 > 12) g.fillRect((i * 53) % BOX.w, (i * 31) % 72, 1 + (i % 7 === 0), 1 + (i % 7 === 0)); } else { g.beginPath(); g.arc(182, 62, 14, 0, 7); g.fill(); }
    g.fillStyle = night ? '#16286c' : '#2c70b8'; g.fillRect(0, 76, BOX.w, VIEW.h - 76);
    g.fillStyle = night ? '#4868b8' : '#90c8f0'; for (let i = 0; i < 24; i++) { const u = ((i * 0.137 + t * 0.006) % 1) ** 1.6; g.fillRect(Math.round(((i * 71) % (BOX.w + 40)) - 20 - u * 10), Math.round(77 + u * 74), Math.round(4 + u * 22), 1 + Math.round(u)); }
  }
  /** Seen from behind, twice as large: the wheel in one box, the launcher in the other. */
  deck(g, art, job, look) {
    const { t } = this, sway = Math.sin(t * 0.03), H = art.hull[Math.round(HULL_MID + (job ? 0 : sway * 0.9))], pose = (n) => { const list = art.crew[look][n]; return list[Math.floor(t / 9) % list.length]; };
    g.save(); g.scale(2, 2);
    const x = 55, y = (job ? 72 - H.gun[1] : 71 - H.helm[1]) + Math.round(Math.sin(t * 0.05)); // their feet near the lower edge
    g.drawImage(H.canvas, x - HULL.cx, y - HULL.cy);
    const beat = t % 84, kick = beat < 9 && !!look, turn = Math.round((AIMS - 1) / 2 + Math.sin(Math.floor(t / 84) * 2.1) * 3), L = art.launcher[kick ? 1 : 0][turn], mx = x + H.mount[0], my = y + H.mount[1];
    if (job) {
      if (look) { // a snowball on its way to somebody who deserves it
        const k = beat / 60, dx = L.x * 2.4, dy = -26 - Math.abs(L.y) * 0.3;
        if (k < 1) { const s = 13 * (1 - k * 0.55); g.drawImage(art.props.snowball, mx + L.x + dx * k - s / 2, my + L.y + dy * k - Math.sin(k * 3.14) * 10 - s / 2, s, s); }
        if (look && beat < 6) glow(g, mx + L.x, my + L.y, 16, 0xd0f0ff, 0.8);
        sprite(g, pose(kick ? 'kick' : 'gun'), x + H.gun[0], y + H.gun[1] + (kick ? 2 : 0), false, BACK.cx, BACK.foot);
      }
      g.drawImage(L.canvas, mx - MOUNT.x, my - MOUNT.y);
    } else {
      g.drawImage(L.canvas, mx - MOUNT.x, my - MOUNT.y);
      const hx = x + H.helm[0], hy = y + H.helm[1];
      g.drawImage(art.wheel[Math.abs(Math.round(sway * 8 + 40)) % 5], hx - 26, hy - 46);
      if (look) g.drawImage(pose(sway < -0.5 ? 'left' : sway > 0.5 ? 'right' : 'helm'), hx - BACK.cx, hy - BACK.foot);
    }
    g.restore();
  }
  /** The second half of the journey, from the side. */
  stern(g, art, job, look, player) {
    const { t } = this, { side } = art, X = job ? 134 : 20, Y = (job ? 100 : 92) + Math.round(Math.sin(t * 0.05)), at = ([u, v]) => [X + u - SIDE.cx, Y + v - SIDE.wl];
    g.save(); g.scale(2, 2);
    g.drawImage(side.back, X - SIDE.cx, Y - SIDE.wl);
    if (look && !job) { const [x, y] = at(SIDE.helm), list = suit(art, look).idle; sprite(g, list[Math.floor(t / 9) % list.length], x, y, false, SANTA.cx, SANTA.foot); }
    if (job) {
      const beat = t % 90, [x, y] = at(SIDE.guard), age = beat - 44, swing = look && age >= 0 && age < 16;
      if (look) {
        const set = suit(art, look), name = swing ? 'cut' : HEROES[look].shield ? 'guard' : 'idle', n = swing ? (age < 3 ? 0 : age < 5 ? 1 : age < 8 ? 2 : 3) : Math.floor(t / 9), list = set[name], i = n % list.length, hand = set.hands[name]?.[i];
        sprite(g, list[i], x, y, true, SANTA.cx, SANTA.foot);
        if (hand) drawSaber(g, { t, art }, { face: -1, blade: 1, swing: swing ? 16 - age : 0, stroke: 1, saber: bladeOf(look, player), x, y, z: 0 }, x - (hand[0] - SANTA.cx), y + hand[1] - SANTA.foot, hand[2], swing ? age : 0);
        const k = beat < 48 ? beat / 48 : 1 - (beat - 48) / 26; if (k > 0) g.drawImage(art.props.snowball, x - 20 - (1 - k) * 46 - 6, y - 40 - Math.sin(k * 3.14) * 16 - 6, 12, 12);
      }
    }
    const [wx, wy] = at(SIDE.wheel);
    g.drawImage(side.wheel[Math.floor(t * 0.06) % 6], wx - 12, wy - 42);
    g.drawImage(side.hull, X - SIDE.cx, Y - SIDE.wl);
    g.restore();
  }
  /** What a player moves about: their hero, with a number. */
  token(g, art, c, i) {
    const { t } = this, look = this.looks[i], x = Math.round(c.x) + (c.deny > 46 ? Math.round(Math.sin(t * 1.9) * 3) : 0), y = Math.round(c.y) - (c.at < 0 && !c.deny ? Math.round(Math.abs(Math.sin(t * 0.08 + i)) * 2) : 0), s = TOKEN;
    g.fillStyle = '#08041a'; g.fillRect(x - 3, y - 3, s + 6, s + 6); g.fillStyle = c.ready || t % 22 < 14 ? COLOR[i] : '#ffffff'; g.fillRect(x - 2, y - 2, s + 4, s + 4); g.fillStyle = i ? '#1c3c78' : '#74283c'; g.fillRect(x, y, s, s);
    if (art) { const set = art.walk[look].d, img = c.ready && set.cheer ? set.cheer : (t + i * 40) % 170 < 7 ? set.blink : set.smile ?? set.stand; g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.drawImage(img, x + s / 2 - WALKER.cx * 2, y + 3, WALKER.w * 2, WALKER.h * 2); g.restore(); }
    g.fillStyle = COLOR[i]; g.fillRect(x, y + s - 13, 24, 13); drawText(g, `${i + 1}P`, x + 12, y + s - 11, { style: 'ink' });
    if (c.ready || c.deny) { const str = tr(c.deny ? c.why : 'READY!'), W = str.length * 8 + 8; g.fillStyle = 'rgba(8,4,26,0.9)'; g.fillRect(x + s / 2 - W / 2, y - 14, W, 13); drawText(g, str, x + s / 2, y - 11, { style: c.deny ? 'red' : 'gold' }); }
    if (c.at < 0) for (const d of [-1, 1]) { g.fillStyle = (t + i * 11) % 40 < 26 ? '#ffd048' : '#fff8d0'; const X = x + s / 2 + d * (s / 2 + 10 + ((t >> 3) % 3)); for (let k = 0; k < 7; k++) g.fillRect(X + d * (6 - k), y + s / 2 - k, 1, k * 2 + 1); }
  }
}
const HULL_MID = 3;
